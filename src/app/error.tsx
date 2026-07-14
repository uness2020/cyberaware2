"use client";

import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a] p-4">
      <div className="text-center">
        <div className="text-8xl font-bold text-destructive mb-4">!</div>
        <h1 className="text-2xl font-bold text-zinc-100 mb-2">Something went wrong</h1>
        <p className="text-zinc-400 mb-6 text-sm">
          {error.message || "An unexpected error occurred"}
        </p>
        <Button onClick={reset} className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium">Try again</Button>
      </div>
    </div>
  );
}
