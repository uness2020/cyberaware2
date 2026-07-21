"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Download, FileSpreadsheet, File } from "lucide-react";

export default function ReportsPage() {
  const [generating, setGenerating] = useState<string | null>(null);

  const reportTypes = [
    { id: "user-progress", title: "User Progress Report", description: "Detailed progress for all users including courses, quizzes, and completion rates.", icon: FileText },
    { id: "team-performance", title: "Team Performance", description: "Team-level metrics with member performance and comparison.", icon: FileSpreadsheet },
    { id: "course-analytics", title: "Course Analytics", description: "Enrollment stats, completion rates, and quiz performance per course.", icon: FileText },
    { id: "compliance", title: "Compliance Report", description: "Training compliance status for audit purposes.", icon: FileText },
    { id: "security-overview", title: "Security Overview", description: "2FA adoption, login patterns, and security metrics.", icon: FileText },
    { id: "department-summary", title: "Department Summary", description: "Training metrics broken down by department.", icon: FileSpreadsheet },
  ];

  const handleExport = async (reportId: string, format: string) => {
    setGenerating(reportId);
    try {
      const r = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: reportId, format }),
      });
      if (r.ok) {
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${reportId}-report.${format.toLowerCase()}`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch {
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100">Reports</h1>
        <p className="text-zinc-400 text-sm">Generate and export reports in PDF, Excel, or CSV format</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reportTypes.map((report) => (
          <Card key={report.id} className="bg-[#141414] border-white/[0.06]">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="h-12 w-12 rounded-xl bg-white/[0.06] flex items-center justify-center flex-shrink-0">
                  <report.icon className="h-6 w-6 text-zinc-400" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-zinc-200 mb-1">{report.title}</h3>
                  <p className="text-sm text-zinc-500 mb-4">{report.description}</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleExport(report.id, "PDF")} disabled={generating === report.id} className="border-white/[0.08] text-zinc-300 hover:bg-white/[0.04]">
                      {generating === report.id ? "Generating..." : <><FileText className="h-3.5 w-3.5 mr-1" />PDF</>}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleExport(report.id, "CSV")} disabled={generating === report.id} className="border-white/[0.08] text-zinc-300 hover:bg-white/[0.04]">
                      <File className="h-3.5 w-3.5 mr-1" />CSV
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
