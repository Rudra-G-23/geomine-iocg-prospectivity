import asyncio
from time import monotonic

from pydantic import ValidationError

from .grounding import validate_selection, verify
from .planning import TOOL_DEFINITIONS, cell_context, explicit_intent, target_args
from .providers import Provider, ProviderError, Settings
from .schemas import AskResponse, Grounding
from .tools import ToolError, Tools, facts_for


async def answer_question(request, client, settings=None, provider_factory=Provider):
    settings = settings or Settings.from_env()
    tools = Tools(client)
    attempts = []
    candidates = settings.candidates(request.provider)
    started = monotonic()
    intent = explicit_intent(request)
    context = None
    planning_provider = None

    async def bounded(coro):
        remaining = settings.total_timeout - (monotonic() - started)
        if remaining <= 0:
            # coroutine has not been awaited; close to avoid leaking a warning
            coro.close()
            raise TimeoutError("Analyst deadline exceeded")
        return await asyncio.wait_for(coro, timeout=min(remaining, settings.timeout * 2 + 1))

    def unavailable(message, status="unavailable", limitation=None):
        return AskResponse(
            request_id=request.request_id,
            status=status,
            answer=message,
            provider="deterministic",
            attempts=attempts,
            tool_calls=tools.calls,
            grounding=Grounding(passed=True, numbers_checked=0),
            limitation=limitation,
        )

    try:
        context = (
            cell_context(request)
            if intent
            not in ("drilling", "price", "probability", "validation", "regions", "targets")
            else request.context
        )
    except ValidationError:
        return unavailable(
            "The supplied coordinates are invalid. Select a valid map cell or provide latitude and longitude.",
            "needs_context",
        )
    if intent is None:
        for name in candidates:
            provider = provider_factory(name, settings)
            try:
                function, args = await bounded(
                    provider.plan(
                        request.question,
                        context.model_dump() if context else None,
                        TOOL_DEFINITIONS,
                    )
                )
                if function not in {t["function"]["name"] for t in TOOL_DEFINITIONS} or args:
                    raise ProviderError("Unexpected tool name or arguments")
                intent = function
                planning_provider = name
                attempts.append({"provider": name, "stage": "native_tool_call", "status": "ok"})
                break
            except (ProviderError, TimeoutError):
                attempts.append(
                    {"provider": name, "stage": "native_tool_call", "status": "unavailable"}
                )
        intent = intent or "unavailable"
    if intent in ("explain", "contributor", "coverage", "ga") and context is None:
        return unavailable(
            "Select a map cell or provide latitude and longitude for this question.",
            "needs_context",
        )
    try:
        args = target_args(request) if intent == "targets" else None
        call = await tools.execute(intent, context=context, args=args)
        facts, focus, status = facts_for(call)
    except (ToolError, KeyError, TypeError, ValueError, ValidationError):
        return unavailable(
            "The project API could not verify the requested evidence. Check the selected cell or local API and try again."
        )
    selected = facts
    active = "deterministic"
    model = None
    # Prepared examples execute their known tool before model inference. Native tool
    # planning is used only for unrecognized language. The model never sees raw grids.
    # Avoid sending out-of-domain or injection questions to external providers.
    if intent not in ("drilling", "price", "probability", "unavailable"):
        order = (
            ([planning_provider] + [n for n in candidates if n != planning_provider])
            if planning_provider
            else candidates
        )
        for name in order:
            if monotonic() - started >= settings.total_timeout:
                break
            provider = provider_factory(name, settings)
            try:
                # For target lists the model sees only final compact answer facts, not full API rows.
                ids = await bounded(
                    provider.select(request.question, [f.model_dump() for f in facts])
                )
                selected = validate_selection(ids, facts)
                active = name
                model = provider.model
                attempts.append({"provider": name, "stage": "answer_selection", "status": "ok"})
                break
            except (ProviderError, ValueError, TimeoutError):
                attempts.append(
                    {
                        "provider": name,
                        "stage": "answer_selection",
                        "status": "rejected_or_unavailable",
                    }
                )
    text = "\n\n".join(f.text for f in selected)
    grounding = verify(selected, tools.calls, text)
    if not grounding.passed:
        # Never deliver unverified text, even from deterministic templates.
        return AskResponse(
            request_id=request.request_id,
            status="unavailable",
            answer="I retrieved evidence but could not verify the answer. Inspect the canonical cell or target panel instead.",
            provider="deterministic",
            attempts=attempts,
            tool_calls=tools.calls,
            grounding=grounding,
            limitation="Grounding verification failed.",
        )
    limitation = None
    if active == "deterministic" and intent not in (
        "drilling",
        "price",
        "probability",
        "unavailable",
    ):
        limitation = "Verified API answer without a language model. Configure GROQ_API_KEY, or start Ollama and install qwen3:1.7b; select the local provider. No paid service is required."
    return AskResponse(
        request_id=request.request_id,
        status=status,
        answer=text,
        provider=active,
        model=model,
        attempts=attempts,
        intent=None if intent == "unavailable" else intent,
        tool_calls=tools.calls,
        facts=facts,
        selected_fact_ids=[f.id for f in selected],
        grounding=grounding,
        focus_cells=focus,
        limitation=limitation,
    )
