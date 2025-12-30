// src/components/data-table.tsx 

"use client";

import * as React from "react";
// Import shadcn components
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
// Make sure this path is correct for LPAData
import { LPAData } from "@/src/lib/supabaseClient"; 

// FIX: Define and export the columns array at the top level of the file
// This resolves the "Cannot find name 'columns'" error.
export const columns: { key: keyof LPAData, header: string }[] = [
  { key: "Name", header: "LPA Name" },
  { key: "Region", header: "Region" },
  { key: "SubRegion", header: "Sub Region" },
  { key: "Severity", header: "Severity" },
  { key: "Aging", header: "Aging (Days)" },
  { key: "Vendor", header: "Vendor" },
  { key: "Last_occured", header: "Last Occured" },
];


interface DataTableProps {
  data: LPAData[];
}

export function DataTable({ data }: DataTableProps) {
    
    // Helper function to color the Severity cell
    const getSeverityClass = (severity: string | null) => {
        switch (severity?.toLowerCase()) {
            case 'major':
            case 'critical':
                return 'text-red-400 font-semibold';
            case 'minor':
                return 'text-yellow-400';
            default:
                return 'text-gray-400';
        }
    }

  return (
    <div className="rounded-lg overflow-hidden border border-gray-800 shadow-xl">
      <Table>
        <TableHeader>
          {/* FIX: The map function now uses the imported 'columns' */}
          <TableRow className="bg-gray-800/80 border-b border-gray-700 hover:bg-gray-800/80">
            {columns.map((column) => (
              // FIX: Type of 'column' is inferred from the columns array, resolving implicit 'any'
              <TableHead key={column.key} className="text-gray-300 font-bold uppercase text-sm tracking-wider">
                  {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length ? (
            data.map((row) => (
              <TableRow 
                  key={row.id} 
                  className="bg-gray-900 even:bg-gray-900/50 hover:bg-gray-800/80 transition-colors duration-150 border-b border-gray-800 last:border-b-0"
              >
                {columns.map((column) => {
                    // Get the key and value safely
                    const key = column.key;
                    // FIX: Accessing row property using the key of type keyof LPAData is now safe, 
                    // resolving the implicit 'any' and 'index type' errors.
                    const value = row[key]; 

                    return (
                        <TableCell 
                            key={key} 
                            // Apply conditional class for Severity column
                            className={key === 'Severity' ? getSeverityClass(value as string) : 'text-gray-300'}
                        >
                            {/* Basic date/numeric formatting */}
                            {key === 'Last_occured' ? new Date(value as string).toLocaleDateString() : 
                            key === 'Aging' ? <span className="font-mono text-indigo-400">{(value as number)?.toFixed(0)}</span> : 
                            value
                            }
                        </TableCell>
                    );
                })}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-gray-500 bg-gray-900">
                No results found matching the filters.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}