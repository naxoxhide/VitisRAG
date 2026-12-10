import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  InvalidVineImageError,
  runVineAnalysis,
} from "@/lib/analyze-vine-service";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await runVineAnalysis(body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof InvalidVineImageError) {
      return NextResponse.json(
        {
          code: err.code,
          error: err.message,
          detail: err.detail,
        },
        { status: 422 }
      );
    }
    if (err instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Payload de entrada inválido",
          issues: err.issues,
        },
        { status: 400 }
      );
    }
    const message =
      err instanceof Error ? err.message : "Error interno en /api/analyze-vine";
    console.error("[POST /api/analyze-vine]", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
