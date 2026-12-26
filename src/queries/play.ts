import { queryOptions } from "@tanstack/react-query";
import type {
  PlayDailyData,
  PlayGuessResponse,
  PlayMode,
  PlayPoolItem,
  PlayStatsResponse,
  PlaySyncEntry,
  PlaySyncResponse,
} from "@/types/play";

export class PlayApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "PlayApiError";
    this.status = status;
    this.code = code;
  }
}

async function fetchPlayApi<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/play${path}`, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const record =
      payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
    const code = typeof record?.code === "string" ? record.code : "PLAY_API_ERROR";
    const detail =
      typeof record?.detail === "string"
        ? record.detail
        : typeof record?.title === "string"
          ? record.title
          : `Request failed with status ${response.status}`;
    throw new PlayApiError(response.status, code, detail);
  }

  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as { data: T }).data;
  }

  return payload as T;
}

export const playPoolQueryOptions = () =>
  queryOptions({
    queryKey: ["play", "pool"] as const,
    queryFn: async () => {
      const data = await fetchPlayApi<{ items: PlayPoolItem[] }>("/pool");
      return data.items;
    },
    staleTime: 5 * 60_000,
  });

export const playDailyQueryOptions = (date?: string) =>
  queryOptions({
    queryKey: ["play", "daily", date ?? "today"] as const,
    queryFn: () => {
      const query = date ? `?date=${encodeURIComponent(date)}` : "";
      return fetchPlayApi<PlayDailyData>(`/daily${query}`);
    },
    staleTime: 30_000,
    retry: 1,
  });

export const playStatsQueryOptions = (enabled: boolean) =>
  queryOptions({
    queryKey: ["play", "stats"] as const,
    queryFn: () => fetchPlayApi<PlayStatsResponse>("/stats"),
    enabled,
    staleTime: 30_000,
  });

export async function submitPlayGuessApi(payload: {
  mode: PlayMode;
  offerId: string;
  date?: string;
  previousGuesses?: string[];
}): Promise<PlayGuessResponse> {
  return fetchPlayApi<PlayGuessResponse>("/guess", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function syncPlayProgressApi(entries: PlaySyncEntry[]): Promise<PlaySyncResponse> {
  return fetchPlayApi<PlaySyncResponse>("/sync", {
    method: "POST",
    body: JSON.stringify({ entries }),
  });
}
