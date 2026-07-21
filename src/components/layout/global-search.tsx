"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Search as SearchIcon, X, Loader2, BookOpen, Brain, Users, FolderOpen, Trophy } from "lucide-react";
import { Input } from "@/components/ui/input";

interface SearchResult {
  type: string;
  id: string;
  title: string;
  subtitle: string;
  relevance: number;
}

const typeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  course: BookOpen,
  quiz: Brain,
  user: Users,
  team: Users,
  category: FolderOpen,
};

const typeColors: Record<string, string> = {
  course: "text-blue-400",
  quiz: "text-purple-400",
  user: "text-emerald-400",
  team: "text-yellow-400",
  category: "text-orange-400",
};

const typeRoutes: Record<string, (id: string) => string> = {
  course: (id) => `/dashboard/courses/${id}`,
  quiz: (id) => `/dashboard/quizzes/${id}`,
  user: () => `/dashboard/users`,
  team: () => `/dashboard/teams`,
  category: () => `/dashboard/categories`,
};

export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const { data: results = [], isLoading } = useQuery<SearchResult[]>({
    queryKey: ["global-search", debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery.trim()) return [];
      const res = await fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}&types=course,quiz,user,team,category`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.data || [];
    },
    enabled: debouncedQuery.length >= 2,
  });

  const handleSelect = useCallback((result: SearchResult) => {
    const routeFn = typeRoutes[result.type];
    if (routeFn) router.push(routeFn(result.id));
    setOpen(false);
    setQuery("");
  }, [router]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] text-zinc-500 hover:text-zinc-300 hover:border-white/[0.1] transition-colors text-sm"
      >
        <SearchIcon className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Search...</span>
        <kbd className="hidden sm:inline text-[10px] bg-white/[0.06] px-1.5 py-0.5 rounded text-zinc-600 font-mono">⌘K</kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-start justify-center pt-[15vh]">
          <div ref={containerRef} className="w-full max-w-lg bg-[#0d0d0d] border border-white/[0.08] rounded-xl shadow-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06]">
              <SearchIcon className="h-4 w-4 text-zinc-500" />
              <Input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search courses, quizzes, users, teams..."
                className="flex-1 bg-transparent border-none text-zinc-200 placeholder:text-zinc-600 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              {query && (
                <button onClick={() => setQuery("")} className="text-zinc-500 hover:text-zinc-300">
                  <X className="h-4 w-4" />
                </button>
              )}
              <kbd className="text-[10px] bg-white/[0.06] px-1.5 py-0.5 rounded text-zinc-600 font-mono">ESC</kbd>
            </div>

            <div className="max-h-[320px] overflow-y-auto">
              {debouncedQuery.length < 2 ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-zinc-600 text-sm">Type at least 2 characters to search</p>
                </div>
              ) : isLoading ? (
                <div className="px-4 py-8 text-center">
                  <Loader2 className="h-5 w-5 text-zinc-500 animate-spin mx-auto" />
                </div>
              ) : results.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-zinc-500 text-sm">No results found for &quot;{debouncedQuery}&quot;</p>
                </div>
              ) : (
                <div className="py-2">
                  {results.slice(0, 10).map((result) => {
                    const Icon = typeIcons[result.type] || BookOpen;
                    const color = typeColors[result.type] || "text-zinc-400";
                    return (
                      <button
                        key={`${result.type}-${result.id}`}
                        onClick={() => handleSelect(result)}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.04] transition-colors text-left"
                      >
                        <Icon className={`h-4 w-4 ${color} flex-shrink-0`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-zinc-200 truncate">{result.title}</p>
                          {result.subtitle && <p className="text-xs text-zinc-500 truncate">{result.subtitle}</p>}
                        </div>
                        <span className="text-[10px] text-zinc-600 uppercase font-mono">{result.type}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
