import type { AnalystStatus, LiveAskResponse } from './liveClient';
import { useState } from 'react';
import { Icon } from '../components/Icon';
import { formatEvidenceValue } from '../components/evidence-format';
import { COMPONENTS } from '../data/types';
import { COMPONENT_INFO } from '../data/glossary';

const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const rows = (value: unknown) => Array.isArray(value) ? value.map(object) : [];
const number = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) ? value : null;
const string = (value: unknown, fallback = 'Not available') => typeof value === 'string' ? value : fallback;
const display = (value: unknown, decimals = 1) => formatEvidenceValue(number(value), decimals);
const strings = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
const answerPoints = (answer: string) => answer
  .split(/\n+/)
  .map(item => item.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim())
  .filter(Boolean);

function Bars({ data }: {data: Record<string, unknown>}) {
  return <div className="evidence-components is-compact" aria-label="Component responses on a zero to one scale">
    <div className="evidence-chart-heading"><strong>Mineral-system components</strong><span>0–1 scale</span></div>
    {COMPONENTS.map(key => {
      const value = number(data[key]);
      const valid = value !== null && value >= 0 && value <= 1;
      return <div className={`evidence-component ${value === 0 ? 'is-zero' : ''}`} key={key}><div className="evidence-component-label"><span>{COMPONENT_INFO[key].label}</span><strong>{valid ? display(value,3) : 'Unavailable'}</strong></div><div className="evidence-track" aria-hidden="true">{valid && <span style={{width: `${value * 100}%`}}/>}</div></div>;
    })}
  </div>;
}
function CellVisual({ data }: {data: Record<string, unknown>}) {
  const components = object(data.components);
  const [formula, setFormula] = useState(false);
  return <div className="live-visual">
    <div className="live-score"><div><span>E2 prospectivity score</span><strong>{display(data.score)} <small>/ 100</small></strong></div><div><span>Cell</span><code>{string(data.cell_id)}</code></div></div>
    <Bars data={components}/>
    {strings(data.limiting_evidence).length > 0 && <div className="live-limit"><Icon name="info" size={16}/><div><strong>Limiting evidence</strong>{strings(data.limiting_evidence).map(text => <p key={text}>{text}</p>)}</div></div>}
    <button type="button" className="analyst-inline-action" onClick={() => setFormula(!formula)} aria-expanded={formula}>{formula ? 'Hide calculation' : 'How is the score calculated?'} <Icon name="chevron" size={14}/></button>
    {formula && <div className="live-formula"><div className="score-terms">{COMPONENTS.map(key => <div className={`score-term ${components[key] === 0 ? 'is-zero' : ''}`} key={key}><span>{COMPONENT_INFO[key].label}</span><strong>{display(components[key],3)}</strong></div>)}</div><p>100 × (Source × Energy × Pathway × Deposition)<sup>¼</sup></p><p>{string(data.zero_score_explanation, 'The stored score combines the four component maxima. Missing inputs are not measured zero.')}</p></div>}
    {typeof data.percentile === 'number' && <p className="evidence-caption">Percentile: {display(data.percentile,2)}. {data.percentile_is_informative === false ? 'Tied rank; not evidence of moderate prospectivity.' : 'Relative rank, not a discovery probability.'}</p>}
  </div>;
}
function ToolVisual({ result, onFocus }: {result: LiveAskResponse; onFocus?: (cell: LiveAskResponse['focus_cells'][number]) => void}) {
  const call = result.tool_calls[0];
  if (!call) return null;
  const data = call.result;
  if (['explain','contributor','coverage','ga'].includes(call.name) && typeof data.cell_id === 'string') return <><CellVisual data={data}/>{call.name === 'contributor' && <div className="live-secondary-stat"><strong>Winning criteria by component</strong>{COMPONENTS.map(key => <span key={key}>{COMPONENT_INFO[key].label}: {strings(object(data.winning_criteria)[key]).join(', ') || 'Unavailable'}</span>)}<small>Criterion maxima, not additive contributions.</small></div>}{call.name === 'ga' && <div className="live-secondary-stat"><strong>GA reference</strong><span>{display(data.ga_comparison_score,3)} · {string(data.ga_scale, 'Native reference scale; not comparable directly with E2')}</span></div>}{call.name === 'coverage' && <div className="live-secondary-stat"><strong>Coverage</strong><span>{data.complete_coverage === true ? 'All criteria available' : 'Incomplete or unknown criteria'} · {data.thin_coverage === null || data.thin_coverage === undefined ? 'Thin coverage not assessed' : data.thin_coverage === true ? 'Thin coverage flag' : 'No thin coverage flag'}</span></div>}</>;
  if (call.name === 'targets') return <div className="live-visual"><div className="evidence-chart-heading"><strong>Candidate shortlist</strong><span>{display(data.returned_count,0)} returned</span></div><div className="live-table-wrap"><table className="live-table"><thead><tr><th>Cell</th><th>Score / 100</th><th>Distance (km)</th></tr></thead><tbody>{rows(data.targets).map((row,index) => {
    const cell = result.focus_cells.find(item => item.cell_id === row.cell_id);
    return <tr key={index}><td>{cell && onFocus ? <button type="button" className="analyst-inline-action" onClick={() => onFocus(cell)}>{display(row.rank,0)} · {string(row.cell_id)}</button> : `${display(row.rank,0)} · ${string(row.cell_id)}`}</td><td>{display(row.score)}</td><td>{display(row.nearest_known_deposit_km)}</td></tr>;
  })}</tbody></table></div><p className="evidence-caption">Exclusion ≥ {display(data.min_km_from_known)} km · spacing ≥ {display(data.spacing_km)} km. Distances refer to coordinate-valid workbook records.</p></div>;
  if (call.name === 'validation') return <div className="live-visual"><div className="evidence-chart-heading"><strong>Spatial validation</strong><span>Capture at 10% of area</span></div>{rows(data.folds).map((fold,index) => { const value=number(fold.capture_10_percent); return <div className="live-fold" key={index}><div><strong>{string(fold.fold)}</strong><span>{display(value)}% captured</span></div><div className="evidence-track">{value !== null && value >= 0 && value <= 100 && <span style={{width:`${value}%`}}/>}</div><small>AUC {display(fold.auc,3)} · {display(fold.positives,0)} positive cells</small></div>; })}<p className="evidence-caption">Spatial holdout evaluation, not calibrated probability.</p></div>;
  if (call.name === 'regions') return <div className="live-visual"><div className="evidence-chart-heading"><strong>Regional comparison</strong><span>Fixed analytical boxes</span></div>{rows(data.regions).map((region,index) => <div className="live-region" key={index}><h4>{string(region.name)}</h4><div className="live-region-stats"><span>Mean score <strong>{display(region.mean_score,2)}</strong></span><span>Nonzero <strong>{display(region.nonzero_percent)}%</strong></span><span>Cells <strong>{display(region.cells,0)}</strong></span></div><Bars data={object(region.mean_components)}/></div>)}<p className="evidence-caption">{string(data.definition, 'Fixed analytical boxes; not official boundaries.')}</p></div>;
  return null;
}

