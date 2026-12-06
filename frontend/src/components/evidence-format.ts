import { COMPONENTS } from "../data/types";
import type { Explanation } from "../data/types";
import { COMPONENT_INFO } from "../data/glossary";

/** Preserve measured zero when a positive value is smaller than display precision. */
export function formatEvidenceValue(
  value: number | null | undefined,
  decimals = 3,
): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "Missing";
  const unit = 10 ** -decimals;
  return value > 0 && value < unit
    ? `<${unit.toFixed(decimals)}`
    : value.toFixed(decimals);
}

export function smallPositiveComponents(data: Explanation) {
  return COMPONENTS.filter((component) => {
    const value = data.components[component];
    return (
      typeof value === "number" &&
      Number.isFinite(value) &&
      value > 0 &&
      value < 0.001
    );
  });
}

export function componentConclusion(data: Explanation) {
  const missing = COMPONENTS.filter((component) => {
    const value = data.components[component];
    return typeof value !== "number" || !Number.isFinite(value);
  });
  const names = (components: typeof missing) =>
    components
      .map((component) => COMPONENT_INFO[component].label)
      .join(" and ");
  if (missing.length)
    return `${names(missing)} ${missing.length === 1 ? "is" : "are"} unavailable. The combined result needs all four components; check the missing inputs before interpreting it.`;
  const zeros = COMPONENTS.filter(
    (component) => data.components[component] === 0,
  );
  if (zeros.length)
    return `${names(zeros)} ${zeros.length === 1 ? "has" : "have"} a zero response, which makes the E2 score zero.`;
  const minimum = Math.min(
    ...COMPONENTS.map((component) => data.components[component]!),
  );
  const weakest = COMPONENTS.filter(
    (component) => data.components[component] === minimum,
  );
  return `${names(weakest)} ${weakest.length === 1 ? "is the lowest component" : "share the lowest response"} at ${formatEvidenceValue(minimum)}, limiting the combined score.`;
}
