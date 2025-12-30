// app/client/lpa_consolidated/page.tsx

"use client";

import { useState, useEffect, useMemo, useCallback } from "react";

import { LPAData } from "@/src/lib/supabaseClient"; 
import { NameCountTable, NameCountData } from "@/components/name-count-table"; 

// Import all required shadcn components and icons
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { TrendingUp, Clock, AlertTriangle, RotateCcw } from "lucide-react";


// --- Constants for Filtering and Dependency (Same) ---
const REGIONS = ["All", "Central", "North", "South"];
const SEVERITIES = ["Critical", "Major", "Minor", "Warning"]; 

const SUB_REGION_MAP: Record<string, string[]> = {
  "Central": ["Central-2", "Central-3", "Central-5"],
  "North": ["North-1", "North-3", "North-4"],
  "South": ["South-1", "South-2", "South-3", "South-4"],
};
const ALL_SUB_REGIONS = ["All", ...Object.values(SUB_REGION_MAP).flat()];


// Helper for Severity Card styling (Same)
const getSeverityCardStyles = (severity: string) => {
    switch (severity.toLowerCase()) {
        case 'critical':
            return { color: 'text-red-400', border: 'border-red-600', icon: 'text-red-500' };
        case 'major':
            return { color: 'text-orange-400', border: 'border-orange-600', icon: 'text-orange-500' };
        case 'minor':
            return { color: 'text-yellow-400', border: 'border-yellow-600', icon: 'text-yellow-500' };
        case 'warning':
            return { color: 'text-blue-400', border: 'border-blue-600', icon: 'text-blue-500' };
        default:
            return { color: 'text-gray-400', border: 'border-gray-600', icon: 'text-gray-500' };
    }
}


