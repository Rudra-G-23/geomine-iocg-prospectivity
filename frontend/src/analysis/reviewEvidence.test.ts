import { describe, expect, it } from "vitest";
import type { Explanation, Target } from "../data/types";
import { guideLayer, GUIDE_LAYERS, nextGuideStep } from "./guideState";
import { MAX_PINNED_CANDIDATES, requireCandidateEvidence, toggleCandidatePin } from "./candidateEvidence";

const components={source:0.8,energy:0.5,pathway:1,deposition:0.1};
const target:Target={cell_id:"r-1_c2",latitude:-20,longitude:135,model_version:"phase-b3-v1",score:44.72135955,percentile:99,percentile_interpretation:"rank",components,rank:1,nearest_known_deposit_km:24,geological_reason:"Stored shortlist"};
const evidence:Explanation={cell_id:target.cell_id,latitude:target.latitude,longitude:target.longitude,model_version:target.model_version,score:target.score,percentile:target.percentile,percentile_is_informative:true,components:{...components},x_m:12500,y_m:-2500,criteria:{},winning_criteria:{source:[],energy:[],pathway:[],deposition:[]},drivers:[],favorable_evidence:[],limiting_evidence:[],zero_score_explanation:null,coverage:{},missing_criteria:[],complete_coverage:false,thin_coverage:null,ga_comparison_score:null,formula:"E2",limitations:"relative ranking"};

describe("guided reading order and bounded candidate evidence",()=>{
  it("uses four canonical components followed by the stored score",()=>{
    expect(GUIDE_LAYERS).toEqual(["source","energy","pathway","deposition","score"]);
    expect([0,1,2,3,4].map(guideLayer)).toEqual(GUIDE_LAYERS);
    expect([0,1,2,3,4].map(nextGuideStep)).toEqual([1,2,3,4,null]);
    expect(()=>guideLayer(-1)).toThrow();
    expect(()=>guideLayer(5)).toThrow();
  });
  it("pins uniquely in selection order, caps at four and permits removal",()=>{
    let ids:string[]=[];
    for(const id of ["a","b","c","d","e"])ids=toggleCandidatePin(ids,id);
    expect(ids).toEqual(["a","b","c","d"]);
    expect(ids.length).toBe(MAX_PINNED_CANDIDATES);
    expect(toggleCandidatePin(ids,"b")).toEqual(["a","c","d"]);
    expect(toggleCandidatePin(["a","c","d"],"e")).toEqual(["a","c","d","e"]);
  });
  it("accepts matching canonical details and rejects mismatched cell/model, coordinate, score or component",()=>{
    expect(requireCandidateEvidence(target,evidence,target.model_version)).toBe(evidence);
    expect(()=>requireCandidateEvidence(target,{...evidence,cell_id:"other"},target.model_version)).toThrow();
    expect(()=>requireCandidateEvidence(target,{...evidence,model_version:"other"},target.model_version)).toThrow();
    expect(()=>requireCandidateEvidence(target,{...evidence,latitude:-21},target.model_version)).toThrow();
    expect(()=>requireCandidateEvidence(target,{...evidence,score:0},target.model_version)).toThrow();
    expect(()=>requireCandidateEvidence(target,{...evidence,components:{...components,source:null}},target.model_version)).toThrow();
    expect(()=>requireCandidateEvidence(target,{...evidence,components:{...components,source:NaN}},target.model_version)).toThrow();
    expect(()=>requireCandidateEvidence(target,{...evidence,components:{...components,source:0.9}},target.model_version)).toThrow();
  });
  it("does not substitute zero for a missing component",()=>{
    const missing={...components,source:null};
    expect(requireCandidateEvidence({...target,components:missing},{...evidence,components:missing},target.model_version).components.source).toBe(null);
    expect(()=>requireCandidateEvidence({...target,components:missing},{...evidence,components:{...missing,source:0}},target.model_version)).toThrow();
  });
});
