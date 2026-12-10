import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

const DeleteQuerySchema = z.object({
  block_id: z.string().uuid("block_id debe ser un UUID válido"),
});

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = DeleteQuerySchema.safeParse({
      block_id: searchParams.get("block_id"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parámetro block_id inválido", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdminClient();
    const { error } = await supabase
      .from("inspections")
      .delete()
      .eq("block_id", parsed.data.block_id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ cleared: true, block_id: parsed.data.block_id });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error limpiando inspecciones";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
