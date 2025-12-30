// app/api/lpa_consolidated/route.ts

import { NextRequest, NextResponse } from "next/server";
import { supabase, LPAData } from "@/src/lib/supabaseClient";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const region = searchParams.get("region");
  const subRegion = searchParams.get("subRegion");
  const name = searchParams.get("name");
  const severity = searchParams.get("severity");

  let allData: LPAData[] = [];
  let pageIndex = 0;
  const pageSize = 1000; // Fetch in chunks of 1000

  while (true) {
    const from = pageIndex * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from("LPA_consolidated")
      .select("*")
      .order("Aging", { ascending: false })
      .range(from, to);

    // --- Apply Filters ---
    if (region && region !== "All") {
      query = query.eq("Region", region);
    }
    if (subRegion && subRegion !== "All") {
      query = query.eq("SubRegion", subRegion);
    }
    if (name) {
      query = query.ilike("Name", `%${name}%`);
    }
    if (severity) {
      const severityArray = severity.split(',');
      if (severityArray.length > 0) {
          query = query.in("Severity", severityArray);
      }
    }

    // --- Execute Query ---
    const { data, error } = await query;

    if (error) {
      console.error("Supabase Detailed Query Error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (data) {
      allData = allData.concat(data);
    }

    // If the number of returned rows is less than the page size, it means we have reached the end.
    if (!data || data.length < pageSize) {
      break;
    }

    pageIndex++;
  }

  return NextResponse.json(allData);
}