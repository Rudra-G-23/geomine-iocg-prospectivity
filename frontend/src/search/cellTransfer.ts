import { coordinateId } from "../data/projection";
import type { DataMode } from "../data/types";
import { parseCoordinates } from "./localSearch";
import type { LocalSearchIndex, SearchResult } from "./localSearch";

/** A location reference, never a stored score or a historical-data request. */
export interface CellReference {
  cellId: string;
  latitude: number;
  longitude: number;
  modelVersion: string;
  sourceMode?: DataMode;
  sourceRevision?: string;
  generatedAt?: string;
}

export type CellReferenceParseResult =
  | { status: "not-reference" }
  | { status: "invalid"; message: string }
  | { status: "parsed"; reference: CellReference };

export type CellReferenceResolution =
  | { status: "invalid"; message: string }
  | {
      status: "ready";
      reference: CellReference;
      result: SearchResult;
      incompleteIdentity: boolean;
    }
  | {
      status: "confirm";
      reference: CellReference;
      result: SearchResult;
      differences: string[];
      message: string;
    };

const CELL_ID = /^r(0|-?[1-9]\d*)_c(0|-?[1-9]\d*)$/;
const IDENTITY_TOKEN = /^[A-Za-z0-9][A-Za-z0-9._:@/+~-]{0,199}$/;
const FORMAT_MESSAGE =
  "Paste the complete GeoMine cell reference, or search for a bare cell ID. Expected: cell ID, Cell centre (WGS84): latitude, longitude, and Model: version. Extra prose, duplicate fields and unknown labels are not accepted.";

function isCellId(value: string): boolean {
  const match = CELL_ID.exec(value);
  return (
    !!match &&
    match.slice(1).every((part) => Number.isSafeInteger(Number(part)))
  );
}

function isTimestamp(value: string): boolean {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/.exec(
      value,
    );
  if (!match) return false;
  const [, year, month, day, hour, minute, second] = match;
  const days = new Date(0);
  days.setUTCFullYear(Number(year), Number(month), 0);
  return (
    Number(month) >= 1 &&
    Number(month) <= 12 &&
    Number(day) >= 1 &&
    Number(day) <= days.getUTCDate() &&
    Number(hour) <= 23 &&
    Number(minute) <= 59 &&
    Number(second) <= 59 &&
    Number.isFinite(Date.parse(value))
  );
}

function referenceError(reference: CellReference): string | undefined {
  if (typeof reference.cellId !== "string" || !isCellId(reference.cellId))
    return "The copied cell ID is malformed. Use its exact r…_c… identifier.";
  if (
    typeof reference.latitude !== "number" ||
    typeof reference.longitude !== "number"
  )
    return "Copied coordinates must be finite numeric latitude and longitude.";
  try {
    parseCoordinates(String(reference.latitude), String(reference.longitude));
  } catch (error) {
    return error instanceof Error
      ? error.message
      : "Copied coordinates are invalid.";
  }
  if (
    typeof reference.modelVersion !== "string" ||
    !IDENTITY_TOKEN.test(reference.modelVersion)
  )
    return "The copied model version is missing or malformed.";
  if (
    reference.sourceMode !== undefined &&
    reference.sourceMode !== "snapshot" &&
    reference.sourceMode !== "api"
  )
    return "Copied Source mode must be snapshot or api.";
  if (
    reference.sourceRevision !== undefined &&
    (typeof reference.sourceRevision !== "string" ||
      !IDENTITY_TOKEN.test(reference.sourceRevision))
  )
    return "The copied source revision is missing or malformed.";
  if (
    reference.generatedAt !== undefined &&
    (typeof reference.generatedAt !== "string" ||
      !isTimestamp(reference.generatedAt))
  )
    return "Copied Generated at must be a valid ISO timestamp with a time zone.";
  return undefined;
}

/** Keep the original three lines; optional identity fields follow in fixed order. */
export function serializeCellReference(reference: CellReference): string {
  const error = referenceError(reference);
  if (error) throw new Error(error);
  const lines = [
    reference.cellId,
    `Cell centre (WGS84): ${reference.latitude}, ${reference.longitude}`,
    `Model: ${reference.modelVersion}`,
  ];
  if (reference.sourceMode !== undefined)
    lines.push(`Source mode: ${reference.sourceMode}`);
  if (reference.sourceRevision !== undefined)
    lines.push(`Source revision: ${reference.sourceRevision}`);
  if (reference.generatedAt !== undefined)
    lines.push(`Generated at: ${reference.generatedAt}`);
  return lines.join("\n");
}

