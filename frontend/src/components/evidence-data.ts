import { COMPONENTS } from "../data/types";
import type { Component, Explanation, Metadata } from "../data/types";

export const finiteEvidence = (
  value: number | null | undefined,
): value is number => typeof value === "number" && Number.isFinite(value);

/** Criterion eligibility follows all three canonical signals, including valid zero. */
export function isCriterionAvailable(data: Explanation, key: string): boolean {
  return (
    data.coverage[key] === true &&
    !data.missing_criteria.includes(key) &&
    finiteEvidence(data.criteria[key])
  );
}

export function criterionAvailability(
  data: Explanation,
  meta?: Metadata | null,
) {
  const configured = meta
    ? COMPONENTS.flatMap(
        (component) => meta.component_definitions[component] ?? [],
      )
    : [];
  const keys = [
    ...new Set(
      meta
        ? configured
        : [...Object.keys(data.criteria), ...Object.keys(data.coverage)],
    ),
  ];
  const available = keys.filter((key) => isCriterionAvailable(data, key));
  const unavailable = keys.filter((key) => !isCriterionAvailable(data, key));
  return {
    keys,
    available,
    unavailable,
    count: available.length,
    total: keys.length,
  };
}

/** Read a component's inputs without replacing the canonical stored response. */
export function componentInputData(
  data: Explanation,
  meta: Metadata,
  component: Component,
) {
  const names = [...new Set(meta.component_definitions[component] ?? [])];
  const eligible = names.filter((name) => isCriterionAvailable(data, name));
  const maximum = eligible.length
    ? Math.max(...eligible.map((name) => data.criteria[name]!))
    : null;
  const canonicalWinners = [...new Set(data.winning_criteria[component] ?? [])];
  const winners = canonicalWinners.filter(
    (name) => eligible.includes(name) && data.criteria[name] === maximum,
  );
  const actualMaxima = eligible.filter(
    (name) => data.criteria[name] === maximum,
  );
  const storedComponent = finiteEvidence(data.components[component])
    ? data.components[component]
    : null;
  const reconciled =
    maximum === null
      ? storedComponent === null && canonicalWinners.length === 0
      : storedComponent !== null &&
        Math.abs(storedComponent - maximum / 1000) <= 1e-12 &&
        canonicalWinners.length === actualMaxima.length &&
        actualMaxima.every((name) => winners.includes(name));
  const criteria = names.map((key) => {
    const feature = meta.feature_definitions.find(
      (item) => item.column === key,
    );
    return {
      key,
      label: meta.criterion_descriptions?.[key] ?? key,
      layer: feature?.layer,
      parent: feature?.parent,
      value: finiteEvidence(data.criteria[key]) ? data.criteria[key] : null,
      available: eligible.includes(key),
      winner: winners.includes(key),
    };
  });
  return { component, criteria, winners, maximum, storedComponent, reconciled };
}

/** Detail selectors do not change the map: active component, then first tied minimum. */
export function initialInputComponent(
  data: Explanation,
  layer: "score" | Component,
): Component {
  if (layer !== "score") return layer;
  const missing = COMPONENTS.find(
    (component) => !finiteEvidence(data.components[component]),
  );
  if (missing) return missing;
  const available = COMPONENTS.filter((component) =>
    finiteEvidence(data.components[component]),
  );
  if (!available.length) return COMPONENTS[0];
  const minimum = Math.min(
    ...available.map((component) => data.components[component]!),
  );
  return available.find((component) => data.components[component] === minimum)!;
}
