import type {
  MatchmakingMatchApi,
  PricingSummary,
  QueryInsights,
} from "@/types/ai-matchmaking";

/** Snapshot stored on assistant turns and in latestSnapshot */
export interface AiMatchResultSnapshot {
  matches: MatchmakingMatchApi[];
  queryInsights: QueryInsights;
  pricingSummary: PricingSummary;
  mergedBrief: string;
  totalFound: number;
  /** Intake fields from last run (refinements merge projectDescription into this) */
  formData?: Record<string, unknown>;
}

export interface AiMatchSessionMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  snapshot?: AiMatchResultSnapshot;
}

export function parseSessionMessages(raw: unknown): AiMatchSessionMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (m): m is AiMatchSessionMessage =>
      m != null &&
      typeof m === "object" &&
      typeof (m as AiMatchSessionMessage).id === "string" &&
      ((m as AiMatchSessionMessage).role === "user" ||
        (m as AiMatchSessionMessage).role === "assistant") &&
      typeof (m as AiMatchSessionMessage).content === "string"
  );
}
