"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { 
  ChartConfig, 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent 
} from "@/components/ui/chart";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Cell, ResponsiveContainer 
} from "recharts";
import { 
  Calendar as CalendarIcon, RefreshCcw, TrendingUp, 
  CheckCircle2, XCircle, ListOrdered, FilterX, BarChart3
} from "lucide-react";
import { format, parseISO, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import { DateRange } from "react-day-picker";

// 1. Chart Configuration
const chartConfig = {
  count: {
    label: "Feasibilities",
    color: "#6366f1",
  },
} satisfies ChartConfig;

interface FeasibilityRecord {
  id: number;
  customer_name: string;
  account_region: string;
  required_bw: string | number;
  current_status: string;
  spoke_site_city: string;
  feasibility_feedback_date: string;
}

export default function PresalesPage() {
  const [data, setData] = useState<FeasibilityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  // Default range: empty (shows all) or you can set a default
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/presales");
      const result = await response.json();
      setData(result);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const analytics = useMemo(() => {
    // 1. Filter data based on Date Range
    const filteredData = data.filter((item) => {
      if (!item.feasibility_feedback_date) return false;
      if (!dateRange?.from) return true; // If no date selected, show all

      const itemDate = parseISO(item.feasibility_feedback_date);
      
      if (dateRange.from && dateRange.to) {
        return isWithinInterval(itemDate, { 
          start: startOfDay(dateRange.from), 
          end: endOfDay(dateRange.to) 
        });
      }
      
      // If only 'from' is selected, filter for that specific day
      if (dateRange.from) {
        return format(itemDate, "yyyy-MM-dd") === format(dateRange.from, "yyyy-MM-dd");
      }

      return true;
    });

    // 2. Daily counts for Charting based on filtered data
    const dailyMap: Record<string, number> = {};
    filteredData.forEach(item => {
      const d = item.feasibility_feedback_date.split(' ')[0];
      dailyMap[d] = (dailyMap[d] || 0) + 1;
    });

    const chartData = Object.entries(dailyMap).map(([day, count]) => ({
      day: format(parseISO(day), "MMM dd"),
      count
    })).sort((a,b) => a.day.localeCompare(b.day));

    // KPI Logic
    const totalCount = filteredData.length;
    // Assuming 22 working days for the logic, or adjust based on range length
    const avg = totalCount > 0 ? (totalCount / (chartData.length || 1)) : 0;
    const isTargetAchieved = avg >= 60;

    return { filteredData, chartData, totalCount, avg, isTargetAchieved };
  }, [data, dateRange]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-950">
        <RefreshCcw className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 p-6 text-gray-100 font-sans">
      <div className="mx-auto max-w-7xl space-y-6">
        
        {/* Header and Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-500 uppercase">
              Presales Dashboard
            </h1>
            <p className="text-gray-400 text-sm font-medium italic tracking-wide">Target: 60 feasibilities / day</p>
          </div>

          <div className="flex items-center gap-3">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("w-[280px] justify-start text-left bg-gray-900 border-gray-800 text-xs", !dateRange && "text-muted-foreground")}>
                  <CalendarIcon className="mr-2 h-4 w-4 text-indigo-400" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "LLL dd, y") } - {format(dateRange.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(dateRange.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Select Date Range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-gray-900 border-gray-800" align="end">
                <CalendarComponent 
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={2}
                  className="text-white"
                />
              </PopoverContent>
            </Popover>

            {dateRange && (
                <Button variant="ghost" size="icon" onClick={() => setDateRange(undefined)} className="hover:bg-gray-800">
                    <FilterX className="h-4 w-4 text-red-400"/>
                </Button>
            )}
            
            <Button variant="outline" size="icon" onClick={fetchData} className="border-gray-800 bg-gray-900">
              <RefreshCcw className="h-4 w-4 text-gray-400" />
            </Button>
          </div>
        </div>

        {/* 3-Column Key Metrics Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard 
            title="Total Records" 
            value={analytics.totalCount} 
            icon={<ListOrdered size={24}/>} 
            color="indigo" 
            subtext="Count for selected period"
          />
          
          <StatCard 
            title="Daily Avg" 
            value={analytics.avg.toFixed(1)} 
            icon={<TrendingUp size={24}/>} 
            color={analytics.isTargetAchieved ? "green" : "red"}
            subtext={analytics.isTargetAchieved ? "TARGET ACHIEVED" : "BELOW DAILY TARGET"}
          />

          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={cn(
              "rounded-2xl border-none shadow-2xl flex flex-col items-center justify-center p-6 text-center",
              analytics.isTargetAchieved ? "bg-green-500/10" : "bg-red-500/10"
            )}
          >
            {analytics.isTargetAchieved ? (
              <CheckCircle2 className="text-green-500 h-12 w-12 mb-2 animate-pulse" />
            ) : (
              <XCircle className="text-red-500 h-12 w-12 mb-2" />
            )}
            <h3 className={cn("text-2xl font-black uppercase tracking-tighter", analytics.isTargetAchieved ? "text-green-500" : "text-red-500")}>
              {analytics.isTargetAchieved ? "TARGET MET" : "TARGET FAILED"}
            </h3>
            <p className="text-[10px] text-gray-400 mt-1 font-bold tracking-[0.2em]">KPI STATUS</p>
          </motion.div>
        </div>

        {/* Daily Performance Chart */}
        <Card className="bg-gray-900 border-gray-800 p-6 shadow-2xl overflow-hidden">
          <div className="flex items-center gap-2 mb-6">
            <BarChart3 className="text-indigo-500" size={18} />
            <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">Trend Analysis</h3>
          </div>
          
          <ChartContainer config={chartConfig} className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.chartData}>
                <CartesianGrid vertical={false} stroke="#1f2937" strokeDasharray="3 3" />
                <XAxis dataKey="day" tickLine={false} tickMargin={10} axisLine={false} fontSize={10} stroke="#9ca3af" />
                <YAxis tickLine={false} axisLine={false} fontSize={10} stroke="#9ca3af" />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {analytics.chartData.map((entry, index) => (
                    <Cell 
                        key={`cell-${index}`} 
                        fill={entry.count >= 60 ? "#10b981" : "#4f46e5"} 
                        fillOpacity={0.8}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </Card>

        {/* Feedback Records Table */}
        <Card className="bg-gray-900 border-gray-800 shadow-2xl overflow-hidden">
          <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-gray-950 border-b border-gray-800 z-10">
                <tr className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  <th className="p-4">Customer Name</th>
                  <th className="p-4">Location</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-right">Feedback Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50">
                <AnimatePresence mode="popLayout">
                  {analytics.filteredData.map((row) => (
                    <motion.tr 
                      key={row.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="hover:bg-indigo-500/5 transition-colors group"
                    >
                      <td className="p-4 text-sm font-bold text-gray-200 group-hover:text-indigo-400">{row.customer_name}</td>
                      <td className="p-4 text-xs text-gray-400 font-medium">{row.spoke_site_city}</td>
                      <td className="p-4 text-center">
                        <Badge variant="outline" className={cn(
                          "text-[9px] uppercase font-black px-2 py-0 h-5",
                          row.current_status?.includes("Not Feasible") ? "border-red-500/30 text-red-500 bg-red-500/5" : "border-green-500/30 text-green-500 bg-green-500/5"
                        )}>
                          {row.current_status}
                        </Badge>
                      </td>
                      <td className="p-4 text-right font-mono text-[10px] text-gray-500">
                        {row.feasibility_feedback_date}
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color, subtext }: any) {
  const colorMap: any = {
    indigo: "border-l-indigo-500 text-indigo-400 bg-indigo-500/5",
    green: "border-l-green-500 text-green-400 bg-green-500/5",
    red: "border-l-red-500 text-red-400 bg-red-500/5",
  };

  return (
    <Card className={cn("bg-gray-900 border-none border-l-4 shadow-xl", colorMap[color])}>
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">{title}</p>
          <div className="p-2 bg-gray-950 rounded-lg">{icon}</div>
        </div>
        <h2 className="text-4xl font-black text-white tracking-tighter">{value}</h2>
        {subtext && <p className="text-[10px] font-medium text-gray-400 mt-2 uppercase">{subtext}</p>}
      </CardContent>
    </Card>
  );
}