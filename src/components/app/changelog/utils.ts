import { DateTime } from "luxon";
import { calculateSize } from "@/lib/calculate-size";
import { localizeHref } from "@/lib/paraglide-strategy";
import type { ChangelogActionType, ChangelogChange, ChangelogDocument } from "@/types/changelog";
import { parseKeyImage } from "@/utils/parse-key-image";

const NOISY_FIELDS = new Set(["lastModifiedDate"]);

export function isNoisyField(field: string): boolean {
  return NOISY_FIELDS.has(field);
}

/**
 * Scry search hits set `oldValue`/`newValue` to `null` for complex object/array fields
 * and store the JSON-stringified payload in `oldValueRaw`/`newValueRaw`.
 */
export function resolveChangeValue(value: unknown, rawValue?: string | null): unknown {
  if (value !== null && value !== undefined) return value;
  if (typeof rawValue !== "string" || rawValue.length === 0) return value;
  try {
    return JSON.parse(rawValue);
  } catch {
    return rawValue;
  }
}

/**
 * Normalizes raw Scry values, pairs keyImages insert + delete of the same media type into an update,
 * and sorts meaningful changes ahead of noisy metadata fields.
 */
export function correctChanges(changes: ChangelogChange[]): ChangelogChange[] {
  const hydratedChanges: ChangelogChange[] = changes.map((change) => ({
    ...change,
    oldValue: resolveChangeValue(change.oldValue, change.oldValueRaw),
    newValue: resolveChangeValue(change.newValue, change.newValueRaw),
  }));

  const getKeyImageType = (value: unknown): string | null => {
    if (!value || typeof value !== "object") return null;
    const maybeType = (value as { type?: unknown }).type;
    return typeof maybeType === "string" ? maybeType : null;
  };

  const inserts: ChangelogChange[] = [];
  const deletes: ChangelogChange[] = [];
  const others: ChangelogChange[] = [];

  for (const change of hydratedChanges) {
    if (change.field === "keyImages") {
      if (change.changeType === "insert") {
        inserts.push(change);
      } else if (change.changeType === "delete") {
        deletes.push(change);
      } else {
        others.push(change);
      }
    } else {
      others.push(change);
    }
  }

  const updatedChanges: ChangelogChange[] = [];
  const usedDeletes = new Set<ChangelogChange>();

  for (const insert of inserts) {
    const newValueType = getKeyImageType(insert.newValue);
    if (!newValueType) {
      updatedChanges.push(insert);
      continue;
    }

    const matchingDelete = deletes.find(
      (del) => !usedDeletes.has(del) && getKeyImageType(del.oldValue) === newValueType,
    );

    if (matchingDelete) {
      updatedChanges.push({
        changeType: "update",
        field: "keyImages",
        oldValue: matchingDelete.oldValue,
        newValue: insert.newValue,
      });
      usedDeletes.add(matchingDelete);
    } else {
      updatedChanges.push(insert);
    }
  }

  for (const del of deletes) {
    if (!usedDeletes.has(del)) {
      updatedChanges.push(del);
    }
  }

  updatedChanges.push(...others);

  return updatedChanges.sort((a, b) => {
    const aNoisy = isNoisyField(a.field) ? 1 : 0;
    const bNoisy = isNoisyField(b.field) ? 1 : 0;
    if (aNoisy !== bNoisy) return aNoisy - bNoisy;

    if (a.field === b.field) {
      if (a.changeType === b.changeType) {
        return String(a.oldValue ?? "").localeCompare(String(b.oldValue ?? ""));
      }
      return a.changeType.localeCompare(b.changeType);
    }

    return a.field.localeCompare(b.field);
  });
}

export function countChangeActions(
  changes: ChangelogChange[],
): Record<ChangelogActionType, number> {
  const counts: Record<ChangelogActionType, number> = {
    insert: 0,
    update: 0,
    delete: 0,
  };

  for (const change of changes) {
    if (change.changeType in counts) {
      counts[change.changeType] += 1;
    }
  }

  return counts;
}

export function formatFieldLabel(field: string): string {
  const parts = field
    .split(".")
    .map((segment) => {
      const spaced = segment
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .trim();
      if (!spaced) return segment;
      return spaced.charAt(0).toUpperCase() + spaced.slice(1);
    })
    .filter(Boolean);

  return parts.length > 0 ? parts.join(" · ") : field;
}

