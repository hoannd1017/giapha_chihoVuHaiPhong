import { NextResponse } from "next/server";
import { getSupabase } from "@/utils/supabase/queries";

export const dynamic = "force-dynamic";

const TABLES = ["persons", "relationships", "custom_events"] as const;

export async function GET() {
  const supabase = await getSupabase();
  const results = await Promise.all(
    TABLES.map(async (table) => {
      const { error } = await supabase.from(table).select("id").limit(1);
      return { table, error: error?.message ?? null };
    }),
  );

  return NextResponse.json({
    ok: results.every((result) => result.error === null),
    results,
  });
}
