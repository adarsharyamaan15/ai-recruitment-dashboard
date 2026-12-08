import { NextResponse } from "next/server";

const ALLOWED_TEXTS = new Set([
  "Hi! Are you ready for an interview?",
]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { text } = body;

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "Text is required" },
        { status: 400 }
      );
    }

    if (!ALLOWED_TEXTS.has(text)) {
      return NextResponse.json(
        { error: "Text not allowed" },
        { status: 403 }
      );
    }

    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey) {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 503 }
      );
    }

    const response = await fetch(
      `${process.env.TTS_URL || "https://api.openai.com/v1"}/audio/speech`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.TTS_NAME || "tts-1",
          input: text,
          voice: "alloy",
          speed: 1.0,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      console.error("OpenAI TTS API error:", errorData);
      return NextResponse.json(
        { error: "Failed to generate speech" },
        { status: 500 }
      );
    }

    const audioBlob = await response.blob();
    const audioBuffer = await audioBlob.arrayBuffer();
    const base64Audio = Buffer.from(audioBuffer).toString("base64");
    const audioDataUrl = `data:audio/mp3;base64,${base64Audio}`;

    return NextResponse.json({
      audioDataUrl,
      audioFormat: "mp3",
    });
  } catch (error) {
    console.error("Error in public TTS API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
