import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const audioFile = formData.get("audio") as File;

    if (!audioFile) {
      return NextResponse.json(
        { error: "Audio file is required" },
        { status: 400 }
      );
    }

    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey) {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 503 }
      );
    }

    // Get file properties
    const originalType = audioFile.type || "";
    const originalName = audioFile.name || "";
    
    // Determine the correct file extension based on the original file type
    // OpenAI Whisper requires the extension to match the actual format
    let fileName = "audio.webm";
    if (originalName.endsWith(".webm")) {
      fileName = "audio.webm";
    } else if (originalName.endsWith(".wav")) {
      fileName = "audio.wav";
    } else if (originalName.endsWith(".mp3")) {
      fileName = "audio.mp3";
    } else if (originalName.endsWith(".m4a")) {
      fileName = "audio.m4a";
    } else if (originalName.endsWith(".ogg") || originalName.endsWith(".oga")) {
      fileName = "audio.ogg";
    } else if (originalName.endsWith(".flac")) {
      fileName = "audio.flac";
    } else if (originalName.endsWith(".mp4") || originalName.endsWith(".mpeg") || originalName.endsWith(".mpga")) {
      fileName = "audio.mp3";
    } else if (originalType.includes("webm")) {
      fileName = "audio.webm";
    } else if (originalType.includes("wav")) {
      fileName = "audio.wav";
    } else if (originalType.includes("mp3") || originalType.includes("mpeg")) {
      fileName = "audio.mp3";
    } else if (originalType.includes("m4a") || originalType.includes("mp4")) {
      fileName = "audio.m4a";
    } else if (originalType.includes("ogg")) {
      fileName = "audio.ogg";
    } else if (originalType.includes("flac")) {
      fileName = "audio.flac";
    }
    
    // Use manual fetch approach - more reliable for file uploads
    // Create a new FormData with the file stream
    const openaiFormData = new FormData();
    
    // Get the file as a stream and append it directly
    // If the original file has a valid extension, use it directly
    // Otherwise, create a new File with the correct extension
    let fileToSend: File;
    if (originalName && (originalName.endsWith(".webm") || originalName.endsWith(".wav") || 
        originalName.endsWith(".mp3") || originalName.endsWith(".m4a") || 
        originalName.endsWith(".ogg") || originalName.endsWith(".flac") ||
        originalName.endsWith(".mp4") || originalName.endsWith(".mpeg") || originalName.endsWith(".mpga") ||
        originalName.endsWith(".oga"))) {
      // Use original file - it should have the correct format
      fileToSend = audioFile;
    } else {
      // Create new File with correct extension
      // Read the file as arrayBuffer and create a new File
      const arrayBuffer = await audioFile.arrayBuffer();
      const blob = new Blob([arrayBuffer], { type: originalType || "audio/webm" });
      fileToSend = new File([blob], fileName, { type: originalType || "audio/webm" });
    }
    
    // Append file to form data with explicit filename
    // The third parameter (filename) is crucial for OpenAI to recognize the format
    openaiFormData.append("file", fileToSend, fileName);
    openaiFormData.append("model", process.env.STT_NAME || "whisper-1");
    openaiFormData.append("language", "en");

    try {
      const response = await fetch(`${process.env.STT_URL || "https://api.openai.com/v1"}/audio/transcriptions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiApiKey}`,
          // Don't set Content-Type - let fetch set it with boundary for multipart/form-data
        },
        body: openaiFormData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText };
        }
        console.error("OpenAI Whisper API error:", {
          status: response.status,
          statusText: response.statusText,
          error: errorData,
          fileName: fileName,
          fileType: originalType,
          originalFileName: originalName,
          fileSize: audioFile.size
        });
        throw new Error(errorData.error?.message || "Failed to transcribe audio");
      }

      const data = await response.json();
      const transcript = data.text || "";
      return NextResponse.json({ transcript });
    } catch (error: any) {
      console.error("Error in STT API:", error);
      const errorMessage = error?.message || error?.error?.message || "Internal server error";
      return NextResponse.json(
        { error: errorMessage },
        { status: error?.status || 500 }
      );
    }
  } catch (error: any) {
    console.error("Error in STT API:", error);
    const errorMessage = error?.message || error?.error?.message || "Internal server error";
    return NextResponse.json(
      { error: errorMessage },
      { status: error?.status || 500 }
    );
  }
}