export interface ChangelogEntityInfo {
  title: string;
  href: string | null;
  thumbnailUrl: string | null;
  subtitle: string | null;
}

const PREFERRED_IMAGE_TYPES = [
  "OfferImageWide",
  "DieselGameBox",
  "DieselStoreFrontWide",
  "Thumbnail",
  "OfferImageTall",
  "DieselGameBoxTall",
];

function extractThumbnailUrl(doc: ChangelogDocument): string | null {
  if (!doc || typeof doc !== "object" || !("keyImages" in doc)) return null;
  const keyImages = (doc as { keyImages?: unknown }).keyImages;
  if (!Array.isArray(keyImages) || keyImages.length === 0) return null;

  const validImages = keyImages.filter((img): img is { type: string; url: string; md5?: string } =>
    Boolean(img && typeof img === "object" && typeof (img as { url?: unknown }).url === "string"),
  );
  if (validImages.length === 0) return null;

  const preferred =
    PREFERRED_IMAGE_TYPES.map((t) => validImages.find((img) => img.type === t)).find(Boolean) ??
    validImages[0];

  const parsed = parseKeyImage({
    type: preferred.type ?? "image",
    url: preferred.url,
    md5: preferred.md5 ?? "thumb",
  });

  if (parsed.mediaType === "video") {
    return parsed.coverUrl ?? null;
  }
  return parsed.imageUrl ?? null;
}

export function getChangelogEntityInfo(
  contextType: string,
  contextId: string,
  doc: ChangelogDocument,
): ChangelogEntityInfo {
  const record = doc && typeof doc === "object" ? (doc as Record<string, unknown>) : null;
  const rawTitle =
    (typeof record?.title === "string" && record.title.trim()) ||
    (typeof record?.name === "string" && record.name.trim()) ||
    (typeof record?.appName === "string" && record.appName.trim()) ||
    (typeof record?.buildVersion === "string" && record.buildVersion.trim()) ||
    null;

  let href: string | null = null;
  switch (contextType) {
    case "offer":
      href = localizeHref(`/offers/${contextId}`);
      break;
    case "item":
      href = localizeHref(`/items/${contextId}`);
      break;
    case "sandbox":
      href = localizeHref(`/sandboxes/${contextId}`);
      break;
    case "build":
      href = localizeHref(`/builds/${contextId}`);
      break;
    case "asset": {
      const itemId = typeof record?.itemId === "string" ? record.itemId : null;
      href = itemId ? localizeHref(`/items/${itemId}`) : null;
      break;
    }
    default:
      href = null;
  }

  const subtitle =
    (typeof record?.namespace === "string" && record.namespace) ||
    (typeof record?.platform === "string" && record.platform) ||
    (rawTitle ? contextId : null);

  return {
    title: rawTitle ?? contextId,
    href,
    thumbnailUrl: extractThumbnailUrl(doc),
    subtitle,
  };
}

export function formatAbsoluteTime(isoTimestamp: string, locale: string, timezone: string): string {
  const dt = DateTime.fromISO(isoTimestamp, { zone: timezone });
  if (!dt.isValid) return isoTimestamp;
  return dt.setLocale(locale || "en-US").toLocaleString({
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

export function formatRelativeTime(isoTimestamp: string, locale: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;

  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);
  const rtf = new Intl.RelativeTimeFormat(locale || "en-US", { numeric: "auto" });

  if (absSeconds < 60) return rtf.format(diffSeconds, "second");
  const diffMinutes = Math.round(diffSeconds / 60);
  if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, "minute");
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, "hour");
  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) return rtf.format(diffDays, "day");
  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) return rtf.format(diffMonths, "month");
  return rtf.format(Math.round(diffMonths / 12), "year");
}

