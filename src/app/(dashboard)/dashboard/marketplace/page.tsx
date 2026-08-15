"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Store, Loader2, Check, Download, Shield, Star, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";

interface MarketplacePackage {
  id: string;
  title: string;
  category: string;
  categoryColor: string;
  summary: string;
  contentType: string;
  difficulty: string;
  estimatedMinutes: number;
  required: boolean;
  tags: string[];
  provider: string;
  version: string;
  quiz?: { title: string; questions: Array<{ text: string }> } | null;
}

const difficultyColors: Record<string, string> = {
  BEGINNER: "bg-green-500/10 text-green-400 border border-green-500/20",
  INTERMEDIATE: "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20",
  ADVANCED: "bg-red-500/10 text-red-400 border border-red-500/20",
};

export default function MarketplacePage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [importing, setImporting] = useState<string | null>(null);

  const { data: packages, isLoading } = useQuery<MarketplacePackage[]>({
    queryKey: ["marketplace-catalog"],
    queryFn: async () => {
      const res = await fetch("/api/marketplace/catalog");
      if (!res.ok) throw new Error("Failed to load catalog");
      const d = await res.json();
      return d.data;
    },
  });

  const importMutation = useMutation({
    mutationFn: async (packageId: string) => {
      const res = await fetch("/api/marketplace/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Import failed");
      return result.data;
    },
    onSuccess: (data) => {
      toast.success(
        data.created
          ? "Package imported successfully"
          : "This course already exists in your catalog — no duplicate created"
      );
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace-catalog"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Import failed");
    },
  });

  async function handleImport(packageId: string) {
    setImporting(packageId);
    try {
      await importMutation.mutateAsync(packageId);
    } finally {
      setImporting(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
          <Store className="h-6 w-6 text-emerald-400" />
          Content Marketplace
        </h1>
        <p className="text-zinc-500 text-sm mt-1">
          Browse third-party cybersecurity content and import it into your catalog in one click.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-56 bg-white/[0.03] border border-white/[0.05] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(packages || []).map((pkg) => (
            <Card key={pkg.id} className="bg-[#141414] border-white/[0.06] flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${pkg.categoryColor}22`, color: pkg.categoryColor }}
                    >
                      <Shield className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-zinc-100 text-base leading-tight">{pkg.title}</CardTitle>
                      <p className="text-xs text-zinc-500">{pkg.category}</p>
                    </div>
                  </div>
                  <Badge className={`shrink-0 ${difficultyColors[pkg.difficulty] || ""}`}>
                    {pkg.difficulty}
                  </Badge>
                </div>
                <CardDescription className="text-zinc-400 text-sm leading-relaxed">
                  {pkg.summary}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col gap-3 pt-0">
                <div className="flex flex-wrap gap-1.5">
                  {pkg.tags.slice(0, 3).map((tag) => (
                    <Badge key={tag} className="bg-white/[0.04] text-zinc-400 border border-white/[0.06] text-xs">
                      <Tag className="h-3 w-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
                <div className="mt-auto space-y-2">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>
                      {pkg.estimatedMinutes} min · {pkg.contentType}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="h-3 w-3 text-amber-400" />
                      {pkg.quiz ? `${pkg.quiz.questions.length} questions` : "No quiz"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-zinc-500 truncate">
                      {pkg.provider} · v{pkg.version}
                    </span>
                    <Button size="sm" variant="outline" disabled={importing === pkg.id} onClick={() => handleImport(pkg.id)}>
                      {importing === pkg.id ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="mr-2 h-4 w-4" />
                      )}
                      Import
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card className="bg-[#141414] border-white/[0.06]">
        <CardContent className="p-4 flex items-start gap-3">
          <Check className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-sm text-zinc-400">
            <span className="text-zinc-200 font-medium">How it works: </span>
            Importing a package creates a published course (with its quiz) under the matching category. If a course
            with the same title already exists in your tenant, the import is skipped to avoid duplicates. You can
            point the catalog at your own provider by setting{" "}
            <code className="text-xs bg-white/[0.06] px-1.5 py-0.5 rounded">MARKETPLACE_CATALOG_URL</code>.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
