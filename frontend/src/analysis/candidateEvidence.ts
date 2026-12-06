import { COMPONENTS } from "../data/types";
import type { Explanation, Target } from "../data/types";
import { normalizedValue } from "./mapEvidence";
export const MAX_PINNED_CANDIDATES = 4;
export function toggleCandidatePin(ids: readonly string[], id: string): string[] {
  if (ids.includes(id)) return ids.filter(value=>value!==id);
  return ids.length < MAX_PINNED_CANDIDATES ? [...ids,id] : [...ids];
}
/** Verify that a detailed explanation and the ranked row come from the same cell/model. */
export function requireCandidateEvidence(target: Target, evidence: Explanation, modelVersion: string): Explanation {
  if (target.cell_id !== evidence.cell_id || target.model_version !== modelVersion || evidence.model_version !== modelVersion ||
    !Number.isFinite(target.latitude) || !Number.isFinite(target.longitude) || !Number.isFinite(evidence.latitude) || !Number.isFinite(evidence.longitude) ||
    Math.abs(target.latitude-evidence.latitude)>1e-7 || Math.abs(target.longitude-evidence.longitude)>1e-7 ||
    normalizedValue(target.score,"score")===null || normalizedValue(evidence.score,"score")===null || (target.score===0)!==(evidence.score===0) || Math.abs(target.score-evidence.score)>1e-9 ||
    COMPONENTS.some(key=>{
      const a=target.components[key],b=evidence.components[key];
      if (a===null || b===null) return a!==b;
      return normalizedValue(a,key)===null || normalizedValue(b,key)===null || (a===0)!==(b===0) || Math.abs(a-b)>1e-12;
    })) throw new Error("Candidate and cell evidence disagree. Refresh the current shortlist before reviewing details.");
  return evidence;
}
