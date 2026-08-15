import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { type AIMessage } from "@/lib/ai/provider";
import { resolveProviderForUser } from "@/services/ai.service";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const generateSchema = z.object({
  topic: z.string().min(3, "Topic is required").max(200),
  count: z.number().int().min(1).max(20).default(5),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("INTERMEDIATE"),
  courseId: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = generateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const { topic, count, difficulty, courseId } = validation.data;

    const systemPrompt: AIMessage = {
      role: "system",
      content: `You are a cybersecurity quiz question generator. Generate exactly ${count} multiple-choice questions about "${topic}" at ${difficulty} difficulty level.

IMPORTANT: Return ONLY valid JSON, no markdown, no code blocks. The JSON must be an array of objects with this exact structure:
[
  {
    "text": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": "Option A",
    "explanation": "Brief explanation of why this is correct",
    "points": 1
  }
]

Rules:
- Each question must have exactly 4 options
- Only one correct answer per question
- Questions should be clear and unambiguous
- Explanations should be educational (2-3 sentences)
- Vary question types: some factual, some scenario-based, some "which of the following"
- For ${difficulty} difficulty: ${difficulty === "BEGINNER" ? "basic concepts and common threats" : difficulty === "INTERMEDIATE" ? "detailed knowledge and applied scenarios" : "advanced analysis, edge cases, and expert-level scenarios"}
- Do NOT include any text outside the JSON array`,
    };

    const userMessage: AIMessage = {
      role: "user",
      content: `Generate ${count} cybersecurity quiz questions about: ${topic}`,
    };

    const provider = await resolveProviderForUser(user.id);
    const response = await provider.chat([systemPrompt, userMessage], {
      temperature: 0.8,
      maxTokens: 4096,
    });

    let questions;
    try {
      const cleaned = response.content.replace(/```json\n?|\n?```/g, "").trim();
      questions = JSON.parse(cleaned);
    } catch {
      return NextResponse.json(
        { success: false, error: "Failed to parse AI response. Please try again." },
        { status: 422 }
      );
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json(
        { success: false, error: "AI returned no questions. Please try again." },
        { status: 422 }
      );
    }

    const validated = questions.map((q: { text?: string; options?: unknown[]; correctAnswer?: string; explanation?: string; points?: number }) => ({
      text: String(q.text || ""),
      options: Array.isArray(q.options) ? q.options.map(String) : ["A", "B", "C", "D"],
      correctAnswer: String(q.correctAnswer || q.options?.[0] || "A"),
      explanation: String(q.explanation || ""),
      points: Number(q.points) || 1,
    }));

    if (courseId) {
      const quiz = await prisma.quiz.findFirst({
        where: { courseId, status: { not: "ARCHIVED" } },
        orderBy: { createdAt: "desc" },
      });

      if (quiz) {
        const maxOrder = await prisma.question.aggregate({
          where: { quizId: quiz.id },
          _max: { sortOrder: true },
        });
        let sortOrder = (maxOrder._max.sortOrder || 0) + 1;

        for (const q of validated) {
          await prisma.question.create({
            data: {
              quizId: quiz.id,
              text: q.text,
              type: "MULTIPLE_CHOICE",
              options: JSON.stringify(q.options),
              correctAnswer: q.correctAnswer,
              explanation: q.explanation,
              points: q.points,
              sortOrder: sortOrder++,
            },
          });
        }

        return NextResponse.json({
          success: true,
          data: {
            questions: validated,
            savedToQuiz: quiz.id,
            quizTitle: quiz.title,
            count: validated.length,
            provider: provider.getName(),
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        questions: validated,
        savedToQuiz: null,
        count: validated.length,
        provider: provider.getName(),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to generate questions";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
