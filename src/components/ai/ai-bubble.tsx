"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Send, X, Minus, MessageSquare, Sparkles, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Message {
  id: string;
  role: string;
  content: string;
  createdAt: string;
}

interface Conversation {
  id: string;
  title: string;
  _count: { messages: number };
}

export function AIBubble() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["ai-conversations"],
    queryFn: async () => {
      const res = await fetch("/api/ai/conversations");
      if (!res.ok) return [];
      const data = await res.json();
      return data.data || [];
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
        body: JSON.stringify({ title: "Chat" }),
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
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/ai/conversations/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["ai-conversations"] });
      if (activeConversation === id) setActiveConversation(null);
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConv?.messages]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, isMinimized]);

  const handleSend = useCallback(() => {
    if (!input.trim()) return;
    if (!activeConversation) {
      createMutation.mutateAsync().then((data) => {
        setActiveConversation(data.data.id);
        setTimeout(() => sendMutation.mutate(input.trim()), 300);
      });
    } else {
      sendMutation.mutate(input.trim());
    }
  }, [input, activeConversation, createMutation, sendMutation]);

  const handleQuickQuestion = useCallback(async (q: string) => {
    if (!activeConversation) {
      const data = await createMutation.mutateAsync();
      setActiveConversation(data.data.id);
      setTimeout(() => sendMutation.mutate(q), 300);
    } else {
      sendMutation.mutate(q);
    }
  }, [activeConversation, createMutation, sendMutation]);

  const quickQuestions = [
    "How to recognize phishing?",
    "What makes a strong password?",
    "How does MFA work?",
    "What is data classification?",
    "How to report an incident?",
    "Explain NIST CSF",
  ];

  return (
    <>
      <style>{`
        @keyframes ai-bubble-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(255,255,255,0.15); }
          50% { box-shadow: 0 0 0 10px rgba(255,255,255,0); }
        }
        @keyframes ai-chat-in {
          from { opacity: 0; transform: translateY(16px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .ai-chat-window { animation: ai-chat-in 0.2s ease-out; }
      `}</style>

      {/* Chat Window */}
      {isOpen && !isMinimized && (
        <div className="fixed bottom-24 right-6 z-50 w-[400px] h-[540px] bg-[#0d0d0d] border border-white/[0.08] rounded-2xl shadow-2xl flex flex-col overflow-hidden ai-chat-window">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-white/[0.04] border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-white/[0.08] flex items-center justify-center">
                <Bot className="h-4 w-4 text-zinc-300" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-200">CyberAware AI</p>
                <p className="text-[10px] text-zinc-500 flex items-center gap-1">
                  <Sparkles className="h-2.5 w-2.5" /> Security Expert
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-zinc-500 hover:text-zinc-300"
                onClick={() => { setIsMinimized(true); }}
              >
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-zinc-500 hover:text-zinc-300"
                onClick={() => { setIsOpen(false); setIsMinimized(false); }}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Conversations bar */}
          <div className="flex items-center gap-1 px-3 py-2 border-b border-white/[0.04] overflow-x-auto">
            <button
              onClick={() => createMutation.mutate()}
              className="flex-shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.06] text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.08] text-xs transition-colors"
            >
              <Plus className="h-3 w-3" />
              New
            </button>
            {conversations.slice(0, 5).map((conv) => (
              <button
                key={conv.id}
                onClick={() => setActiveConversation(conv.id)}
                className={`flex-shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-md text-xs transition-colors group ${
                  activeConversation === conv.id
                    ? "bg-white/[0.08] text-zinc-200"
                    : "text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04]"
                }`}
              >
                <MessageSquare className="h-3 w-3" />
                <span className="truncate max-w-[80px]">{conv.title}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(conv.id); }}
                  className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {!activeConversation || !activeConv ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <div className="w-12 h-12 rounded-xl bg-white/[0.06] flex items-center justify-center mb-3">
                  <Bot className="h-6 w-6 text-zinc-400" />
                </div>
                <p className="text-sm text-zinc-300 font-medium mb-1">Ask me anything</p>
                <p className="text-xs text-zinc-500 mb-4">Cybersecurity, phishing, passwords, compliance...</p>
                <div className="grid grid-cols-2 gap-1.5 w-full">
                  {quickQuestions.map((q) => (
                    <button
                      key={q}
                      onClick={() => handleQuickQuestion(q)}
                      className="text-left p-2 rounded-lg bg-white/[0.03] border border-white/[0.05] text-zinc-400 text-[11px] hover:bg-white/[0.06] hover:text-zinc-200 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {activeConv.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="w-6 h-6 rounded-md bg-white/[0.06] flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Bot className="h-3 w-3 text-zinc-400" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        msg.role === "user"
                          ? "bg-white/[0.08] text-zinc-100"
                          : "bg-white/[0.03] text-zinc-300 border border-white/[0.05]"
                      }`}
                    >
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    </div>
                  </div>
                ))}
                {sendMutation.isPending && (
                  <div className="flex gap-2">
                    <div className="w-6 h-6 rounded-md bg-white/[0.06] flex items-center justify-center flex-shrink-0">
                      <Bot className="h-3 w-3 text-zinc-400" />
                    </div>
                    <div className="bg-white/[0.03] border border-white/[0.05] rounded-xl px-3 py-2">
                      <Loader2 className="h-3.5 w-3.5 text-zinc-500 animate-spin" />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Input */}
          <div className="px-3 py-3 border-t border-white/[0.06]">
            <div className="flex gap-1.5">
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                placeholder="Ask about cybersecurity..."
                className="flex-1 bg-white/[0.04] border-white/[0.06] text-zinc-200 placeholder:text-zinc-600 text-xs h-9 rounded-lg"
                disabled={sendMutation.isPending}
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || sendMutation.isPending}
                className="h-9 w-9 bg-white/[0.08] hover:bg-white/[0.12] text-zinc-300 border border-white/[0.06] rounded-lg p-0"
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Minimized state */}
      {isOpen && isMinimized && (
        <div
          className="fixed bottom-24 right-6 z-50 bg-[#0d0d0d] border border-white/[0.08] rounded-xl shadow-2xl px-4 py-3 flex items-center gap-3 cursor-pointer ai-chat-window"
          onClick={() => setIsMinimized(false)}
        >
          <div className="w-8 h-8 rounded-lg bg-white/[0.08] flex items-center justify-center">
            <Bot className="h-4 w-4 text-zinc-300" />
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-200">CyberAware AI</p>
            <p className="text-[10px] text-zinc-500">Click to expand</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-zinc-500 hover:text-zinc-300 ml-2"
            onClick={(e) => { e.stopPropagation(); setIsOpen(false); setIsMinimized(false); }}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}

      {/* Floating Bubble */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-white/[0.08] border border-white/[0.12] shadow-xl hover:bg-white/[0.12] hover:border-white/[0.18] transition-all duration-200 flex items-center justify-center group"
          style={{ animation: "ai-bubble-pulse 3s infinite" }}
        >
          <Bot className="h-6 w-6 text-zinc-200 group-hover:text-white transition-colors" />
        </button>
      )}
    </>
  );
}
