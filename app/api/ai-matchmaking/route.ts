import { NextResponse } from "next/server";
import { AIMatchmaking } from "@/lib/ai-matchmaking";
import { runConsumerAiMatchmaking } from "@/lib/run-consumer-ai-matchmaking";

export async function POST(req: Request) {
  try {
    const { getServerSession } = await import("next-auth");
    const { authOptions } = await import("@/lib/auth");
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { formData, limit = 3 } = body as {
      formData?: Record<string, unknown>;
      limit?: number;
    };

    if (!formData || typeof formData !== "object") {
      return NextResponse.json(
        { error: "Form data is required" },
        { status: 400 }
      );
    }

    const result = await runConsumerAiMatchmaking(
      session.user.id,
      formData,
      typeof limit === "number" && limit > 0 ? limit : 3
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error, details: result.details },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      matches: result.matches,
      totalFound: result.totalFound,
      queryInsights: result.queryInsights,
      pricingSummary: result.pricingSummary,
    });
  } catch (error) {
    console.error("Error in AI matchmaking:", error);
    return NextResponse.json(
      {
        error: "Failed to find matches",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { getServerSession } = await import("next-auth");
    const { authOptions } = await import("@/lib/auth");
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "5", 10);

    const recommendations = await AIMatchmaking.getProviderRecommendations(
      session.user.id,
      limit
    );

    return NextResponse.json({
      success: true,
      recommendations,
    });
  } catch (error) {
    console.error("Error getting recommendations:", error);
    return NextResponse.json(
      { error: "Failed to get recommendations" },
      { status: 500 }
    );
  }
}
