import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/src/lib/supabaseClient";

export async function GET() {
  try {
    const BATCH_SIZE = 1000;
    let allData: any[] = [];
    let from = 0;
    let hasMore = true;

    while (hasMore) {
      const { data, error } = await supabase
        .from("refueling_data_practice")
        .select("*")
        .range(from, from + BATCH_SIZE - 1)
        .order("Refueling_Time", { ascending: false })
        .order("Site_Name", { ascending: true }); // Stable sorting

      if (error) throw error;
      if (data && data.length > 0) {
        allData = [...allData, ...data];
        from += BATCH_SIZE;
        if (data.length < BATCH_SIZE) hasMore = false;
      } else {
        hasMore = false;
      }
    }
    return NextResponse.json(allData);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}