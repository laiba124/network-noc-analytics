"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { 
  Fuel, MapPin, Calendar as CalendarIcon, Search, RefreshCcw, 
  TrendingUp, BarChart3, RotateCcw, Droplets, Zap, Activity,
  ChevronRight, ListOrdered 
} from "lucide-react";
import { format, parseISO, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";

// Chart.js Setup
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

interface RefuelingTicket {
  Site_Name: string;
  Refueling_Time: string;
  Fuel_Quantity_Filled: number;
  Region: string;
  DG_Label_No: string;
}

export default function UltimateFuelDashboard() {
  const [data, setData] = useState<RefuelingTicket[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>({ from: undefined, to: undefined });

  useEffect(() => {
    fetch("/api/fuelingTicket").then(res => res.json()).then(json => {
      setData(Array.isArray(json) ? json : []);
      setLoading(false);
    });
  }, []);

  const handleReset = () => {
    setSearchTerm("");
    setRegionFilter("all");
    setDateRange({ from: undefined, to: undefined });
  };

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const siteStr = String(item.Site_Name || "").toLowerCase();
      const dgStr = String(item.DG_Label_No || "").toLowerCase();
      const search = searchTerm.toLowerCase();
      const matchesSearch = siteStr.includes(search) || dgStr.includes(search);
      const matchesRegion = regionFilter === "all" || item.Region === regionFilter;
      
      let matchesDate = true;
      if (dateRange?.from) {
        const itemDate = new Date(item.Refueling_Time);
        const start = startOfDay(dateRange.from);
        const end = dateRange.to ? endOfDay(dateRange.to) : endOfDay(dateRange.from);
        matchesDate = isWithinInterval(itemDate, { start, end });
      }
      return matchesSearch && matchesRegion && matchesDate;
    });
  }, [data, searchTerm, regionFilter, dateRange]);

  // SITE CONSUMPTION RANKING (Skips 0L)
  const siteSummaries = useMemo(() => {
    const summary: Record<string, { total: number; region: string; logs: { date: string; amount: number }[] }> = {};

    filteredData.forEach(item => {
      const amount = Number(item.Fuel_Quantity_Filled) || 0;
      if (amount <= 0) return; 

      const name = item.Site_Name;
      if (!summary[name]) summary[name] = { total: 0, region: item.Region, logs: [] };
      
      summary[name].total += amount;
      summary[name].logs.push({ 
        date: format(parseISO(item.Refueling_Time), "MMM dd"), 
        amount 
      });
    });

    return Object.entries(summary)
      .map(([name, info]) => ({ name, ...info }))
      .sort((a, b) => b.total - a.total);
  }, [filteredData]);

  const stats = useMemo(() => {
    const total = filteredData.reduce((acc, curr) => acc + (Number(curr.Fuel_Quantity_Filled) || 0), 0);
    const sites = new Set(filteredData.map(d => d.Site_Name)).size;
    return { total, sites, avg: Math.round(total / (sites || 1)) };
  }, [filteredData]);

  // CHART LOGIC WITH TOP 5 SITE HOVER
  const chartConfigs = useMemo(() => {
    const daily: Record<string, { total: number; siteBreakdown: Record<string, number> }> = {};
    const regional: Record<string, { total: number; siteBreakdown: Record<string, number> }> = {};

    filteredData.forEach(item => {
      const dKey = format(parseISO(item.Refueling_Time), "MMM dd");
      const rKey = item.Region;
      const vol = Number(item.Fuel_Quantity_Filled) || 0;

      // Timeline Logic
      if (!daily[dKey]) daily[dKey] = { total: 0, siteBreakdown: {} };
      daily[dKey].total += vol;
      daily[dKey].siteBreakdown[item.Site_Name] = (daily[dKey].siteBreakdown[item.Site_Name] || 0) + vol;

      // Regional Logic
      if (!regional[rKey]) regional[rKey] = { total: 0, siteBreakdown: {} };
      regional[rKey].total += vol;
      regional[rKey].siteBreakdown[item.Site_Name] = (regional[rKey].siteBreakdown[item.Site_Name] || 0) + vol;
    });

    const sortedDates = Object.keys(daily).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    const sortedRegions = Object.keys(regional).sort((a, b) => regional[b].total - regional[a].total);

    const hudTooltip = (map: any) => ({
      backgroundColor: '#0f172a',
      titleFont: { size: 13, weight: 'bold' as const },
      bodyFont: { size: 12 },
      borderColor: 'rgba(99, 102, 241, 0.2)',
      borderWidth: 1,
      padding: 14,
      displayColors: false,
      callbacks: {
        label: (context: any) => `Total Vol: ${context.parsed.y.toLocaleString()} L`,
        afterBody: (context: any) => {
          const key = context[0].label;
          const sites = Object.entries(map[key]?.siteBreakdown || {})
            .sort(([, a], [, b]) => (b as number) - (a as number))
            .slice(0, 5);
          
          if (sites.length === 0) return "";
          return ["", "TOP SITES (L):", ...sites.map(([n, v]) => `• ${n}: ${(v as number).toLocaleString()} L`)];
        }
      }
    });

    const baseScales = {
      y: { grid: { color: 'rgba(255,255,255,0.02)' }, ticks: { color: '#94a3b8' } },
      x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
    };

    return {
      line: {
        data: {
          labels: sortedDates,
          datasets: [{ data: sortedDates.map(d => daily[d].total), borderColor: '#6366f1', backgroundColor: 'rgba(99, 102, 241, 0.05)', fill: true, tension: 0.4, pointRadius: 0, hoverRadius: 6 }]
        },
        options: { 
            responsive: true, maintainAspectRatio: false, 
            interaction: { mode: 'index', intersect: false },
            plugins: { legend: { display: false }, tooltip: hudTooltip(daily) }, 
            scales: baseScales 
        }
      },
      bar: {
        data: {
          labels: sortedRegions,
          datasets: [{ data: sortedRegions.map(r => regional[r].total), backgroundColor: ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899'], borderRadius: 4 }]
        },
        options: { 
            responsive: true, maintainAspectRatio: false, 
            plugins: { legend: { display: false }, tooltip: hudTooltip(regional) }, 
            scales: baseScales 
        }
      }
    };
  }, [filteredData]);

  if (loading) return <div className="h-screen bg-[#020617] flex items-center justify-center"><RefreshCcw className="animate-spin text-sky-500 h-8 w-8" /></div>;

  return (
    <div className="min-h-screen bg-[#020617] text-white p-6 md:p-10 font-sans selection:bg-indigo-500/30">
      <div className="max-w-[1600px] mx-auto space-y-10">
        
        {/* HEADER */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-5">
            <motion.div whileHover={{ rotate: 15 }} className="bg-indigo-600 p-3 rounded-2xl shadow-xl border border-white/10">
              <Fuel className="h-8 w-8 text-white" />
            </motion.div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter uppercase italic text-white">Fuel Intelligence</h1>
              <p className="text-indigo-500 text-[9px] font-black uppercase tracking-[0.4em]">Sub-Regional Operational Command</p>
            </div>
          </div>
          <Badge className="bg-white text-black font-black px-6 py-3 rounded-xl text-xl shadow-2xl border-none">
            {filteredData.length.toLocaleString()} <span className="text-[10px] opacity-40 ml-1 uppercase tracking-widest font-bold">Records Found</span>
          </Badge>
        </div>

        {/* EQUAL SIZE FILTER RIG */}
        <div className="bg-slate-800/20 border border-slate-700/50 p-6 rounded-[2.5rem] backdrop-blur-md">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 ml-2">Asset ID</p>
              <Input placeholder="Site / DG No..." className="h-11 bg-slate-950/80 border border-slate-700 rounded-xl text-xs font-bold text-white border-none px-4" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 ml-2">Region</p>
              <Select onValueChange={setRegionFilter} value={regionFilter}>
                <SelectTrigger className="h-11 bg-slate-950/80 border-none rounded-xl text-xs font-bold uppercase tracking-widest text-white">
                  <SelectValue placeholder="All Zones" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700 text-white">
                  <SelectItem value="all">All Subregions</SelectItem>
                  {Array.from(new Set(data.map(i => i.Region))).filter(Boolean).map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 ml-2">Period</p>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full h-11 bg-slate-950/80 border-none rounded-xl text-xs font-bold uppercase tracking-widest justify-start px-4 text-white">
                    <CalendarIcon className="mr-2 h-3.5 w-3.5 text-indigo-500" />
                    {dateRange?.from ? format(dateRange.from, "MMM dd") + (dateRange.to ? ` - ${format(dateRange.to, "MMM dd")}` : "") : "Select Range"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-slate-900 border-slate-700" align="start">
                  <CalendarComponent mode="range" selected={dateRange} onSelect={setDateRange} className="text-white" />
                </PopoverContent>
              </Popover>
            </div>
            <div className="flex items-end">
              <Button onClick={handleReset} variant="ghost" className="w-full h-11 bg-slate-950/80 border border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-indigo-600 hover:text-white transition-all gap-2">
                <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
              </Button>
            </div>
          </div>
        </div>

        {/* KPI SECTION */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Volume', val: stats.total.toLocaleString(), unit: 'Litres', color: 'text-indigo-400' },
            { label: 'Active Sites', val: stats.sites.toLocaleString(), unit: 'Nodes', color: 'text-sky-400' },
            { label: 'Avg Consumption', val: stats.avg.toLocaleString(), unit: 'L / Site', color: 'text-amber-400' },
            { label: 'Active Zones', val: Array.from(new Set(filteredData.map(d => d.Region))).length, unit: 'Regions', color: 'text-emerald-400' },
          ].map((kpi, i) => (
            <div key={i} className="bg-slate-800/30 border border-slate-700/30 rounded-3xl p-6 space-y-1">
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">{kpi.label}</p>
              <div className="flex items-baseline gap-2">
                <span className={cn("text-3xl font-black tracking-tighter", kpi.color)}>{kpi.val}</span>
                <span className="text-[9px] font-bold text-slate-500 uppercase italic">{kpi.unit}</span>
              </div>
            </div>
          ))}
        </div>

        {/* CHARTS WITH SITE HOVER */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card className="bg-slate-800/20 border border-slate-700 rounded-[2.5rem] p-8 shadow-2xl h-[420px]">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-3 mb-8 border-l-4 border-indigo-600 pl-4">Timeline Trend</h3>
            <div className="h-[300px]"><Line data={chartConfigs.line.data} options={chartConfigs.line.options as any} /></div>
          </Card>
          <Card className="bg-slate-800/20 border border-slate-700 rounded-[2.5rem] p-8 shadow-2xl h-[420px]">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-3 mb-8 border-l-4 border-emerald-600 pl-4">Regional Matrix</h3>
            <div className="h-[300px]"><Bar data={chartConfigs.bar.data} options={chartConfigs.bar.options as any} /></div>
          </Card>
        </div>

        {/* SITE CONSUMPTION RANKING (Top 10 visible, then scroll) */}
        <div className="space-y-6 pb-20">
           
                  <p className="text-[25px] font-black text-white uppercase tracking-widest mb-5">Sites with High Fuel Consumption</p>

          <div className="max-h-[750px] overflow-y-auto pr-4 custom-scrollbar space-y-4">
            {siteSummaries.map((site, idx) => (
              <div key={idx} className="group bg-slate-800/40 border border-indigo-500/20 rounded-3xl p-6 hover:bg-slate-800/60 hover:border-indigo-500/50 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                
                {/* Ranking */}
                <div className="flex items-center gap-6 min-w-[320px]">
                  <div className="h-14 w-14 rounded-2xl bg-white/5 flex items-center justify-center font-black text-white border border-white/10 text-xl shadow-lg">
                    #{idx + 1}
                  </div>
                  <div>
                    <h4 className="text-xl font-black text-white tracking-tighter uppercase leading-tight">{site.name}</h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1 flex items-center gap-1.5">
                       <MapPin className="h-3 w-3 text-indigo-500" /> {site.region}
                    </p>
                  </div>
                </div>

                {/* Log Pills (Wrap Logic) */}
                <div className="flex-1 flex flex-wrap gap-2 py-1">
                  {site.logs.map((log, lIdx) => (
                    <div key={lIdx} className="bg-slate-950/80 border border-slate-700/50 px-4 py-2 rounded-xl flex flex-col items-center justify-center min-w-[90px]">
                       <span className="text-[8px] font-black text-slate-500 uppercase leading-none mb-1">{log.date}</span>
                       <span className="text-sm font-black text-white italic tracking-tighter">{log.amount} L</span>
                    </div>
                  ))}
                </div>

                {/* Accumulated Column */}
                <div className="text-right min-w-[180px] pl-6 border-l border-slate-700/50 hidden lg:block">
                  <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1 opacity-70">Accumulated</p>
                  <div className="flex items-baseline justify-end gap-2">
                     <span className="text-4xl font-black text-white tabular-nums tracking-tighter drop-shadow-md">{site.total.toLocaleString()}</span>
                     <span className="text-[10px] font-black text-slate-600 italic">LTR</span>
                  </div>
                </div>

                <ChevronRight className="h-5 w-5 text-slate-700 group-hover:text-white transition-colors hidden lg:block" />
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}