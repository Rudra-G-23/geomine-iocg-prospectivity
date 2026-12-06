import type { Explanation, Layer, Metadata } from "../data/types";
import { COMPONENT_INFO } from "../data/glossary";
import { componentInputData } from "../components/evidence-data";
import { componentConclusion, formatEvidenceValue } from "../components/evidence-format";
import { ComponentBars } from "../components/EvidenceVisuals";
import { Icon } from "../components/Icon";
import { GUIDE_LAYERS, guideLayer } from "./guideState";
import { normalizedValue } from "./mapEvidence";

const STEP_LABELS = ["Source", "Energy", "Pathway", "Deposition", "Together"] as const;
const STEP_DESCRIPTION = [
  "Source proxies indicate whether the mapped geological setting is consistent with a source of mineralising materials and fluids.",
  "Energy proxies describe geological conditions that could drive mineralisation processes.",
  "Pathway proxies indicate possible geological settings for fluid movement. They do not trace observed routes or flow direction.",
  "Deposition proxies indicate conditions consistent with mineral accumulation. They do not measure grade or tonnage.",
];
interface Props {
  data: Explanation | null; meta: Metadata | null; loading: boolean; error: string;
  step: number | null; loadedLayer: Layer; mapBusy: boolean; mapError: string;
  playing: boolean; reducedMotion: boolean;
  onStart: () => void; onStep: (step: number) => void; onPlay: () => void;
  onLocate: () => void; onRetry: () => void; onClose: () => void; onKeep: () => void;
}
export function MineralGuide(props: Props) {
  const {data,meta,step,loadedLayer,mapBusy,mapError,playing,reducedMotion}=props;
  const activeLayer = step === null ? null : guideLayer(step);
  const component = activeLayer && activeLayer !== "score" && data && meta ? componentInputData(data,meta,activeLayer) : null;
  const complete = data && GUIDE_LAYERS.slice(0,4).every(key => key !== "score" && normalizedValue(data.components[key],key) !== null);
  const supported = !!data && !!meta && data.model_version === "phase-b3-v1" && meta.selected_model.version === data.model_version;
  const mapReady = !mapBusy && !mapError && loadedLayer === activeLayer;
  return <div className="mineral-guide inspector-body" aria-label="Mineral-system walkthrough">
    <header className="guide-panel-heading"><div><span className="section-kicker">Explain</span><h2>How this score is built</h2></div><button type="button" className="icon-button" aria-label="Close guided explanation" onClick={props.onClose}><Icon name="close"/></button></header>
    {props.loading ? <div className="loading-line" role="status"><span className="spinner"/>Reading selected cell…</div> : props.error ? <div className="notice warning" role="alert"><strong>Cell unavailable</strong><p>{props.error}</p></div> : null}
    {!supported || step === null ? <div className="guide-start">
      <div className="guide-overview"><Icon name="layers" size={27}/><h3>Follow the four components</h3><p>Explore one cell through Source, Energy, Pathway and Deposition, then see how the E2 score combines them.</p></div>
      <div className="guide-flow-preview" aria-label="Source, Energy, Pathway, Deposition, Together">{STEP_LABELS.map((label,i)=><span key={label}><b>{i+1}</b>{label}</span>)}</div>
      {supported && !props.loading && !props.error ? <><div className="guide-context"><span>Selected cell</span><strong>{data.cell_id}</strong><span>Stored score: {formatEvidenceValue(data.score,1)} / 100</span></div><button className="button primary full" onClick={props.onStart}>Start explanation <Icon name="chevron" size={16}/></button></> : <><p>Choose a modelled cell on the map or find a supported location. {data && !supported ? "This guide requires the recorded E2 model." : ""}</p><button className="button secondary full" onClick={props.onLocate}><Icon name="search" size={16}/> Find a location</button></>}
      <p className="guide-caption">Uses existing stored model evidence. No API key or language model is needed.</p>
    </div> : <>
      <div className="guide-context"><span>Selected cell</span><strong>{data.cell_id}</strong><span>Step {step+1} of 5</span></div>
      <div className="guide-step-list" role="group" aria-label="Explanation stages">{STEP_LABELS.map((label,i)=><button key={label} type="button" aria-label={`Step ${i+1}: ${label}`} aria-current={step===i ? "step" : undefined} disabled={mapBusy} className={step===i ? "current" : i<step ? "completed" : ""} onClick={()=>props.onStep(i)}><b>{i+1}</b><span>{label}</span></button>)}</div>
      <p className="guide-caption">Conceptual reading order, not an observed geological timeline or fluid path.</p>
      <div className="guide-map-status" role={mapError ? "alert" : "status"}>{mapError ? <><Icon name="warning" size={16}/><span>Map layer unavailable: {mapError}</span><button className="text-button" onClick={props.onRetry}>Retry</button></> : mapReady ? <><Icon name="check" size={15}/><span>Map: {STEP_LABELS[step]}{step===4 ? " (prospectivity)" : ""}</span></> : <><span className="spinner"/><span>Loading {STEP_LABELS[step]} map…</span></>}</div>
      {component && activeLayer && activeLayer!=="score" ? <section className="guide-evidence" key={activeLayer}>
        <div className="guide-evidence-label"><Icon name={activeLayer} size={22}/><span>{COMPONENT_INFO[activeLayer].label} response</span></div>
        <div className="guide-metric"><strong>{formatEvidenceValue(component.storedComponent)}</strong><span>/ 1</span></div>
        <div className="guide-track" aria-hidden="true">{component.storedComponent!==null && normalizedValue(component.storedComponent,activeLayer)!==null && <i style={{width:`${component.storedComponent*100}%`}}/>}</div>
        <p>{STEP_DESCRIPTION[step]}</p>
        <h3>Supporting proxy criteria</h3>
        <p className="guide-caption">Stored normalized input responses · 0–1000</p>
        {component.criteria.map(criterion=><div key={criterion.key} className="guide-criterion"><div><strong>{criterion.key}</strong><span>{criterion.label}</span>{criterion.parent && <small>{criterion.parent}</small>}</div><div><b>{criterion.available ? formatEvidenceValue(criterion.value,2) : "Missing"}</b>{criterion.winner && <small>Maximum</small>}</div></div>)}
        {!component.criteria.length && <p className="guide-caption">Criterion definitions are unavailable for this record.</p>}
        {component.reconciled ? <p className="guide-note">The component uses the maximum available input response divided by 1000.</p> : <p className="guide-note" role="status">The available criteria do not reconcile with the stored component. The stored response is shown without reconstructing it.</p>}
      </section> : <section className="guide-evidence" key="score"><div className="guide-evidence-label"><Icon name="layers" size={22}/><span>Combined E2 score</span></div><div className="guide-metric"><strong>{complete ? formatEvidenceValue(data.score,1) : "Incomplete"}</strong>{complete && <span>/ 100</span>}</div>
        <p>{componentConclusion(data)}</p><ComponentBars data={data} meta={meta} compact/>
        <div className="guide-formula"><strong>Geometric mean</strong><p>100 × (Source × Energy × Pathway × Deposition)<sup>¼</sup></p>{!complete && <p>All four responses are required for interpretation. Missing values are not zero.</p>}</div>
        <p className="guide-caption">Relative evidence, not a probability of discovery. A zero response is not proof that minerals are absent.</p></section>}
      <div className="guide-controls"><button type="button" className="button secondary" disabled={step===0||mapBusy} onClick={()=>props.onStep(step-1)}>Back</button><button type="button" className="button secondary" disabled={reducedMotion || (step===4&&!playing) || (!playing&&!mapReady)} onClick={props.onPlay}>{playing ? "Pause" : "Play"}</button>{step<4 ? <button type="button" className="button primary" disabled={!mapReady} onClick={()=>props.onStep(step+1)}>Next <Icon name="chevron" size={15}/></button> : <button type="button" className="button primary" disabled={!mapReady} onClick={props.onKeep}>Keep layer</button>}</div>
      {reducedMotion && <p className="guide-caption">Reduced motion: manual steps are available.</p>}
      <button type="button" className="text-button guide-return" onClick={props.onClose}>Return to previous map</button>
    </>}
  </div>;
}
