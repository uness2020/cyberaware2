import { prisma } from "@/lib/prisma";
import { createProvider, type AIMessage } from "@/lib/ai/provider";
import type { AIProvider } from "@/lib/ai/provider";

export async function resolveProviderForUser(userId: string): Promise<AIProvider> {
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    include: { tenant: { include: { companySettings: { take: 1 } } } },
  });
  const userProvider = dbUser?.aiProvider && dbUser.aiProvider !== "DEFAULT" ? dbUser.aiProvider : null;
  const tenantProvider = dbUser?.tenant?.companySettings?.[0]?.aiProvider;
  const providerName = userProvider || tenantProvider || process.env.AI_PROVIDER || "LOCAL";
  return createProvider(providerName);
}

export class AIService {
  async getConversations(userId: string) {
    return prisma.chatConversation.findMany({
      where: { userId },
      include: {
        course: { select: { id: true, title: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  async getConversation(conversationId: string, userId: string) {
    const conversation = await prisma.chatConversation.findFirst({
      where: { id: conversationId, userId },
      include: {
        course: { select: { id: true, title: true, content: true, contentType: true } },
        messages: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!conversation) throw new Error("Conversation not found");
    return conversation;
  }

  async createConversation(userId: string, title?: string, courseId?: string) {
    return prisma.chatConversation.create({
      data: {
        userId,
        title: title || "New Conversation",
        courseId,
      },
    });
  }

  async sendMessage(conversationId: string, userId: string, content: string) {
    const conversation = await prisma.chatConversation.findFirst({
      where: { id: conversationId, userId },
      include: {
        course: { select: { title: true, content: true } },
        messages: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!conversation) throw new Error("Conversation not found");

    await prisma.chatMessage.create({
      data: { conversationId, role: "user", content, tokens: 0 },
    });

    const systemMessage: AIMessage = {
      role: "system",
      content: `You are CyberAware AI, a cybersecurity awareness assistant. You help users learn about cybersecurity concepts. Be helpful, concise, and educational. Current user's training level may vary from beginner to advanced.`,
    };

    const messages: AIMessage[] = [
      systemMessage,
      ...conversation.messages.map((m) => ({
        role: m.role as "system" | "user" | "assistant",
        content: m.content,
      })),
      { role: "user" as const, content },
    ];

    if (conversation.course?.content) {
      messages.splice(1, 0, {
        role: "system",
        content: `The user is currently studying: "${conversation.course.title}". Course content: ${conversation.course.content.slice(0, 2000)}`,
      });
    }

    const provider = await resolveProviderForUser(userId);
    const response = await provider.chat(messages);

    const assistantMessage = await prisma.chatMessage.create({
      data: {
        conversationId,
        role: "assistant",
        content: response.content,
        tokens: response.tokensUsed,
      },
    });

    await prisma.chatConversation.update({
      where: { id: conversationId },
      data: {
        updatedAt: new Date(),
        ...(conversation.messages.length === 0 && { title: content.slice(0, 100) }),
      },
    });

    import("@/services/gamification.service").then(({ gamificationService }) =>
      gamificationService.awardXP(userId, 2, "AI chat message").then(() =>
        gamificationService.updateChallengeProgress(userId, "ai_chat", 1)
      ).catch(() => {})
    ).catch(() => {});

    return assistantMessage;
  }

  async deleteConversation(conversationId: string, userId: string) {
    const conversation = await prisma.chatConversation.findFirst({
      where: { id: conversationId, userId },
    });
    if (!conversation) throw new Error("Conversation not found");
    await prisma.chatConversation.delete({ where: { id: conversationId } });
  }

  async getUsageStats(userId: string) {
    const totalMessages = await prisma.chatMessage.count({
      where: { conversation: { userId } },
    });
    const totalTokens = await prisma.chatMessage.aggregate({
      where: { conversation: { userId } },
      _sum: { tokens: true },
    });
    const totalConversations = await prisma.chatConversation.count({
      where: { userId },
    });
    return {
      totalMessages,
      totalTokens: totalTokens._sum.tokens || 0,
      totalConversations,
    };
  }
}

export const aiService = new AIService();
