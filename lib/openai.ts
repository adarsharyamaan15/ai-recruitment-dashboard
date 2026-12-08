import OpenAI from "openai";

let client: OpenAI | null = null;

/** True when an OpenAI API key is configured for this deployment. */
export const isOpenAIConfigured = () => Boolean(process.env.OPENAI_API_KEY);

/**
 * Lazily create the shared OpenAI client.
 *
 * Returns `null` when OPENAI_API_KEY is not set so callers can fall back to
 * non-AI behaviour instead of crashing at import time (the SDK constructor
 * throws when the key is missing).
 */
export function getOpenAI(): OpenAI | null {
  if (!isOpenAIConfigured()) return null;
  if (!client) client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return client;
}
