import { LOCAL_ANALYST_SETUP } from './liveClient';
import type { AnalystProvider, AnalystStatus } from './liveClient';

/** Place inside the existing composer or settings popover; keep existing examples. */
export function LiveAnalystControls({ status, provider, onChange, disabled }: {
  status: AnalystStatus | null;
  provider: AnalystProvider;
  onChange: (provider: AnalystProvider) => void;
  disabled?: boolean;
}) {
  return <div className="analyst-live-controls">
    <label>Answer provider{' '}
      <select value={provider} disabled={disabled} onChange={e => onChange(e.target.value as AnalystProvider)}>
        <option value="auto">Automatic</option>
        <option value="groq">Groq (configured backend key)</option>
        <option value="ollama">Local Ollama</option>
        <option value="deterministic">Verified API (no LLM)</option>
      </select>
    </label>
    {!status ? <p role="status">{LOCAL_ANALYST_SETUP.message}</p> :
      <p role="status">Groq key: {status.groq_configured ? 'configured' : 'not configured'} · Ollama: {status.ollama_model_installed ? 'model installed' : status.ollama_reachable ? 'model not installed' : 'not reachable'}</p>}
    {(!status || !status.ollama_model_installed) && <details><summary>Run without a hosted API key</summary>
      <p>For an existing host installation, run these commands in its terminal. For Docker-managed Ollama, enable the ollama profile in the setup guide. Skip the download if the model is installed.</p>
      <pre>{LOCAL_ANALYST_SETUP.ollamaStart}{'\n'}{LOCAL_ANALYST_SETUP.ollamaModel}</pre>
      <p>Start the complete GeoMine application:</p><pre style={{whiteSpace:'pre-wrap'}}>{LOCAL_ANALYST_SETUP.backend}</pre>
    </details>}
  </div>;
}
