import { useState } from "react";
import type { Explanation, Metadata, SpatialMetric } from "../data/types";
import { COMPONENTS } from "../data/types";
import { COMPONENT_INFO, TERMS } from "../data/glossary";
import { ScoreExplanation } from "./EvidenceVisuals";
import { Icon } from "./Icon";

const num = (value: number | undefined) =>
  value === undefined ? "Unavailable" : value.toLocaleString("en-US");
const finite = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);
const foldName = (fold: string) =>
  fold === "west" ? "West" : fold === "east" ? "East" : fold;
const MODEL_NAMES: Record<string, string> = {
  e0_baseline: "E0 · Original baseline",
  e2_baseline: "E2 · Expanded baseline",
  e3_logistic: "E3 · Logistic",
  e3_bagged: "E3 · Bagged logistic",
  ga_expert: "GA · Expert reference",
};

function MetricsTable({
  rows,
  alternatives = false,
}: {
  rows: SpatialMetric[];
  alternatives?: boolean;
}) {
  return (
    <div
      className="table-scroll"
      tabIndex={0}
      aria-label="Scrollable spatial development metrics"
    >
      <table className="metrics-table precise-metrics">
        <caption>
          Stored spatial development metrics. Capture is the tie-aware
          proportion of positive cells in the top-ranked area.
        </caption>
        <thead>
          <tr>
            <th scope="col">
              {alternatives ? "Model / fold" : "Spatial fold"}
            </th>
            <th scope="col">Positive cells</th>
            <th scope="col">AUC vs background</th>
            <th scope="col">Capture @ 5% area</th>
            <th scope="col">@ 10%</th>
            <th scope="col">@ 20%</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((metric) => (
            <tr key={metric.model + metric.fold}>
              <th scope="row">
                {alternatives && (
                  <span>{MODEL_NAMES[metric.model] ?? metric.model}</span>
                )}
                <strong>{foldName(metric.fold)}</strong>
                <small>{num(metric.cells)} held-out cells</small>
              </th>
              <td>{num(metric.positives)}</td>
              <td>{finite(metric.auc) ? String(metric.auc) : "Unavailable"}</td>
              <td>
                {finite(metric.capture_5)
                  ? `${metric.capture_5 * 100}%`
                  : "Unavailable"}
              </td>
              <td>
                {finite(metric.capture_10)
                  ? `${metric.capture_10 * 100}%`
                  : "Unavailable"}
              </td>
              <td>
                {finite(metric.capture_20)
                  ? `${metric.capture_20 * 100}%`
                  : "Unavailable"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FoldChart({
  rows,
  metric,
}: {
  rows: SpatialMetric[];
  metric: "auc" | "capture_10";
}) {
  const auc = metric === "auc";
  return (
    <figure className="fold-chart">
      <figcaption>
        <strong>
          {auc ? "AUC vs unlabelled background" : "Capture at 10% area"}
        </strong>
        <span>{auc ? "0–1 scale" : "0–100% scale"}</span>
      </figcaption>
      <div className="fold-scale" aria-hidden="true">
        <span />
        <div>
          <span>0</span>
          <span>{auc ? "0.5" : "50%"}</span>
          <span>{auc ? "1" : "100%"}</span>
        </div>
        <span />
      </div>
      {rows.map((row) => {
        const value = row[metric];
        const label = finite(value)
          ? auc
            ? value.toFixed(3)
            : `${(value * 100).toFixed(1)}%`
          : "Unavailable";
        return (
          <div className="fold-chart-row" key={row.fold}>
            <span>{foldName(row.fold)}</span>
            <div
              className="fold-chart-track"
              role="img"
              aria-label={`${foldName(row.fold)} ${auc ? "AUC" : "capture at 10 percent area"}: ${label}`}
            >
              {finite(value) && (
                <span
                  style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
                />
              )}
            </div>
            <strong>{label}</strong>
          </div>
        );
      })}
    </figure>
  );
}

export function ModelPage({
  meta,
  onExplore,
  onOpenSource,
  selectedExplanation,
  selectedLocation,
}: {
  meta: Metadata;
  onExplore: () => void;
  onOpenSource?: () => void;
  selectedExplanation?: Explanation | null;
  selectedLocation?: string;
}) {
  const counts = meta.counts;
  const selected =
    selectedExplanation?.model_version === meta.selected_model.version
      ? selectedExplanation
      : null;
  const selectedAvailable = selected
    ? Object.keys(selected.criteria).filter(
        (key) =>
          selected.coverage[key] === true &&
          !selected.missing_criteria.includes(key) &&
          finite(selected.criteria[key]),
      ).length
    : null;
  const metrics = meta.spatial_validation.filter(
    (metric) => metric.model === "e2_baseline",
  );
  const alternatives = meta.spatial_validation.filter(
    (metric) => metric.model !== "e2_baseline",
  );
  const snapshot = Boolean(meta.generated_at);
  const hasDistribution = counts && meta.cell_count > 0;
  return (
    <main id="model-main" tabIndex={-1} className="content-page model-page">
      <header className="content-heading">
        <div>
          <h1>Model & data</h1>
          <p>
            Relative geological evidence for IOCG exploration, across{" "}
            {meta.grid_resolution_m / 1000} km cells. The score supports
            investigation; it does not establish a discovery.
          </p>
          <div className="model-version-line">
            <strong>{meta.selected_model.name}</strong>
            {onOpenSource ? (
              <button className="text-button" onClick={onOpenSource}>
                <code>{meta.selected_model.version}</code>
                <Icon name="data" size={14} />
              </button>
            ) : (
              <code>{meta.selected_model.version}</code>
            )}
          </div>
        </div>
        <button className="button secondary" onClick={onExplore}>
          <Icon name="map" size={17} />
          Explore the grid
        </button>
      </header>

      <section
        className="model-explanation"
        aria-labelledby="model-rule-heading"
      >
        <h2 id="model-rule-heading">How the score is formed</h2>
        <div className="model-components">
          {COMPONENTS.map((component) => (
            <div key={component}>
              <span>
                <Icon name={component} size={18} />
                <strong>{COMPONENT_INFO[component].label}</strong>
              </span>
              <p>{COMPONENT_INFO[component].description}</p>
            </div>
          ))}
        </div>
        <div className="model-formula-row">
          <div
            className="formula"
            aria-label="E2 equals 100 times the fourth root of source times energy times pathway times deposition"
          >
            <span>E2</span> = 100 × (Source × Energy × Pathway × Deposition)
            <sup>¼</sup>
          </div>
          <p>
            Each component is the maximum of its two available normalized
            inputs, divided by 1000. With all four available, a zero component
            makes E2 zero. An unavailable component preserves the missing-data
            result.
          </p>
        </div>
        {selected ? (
          <details className="content-details model-selected-example">
            <summary>
              <span>
                Selected-cell example{" "}
                <strong>{selectedLocation || selected.cell_id}</strong>
              </span>
              <Icon name="chevron" size={15} />
            </summary>
            <p className="small muted">
              <code>{selected.cell_id}</code> · {selected.model_version} ·
              stored score{" "}
              {finite(selected.score)
                ? `${selected.score.toFixed(3)} / 100`
                : "unavailable"}
              . These values are geological responses, not additive
              contributions.
            </p>
            <ScoreExplanation
              key={selected.cell_id}
              data={selected}
              meta={meta}
            />
          </details>
        ) : (
          <p className="model-example-prompt">
            <button className="text-button" onClick={onExplore}>
              Select a cell
            </button>{" "}
            to see its actual inputs combined. The map reads stored scores;
            changing layers does not run a new prediction.
          </p>
        )}
      </section>

      <section
        className="content-section model-validation"
        aria-labelledby="model-validation-heading"
      >
        <div className="section-heading">
          <div>
            <h2 id="model-validation-heading">How E2 was checked</h2>
            <p>
              West and east held out separately. These development results
              informed model selection.
            </p>
          </div>
        </div>
        {metrics.length ? (
          <>
            <div className="fold-charts">
              <FoldChart rows={metrics} metric="auc" />
              <FoldChart rows={metrics} metric="capture_10" />
            </div>
            <p className="positive-cell-counts">
              Held-out positive cells:{" "}
              {metrics.map((metric, index) => (
                <span key={metric.fold}>
                  {index > 0 ? " · " : ""}
                  <strong>
                    {foldName(metric.fold)} {num(metric.positives)}
                  </strong>
                </span>
              ))}
              .
            </p>
          </>
        ) : (
          <p>Selected-E2 fold metrics are unavailable for this connection.</p>
        )}
        <p className="validation-summary">
          AUC compares known IOCG cells with unlabelled background; it is not
          accuracy. Capture uses the original tie-aware calculation. Few
          positives and geographic differences limit generalisation.
        </p>
        {metrics.length > 0 && (
          <details className="content-details">
            <summary>
              Full E2 metric table
              <Icon name="chevron" size={15} />
            </summary>
            <MetricsTable rows={metrics} />
          </details>
        )}
        {alternatives.length > 0 && (
          <details className="content-details">
            <summary>
              Exploratory models and GA comparison
              <Icon name="chevron" size={15} />
            </summary>
            <p>
              These are comparison results. The map serves E2; GA outputs were
              not model predictors or labels.
            </p>
            <MetricsTable rows={alternatives} alternatives />
          </details>
        )}
      </section>

      <section
        className="content-section model-data"
        aria-labelledby="model-data-heading"
      >
        <div className="section-heading">
          <div>
            <h2 id="model-data-heading">Data and interpretation</h2>
            <p>
              {num(meta.cell_count)} cells on the approved input-raster
              footprint. Empty map space lies outside serving support.
            </p>
          </div>
        </div>
        <div className="model-data-summary">
          <div className="model-distribution">
            <h3>Why much of the map is neutral</h3>
            {hasDistribution ? (
              <>
                <div
                  className="distribution-bar"
                  role="img"
                  aria-label={`${counts.zero_score_cells} valid zero-score cells and ${counts.nonzero_score_cells} nonzero-score cells`}
                >
                  <span
                    style={{
                      width: `${(counts.zero_score_cells / meta.cell_count) * 100}%`,
                    }}
                  />
                  <b
                    style={{
                      width: `${(counts.nonzero_score_cells / meta.cell_count) * 100}%`,
                    }}
                  />
                </div>
                <div className="distribution-key">
                  <span>
                    <i className="distribution-swatch zero" />
                    <strong>{num(counts.zero_score_cells)}</strong> valid zero
                  </span>
                  <span>
                    <i className="distribution-swatch nonzero" />
                    <strong>{num(counts.nonzero_score_cells)}</strong> nonzero
                  </span>
                </div>
              </>
            ) : (
              <p>Score distribution is unavailable for this connection.</p>
            )}
            <p>
              A zero response in any available component gives a zero E2 when
              all four components are present. This describes proxy nonresponse;
              it does not establish mineral absence.
            </p>
          </div>
          <dl className="model-status-list">
            <div>
              <dt>Input availability</dt>
              <dd>
                {selectedAvailable !== null
                  ? `${selectedAvailable}/${Object.keys(selected!.criteria).length} values available in the selected cell.`
                  : `${meta.feature_definitions.length} criterion inputs; inspect a cell for its availability.`}
              </dd>
            </div>
            <div>
              <dt>Thin coverage</dt>
              <dd>
                {selected
                  ? selected.thin_coverage === null
                    ? "Not assessed."
                    : selected.thin_coverage
                      ? "Flagged in the selected cell."
                      : "Not flagged in the selected cell."
                  : meta.capabilities.hasMeasuredThinCoverage
                    ? "Inspect a cell for its assessed status."
                    : "Not assessed."}{" "}
                Availability is not fractional coverage or confidence.
              </dd>
            </div>
            <div>
              <dt>Coordinate assumption</dt>
              <dd>
                Workbook GDA94 datum remains unconfirmed. Analysis uses{" "}
                {meta.grid_crs}; displayed geographic coordinates use WGS84.
              </dd>
            </div>
            <div>
              <dt>{snapshot ? "Saved data" : "Local API"}</dt>
              <dd>
                {meta.capabilities.targetMode === "saved"
                  ? "The verified candidate run is preserved. Dynamic filtering is not enabled in this preview."
                  : meta.capabilities.targetMode === "dynamic"
                    ? "Candidate requests use the connected local API and its declared filters."
                    : "Candidate generation is unavailable for this source."}
              </dd>
            </div>
          </dl>
        </div>
        {meta.score_distribution && (
          <details className="content-details">
            <summary>
              Score distribution by interval
              <Icon name="chevron" size={15} />
            </summary>
            <div className="histogram">
              {meta.score_distribution.map((bin) => (
                <div key={bin.label}>
                  <span>{bin.label}</span>
                  <div>
                    <i
                      style={{
                        width: `${meta.cell_count > 0 ? (bin.count / meta.cell_count) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <strong>{num(bin.count)}</strong>
                </div>
              ))}
            </div>
            <p>
              Bar lengths use the full serving-cell count. The zero-score
              average rank is a tie, not moderate evidence.
            </p>
          </details>
        )}
        <details className="content-details">
          <summary>
            Cell and deposit counts
            <Icon name="chevron" size={15} />
          </summary>
          <dl className="count-reconciliation">
            <div>
              <dt>Serving cells</dt>
              <dd>{num(meta.cell_count)}</dd>
            </div>
            <div>
              <dt>Actual IOCG workbook records</dt>
              <dd>{num(counts?.known_iocg_records)}</dd>
            </div>
            <div>
              <dt>IOCG records inside serving support</dt>
              <dd>{num(counts?.covered_iocg_records)}</dd>
            </div>
            <div>
              <dt>Unique positive serving cells</dt>
              <dd>{num(counts?.positive_cells)}</dd>
            </div>
            <div>
              <dt>Saved candidate locations</dt>
              <dd>{num(counts?.saved_targets)}</dd>
            </div>
          </dl>
          <p>
            Multiple deposit records can share a cell. Other cells are
            unlabelled, not confirmed negative. These are distinct record and
            cell counts.
          </p>
        </details>
        <details className="content-details">
          <summary>
            Input criteria and source layers
            <Icon name="chevron" size={15} />
          </summary>
          <div
            className="table-scroll"
            tabIndex={0}
            aria-label="Scrollable criterion sources"
          >
            <table className="criteria-source-table">
              <thead>
                <tr>
                  <th scope="col">Component</th>
                  <th scope="col">Criterion</th>
                  <th scope="col">Layer</th>
                  <th scope="col">Parent source</th>
                </tr>
              </thead>
              <tbody>
                {COMPONENTS.flatMap((component) =>
                  (meta.component_definitions[component] ?? []).map(
                    (column) => {
                      const feature = meta.feature_definitions.find(
                        (item) => item.column === column,
                      );
                      return (
                        <tr key={column}>
                          <th scope="row">{COMPONENT_INFO[component].label}</th>
                          <td>
                            <code>{column}</code>
                            {meta.criterion_descriptions?.[column] && (
                              <span>{meta.criterion_descriptions[column]}</span>
                            )}
                          </td>
                          <td>
                            <code>{feature?.layer ?? "Unavailable"}</code>
                          </td>
                          <td>{feature?.parent ?? "Unavailable"}</td>
                        </tr>
                      );
                    },
                  ),
                )}
              </tbody>
            </table>
          </div>
          <p>
            Inputs use normalized criterion units 0–1000. Component maxima
            preserve equal winners. Parent-source independence retains the
            documented uncertainty.
          </p>
        </details>
        <details className="content-details">
          <summary>
            Candidate rules and distance provenance
            <Icon name="chevron" size={15} />
          </summary>
          {meta.saved_target_rule ? (
            <p>
              The saved run uses {meta.saved_target_rule.min_km_from_known} km
              deposit exclusion and {meta.saved_target_rule.spacing_km} km
              spacing. Distances reference{" "}
              {num(meta.saved_target_rule.source_deposit_count)}{" "}
              coordinate-valid workbook records across commodities, including
              records not shown by the IOCG overlay.
            </p>
          ) : (
            <p>Saved-run rule metadata is unavailable for this connection.</p>
          )}
          <p>
            Distance is a post-score filter; it is not a predictive input.
            Candidate locations are not confirmed discoveries or drilling
            recommendations.
          </p>
          {meta.capabilities.targetMode === "saved" && (
            <p>
              Dynamic filtering is not enabled in this preview. A restored
              distance artifact does not change the saved-only adapter workflow.
            </p>
          )}
        </details>
        <details className="content-details">
          <summary>
            Source versions, hashes and full limitations
            <Icon name="chevron" size={15} />
          </summary>
          <dl className="source-definitions">
            <div>
              <dt>Model version</dt>
              <dd>
                <code>{meta.selected_model.version}</code>
              </dd>
            </div>
            <div>
              <dt>Reviewed source revision</dt>
              <dd>
                <code>
                  {meta.source_revision ?? "Not supplied by the local API"}
                </code>
              </dd>
            </div>
            <div>
              <dt>Snapshot generated</dt>
              <dd>
                {meta.generated_at
                  ? `${new Date(meta.generated_at).toLocaleString("en-GB", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" })} UTC`
                  : "Not a generated snapshot"}
              </dd>
            </div>
            <div>
              <dt>Canonical score formula</dt>
              <dd>
                <code>{meta.selected_model.score_formula}</code>
              </dd>
            </div>
          </dl>
          {meta.inputs && (
            <pre className="input-provenance">
              {JSON.stringify(meta.inputs, null, 2)}
            </pre>
          )}
          {snapshot && (
            <p>
              <a className="text-link" href="./snapshot/manifest.json" download>
                Download snapshot checksum manifest
              </a>
            </p>
          )}
          <h3>Sources</h3>
          <ul className="plain-list">
            {meta.data_sources.map((source) => (
              <li key={source}>{source}</li>
            ))}
          </ul>
          <h3>Canonical limitations</h3>
          <ul className="plain-list">
            {meta.limitations.map((limitation) => (
              <li key={limitation}>{limitation}</li>
            ))}
          </ul>
          <p>
            Scores do not establish orebody probability, grade, tonnage,
            reserves or a drilling recommendation. The GA reference uses
            original raster units on a separate scale.
          </p>
        </details>
      </section>
      <footer className="content-footer">
        Contains data from Geoscience Australia, licensed under CC BY 4.0.
        Basemap: Natural Earth, public domain.
      </footer>
    </main>
  );
}

export function GuidePage({
  onBookmark,
  onTargets,
  onLocate,
  onInspect,
}: {
  onBookmark: (name: string, lat: number, lon: number) => void;
  onTargets: () => void;
  onLocate?: () => void;
  onInspect?: () => void;
}) {
  const [query, setQuery] = useState("");
  const glossary = [
    ...COMPONENTS.map((component) => ({
      title: COMPONENT_INFO[component].label,
      description: `${COMPONENT_INFO[component].question} ${COMPONENT_INFO[component].description} ${COMPONENT_INFO[component].criteriaLabel}.`,
    })),
    ...TERMS,
  ];
  const search = query.trim().toLocaleLowerCase();
  const visibleTerms = glossary.filter((term) =>
    `${term.title} ${term.description}`.toLocaleLowerCase().includes(search),
  );
  const inspect =
    onInspect ?? (() => onBookmark("Cloncurry review point", -20.7, 140.5));
  const locate = onLocate ?? inspect;
  return (
    <main id="guide-main" tabIndex={-1} className="content-page guide-page">
      <header className="content-heading">
        <div>
          <h1>Help</h1>
          <p>Find a place, read its evidence, then review a candidate.</p>
        </div>
      </header>
      <section className="task-guide" aria-label="Use the workspace">
        <article>
          <Icon name="search" size={22} />
          <div>
            <h2>Find a place</h2>
            <p>
              Search a local place or deposit name, cell ID, or coordinates.
              Results identify the containing cell.
            </p>
            <button className="button secondary" onClick={locate}>
              {onLocate ? "Open search" : "Open review point"}
            </button>
          </div>
        </article>
        <article>
          <Icon name="crosshair" size={22} />
          <div>
            <h2>Inspect a cell</h2>
            <p>
              Select a cell on the map. Inspect shows the overall E2 score and
              its rank, plus the four component responses.
            </p>
            <button className="text-button" onClick={inspect}>
              Open Inspect
            </button>
          </div>
        </article>
        <article>
          <Icon name="layers" size={22} />
          <div>
            <h2>Read why</h2>
            <p>
              Start with Why this score. Open View input values for the
              criterion maxima. Changing the map layer keeps the overall score
              and selection.
            </p>
            <button className="text-button" onClick={inspect}>
              Read cell evidence
            </button>
          </div>
        </article>
        <article>
          <Icon name="target" size={22} />
          <div>
            <h2>Review candidates</h2>
            <p>
              Choose a candidate to locate it, then inspect its evidence and
              recorded distance rules.
            </p>
            <button className="button secondary" onClick={onTargets}>
              Browse candidates
            </button>
          </div>
        </article>
      </section>
      <section className="review-points" aria-label="Exact review points">
        <div>
          <h2>Try a review point</h2>
          <p>
            These saved coordinates are specific review locations, not
            substituted town centres.
          </p>
        </div>
        <div className="help-actions">
          <button
            className="button secondary"
            onClick={() => onBookmark("Cloncurry review point", -20.7, 140.5)}
          >
            <Icon name="pin" size={16} />
            Cloncurry review point
          </button>
          <button
            className="button secondary"
            onClick={() =>
              onBookmark("Tennant Creek review point", -19.65, 134.19)
            }
          >
            <Icon name="pin" size={16} />
            Tennant Creek review point
          </button>
        </div>
      </section>
      <details className="content-details help-glossary">
        <summary>
          <span>
            Glossary <span className="muted">{glossary.length} terms</span>
          </span>
          <Icon name="chevron" size={15} />
        </summary>
        <label className="glossary-search">
          <Icon name="search" size={17} />
          <span className="sr-only">Search glossary</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a term, such as coverage or AUC"
          />
        </label>
        <p className="glossary-result-count" role="status">
          {visibleTerms.length} {visibleTerms.length === 1 ? "term" : "terms"}
          {search ? ` matching “${query.trim()}”` : ""}
        </p>
        <dl className="glossary-results">
          {visibleTerms.map((term) => (
            <div key={term.title}>
              <dt>{term.title}</dt>
              <dd>{term.description}</dd>
            </div>
          ))}
        </dl>
        {visibleTerms.length === 0 && (
          <p>
            No matching glossary term.{" "}
            <button className="text-button" onClick={() => setQuery("")}>
              Show all terms
            </button>
          </p>
        )}
      </details>
      <footer className="content-footer">
        <p>
          The map ranks geological evidence. It cannot estimate discovery
          probability, ore grade or tonnage. Analyst is a prepared demo; live AI
          is not connected.
        </p>
        Contains data from Geoscience Australia, licensed under CC BY 4.0.
        Basemap: Natural Earth, public domain.
      </footer>
    </main>
  );
}
