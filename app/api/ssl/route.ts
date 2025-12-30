// app/api/ssl/route.ts

import { NextRequest, NextResponse } from "next/server";
import { supabase, SSLData } from "@/src/lib/supabaseClient"; 

const PAGE_SIZE = 1000;

/**
 * Recursively fetches all data from the Supabase table.
 */
async function fetchAllData(
  initialQuery: any, 
  offset: number = 0,
  accumulatedData: SSLData[] = []
): Promise<{ data: SSLData[] | null, error: any }> {
  
  const pageQuery = initialQuery.range(offset, offset + PAGE_SIZE - 1);
  const { data: pageData, error } = await pageQuery;

  if (error) {
    return { data: null, error };
  }

  if (!pageData || pageData.length === 0) {
    return { data: accumulatedData, error: null };
  }

  const newData = [...accumulatedData, ...pageData];

  if (pageData.length < PAGE_SIZE) {
    return { data: newData as SSLData[], error: null };
  } else {
    return fetchAllData(initialQuery, offset + PAGE_SIZE, newData);
  }
}


export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const region = searchParams.get("region");
  const siteName = searchParams.get("siteName"); 

  let baseQuery = supabase
    .from("SSL") // *** Targeting the SSL table ***
    .select("*") 
    .order("SiteName", { ascending: true }); 

  // --- Apply Filters ---
  if (region && region !== "All") {
    baseQuery = baseQuery.eq("Region", region);
  }
  if (siteName) {
    baseQuery = baseQuery.ilike("SiteName", `%${siteName}%`);
  }

  const { data, error } = await fetchAllData(baseQuery);

  if (error) {
    console.error("Supabase SSL Query Error:", error); 
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data as SSLData[]);
}