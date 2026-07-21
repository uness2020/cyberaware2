"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Bot, Send, Plus, Trash2, MessageSquare, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Message {
  id: string;
  role: string;
  content: string;
  createdAt: string;
}

interface Conversation {
  id: string;
  title: string;
  course?: { id: string; title: string } | null;
  messages: Message[];
  _count: { messages: number };
}

export default function AIAssistantPage() {
  const queryClient = useQueryClient();
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["ai-conversations"],
    queryFn: async () => {
      const res = await fetch("/api/ai/conversations");
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      return data.data;
    },
  });

  const { data: activeConv } = useQuery<{ messages: Message[] }>({
    queryKey: ["ai-conversation", activeConversation],
    queryFn: async () => {
      const res = await fetch(`/api/ai/conversations/${activeConversation}`);
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      return data.data;
    },
    enabled: !!activeConversation,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/ai/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New Conversation" }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["ai-conversations"] });
      setActiveConversation(data.data.id);
    },
  });

  const sendMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await fetch(`/api/ai/conversations/${activeConversation}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ai-conversation", activeConversation] });
      queryClient.invalidateQueries({ queryKey: ["ai-conversations"] });
      setInput("");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/ai/conversations/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["ai-conversations"] });
      if (activeConversation === id) setActiveConversation(null);
      toast.success("Conversation deleted");
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConv?.messages]);

  const handleSend = () => {
    if (!input.trim() || !activeConversation) return;
    sendMutation.mutate(input.trim());
  };

  const quickQuestions = [
    "How do I recognize phishing emails?",
    "What makes a strong password?",
    "How does MFA work?",
    "What is data classification?",
    "How do I report a security incident?",
    "Explain NIST CSF",
  ];

  return (
    <div className="flex h-[calc(100vh-4rem)] gap-0">
      {sidebarOpen && (
        <div className="w-72 border-r border-white/[0.06] bg-[#0d0d0d] flex flex-col">
          <div className="p-3 border-b border-white/[0.06]">
            <Button
              onClick={() => createMutation.mutate()}
              className="w-full bg-white/[0.06] hover:bg-white/[0.1] text-zinc-200 border border-white/[0.08]"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 mr-2" />
              )}
              New Chat
            </Button>
          </div>
          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setActiveConversation(conv.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors group flex items-center gap-2 ${
                    activeConversation === conv.id
                      ? "bg-white/[0.06] text-zinc-100"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                  }`}
                >
                  <MessageSquare className="h-4 w-4 flex-shrink-0" />
                  <span className="truncate flex-1">{conv.title}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(conv.id); }}
                    className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400 transition-opacity"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      <div className="flex-1 flex flex-col">
        <div className="border-b border-white/[0.06] px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-zinc-400 hover:text-zinc-200"
          >
            <MessageSquare className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-zinc-400" />
            <span className="font-medium text-zinc-200">CyberAware AI Assistant</span>
          </div>
          <Badge variant="outline" className="border-white/[0.08] text-zinc-400 text-xs">
            <Sparkles className="h-3 w-3 mr-1" />
            Security Expert
          </Badge>
        </div>

        <div className="flex-1 overflow-hidden">
          {!activeConversation || !activeConv ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center max-w-lg px-4">
                <div className="w-16 h-16 rounded-2xl bg-white/[0.06] flex items-center justify-center mx-auto mb-4">
                  <Bot className="h-8 w-8 text-zinc-400" />
                </div>
                <h2 className="text-xl font-semibold text-zinc-200 mb-2">
                  CyberAware AI Assistant
                </h2>
                <p className="text-zinc-400 text-sm mb-6">
                  Ask me anything about cybersecurity, phishing, passwords, compliance, and more.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {quickQuestions.map((q) => (
                    <button
                      key={q}
                      onClick={async () => {
                        if (!activeConversation) {
                          const conv = await createMutation.mutateAsync();
                          setActiveConversation(conv.data.id);
                          setTimeout(() => sendMutation.mutate(q), 500);
                        }
                      }}
                      className="text-left p-3 rounded-lg bg-white/[0.04] border border-white/[0.06] text-zinc-300 text-sm hover:bg-white/[0.06] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <ScrollArea className="h-full">
              <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
                {activeConv.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="w-8 h-8 rounded-lg bg-white/[0.08] flex items-center justify-center flex-shrink-0">
                        <Bot className="h-4 w-4 text-zinc-300" />
                      </div>
                    )}
                    <div
                      className={`max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-white/[0.08] text-zinc-100"
                          : "bg-white/[0.04] text-zinc-300 border border-white/[0.06]"
                      }`}
                    >
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    </div>
                  </div>
                ))}
                {sendMutation.isPending && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white/[0.08] flex items-center justify-center flex-shrink-0">
                      <Bot className="h-4 w-4 text-zinc-300" />
                    </div>
                    <div className="bg-white/[0.04] border border-white/[0.06] rounded-xl px-4 py-3">
                      <Loader2 className="h-4 w-4 text-zinc-400 animate-spin" />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>
          )}
        </div>

        <div className="border-t border-white/[0.06] p-4">
          <div className="max-w-3xl mx-auto flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
              placeholder="Ask about cybersecurity..."
              className="flex-1 bg-white/[0.04] border-white/[0.08] text-zinc-200 placeholder:text-zinc-500"
              disabled={sendMutation.isPending || !activeConversation}
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || sendMutation.isPending || !activeConversation}
              className="bg-white/[0.08] hover:bg-white/[0.12] text-zinc-200 border border-white/[0.08]"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