export default function LPAClientDashboard() {
  const [data, setData] = useState<LPAData[]>([]); 
  const [loading, setLoading] = useState(true);
  
  const [regionFilter, setRegionFilter] = useState("All");
  const [subRegionFilter, setSubRegionFilter] = useState("All");
  const [nameSearch, setNameSearch] = useState("");
  const [severityFilters, setSeverityFilters] = useState<string[]>(SEVERITIES); 

  // --- Dynamic SubRegion Filter Logic (Same) ---
  const availableSubRegions = useMemo(() => {
    if (regionFilter === "All") {
      return ALL_SUB_REGIONS;
    }
    const regions = SUB_REGION_MAP[regionFilter] || [];
    return ["All", ...regions];
  }, [regionFilter]);
  
  useEffect(() => {
    // Reset subRegionFilter if the selected region changes and the current subRegionFilter is no longer valid
    if (subRegionFilter !== "All" && !availableSubRegions.includes(subRegionFilter)) {
      setSubRegionFilter("All");
    }
  }, [regionFilter, availableSubRegions, subRegionFilter]);

  // Function to fetch data from the API route (Single call now)
  const fetchData = useCallback(async () => {
    setLoading(true);
    
    const params = new URLSearchParams();
    if (regionFilter !== "All") params.append("region", regionFilter);
    if (subRegionFilter !== "All") params.append("subRegion", subRegionFilter);
    if (nameSearch) params.append("name", nameSearch);
    
    if (severityFilters.length > 0 && severityFilters.length < SEVERITIES.length) {
        params.append("severity", severityFilters.join(','));
    }

    const url = `/api/lpa_consolidated?${params.toString()}`;

    try {
      const response = await fetch(url, {
        // --- CRITICAL FIX: Add the Range Header for unlimited fetching ---
        headers: {
            // This is the PostgREST way to request a large range, 
            // bypassing the default server-side limit of 1000.
            'Range': '0-1000000' 
        }
      }); 
      const result = await response.json();
      if (response.ok) {
        setData(result); 
      } else {
        console.error("API Error:", result.error);
        setData([]);
      }
    } catch (e) {
      console.error("Fetch Error:", e);
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [regionFilter, subRegionFilter, nameSearch, severityFilters]); 
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  // --- Data Analyst Stats Calculation (Same) ---
  const stats = useMemo(() => {
    const totalRecords = data.length;
    const totalAging = data.reduce((acc, item) => acc + (item.Aging || 0), 0);
    const avgAging = totalRecords > 0 ? (totalAging / totalRecords).toFixed(1) : '0';
    
    const severityCount = data.reduce((acc, item) => {
        const severity = item.Severity || 'N/A';
        (acc as Record<string, number>)[severity] = ((acc as Record<string, number>)[severity] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const maxAging = data.reduce((max, item) => Math.max(max, item.Aging || 0), 0).toFixed(0);

    const highSeverityCount = (severityCount['Critical'] || 0) + (severityCount['Major'] || 0);

    return { totalRecords, avgAging, severityCount, maxAging, highSeverityCount };
  }, [data]);

  // --- Client-Side Aggregation for Name Count Table (Same) ---
  const nameCountData = useMemo(() => {
    const counts = data.reduce((acc, row) => {
        const name = row.Name || 'N/A';
        acc[name] = (acc[name] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const arrayData: NameCountData[] = Object.entries(counts).map(([name, count]) => ({
        name,
        count,
    }));

    return arrayData.sort((a, b) => b.count - a.count);
  }, [data]);
  
  // --- Filter Reset Function (Same) ---
  const resetFilters = () => {
    setRegionFilter("All");
    setSubRegionFilter("All");
    setSeverityFilters(SEVERITIES); 
    setNameSearch("");
  };

  const handleSeverityChange = (severity: string, isChecked: boolean) => {
      setSeverityFilters(prev => {
          if (isChecked) {
              return [...prev, severity];
          } else {
              return prev.filter(s => s !== severity);
          }
      });
  };


  return (
    <div className="min-h-screen p-8 lg:p-12 bg-gray-950 text-gray-50 font-sans"> 
      <div className="max-w-7xl mx-auto">
        
        {/* --- Header --- */}
        <h1 className="text-4xl font-extrabold mb-2 text-indigo-400">
          LPA Consolidated Dashboard
        </h1>
        <p className="text-lg text-gray-500 mb-6">
          Real-time insights and operational analysis of Last Packet Alerts.
        </p>
        <Separator className="mb-10 bg-gray-800" />

        {/* --- Filter Section --- */}
        <div className="flex flex-wrap items-end gap-4 p-6 rounded-xl bg-gray-900/70 border border-gray-800 shadow-lg mb-10">
          
            {/* Name Search Input */}
            <div className="flex flex-col space-y-2 flex-1 min-w-[200px] sm:min-w-[200px]">
                <label htmlFor="nameSearch" className="text-xs font-semibold uppercase text-gray-400">SEARCH BY NAME</label>
                <Input
                id="nameSearch"
                placeholder="Search LPA Name..."
                value={nameSearch}
                onChange={(e) => setNameSearch(e.target.value)}
                className="bg-gray-800 border-gray-700 text-gray-50 placeholder:text-gray-600 focus:ring-indigo-500 focus:border-indigo-500"
                />
            </div>

            {/* Region Filter Select */}
            <div className="flex flex-col space-y-2 min-w-[150px]">
                <label className="text-xs font-semibold uppercase text-gray-400">REGION</label>
                <Select value={regionFilter} onValueChange={setRegionFilter}>
                <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-50 focus:ring-indigo-500">
                    <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700 text-gray-50">
                    {REGIONS.map((region) => (
                    <SelectItem key={region} value={region}>{region}</SelectItem>
                    ))}
                </SelectContent>
                </Select>
            </div>

            {/* Sub Region Filter Select (CORRECTED LOGIC) */}
            <div className="flex flex-col space-y-2 min-w-[150px]">
                <label className="text-xs font-semibold uppercase text-gray-400">Sub Region</label>
                <Select value={subRegionFilter} onValueChange={setSubRegionFilter}>
                <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-50 focus:ring-indigo-500">
                    <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700 text-gray-50">
                    {/* Use the dynamically calculated availableSubRegions */}
                    {availableSubRegions.map((subregion) => (
                    <SelectItem key={subregion} value={subregion}>{subregion}</SelectItem>
                    ))}
                </SelectContent>
                </Select>
            </div>

       
            {/* Reset Button */}
            <div className="flex items-end h-[42px]">
                <Button 
                    variant="outline" 
                    onClick={resetFilters} 
                    className="bg-transparent border-indigo-600 text-indigo-400 hover:bg-indigo-900/30 hover:text-indigo-200 transition-colors"
                >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Reset Filters
                </Button>
            </div>
        </div>


        {/* --- Stats Section (8 Cards) --- */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            
            {/* Row 1: Main Stats (Same as before) */}
            <Card className="bg-gray-900 border-t-4 border-indigo-600 shadow-2xl shadow-indigo-900/10 hover:shadow-indigo-900/30 transition-shadow duration-300"> <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium text-indigo-300">Total Records</CardTitle><TrendingUp className="h-5 w-5 text-indigo-500" /></CardHeader><CardContent><div className="text-4xl font-bold text-gray-50">{stats.totalRecords}</div><p className="text-sm text-gray-500 mt-1">Total alerts in view</p></CardContent></Card>
            <Card className="bg-gray-900 border-t-4 border-blue-600 shadow-2xl shadow-blue-900/10 hover:shadow-blue-900/30 transition-shadow duration-300"> <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium text-blue-300">Avg. Aging (Days)</CardTitle><Clock className="h-5 w-5 text-blue-500" /></CardHeader><CardContent><div className="text-4xl font-bold text-gray-50">{stats.avgAging}</div><p className="text-sm text-gray-500 mt-1">Mean time since last occurrence</p></CardContent></Card>
            <Card className="bg-gray-900 border-t-4 border-red-600 shadow-2xl shadow-red-900/10 hover:shadow-red-900/30 transition-shadow duration-300"> <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium text-red-300">Max Aging (Days)</CardTitle><AlertTriangle className="h-5 w-5 text-red-500" /></CardHeader><CardContent><div className="text-4xl font-bold text-red-400">{stats.maxAging}</div><p className="text-sm text-gray-500 mt-1">Highest recorded aging</p></CardContent></Card>
            <Card className="bg-gray-900 border-t-4 border-yellow-600 shadow-2xl shadow-yellow-900/10 hover:shadow-yellow-900/30 transition-shadow duration-300"> <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium text-yellow-300">High Severity Count</CardTitle><AlertTriangle className="h-5 w-5 text-yellow-500" /></CardHeader><CardContent><div className="text-4xl font-bold text-yellow-400">{stats.highSeverityCount}</div><p className="text-sm text-gray-500 mt-1">Critical + Major alerts</p></CardContent></Card>
            
            <div className="col-span-4">
                <h3 className="text-lg font-semibold text-gray-400 mb-4 border-b border-gray-800 pb-2">Severity Breakdown</h3>
            </div>
            
            {/* Row 2: Severity Breakdown Cards (Same as before) */}
            {SEVERITIES.map(severity => {
                const style = getSeverityCardStyles(severity);
                return (
                    <Card 
                        key={severity}
                        className={`bg-gray-900 border-t-4 ${style.border} shadow-2xl shadow-black/10 hover:shadow-black/30 transition-shadow duration-300`}
                    >
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className={`text-sm font-medium ${style.color}`}>{severity} Count</CardTitle>
                            <AlertTriangle className={`h-5 w-5 ${style.icon}`} />
                        </CardHeader>
                        <CardContent>
                            <div className={`text-4xl font-bold ${style.color}`}>
                                {stats.severityCount[severity] || 0}
                            </div>
                            <p className="text-sm text-gray-500 mt-1">Total {severity} alerts</p>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
        
        {/* --- Data Visualization Section (Name Count Table) --- */}
        <div className="mt-8">
          <NameCountTable 
            data={nameCountData} 
            title={`Top LPA Names — Record Count (DESC) (${nameCountData.length} Unique Names)`}
          />
        </div>
      </div>
    </div>
  );
}