/** Render verified structured values; prose never drives chart numbers or map locations. */
export function LiveAnalystEvidence({ result, onFocus, status }: {
  result: LiveAskResponse;
  onFocus?: (cell: LiveAskResponse['focus_cells'][number]) => void;
  status?: AnalystStatus | null;
}) {
  if (!result.grounding.passed) return <section className="analyst-live-evidence" aria-label="Unverified response"><strong>Answer not verified</strong><p>Inspect the cell or retry. Unverified values and map actions are hidden.</p></section>;
  const label = result.provider === 'deterministic' ? 'Verified API · no language model' : `${result.provider === 'groq' ? 'Groq' : 'Ollama'} · ${result.model ?? 'configured model'}`;
  const visual = result.status !== 'unavailable' && result.status !== 'needs_context' && ['explain','contributor','coverage','ga','targets','validation','regions'].includes(result.tool_calls[0]?.name ?? '');
  const title = result.status === 'ok' ? 'Evidence summary' : result.status === 'needs_context' ? 'More context needed' : result.status === 'unsupported' ? 'Outside available evidence' : 'Answer unavailable';
  const points = answerPoints(result.answer);
  return <section aria-label="Live Analyst response" className="analyst-live-evidence">
    <div className="live-answer-byline"><Icon name="check" size={15}/><span>{label}</span></div><h3>{title}</h3>
    {result.status !== 'unavailable' && result.status !== 'needs_context' && <ToolVisual result={result} onFocus={onFocus}/>}
    {result.limitation && result.provider !== 'deterministic' && <p className="live-limit">{result.limitation}</p>}
    {result.provider === 'deterministic' && result.attempts.length > 0 && <p className="live-limit">The selected language model did not complete this request. The verified API supplied the answer instead.</p>}
    {visual && result.status === 'ok' ? <details className="analyst-evidence analyst-grounded-answer"><summary><Icon name="book" size={15}/><span>Read full grounded answer</span><Icon name="chevron" size={15} className="analyst-grounded-chevron"/></summary><div className="analyst-evidence-content live-answer-text"><ul className="analyst-answer-points">{points.map((text,index) => <li key={index}>{text}</li>)}</ul></div></details> : <div className="live-answer-text">{points.map((text,index) => <p key={index}>{text}</p>)}</div>}
    {result.focus_cells.length > 0 && onFocus && result.intent !== 'targets' && result.status !== 'unavailable' && <div className="live-map-actions">{result.focus_cells.map((cell,index) => <button type="button" className="analyst-action is-primary" key={cell.cell_id ?? index} onClick={() => onFocus(cell)}><Icon name="pin" size={15}/> Show {cell.cell_id ?? 'cell'} on map</button>)}</div>}
    <details className="analyst-evidence"><summary>Evidence & source details <span>{result.tool_calls.length} records</span></summary><div className="analyst-evidence-content"><p>Grounding check passed · {result.grounding.numbers_checked} numeric expressions checked.</p>{result.limitation && <p>{result.limitation}</p>}{result.tool_calls.map(call => <details className="analyst-technical" key={call.id}><summary>{call.name} · technical record</summary><pre>{JSON.stringify(call.result,null,2)}</pre></details>)}</div></details>
    <details className="analyst-evidence analyst-model-details"><summary>Model/API details <span>{result.provider}</span></summary><div className="analyst-evidence-content"><dl className="analyst-message-context"><div><dt>Response provider</dt><dd>{result.provider}</dd></div><div><dt>Response model</dt><dd>{result.model ?? 'No language model used'}</dd></div><div><dt>Configured provider</dt><dd>{status?.configured_provider ?? 'Not reported'}</dd></div><div><dt>Live API backend</dt><dd>{status?.live_backend === false ? 'Unavailable' : 'Connected'}</dd></div><div><dt>Groq</dt><dd>{status ? `${status.groq_configured ? 'Configured' : 'Not configured'} · ${status.groq_model}` : 'Not reported'}</dd></div><div><dt>Ollama</dt><dd>{status ? `${status.ollama_reachable ? 'Reachable' : 'Not reachable'} · ${status.ollama_model}${status.ollama_model_installed ? ' · installed' : ''}` : 'Not reported'}</dd></div></dl>{result.attempts.length > 0 && <><h4>Provider attempts</h4><ul>{result.attempts.map((attempt, index) => <li key={`${attempt.provider}-${attempt.stage}-${index}`}>{attempt.provider} · {attempt.stage} · {attempt.status}</li>)}</ul></>}</div></details>
  </section>;
}
