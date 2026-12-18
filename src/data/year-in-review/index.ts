import snapshot2026 from "./2026.json";
import { YearInReviewSnapshotSchema, type YearInReviewSnapshot } from "@/types/year-in-review";
import type { SupportedReviewYear } from "@/lib/year-in-review";

const SNAPSHOTS: Record<SupportedReviewYear, YearInReviewSnapshot> = {
  2026: YearInReviewSnapshotSchema.parse(snapshot2026),
};

export function getYearInReviewSnapshot(year: SupportedReviewYear): YearInReviewSnapshot {
  return SNAPSHOTS[year];
}
