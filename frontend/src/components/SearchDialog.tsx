import { useEffect, useMemo, useRef, useState } from "react";
import type { ClipboardEvent, FormEvent, KeyboardEvent } from "react";
import type { LocalSearchIndex, SearchResult } from "../search/localSearch";
import { parseCoordinates, searchLocal } from "../search/localSearch";
import {
  parseCellReference,
  resolveCellReference,
} from "../search/cellTransfer";
import { Icon } from "./Icon";
const KIND = {
  review: "Review point",
  place: "Place",
  deposit: "Deposit",
  candidate: "Candidate",
  cell: "Cell",
};
interface Props {
  open: boolean;
  onClose: () => void;
  index: LocalSearchIndex | null;
  loading: boolean;
  error?: string;
  townsUnavailable?: boolean;
  onChoose: (result: SearchResult) => void;
  onCoordinates: (latitude: number, longitude: number) => void;
}
export function SearchDialog({
  open,
  onClose,
  index,
  loading,
  error,
  townsUnavailable,
  onChoose,
  onCoordinates,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null),
    returnFocus = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState(""),
    [rawReference, setRawReference] = useState<string | null>(null),
    [active, setActive] = useState(-1),
    [expanded, setExpanded] = useState(true);
  const [latitude, setLatitude] = useState(""),
    [longitude, setLongitude] = useState(""),
    [coordinateError, setCoordinateError] = useState(""),
    [hint, setHint] = useState("");
  const parsedReference = useMemo(
    () => parseCellReference(rawReference ?? query),
    [rawReference, query],
  );
  const reference = useMemo(
    () =>
      parsedReference.status === "parsed" && index
        ? resolveCellReference(parsedReference.reference, index)
        : null,
    [parsedReference, index],
  );
  const referenceError =
    parsedReference.status === "invalid"
      ? parsedReference.message
      : reference?.status === "invalid"
        ? reference.message
        : "";
  const results = useMemo(
    () =>
      index && parsedReference.status === "not-reference"
        ? searchLocal(index, query)
        : [],
    [index, query, parsedReference.status],
  );
  useEffect(() => {
    const node = dialog.current;
    if (open && node && !node.open) {
      returnFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setQuery("");
      setRawReference(null);
      setActive(-1);
      setExpanded(true);
      setHint("");
      setCoordinateError("");
      node.showModal();
      input.current?.focus({ preventScroll: true });
    } else if (!open && node?.open) {
      node.close();
      const trigger = returnFocus.current;
      if (trigger?.isConnected && trigger.getClientRects().length)
        trigger.focus({ preventScroll: true });
      else
        document
          .querySelector<HTMLButtonElement>(".toolbar-search")
          ?.focus({ preventScroll: true });
    }
  }, [open]);
  useEffect(() => {
    setActive(-1);
    setHint("");
  }, [query, rawReference, index]);
  useEffect(() => {
    if (active >= 0)
      document
        .getElementById("location-option-" + active)
        ?.scrollIntoView({ block: "nearest" });
  }, [active]);
  function choose(result: SearchResult) {
    if (!index || loading || error) return;
    onChoose(result);
  }
  function paste(event: ClipboardEvent<HTMLInputElement>) {
    // Read text/plain before a single-line HTML input discards line breaks.
    // Ordinary names and bare IDs retain the browser's normal paste behavior.
    const raw = event.clipboardData.getData("text/plain");
    if (parseCellReference(raw).status === "not-reference") return;
    event.preventDefault();
    setRawReference(raw);
    setQuery(raw.trim().replace(/\s+/g, " "));
    setExpanded(true);
  }
  function containFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const controls = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        "a[href], button, input, select, textarea, summary, [tabindex]",
      ),
    ).filter(
      (control) =>
        control.tabIndex >= 0 &&
        !control.matches(":disabled") &&
        (!control.closest("details:not([open])") ||
          control.matches("details:not([open]) > summary:first-of-type")) &&
        control.getClientRects().length > 0 &&
        getComputedStyle(control).visibility !== "hidden",
    );
    const first = controls[0],
      last = controls[controls.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  function keyboard(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setExpanded(true);
      if (results.length)
        setActive((old) =>
          event.key === "ArrowDown"
            ? (old + 1) % results.length
            : old < 0
              ? results.length - 1
              : (old - 1 + results.length) % results.length,
        );
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (reference?.status === "ready") choose(reference.result);
      else if (reference?.status === "confirm")
        setHint(
          'Review the identity warning, then choose "Locate in current model" to continue.',
        );
      else if (referenceError) setHint("");
      else if (expanded && active >= 0 && results[active])
        choose(results[active]);
      else if (results.length === 1) choose(results[0]);
      else
        setHint(
          results.length
            ? "Choose a result, or use the arrow keys and Enter."
            : "No matching local object. Try another name or enter coordinates.",
        );
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }
  function coordinates(event: FormEvent) {
    event.preventDefault();
    try {
      const point = parseCoordinates(latitude, longitude);
      setCoordinateError("");
      onCoordinates(point.latitude, point.longitude);
    } catch (problem) {
      setCoordinateError(
        problem instanceof Error
          ? problem.message
          : "These coordinates are invalid.",
      );
    }
  }
  return (
    <dialog
      ref={dialog}
      className="search-dialog location-dialog"
      aria-labelledby="search-title"
      onKeyDown={containFocus}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const r = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < r.left ||
            event.clientX > r.right ||
            event.clientY < r.top ||
            event.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <div className="dialog-heading">
        <div>
          <h2 id="search-title">Find a location</h2>
          <p>Search local places and the current project data.</p>
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="Close location search"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      <label className="location-input-label" htmlFor="location-query">
        Find a place, deposit or copied cell
      </label>
      <div className="location-search-field">
        <Icon name="search" size={19} />
        <input
          ref={input}
          id="location-query"
          role="combobox"
          aria-autocomplete="list"
          aria-controls="location-results"
          aria-expanded={expanded && results.length > 0}
          aria-activedescendant={
            expanded && active >= 0 ? "location-option-" + active : undefined
          }
          aria-invalid={!!referenceError}
          aria-describedby={
            !loading && !error && parsedReference.status !== "not-reference"
              ? "cell-reference-feedback"
              : undefined
          }
          autoComplete="off"
          spellCheck={false}
          placeholder="Try Cloncurry, Ernest Henry or r-422_c45"
          value={query}
          onFocus={() => setExpanded(true)}
          onChange={(event) => {
            setRawReference(null);
            setQuery(event.target.value);
            setExpanded(true);
          }}
          onPaste={paste}
          onKeyDown={keyboard}
        />
      </div>
      {loading ? (
        <p role="status" className="location-feedback">
          Loading the current location index…
        </p>
      ) : error ? (
        <p role="alert" className="location-feedback">
          {error}
        </p>
      ) : (
        <>
          {referenceError && (
            <p
              id="cell-reference-feedback"
              role="alert"
              className="location-feedback cell-reference-error"
            >
              {referenceError}
            </p>
          )}
          {reference && reference.status !== "invalid" && (
            <section
              className="cell-reference-result"
              aria-labelledby="cell-reference-title"
              data-reference-status={reference.status}
            >
              <div className="cell-reference-heading">
                <Icon name="grid" size={18} />
                <div>
                  <strong id="cell-reference-title">
                    {reference.result.cellId}
                  </strong>
                  <span>Copied cell reference</span>
                </div>
              </div>
              <p id="cell-reference-feedback" role="status">
                {reference.status === "confirm"
                  ? reference.message
                  : "Coordinates agree with this active-grid cell. Locate it using the current model."}
              </p>
              {reference.status === "confirm" ? (
                <ul className="cell-reference-differences">
                  {reference.differences.map((difference) => (
                    <li key={difference}>{difference}</li>
                  ))}
                </ul>
              ) : reference.incompleteIdentity ? (
                <p className="location-tip">
                  This reference omits some source identity. Its model version
                  matches; only the current source result will be opened.
                </p>
              ) : null}
              <p className="cell-reference-current">
                Current: {index?.modelVersion} ·{" "}
                {index?.sourceMode === "api" ? "Local API" : "Snapshot"}
              </p>
              <button
                type="button"
                className="button primary"
                onClick={() => choose(reference.result)}
              >
                {reference.status === "confirm"
                  ? "Locate in current model"
                  : "Locate cell"}
              </button>
            </section>
          )}
          {parsedReference.status === "parsed" && !index && (
            <p
              id="cell-reference-feedback"
              className="location-feedback"
              role="status"
            >
              The active source index is unavailable. This reference cannot be
              checked or located until that source is ready.
            </p>
          )}
          {expanded && results.length > 0 && (
            <ul
              id="location-results"
              role="listbox"
              aria-label="Matching local locations"
              tabIndex={-1}
              className="location-results"
            >
              {results.map((result, position) => (
                <li
                  key={result.id}
                  id={"location-option-" + position}
                  role="option"
                  aria-selected={active === position}
                  className={active === position ? "is-active" : ""}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => choose(result)}
                >
                  <span className="location-result-icon">
                    <Icon
                      name={
                        result.kind === "candidate"
                          ? "target"
                          : result.kind === "cell"
                            ? "grid"
                            : "pin"
                      }
                      size={18}
                    />
                  </span>
                  <div>
                    <strong>{result.label}</strong>
                    <span>{result.detail}</span>
                    {!result.supported && (
                      <em>Outside model support · no score</em>
                    )}
                  </div>
                  <small>{KIND[result.kind]}</small>
                </li>
              ))}
            </ul>
          )}
          {query.trim() &&
            !results.length &&
            parsedReference.status === "not-reference" && (
              <p role="status" className="location-feedback">
                No matching named object or cell. Try another name, a cell ID,
                or enter coordinates below.
              </p>
            )}
          {!query && (
            <p className="location-tip">
              Review points keep the exact project coordinates; town labels are
              separate places.
            </p>
          )}
          {hint && (
            <p className="location-feedback" role="status">
              {hint}
            </p>
          )}
          {townsUnavailable && (
            <p className="location-tip">
              Town names are unavailable. Current data records, candidates and
              cells remain searchable.
            </p>
          )}
        </>
      )}
      <details
        className="coordinate-disclosure"
        onToggle={(event) => {
          if (event.currentTarget.open) setExpanded(false);
        }}
      >
        <summary>
          Enter coordinates <Icon name="chevron" size={15} />
        </summary>
        <form onSubmit={coordinates} noValidate>
          <p className="location-tip">
            WGS84 decimal degrees. Latitude first; south is negative.
          </p>
          <div className="coordinate-fields">
            <label>
              Latitude
              <input
                value={latitude}
                inputMode="decimal"
                autoComplete="off"
                placeholder="−20.70"
                onChange={(e) => setLatitude(e.target.value)}
                aria-invalid={!!coordinateError}
                aria-describedby="coordinate-feedback"
              />
            </label>
            <label>
              Longitude
              <input
                value={longitude}
                inputMode="decimal"
                autoComplete="off"
                placeholder="140.50"
                onChange={(e) => setLongitude(e.target.value)}
                aria-invalid={!!coordinateError}
                aria-describedby="coordinate-feedback"
              />
            </label>
          </div>
          <p
            id="coordinate-feedback"
            className={coordinateError ? "form-error" : "location-tip"}
            role={coordinateError ? "alert" : undefined}
          >
            {coordinateError || "Latitude −90 to 90 · Longitude −180 to 180"}
          </p>
          <button className="button primary" disabled={loading || !index}>
            Inspect coordinates
          </button>
        </form>
      </details>
      <p className="location-source">
        {!index
          ? "Current source index unavailable"
          : index.sourceMode === "api"
            ? "Local API objects"
            : "Saved project objects"}{" "}
        · No online geocoding
      </p>
    </dialog>
  );
}
