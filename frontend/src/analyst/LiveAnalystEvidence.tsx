import type { LiveAskResponse } from './liveClient';

/** Optional small renderer to embed in the current transcript, not a new Analyst layout. */
export function LiveAnalystEvidence({ result, onFocus }: {
  result: LiveAskResponse;
  onFocus?: (cell: LiveAskResponse['focus_cells'][number]) => void;
}) {
  const verified = result.grounding.passed;
  const label = result.provider === 'deterministic' ? 'Verified API response · no LLM' : `${result.provider} · ${result.model ?? 'configured model'}`;
  return <section aria-label="Live Analyst response" className="analyst-live-evidence">
    <p><strong>{label}</strong> · {verified ? 'Grounding check passed' : 'Grounding check failed'}</p>
    {result.answer.split('\n\n').map((text, index) => <p key={index}>{text}</p>)}
    {result.limitation && <p role="status">{result.limitation}</p>}
    {verified && result.focus_cells.length > 0 && onFocus && <div>{result.focus_cells.map((cell, index) =>
      <button type="button" key={cell.cell_id ?? index} onClick={() => onFocus(cell)}>Show {cell.cell_id ?? 'cell'} on map</button>)}</div>}
    <details><summary>Tool evidence</summary>
      {result.tool_calls.map(call => <details key={call.id}><summary>{call.name}</summary><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(call.result,null,2)}</pre></details>)}
      <p>Checked numeric expressions: {result.grounding.numbers_checked}</p>
    </details>
  </section>;
}
