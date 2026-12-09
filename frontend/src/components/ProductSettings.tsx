import { useState } from 'react';
import type { DataMode } from '../data/types';
import type { AnalystStatus, AnalystProvider } from '../analyst/liveClient';
import { canChat, installedModels } from '../analyst/session';
import type { AnalystSession } from '../analyst/session';
import { AccessibleDialog } from './AccessibleDialog';
import { Icon } from './Icon';

export type SettingsSection = 'analyst' | 'data' | 'about';
const REPO = 'https://github.com/Rudra-G-23/geomine-iocg-prospectivity';
const LINKEDIN = 'https://www.linkedin.com/in/rudraprasadbhuyan/';
const SETUP_PROMPT = 'Read .agents/prompts/context/ollama-local-setup.md and follow it. Check my OS, RAM, available disk, CPU/GPU, Docker/WSL environment and existing Ollama installation/models. Recommend a small compatible model, reuse existing models, ask before installing or downloading, and verify the GeoMine API can reach it. Never expose API keys.';
export function ProductSettings({ open, section, onSection, onClose, mode, status, refreshing, onRefresh, session, onSession, onModel, onGuide, onSource }: {
  open: boolean; section: SettingsSection; onSection: (section: SettingsSection) => void; onClose: () => void;
  mode: DataMode; status: AnalystStatus | null; refreshing: boolean; onRefresh: () => void;
  session: AnalystSession; onSession: (session: AnalystSession) => void;
  onModel: () => void; onGuide: () => void; onSource: () => void;
}) {
  const [copyStatus, setCopyStatus] = useState('');
  const models = installedModels(status);
  const patch = (values: Partial<AnalystSession>) => onSession({ ...session, ...values });
  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setCopyStatus('Copied.'); }
    catch { setCopyStatus('Clipboard unavailable. Select and copy the text manually.'); }
  }
  return <AccessibleDialog open={open} onClose={onClose} labelledBy="product-settings-title" className="product-settings">
    <header className="product-settings-heading"><div><span className="section-kicker">Workspace</span><h2 id="product-settings-title">Settings</h2></div><button className="icon-button" aria-label="Close settings" onClick={onClose}><Icon name="close" /></button></header>
    <div className="product-settings-layout">
      <nav aria-label="Settings categories" className="product-settings-nav">
        {([['analyst','chat','AI & providers'], ['data','data','Model & data'], ['about','info','About & help']] as const).map(([id, icon, label]) => <button key={id} type="button" aria-current={section === id ? 'page' : undefined} onClick={() => {onSection(id); setCopyStatus('');}}><Icon name={icon} size={17}/>{label}</button>)}
      </nav>
      <div className="product-settings-body">
      {section === 'analyst' && <>
        <div className="settings-intro">
          <span className="section-kicker">AI &amp; providers</span>
          <h3>Answer provider</h3>
          <p>Cell explanations use stored model evidence. Connect a language model for conversational questions about the project.</p>
        </div>
        <div className={`settings-status-line${canChat(session,status,mode) ? ' is-ready' : ''}`}><span className={`connection-dot ${canChat(session,status,mode) ? 'is-ready' : ''}`}/><div className="settings-status-copy"><strong>{canChat(session,status,mode) ? 'Conversational mode enabled' : 'Evidence-only mode'}</strong><span>{canChat(session,status,mode) ? 'Analyst questions use the selected provider.' : 'Answers stay grounded in stored model evidence.'}</span></div><button className="button secondary" disabled={refreshing || mode !== 'api'} onClick={onRefresh}>{refreshing ? 'Checking…' : 'Refresh status'}</button></div>
        {mode !== 'api' ? <p className="settings-notice">This snapshot is offline. Start the local API to use a language model.</p> : !status && <p className="settings-notice">Analyst API status unavailable. Check the local server, then refresh.</p>}
        <section className="settings-step" aria-labelledby="settings-provider-heading">
          <header className="settings-step-heading"><span className="settings-step-number" aria-hidden="true">1</span><div className="settings-step-copy"><h4 id="settings-provider-heading">Provider</h4><p>Choose how the Analyst answers questions.</p></div></header>
          <label className="settings-field"><span>Answer provider</span><select value={session.provider} onChange={e => patch({provider: e.target.value as AnalystProvider})}><option value="deterministic">Evidence only (no LLM)</option><option value="auto">Automatic (Groq, then Ollama)</option><option value="groq">Groq · hosted</option><option value="ollama">Ollama · local</option></select></label>
        </section>
        <section className="settings-step" aria-labelledby="settings-groq-heading">
          <header className="settings-step-heading"><span className="settings-step-number" aria-hidden="true">2</span><div className="settings-step-copy"><div className="settings-step-title"><h4 id="settings-groq-heading">Groq</h4><span className="settings-tag">Hosted</span><span className={`settings-state${status?.groq_configured ? ' is-ready' : ''}`}>{status?.groq_configured ? 'Server key configured' : 'Not configured'}</span></div><p>Hosted inference uses the server-side key from the root <code>.env</code> file. It is never entered or sent by the browser.</p></div></header>
          <div className="settings-inline"><button className="button secondary" disabled={mode !== 'api' || !status?.groq_configured} onClick={() => patch({provider: 'groq'})}>Use Groq</button><a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Get a key <Icon name="external" size={13}/></a></div>
        </section>
        <section className="settings-step" aria-labelledby="settings-ollama-heading">
          <header className="settings-step-heading"><span className="settings-step-number" aria-hidden="true">3</span><div className="settings-step-copy"><div className="settings-step-title"><h4 id="settings-ollama-heading">Local Ollama</h4><span className="settings-tag">Local</span><span className={`settings-state${status?.ollama_reachable ? ' is-ready' : ''}`}>{status?.ollama_reachable ? `${models.length} model${models.length === 1 ? '' : 's'} detected` : 'Server not reachable'}</span></div><p>Detection queries the configured Ollama server, not your laptop filesystem. No model is downloaded or started without your action.</p></div></header>
          <label className="settings-field"><span>Installed model</span><select value={session.ollamaModel || status?.ollama_model || ''} onChange={e => patch({ollamaModel: e.target.value})} disabled={!models.length}><option value="">Choose a model</option>{!models.includes(session.ollamaModel || status?.ollama_model || '') && (session.ollamaModel || status?.ollama_model) && <option value={session.ollamaModel || status?.ollama_model} disabled>{session.ollamaModel || status?.ollama_model} (not installed)</option>}{models.map(model => <option key={model} value={model}>{model}</option>)}</select></label>
          <button className="button secondary" disabled={!status?.ollama_reachable || !models.length} onClick={() => patch({provider: 'ollama', ollamaModel: models.includes(session.ollamaModel || status?.ollama_model || '') ? (session.ollamaModel || status!.ollama_model) : models[0]})}>Use installed model</button>
          <div className="settings-setup-list">
            <details className="settings-setup" open={!status?.ollama_model_installed && !models.length}>
              <summary>Install manually with command <Icon name="chevron" size={14} className="settings-setup-chevron"/></summary>
              <div className="settings-setup-body">
                <p>Run these commands in a terminal. Start the server if it is not already running, and skip the pull when the model is already installed.</p>
                <pre>ollama serve{'\n'}ollama pull qwen3:1.7b</pre>
                <div className="settings-inline"><button className="button secondary" onClick={() => void copy('ollama pull qwen3:1.7b')}>Copy pull command</button><a href="https://ollama.com/download" target="_blank" rel="noreferrer">Official Ollama installer <Icon name="external" size={13}/></a></div>
              </div>
            </details>
            <details className="settings-setup">
              <summary>Prompt for installation <Icon name="chevron" size={14} className="settings-setup-chevron"/></summary>
              <div className="settings-setup-body">
                <p>Prefer a guided setup? Copy this prompt into a coding assistant that can inspect your machine. It checks your system, recommends a compatible model and asks before installing anything.</p>
                <textarea className="settings-prompt" readOnly value={SETUP_PROMPT} aria-label="Local setup agent prompt" rows={8}/>
                <div className="settings-inline"><button className="button secondary" onClick={() => void copy(SETUP_PROMPT)}>Copy setup prompt</button></div>
                <p className="settings-setup-note">For a Docker-managed server, follow the same prompt to choose the Compose profile and confirm connectivity. The 1.7B model is a starting point, not a hardware guarantee.</p>
              </div>
            </details>
          </div>
        </section>
      </>}
      {section === 'data' && <><h3>Model and data</h3><p>Inspect the active scientific source, recorded validation and project limitations without interrupting the map workspace.</p><div className="settings-section"><h4>Connection</h4><p>{mode === 'api' ? 'Local API · no silent snapshot fallback' : 'Frozen snapshot · no live API'}</p><button className="button secondary" onClick={onSource}>Data connection details</button></div><div className="settings-section"><h4>Model evidence</h4><p>Model selection, evaluation, metrics, data lineage and caveats.</p><button className="button secondary" onClick={onModel}>Open model and data</button></div></>}
      {section === 'about' && <><h3>GeoMine Explorer</h3><p>Explainable IOCG prospectivity exploration. A relative geological evidence ranking, not a probability of discovery.</p><div className="settings-section"><h4>Project repository</h4><a className="settings-social-link" href={REPO} target="_blank" rel="noreferrer"><Icon name="github" size={18}/> <span>Rudra-G-23/geomine-iocg-prospectivity</span> <Icon name="external" size={14}/></a><p>If you found GeoMine helpful, consider starring the repository.</p></div><div className="settings-section"><h4>Connect</h4><div className="settings-social-links"><a className="settings-social-link" href={LINKEDIN} target="_blank" rel="noreferrer"><Icon name="linkedin" size={18}/> <span>LinkedIn</span> <Icon name="external" size={14}/></a><a className="settings-social-link" href={REPO} target="_blank" rel="noreferrer"><Icon name="github" size={18}/> <span>GitHub</span> <Icon name="external" size={14}/></a></div></div><div className="settings-section"><h4>Learn the workspace</h4><button className="button secondary" onClick={onGuide}>Open help & guide</button></div></>}
      <p role="status" className="settings-copy-status">{copyStatus}</p>
      </div>
    </div>
  </AccessibleDialog>;
}
