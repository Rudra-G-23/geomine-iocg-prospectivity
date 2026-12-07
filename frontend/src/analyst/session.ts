import type { AnalystProvider, AnalystStatus } from './liveClient';

/** Session memory only. Never serialize these values to browser storage. */
export interface AnalystSession {
  provider: AnalystProvider;
  ollamaModel: string;
}
export const DEFAULT_SESSION: AnalystSession = { provider: 'deterministic', ollamaModel: '' };
export function installedModels(status: AnalystStatus | null): string[] {
  return status?.ollama_models ?? (status?.ollama_model_installed ? [status.ollama_model] : []);
}
export function canChat(session: AnalystSession, status: AnalystStatus | null, mode: 'api' | 'snapshot'): boolean {
  if (mode !== 'api' || !status?.live_backend || session.provider === 'deterministic') return false;
  const groq = status.groq_configured;
  const ollama = status.ollama_reachable && installedModels(status).includes(session.ollamaModel || status.ollama_model);
  return session.provider === 'groq' ? groq : session.provider === 'ollama' ? ollama : groq || ollama;
}
export function requestHeaders(session: AnalystSession): Record<string, string> {
  const headers: Record<string, string> = {};
  if (['ollama', 'auto'].includes(session.provider) && session.ollamaModel) headers['X-Geomine-Ollama-Model'] = session.ollamaModel;
  return headers;
}
