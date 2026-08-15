import { prisma } from "@/lib/prisma";
import { resolveProviderForUser } from "@/services/ai.service";
import { searchService } from "@/services/search.service";

export interface NLPQuery {
  keywords: string[];
  type?: "course" | "quiz" | "user" | "team" | "category";
  status?: string;
  difficulty?: string;
  action: "find" | "answer";
  question?: string;
}

const EXTRACTION_PROMPT = `You are a search intent parser for a cybersecurity training platform. Analyze the user's request and return ONLY valid JSON with this exact structure:
{
  "keywords": ["term1", "term2"],
  "type": "course" | "quiz" | "user" | "team" | "category" | null,
  "status": "PUBLISHED" | "DRAFT" | "ARCHIVED" | null,
  "difficulty": "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | null,
  "action": "find" | "answer"
}

Rules:
- Extract the most relevant keywords from the query (drop stop words)
- "type" is what kind of content the user wants (courses/quizzes/users/teams/categories); null if unclear
- "status"/"difficulty" only if explicitly mentioned
- "action" is "find" when the user wants to locate content, "answer" when they ask a knowledge question about cybersecurity
- Return NO markdown, NO code fences, ONLY the JSON object`;

export class NLPService {
  async search(tenantId: string, userId: string, query: string): Promise<{
    parsed: NLPQuery;
    results: Array<{ type: string; id: string; title: string; description: string | null; url: string; relevance: number }>;
    answer: string | null;
  }> {
    const provider = await resolveProviderForUser(userId);
    let parsed: NLPQuery = {
      keywords: query.split(/\s+/).filter((w) => w.length > 2),
      type: undefined,
      status: undefined,
      difficulty: undefined,
      action: "find",
    };

    try {
      const response = await provider.chat(
        [{ role: "system", content: EXTRACTION_PROMPT }, { role: "user", content: query }],
        { temperature: 0, maxTokens: 300 }
      );
      const cleaned = response.content.replace(/```json\n?|\n?```/g, "").trim();
      const raw = JSON.parse(cleaned);
      parsed = {
        keywords: Array.isArray(raw.keywords) && raw.keywords.length > 0 ? raw.keywords.map(String) : parsed.keywords,
        type: (raw.type as NLPQuery["type"]) ?? undefined,
        status: raw.status ?? undefined,
        difficulty: raw.difficulty ?? undefined,
        action: raw.action === "answer" ? "answer" : "find",
        question: raw.action === "answer" ? query : undefined,
      };
    } catch {
      // fall back to keyword search if the AI parse fails
    }

    const results = await searchService.globalSearch(tenantId, parsed.keywords.join(" "), {
      types: parsed.type ? [parsed.type] : undefined,
    });

    let answer: string | null = null;
    if (parsed.action === "answer" && parsed.question) {
      try {
        const answerResponse = await provider.chat(
          [
            {
              role: "system",
              content:
                "You are the CyberAware NLP assistant. Answer the user's cybersecurity question concisely and accurately. If relevant, reference specific platform content by name.",
            },
            { role: "user", content: parsed.question },
          ],
          { temperature: 0.4, maxTokens: 500 }
        );
        answer = answerResponse.content;
      } catch {
        answer = null;
      }
    }

    return { parsed, results, answer };
  }

  async history(userId: string) {
    return prisma.activity.findMany({
      where: { userId, action: "NLP_SEARCH" },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, details: true, createdAt: true },
    });
  }
}

export const nlpService = new NLPService();
