import type { Component } from "./types";

/** One concise vocabulary shared by the inspector, help and prepared analyst. */
export const COMPONENT_INFO: Record<
  Component,
  {
    label: string;
    question: string;
    description: string;
    criteriaLabel: string;
  }
> = {
  source: {
    label: "Source",
    question: "Could the mineral system have a source?",
    description:
      "Geological proxies consistent with a source of the mineral system.",
    criteriaLabel: "max(S6, S2) / 1000",
  },
  energy: {
    label: "Energy",
    question: "What could drive mineralisation?",
    description:
      "Evidence for the energy and processes that could drive mineralisation.",
    criteriaLabel: "max(D3, D1a) / 1000",
  },
  pathway: {
    label: "Pathway",
    question: "Where could mineralising fluids move?",
    description:
      "Evidence for routes through which mineralising fluids could travel.",
    criteriaLabel: "max(P3, P4) / 1000",
  },
  deposition: {
    label: "Deposition",
    question: "Where could minerals accumulate?",
    description: "Evidence for conditions where minerals could accumulate.",
    criteriaLabel: "max(T1b1, T1c4) / 1000",
  },
};
export const TERMS = [
  {
    title: "Cell, grid and cell ID",
    description:
      "A cell is a 5 × 5 km square in the analysis coordinate system. Its ID records its grid row and column, not a deposit. The website places stored table rows back onto their locations.",
  },
  {
    title: "Known deposit and unlabelled cell",
    description:
      "Known-deposit symbols mark actual IOCG workbook records. Positive-cell centroids represent the grid cells containing those records. Other cells are unlabelled, not confirmed barren. Several records can fall in one cell.",
  },
  {
    title: "Score and percentile",
    description:
      "The E2 score is relative geological evidence on a 0–100 scale. Percentile is its average rank across the serving grid. A zero-score tie is not evidence of moderate prospectivity.",
  },
  {
    title: "Zero, missing and unknown coverage",
    description:
      "Zero is a valid proxy response. Missing means an unavailable value. Availability does not measure the fraction of a cell covered or confidence. Thin coverage remains not assessed.",
  },
  {
    title: "Raster and geological proxy",
    description:
      "A raster contains measurements at geographic pixels. Eight aligned proxy criteria inform the four components. A proxy is indirect geological evidence, not proof of ore, grade or tonnage.",
  },
  {
    title: "Coordinates and datum",
    description:
      "The analysis grid uses EPSG:3577, measured in metres. Geographic coordinates use WGS84 latitude and longitude; the web map view uses Web Mercator. Workbook coordinates retain the documented, unconfirmed GDA94 assumption. Inspector coordinates identify a cell centre, not a deposit position.",
  },
  {
    title: "Saved candidate and deposit distance",
    description:
      "Candidates are selected after scoring using deposit exclusion and spacing. The snapshot preserves a verified saved run. Its distances use coordinate-valid workbook deposits across commodities, including records outside the visible IOCG overlay. Dynamic filtering is not enabled in this preview.",
  },
  {
    title: "Development validation",
    description:
      "East and west folds check regional transfer. AUC compares known IOCG cells with unlabelled background; it is not accuracy. Capture is the tie-aware proportion of held-out positive cells in a top-ranked fraction of the area. These inspected results informed model selection.",
  },
  {
    title: "Map layer and overall score",
    description:
      "Prospectivity shows the stored E2 score on a 0–100 scale. Source, Energy, Pathway and Deposition show the individual 0–1 responses. Changing the map layer preserves the selected cell and its overall E2 score.",
  },
  {
    title: "GA expert reference",
    description:
      "The GA reference is comparison-only, in original raster units. E2 has a different 0–100 scale. Their raw values cannot be subtracted to explain a model gap. GA output maps are excluded from the model inputs and labels.",
  },
];
