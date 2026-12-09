import { useEffect, useState } from "react";
import { COMPONENTS } from "../data/types";
import type { DataAdapter, Explanation, Metadata, Target } from "../data/types";
import { COMPONENT_INFO } from "../data/glossary";
import { AccessibleDialog } from "../components/AccessibleDialog";
import { Icon } from "../components/Icon";
import { criterionAvailability, componentInputData } from "../components/evidence-data";
import { formatEvidenceValue } from "../components/evidence-format";
import { classifyComponents, normalizedValue } from "./mapEvidence";
import { MAX_PINNED_CANDIDATES, requireCandidateEvidence } from "./candidateEvidence";

export function CandidateTray({ rows, onRemove, onClear, onReview }: { rows: Target[]; onRemove: (id: string)=>void; onClear: ()=>void; onReview: ()=>void }) {
  if (!rows.length) return null;
  return <section className="candidate-tray" aria-label="Pinned candidates"><div className="candidate-tray-heading"><strong>Compare candidates</strong><span>{rows.length} / {MAX_PINNED_CANDIDATES} pinned</span></div><div className="candidate-pills">{rows.map(target=><span key={target.cell_id}><span>#{target.rank} · {target.cell_id}</span><button type="button" aria-label={`Remove ${target.cell_id} from comparison`} onClick={()=>onRemove(target.cell_id)}><Icon name="close" size={13}/></button></span>)}</div><div className="candidate-tray-actions"><button className="button secondary" type="button" onClick={onReview} disabled={rows.length<2}>Review {rows.length} candidates</button><button className="text-button" onClick={onClear}>Clear</button></div>{rows.length===1 && <p>Pin one more candidate to compare their evidence.</p>}</section>;
}
type ReadResult = { state:"loading" } | { state:"ready"; evidence:Explanation } | { state:"error"; message:string };
const weakestLabel=(target:Target)=>{const result=classifyComponents(target.components); return result.category==="missing" ? "Incomplete" : result.weakest.map(key=>COMPONENT_INFO[key].label).join(" / ")+(result.category==="tie"?" (tie)":"");};
function ValueCell({value,scale=1}:{value:number|null;scale?:number}) {
  const valid=normalizedValue(value,scale===100?"score":"source");
  return <><strong>{valid===null?"Missing":formatEvidenceValue(value,scale===100?1:3)}</strong><div className="candidate-compare-track" aria-hidden="true">{valid!==null&&<i style={{width:`${valid*100}%`}}/>}</div></>;
}
interface Props { open:boolean; rows:Target[]; meta:Metadata|null; adapter:DataAdapter; onClose:()=>void; onLocate:(target:Target)=>void; onShowMap:(rows:Target[])=>void; }
export function CandidateComparison({open,rows,meta,adapter,onClose,onLocate,onShowMap}:Props) {
  const [results,setResults]=useState<Record<string,ReadResult>>({});
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    if(!open||!meta) return;
    const controller=new AbortController();
    const initial:Record<string,ReadResult>={}; for(const row of rows) initial[row.cell_id]={state:"loading"}; setResults(initial);
    void (async()=>{
      for(const row of rows) {
        try {
          const data=await adapter.explain(row.latitude,row.longitude,controller.signal);
          if(controller.signal.aborted)return;
          const evidence=requireCandidateEvidence(row,data,meta.selected_model.version);
          setResults(previous=>({...previous,[row.cell_id]:{state:"ready",evidence}}));
        } catch(error) {
          if(controller.signal.aborted)return;
          setResults(previous=>({...previous,[row.cell_id]:{state:"error",message:error instanceof Error?error.message:String(error)}}));
        }
      }
    })();
    return ()=>controller.abort();
  },[open,rows,meta,adapter,retry]);
  const evidenceFor=(id:string)=>{const result=results[id]; return result?.state==="ready"?result.evidence:null;};
  return <AccessibleDialog open={open&&rows.length>=2} onClose={onClose} labelledBy="candidate-review-title" className="candidate-comparison-dialog">
    <header className="comparison-dialog-heading"><div><span className="section-kicker">Candidates</span><h2 id="candidate-review-title">Compare {rows.length} candidates</h2><p>Compare stored values on the same scales. Original shortlist ranks are preserved.</p></div><button className="icon-button" aria-label="Close candidate comparison" onClick={onClose}><Icon name="close"/></button></header>
    <div className="candidate-review-body">
      <div className="candidate-comparison-scroll" tabIndex={0} role="region" aria-label="Candidate comparison table, scroll horizontally if needed"><table className="candidate-comparison-table"><thead><tr><th scope="col">Evidence</th>{rows.map(row=><th scope="col" key={row.cell_id}><span>Rank {row.rank}</span><strong>{row.cell_id}</strong><button type="button" className="text-button" onClick={()=>onLocate(row)}>Inspect <Icon name="chevron" size={12}/></button></th>)}</tr></thead><tbody>
        <tr className="candidate-score-row"><th scope="row">E2 score <small>0–100</small></th>{rows.map(row=><td key={row.cell_id}><ValueCell value={row.score} scale={100}/></td>)}</tr>
        {COMPONENTS.map(key=><tr key={key}><th scope="row">{COMPONENT_INFO[key].label} <small>0–1</small></th>{rows.map(row=><td key={row.cell_id}><ValueCell value={row.components[key]}/></td>)}</tr>)}
        <tr><th scope="row">Lowest response</th>{rows.map(row=><td key={row.cell_id}>{weakestLabel(row)}</td>)}</tr>
        <tr><th scope="row">Distance to recorded deposit <small>km</small></th>{rows.map(row=><td key={row.cell_id}>{Number.isFinite(row.nearest_known_deposit_km)&&row.nearest_known_deposit_km>=0?row.nearest_known_deposit_km.toFixed(1):"Unavailable"}</td>)}</tr>
        <tr><th scope="row">Available criteria</th>{rows.map(row=>{const evidence=evidenceFor(row.cell_id);const available=evidence?criterionAvailability(evidence,meta):null;return <td key={row.cell_id}>{available?`${available.count} / ${available.total}`:results[row.cell_id]?.state==="error"?"Unavailable":"Checking…"}</td>;})}</tr>
        <tr><th scope="row">Thin coverage</th>{rows.map(row=>{const evidence=evidenceFor(row.cell_id);return <td key={row.cell_id}>{evidence?evidence.thin_coverage===null?"Not assessed":evidence.thin_coverage?"Flagged":"Not flagged":results[row.cell_id]?.state==="error"?"Unavailable":"Checking…"}</td>;})}</tr>
      </tbody></table></div>
      <div className="candidate-review-notes"><p>Distance uses all coordinate-valid workbook deposit records, not only visible IOCG markers. Higher scores are relative evidence, not confirmed deposits or discovery probabilities.</p><p>Input availability is not a confidence percentage or a measurement of within-cell coverage.</p></div>
      <details className="candidate-input-details"><summary>Detailed proxy inputs and availability</summary>{rows.map(row=>{const evidence=evidenceFor(row.cell_id), result=results[row.cell_id]; return <section key={row.cell_id}><h3>#{row.rank} · {row.cell_id}</h3>{evidence&&meta?<dl>{COMPONENTS.flatMap(key=>componentInputData(evidence,meta,key).criteria.map(criterion=><div key={`${key}-${criterion.key}`}><dt>{criterion.key} · {criterion.label}</dt><dd>{criterion.available?formatEvidenceValue(criterion.value,2):"Missing"}</dd></div>))}</dl>:<p role="status">{result?.state==="error"?result.message:"Reading cell evidence…"}</p>}</section>;})}<p className="guide-caption">Proxy inputs are normalized responses on 0–1000, not measurements in original physical units.</p></details>
      {rows.some(row=>results[row.cell_id]?.state==="error")&&<div className="candidate-detail-error" role="alert">Some details could not be verified. The original candidate values remain available. <button className="text-button" onClick={()=>setRetry(value=>value+1)}>Retry details</button></div>}
    </div>
    <footer className="comparison-dialog-footer"><button className="button secondary" onClick={onClose}>Close</button><button className="button primary" onClick={()=>onShowMap(rows)}><Icon name="map" size={16}/> Show pinned on map</button></footer>
  </AccessibleDialog>;
}