export function formatDateDelta(oldIso: string, newIso: string): string | null {
  const oldDt = DateTime.fromISO(oldIso);
  const newDt = DateTime.fromISO(newIso);
  if (!oldDt.isValid || !newDt.isValid) return null;

  const diffMs = newDt.toMillis() - oldDt.toMillis();
  if (diffMs === 0) return null;

  const sign = diffMs > 0 ? "+" : "-";
  const absSeconds = Math.abs(diffMs) / 1000;
  if (absSeconds < 60) return `${sign}${Math.round(absSeconds)}s`;
  const absMinutes = absSeconds / 60;
  if (absMinutes < 60) return `${sign}${Math.round(absMinutes)}m`;
  const absHours = absMinutes / 60;
  if (absHours < 48) return `${sign}${Math.round(absHours)}h`;
  const absDays = absHours / 24;
  if (absDays < 365) return `${sign}${Math.round(absDays)}d`;
  return `${sign}${(absDays / 365).toFixed(1)}y`;
}

export function formatByteDelta(oldBytes: number, newBytes: number): string | null {
  if (!Number.isFinite(oldBytes) || !Number.isFinite(newBytes)) return null;
  const diff = newBytes - oldBytes;
  if (diff === 0) return null;
  const sign = diff > 0 ? "+" : "-";
  return `${sign}${calculateSize(Math.abs(diff))}`;
}

export interface DiffToken {
  type: "equal" | "removed" | "added";
  value: string;
}

const MAX_DIFF_TOKENS = 240;

/**
 * Lightweight word-level LCS diff for human-readable inline string comparisons.
 * Falls back to full replace when strings are very large to keep rendering instant.
 */
export function computeWordDiff(oldText: string, newText: string): DiffToken[] {
  if (oldText === newText) return [{ type: "equal", value: newText }];
  if (!oldText) return [{ type: "added", value: newText }];
  if (!newText) return [{ type: "removed", value: oldText }];

  const oldTokens = oldText.split(/(\s+)/);
  const newTokens = newText.split(/(\s+)/);

  if (oldTokens.length > MAX_DIFF_TOKENS || newTokens.length > MAX_DIFF_TOKENS) {
    return [
      { type: "removed", value: oldText },
      { type: "added", value: newText },
    ];
  }

  const m = oldTokens.length;
  const n = newTokens.length;
  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (oldTokens[i] === newTokens[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const raw: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (oldTokens[i] === newTokens[j]) {
      raw.push({ type: "equal", value: oldTokens[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: "removed", value: oldTokens[i] });
      i += 1;
    } else {
      raw.push({ type: "added", value: newTokens[j] });
      j += 1;
    }
  }

  while (i < m) {
    raw.push({ type: "removed", value: oldTokens[i] });
    i += 1;
  }
  while (j < n) {
    raw.push({ type: "added", value: newTokens[j] });
    j += 1;
  }

  // Merge adjacent tokens of the same type
  const merged: DiffToken[] = [];
  for (const token of raw) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === token.type) {
      prev.value += token.value;
    } else {
      merged.push({ ...token });
    }
  }
  return merged;
}

export interface ChangelogDayGroup<T> {
  key: string;
  label: string;
  isToday: boolean;
  isYesterday: boolean;
  items: T[];
}

export function groupChangelogByDay<T extends { timestamp: string }>(
  entries: T[],
  locale: string,
  timezone: string,
  labels: { today: string; yesterday: string },
): ChangelogDayGroup<T>[] {
  const now = DateTime.now().setZone(timezone);
  const todayKey = now.toISODate();
  const yesterdayKey = now.minus({ days: 1 }).toISODate();

  const groups = new Map<string, ChangelogDayGroup<T>>();

  for (const entry of entries) {
    const dt = DateTime.fromISO(entry.timestamp, { zone: timezone });
    const key = dt.isValid ? (dt.toISODate() ?? "unknown") : "unknown";
    let group = groups.get(key);
    if (!group) {
      const isToday = key === todayKey;
      const isYesterday = key === yesterdayKey;
      const formattedDate = dt.isValid
        ? dt.setLocale(locale || "en-US").toLocaleString({
            weekday: "short",
            month: "short",
            day: "numeric",
            year: dt.year === now.year ? undefined : "numeric",
          })
        : key;

      group = {
        key,
        label: isToday ? labels.today : isYesterday ? labels.yesterday : formattedDate,
        isToday,
        isYesterday,
        items: [],
      };
      groups.set(key, group);
    }
    group.items.push(entry);
  }

  return Array.from(groups.values());
}