/** Parse complete app reports, including line breaks replaced by a space or removed. */
export function parseCellReference(text: string): CellReferenceParseResult {
  const trimmed = text.trim();
  // Bare IDs and ordinary local queries keep their existing search path. A
  // reference embedded in prose is rejected in full, never mined for its ID.
  if (
    /^r-?\d+_c-?\d+$/i.test(trimmed) ||
    !/\b(?:Cell centre|WGS84|Model\s*:|Source mode\s*:|Source revision\s*:|Generated at\s*:|r-?\d+_c-?\d+\b)/i.test(
      trimmed,
    )
  )
    return { status: "not-reference" };
  if (trimmed.length > 1024)
    return {
      status: "invalid",
      message: "This cell reference is too long. Copy it again from Inspect.",
    };

  const flat = trimmed.replace(/\s+/g, " ");
  const match =
    /^(r-?\d+_c-?\d+) ?Cell centre \(WGS84\): ([^\s,]+), ([^\s,]+) ?Model: (\S+?)(?: ?Source mode: (\S+?))?(?: ?Source revision: (\S+?))?(?: ?Generated at: (\S+?))?$/.exec(
      flat,
    );
  if (!match) return { status: "invalid", message: FORMAT_MESSAGE };
  const [
    ,
    cellId,
    latitude,
    longitude,
    modelVersion,
    sourceMode,
    sourceRevision,
    generatedAt,
  ] = match;
  let coordinates: { latitude: number; longitude: number };
  try {
    coordinates = parseCoordinates(latitude, longitude);
  } catch (error) {
    return {
      status: "invalid",
      message:
        error instanceof Error
          ? error.message
          : "Copied coordinates are invalid.",
    };
  }
  const reference: CellReference = {
    cellId,
    ...coordinates,
    modelVersion,
    ...(sourceMode === undefined ? {} : { sourceMode: sourceMode as DataMode }),
    ...(sourceRevision === undefined ? {} : { sourceRevision }),
    ...(generatedAt === undefined ? {} : { generatedAt }),
  };
  const error = referenceError(reference);
  return error
    ? { status: "invalid", message: error }
    : { status: "parsed", reference };
}

/** Resolve strictly against the supplied active grid; this function never fetches. */
export function resolveCellReference(
  reference: CellReference,
  index: LocalSearchIndex,
): CellReferenceResolution {
  const error = referenceError(reference);
  if (error) return { status: "invalid", message: error };
  const cell = index.cells.get(reference.cellId);
  if (!cell)
    return {
      status: "invalid",
      message: `Cell ${reference.cellId} is not in the active grid. No score or alternate-source lookup is available for this reference.`,
    };
  const definition = index.gridDefinition;
  if (
    !Number.isFinite(definition.resolution) ||
    definition.resolution <= 0 ||
    definition.origin.length !== 2 ||
    !definition.origin.every(Number.isFinite) ||
    !definition.proj4
  )
    return {
      status: "invalid",
      message:
        "The active grid definition is unavailable or invalid. This reference cannot be checked.",
    };
  let containingId: string;
  try {
    containingId = coordinateId(
      reference.latitude,
      reference.longitude,
      definition.resolution,
      definition.origin,
      definition.proj4,
    );
  } catch {
    return {
      status: "invalid",
      message:
        "The copied coordinates cannot be transformed into the active analysis grid.",
    };
  }
  if (!index.cells.has(containingId))
    return {
      status: "invalid",
      message:
        "The copied coordinates are outside active model support. They are not moved or clamped into the study area.",
    };
  if (containingId !== reference.cellId)
    return {
      status: "invalid",
      message: `The copied fields conflict: the coordinates belong to ${containingId}, not ${reference.cellId}. Copy the complete reference again.`,
    };

  // All navigation uses current coordinates/identity. Copied references do not
  // carry scores and never request or reproduce a historical model result.
  const result: SearchResult = {
    id: "cell-" + cell.id,
    label: cell.id,
    kind: "cell",
    latitude: cell.latitude,
    longitude: cell.longitude,
    cellId: cell.id,
    supported: true,
    detail: "Copied reference · coordinates agree with the active grid",
    sourceMode: index.sourceMode,
    modelVersion: index.modelVersion,
  };
  const differences: string[] = [];
  if (reference.modelVersion !== index.modelVersion)
    differences.push(
      `Model: copied ${reference.modelVersion}; current ${index.modelVersion}.`,
    );
  if (
    reference.sourceMode !== undefined &&
    reference.sourceMode !== index.sourceMode
  )
    differences.push(
      `Source mode: copied ${reference.sourceMode}; current ${index.sourceMode}.`,
    );
  if (
    reference.sourceRevision !== undefined &&
    reference.sourceRevision !== index.sourceRevision
  )
    differences.push(
      index.sourceRevision === undefined
        ? "The copied source revision cannot be verified because the active source does not provide one."
        : `Source revision: copied ${reference.sourceRevision}; current ${index.sourceRevision}.`,
    );
  if (
    reference.generatedAt !== undefined &&
    reference.generatedAt !== index.generatedAt
  )
    differences.push(
      index.generatedAt === undefined
        ? "The copied export time cannot be verified because the active source does not provide one."
        : `Generated at: copied ${reference.generatedAt}; current ${index.generatedAt}.`,
    );
  if (differences.length)
    return {
      status: "confirm",
      reference,
      result,
      differences,
      message:
        "This reference has a different or unverified data identity. You can locate the same cell using the current model, but this does not reproduce a historical score or switch data sources.",
    };
  return {
    status: "ready",
    reference,
    result,
    incompleteIdentity:
      reference.sourceMode === undefined ||
      reference.sourceRevision === undefined ||
      reference.generatedAt === undefined,
  };
}
