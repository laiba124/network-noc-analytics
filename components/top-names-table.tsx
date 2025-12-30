// src/components/top-names-table.tsx 

"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

// Re-export type for use in page.tsx
export type TopNameData = {
  Name: string;
  Count: number; 
};

interface TopNamesTableProps {
  data: TopNameData[];
  title: string;
}

export function TopNamesTable({ data, title }: TopNamesTableProps) {
  return (
    <Card className="bg-gray-900 border-t-4 border-gray-700 shadow-xl overflow-hidden">
      <CardHeader>
        <CardTitle className="text-xl font-bold text-gray-50">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-800/80 hover:bg-gray-800/80">
              <TableHead className="w-[50px] text-gray-400">#</TableHead>
              <TableHead className="text-gray-400">Name</TableHead>
              <TableHead className="text-right text-gray-400">Count</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length ? (
              data.map((row, index) => (
                <TableRow key={index} className="hover:bg-gray-800 transition-colors duration-150 border-b border-gray-800">
                  <TableCell className="font-mono text-gray-500">{index + 1}</TableCell>
                  <TableCell className="font-medium text-gray-300">{row.Name}</TableCell>
                  <TableCell className="text-right font-bold text-indigo-400">{row.Count}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={3} className="h-10 text-center text-gray-500">
                  No top names found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}