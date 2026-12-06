/** Additive client for the existing V3 Analyst panel. Never store provider keys here. */
export type AnalystProvider = 'auto' | 'groq' | 'ollama' | 'deterministic';
export type AnalystIntent = 'explain' | 'targets' | 'validation' | 'regions' | 'contributor' | 'drilling' | 'price' | 'coverage' | 'ga' | 'probability';
export interface FrozenCellContext { lat: number; lon: number; cell_id?: string; model_version?: string }
export interface LiveAskRequest {
  question: string; scenario?: AnalystIntent; context?: FrozenCellContext;
  provider?: AnalystProvider; request_id?: string; n?: number; min_km_from_known?: number;
  spacing_km?: number; bbox?: string;
}
export interface LiveToolCall { id: string; name: string; arguments: Record<string, unknown>; result: Record<string, unknown> }
export interface LiveAskResponse {
  request_id: string | null; status: 'ok' | 'unsupported' | 'needs_context' | 'unavailable';
  answer: string; provider: 'groq' | 'ollama' | 'deterministic'; model: string | null;
  attempts: {provider: string; stage: string; status: string}[];
  intent: AnalystIntent | null; tool_calls: LiveToolCall[];
  facts: {id: string; text: string; tool_id: string; fields: string[]; required: boolean}[];
  selected_fact_ids: string[];
  grounding: {passed: boolean; numbers_checked: number; unsupported: string[]; method: string};
  focus_cells: FrozenCellContext[]; limitation: string | null;
}
export interface AnalystStatus {
  groq_configured: boolean; groq_model: string; ollama_reachable: boolean;
  ollama_model_installed: boolean; ollama_model: string; configured_provider: AnalystProvider;
  setup_commands: string[]; live_backend: boolean; ollama_models?: string[];
}

export const LOCAL_ANALYST_SETUP = {
  backend: 'docker compose up --build -d',
  ollamaStart: 'ollama serve',
  ollamaModel: 'ollama pull qwen3:1.7b',
  message: 'The analyst service could not be reached. Check the application service and retry; provider setup is described in the setup guide. Verified API answers do not need an LLM key.',
} as const;

export class AnalystUnavailable extends Error {}

export function createLiveAnalystClient(apiBase = '/api') {
  const base = apiBase.replace(/\/$/, '');
  async function call<T>(path: string, init?: RequestInit, signal?: AbortSignal, timeoutMs = 110_000): Promise<T> {
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) controller.abort();
    const timer = setTimeout(abort, timeoutMs);
    try {
      const res = await fetch(`${base}${path}`, { ...init, signal: controller.signal });
      if (!res.ok) throw new AnalystUnavailable(`Analyst backend returned HTTP ${res.status}. The map remains usable.`);
      return await res.json() as T;
    } catch (err) {
      if (err instanceof AnalystUnavailable) throw err;
      throw new AnalystUnavailable(LOCAL_ANALYST_SETUP.message);
    } finally {
      clearTimeout(timer); signal?.removeEventListener('abort', abort);
    }
  }
  return {
    status(signal?: AbortSignal) { return call<AnalystStatus>('/analyst/status', undefined, signal, 5_000); },
    async ask(request: LiveAskRequest, signal?: AbortSignal, credentials: Record<string, string> = {}) {
      // Freeze the source selection at submission time, not on response arrival.
      const payload = JSON.stringify(request);
      if (Object.keys(credentials).length) {
        const destination = new URL(base, window.location.href);
        const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(destination.hostname);
        if (!loopback && (destination.origin !== window.location.origin || destination.protocol !== 'https:'))
          throw new AnalystUnavailable('Session credentials may only be sent to the same-origin HTTPS or loopback API.');
      }
      const res = await call<LiveAskResponse>('/ask', { method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json', ...credentials }, body: payload }, signal);
      if (typeof res.answer !== 'string' || !Array.isArray(res.tool_calls) || !res.grounding || !Array.isArray(res.focus_cells)) {
        throw new AnalystUnavailable('Analyst response contract mismatch. Retry after checking the application service.');
      }
      if (request.request_id && res.request_id !== request.request_id) throw new AnalystUnavailable('Stale Analyst response.');
      // A grounding failure must be surfaced as unavailable, never as a successful scientific answer.
      if (!res.grounding.passed && res.status !== 'unavailable') throw new AnalystUnavailable('The answer failed grounding.');
      return res;
    },
  };
}
