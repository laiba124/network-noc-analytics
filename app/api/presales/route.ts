import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/src/lib/supabaseClient"; // Ensure this matches your path

export async function GET() {
  try {
    const BATCH_SIZE = 1000;
    let allData: any[] = [];
    let from = 0;
    let hasMore = true;

    // Recursive loop to fetch all records beyond the 1000 limit
    while (hasMore) {
      const { data, error } = await supabase
        .from("feasibility_records")
        .select("*")
        .range(from, from + BATCH_SIZE - 1)
        .order("feasibility_feedback_date", { ascending: false })
        .order("id", { ascending: true }); // Stable sorting to prevent duplicates during batching

      if (error) throw error;

      if (data && data.length > 0) {
        allData = [...allData, ...data];
        from += BATCH_SIZE;

        // If we fetched fewer rows than the batch size, we've reached the end
        if (data.length < BATCH_SIZE) {
          hasMore = false;
        }
      } else {
        hasMore = false;
      }
    }

    return NextResponse.json(allData);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}