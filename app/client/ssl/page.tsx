// app/client/ssl/page.tsx

'use client';

import { useEffect, useState } from 'react';
import { SSLData } from "@/src/lib/supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Zap } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

export default function SSLConsolidatedPage() {
  const [data, setData] = useState<SSLData[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        // Fetch data from your new API route
        const response = await fetch('/api/ssl');
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }

        const result: SSLData[] = await response.json();
        setData(result);
      } catch (err: any) {
        console.error("Fetch error:", err);
        setError(err.message || 'Failed to fetch data.');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  return (
    <div className="min-h-screen p-8 bg-gray-950 text-foreground">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-extrabold mb-2 text-gray-50 flex items-center">
          <Zap className="w-8 h-8 mr-3 text-yellow-500" /> SSL Sites Data
        </h1>
        <p className="text-lg text-gray-400 mb-6">
          Full dataset for SSL/Sites information, fetched reliably using recursive Supabase query.
        </p>
        
        <Separator className="mb-8 bg-gray-700" />

        <Card className="bg-gray-900 border border-gray-800">
          <CardHeader>
            <CardTitle className="text-xl text-gray-100">
              Total Entries: {loading ? '...' : data?.length ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading && <p className="text-yellow-400">Loading all SSL/Sites data...</p>}
            {error && <p className="text-red-500">Error: {error}</p>}
            
            {/* Display table if data is loaded and available */}
            {data && data.length > 0 && (
              <div className="overflow-x-auto max-h-[70vh] rounded-lg border border-gray-700">
                <Table className="min-w-full">
                  <TableHeader className="sticky top-0 bg-gray-800/90 backdrop-blur-sm">
                    <TableRow className="hover:bg-gray-800/90 border-gray-700">
                      <TableHead className="text-gray-300">Site Name</TableHead>
                      <TableHead className="text-gray-300">Region</TableHead>
                      <TableHead className="text-gray-300">Sub-Region</TableHead>
                      <TableHead className="text-gray-300">District</TableHead>
                      <TableHead className="text-gray-300">On Air Date</TableHead>
                      <TableHead className="text-gray-300">Classification</TableHead>
                      <TableHead className="text-gray-300">Coordinates</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.slice(0, 100).map((item, index) => ( // Display only first 100 for brevity
                      <TableRow key={item.id} className="text-gray-400 even:bg-gray-900 odd:bg-gray-800/50 hover:bg-gray-800 border-gray-700">
                        <TableCell className="font-medium text-gray-200">{item.SiteName}</TableCell>
                        <TableCell>{item.Region}</TableCell>
                        <TableCell>{item.SubRegion}</TableCell>
                        <TableCell>{item.District}</TableCell>
                        <TableCell>{item.OnAirDate?.split('T')[0]}</TableCell>
                        <TableCell>{item.SiteClassification}</TableCell>
                        <TableCell>{item.Latitude}, {item.Longitude}</TableCell>
                      </TableRow>
                    ))}
                    {data.length > 100 && (
                        <TableRow>
                            <TableCell colSpan={7} className="text-center text-gray-500">
                                ... Showing first 100 of {data.length} entries.
                            </TableCell>
                        </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
            {!loading && !data?.length && !error && (
                <p className="text-gray-500">No data found in the SSL table.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}