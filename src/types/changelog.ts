import type { Asset } from "@/types/asset";
import type { SingleBuild } from "@/types/builds";
import type { SingleItem } from "@/types/single-item";
import type { SingleOffer } from "@/types/single-offer";

export type ChangelogContextType = "offer" | "item" | "asset" | "build" | "sandbox";

export type ChangelogActionType = "insert" | "update" | "delete";

export interface ChangelogChange {
  changeType: ChangelogActionType;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  oldValueRaw?: string | null;
  newValueRaw?: string | null;
}

export type ChangelogDocument =
  | SingleOffer
  | SingleItem
  | SingleBuild
  | Asset
  | Record<string, unknown>
  | null
  | undefined;

export interface ChangelogMetadata {
  contextType: ChangelogContextType | string;
  contextId: string;
  changes: ChangelogChange[];
  context?: ChangelogDocument;
}

export interface ChangelogEntry {
  _id: string;
  timestamp: string;
  metadata: ChangelogMetadata;
  document?: ChangelogDocument;
}

export function resolveChangelogDocument(
  entry: Pick<ChangelogEntry, "document" | "metadata">,
): ChangelogDocument {
  return entry.document ?? entry.metadata?.context ?? null;
}

export interface ChangelogStats {
  dailyChanges: DailyChanges;
  weekdayChanges: WeekdayChanges;
  changeTypes: ChangeTypes;
  changeFields: ChangeFields;
}

type ChangeDayType = `${string}-${string}-${string}`;

export interface DailyChanges {
  [key: ChangeDayType]: number;
}

export interface WeekdayChanges {
  [key: string]: number;
}

export interface ChangeTypes {
  update: number;
  delete: number;
  insert: number;
}

export interface ChangeFields {
  [key: string]: number;
}
