export type MergeBriefFocus = {
  /** Shown to the model so it changes only what the user selected */
  label: string;
};

/**
 * Merge a follow-up note into the running project brief (for session refinements).
 * Optional `focus` keeps the merge scoped (e.g. only the working brief wording).
 */
export async function mergeBriefWithFollowUp(
  previousBrief: string,
  followUp: string,
  focus?: MergeBriefFocus
): Promise<{ mergedBrief: string; titleHint?: string }> {
  const prev = previousBrief.trim();
  const next = followUp.trim();
  if (!next) {
    return { mergedBrief: prev || "" };
  }
  if (!prev) {
    return {
      mergedBrief: next,
      titleHint: next.split(/[.?\n]/)[0]?.slice(0, 60)?.trim() || "New search",
    };
  }

  const scopeLine = focus?.label
    ? `\n\nThe user is refining ONLY this part of the brief: "${focus.label}". Integrate their note with minimal change elsewhere; preserve unrelated content.`
    : "";

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    const tag = focus?.label ? `\n\n[${focus.label}]` : "";
    return {
      mergedBrief: `${prev}${tag}\n${next}`,
      titleHint: prev.split(/[.?\n]/)[0]?.slice(0, 60)?.trim(),
    };
  }

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              'You merge a client\'s running project brief with a new message. Return ONLY JSON: {"mergedBrief":"single consolidated paragraph under 3500 chars","titleHint":"6 words max for sidebar label"}. Preserve concrete details; no invented facts.' +
              (focus?.label
                ? ` The user is refining ONLY: "${focus.label}". Apply their note there; avoid rewriting unrelated parts of the brief.`
                : ""),
          },
          {
            role: "user",
            content: `Previous brief:\n---\n${prev.slice(0, 8000)}\n---\n\nNew message:\n---\n${next.slice(0, 4000)}\n---${scopeLine}`,
          },
        ],
        temperature: 0.35,
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      return {
        mergedBrief: `${prev}\n\nAdditional context from you: ${next}`,
        titleHint: prev.split(/[.?\n]/)[0]?.slice(0, 60)?.trim(),
      };
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = json.choices?.[0]?.message?.content;
    if (!raw) {
      return {
        mergedBrief: `${prev}\n\nAdditional context from you: ${next}`,
      };
    }

    const parsed = JSON.parse(raw) as {
      mergedBrief?: string;
      titleHint?: string;
    };
    const merged =
      typeof parsed.mergedBrief === "string" && parsed.mergedBrief.trim()
        ? parsed.mergedBrief.trim().slice(0, 4000)
        : `${prev}\n\n${next}`;
    const titleHint =
      typeof parsed.titleHint === "string"
        ? parsed.titleHint.trim().slice(0, 80)
        : undefined;

    return { mergedBrief: merged, titleHint };
  } catch {
    return {
      mergedBrief: `${prev}\n\nAdditional context from you: ${next}`,
    };
  }
}
