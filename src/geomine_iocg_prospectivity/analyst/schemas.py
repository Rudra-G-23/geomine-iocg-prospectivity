from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Intent = Literal[
    "explain",
    "targets",
    "validation",
    "regions",
    "contributor",
    "drilling",
    "price",
    "coverage",
    "ga",
    "probability",
]
ProviderName = Literal["auto", "groq", "ollama", "deterministic"]


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class CellContext(StrictModel):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    cell_id: str | None = Field(default=None, max_length=100)
    model_version: str | None = Field(default=None, max_length=100)


class AskRequest(StrictModel):
    question: str = Field(min_length=1, max_length=1500)
    scenario: Intent | None = None
    context: CellContext | None = None
    provider: ProviderName | None = None
    n: int | None = Field(default=None, ge=1, le=20)
    min_km_from_known: float | None = Field(default=None, ge=0, le=1000)
    spacing_km: float | None = Field(default=None, gt=0, le=1000)
    bbox: str | None = Field(default=None, max_length=100)
    request_id: str | None = Field(default=None, max_length=100)


class ToolCall(StrictModel):
    id: str
    name: str
    arguments: dict
    result: dict


class Fact(StrictModel):
    id: str
    text: str
    tool_id: str
    fields: list[str]
    required: bool = True


class Grounding(StrictModel):
    passed: bool
    numbers_checked: int
    unsupported: list[str] = Field(default_factory=list)
    method: str = "verified_fact_selection_and_numeric_check"


class AskResponse(StrictModel):
    request_id: str | None = None
    status: Literal["ok", "unsupported", "needs_context", "unavailable"]
    answer: str
    provider: Literal["groq", "ollama", "deterministic"]
    model: str | None = None
    attempts: list[dict] = Field(default_factory=list)
    intent: Intent | None = None
    tool_calls: list[ToolCall] = Field(default_factory=list)
    facts: list[Fact] = Field(default_factory=list)
    selected_fact_ids: list[str] = Field(default_factory=list)
    grounding: Grounding
    focus_cells: list[CellContext] = Field(default_factory=list)
    limitation: str | None = None
