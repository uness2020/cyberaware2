import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

interface QuestionRow {
  question_text: string;
  type: string;
  choices: string;
  correct_answer: string;
  explanation_text?: string;
  difficulty?: string;
  tags?: string;
}

function parseCSV(text: string): QuestionRow[] {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));

  return lines.slice(1).map((line) => {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;
    for (const char of line) {
      if (char === '"') { inQuotes = !inQuotes; continue; }
      if (char === "," && !inQuotes) { values.push(current.trim()); current = ""; continue; }
      current += char;
    }
    values.push(current.trim());

    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = values[i] || ""; });
    return row as unknown as QuestionRow;
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const perm = await requirePermission(user, "quizzes:write");
    if (!perm.allowed) return NextResponse.json({ success: false, error: perm.error }, { status: 403 });

    const { id } = await params;
        const quiz = await prisma.quiz.findUnique({ where: { id }, select: { id: true } });
        if (!quiz) return NextResponse.json({ success: false, error: "Quiz not found" }, { status: 404 });

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) return NextResponse.json({ success: false, error: "No file provided" }, { status: 400 });

    const text = await file.text();
    const rows = parseCSV(text);

    const validTypes = ["QCM_SINGLE", "QCM_MULTI", "TRUE_FALSE", "SCENARIO"];
    const created: string[] = [];
    const errors: { row: number; error: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        if (!row.question_text) { errors.push({ row: i + 2, error: "Missing question_text" }); continue; }

        const type = (row.type || "QCM_SINGLE").toUpperCase().replace(/\s+/g, "_");
        if (!validTypes.includes(type)) { errors.push({ row: i + 2, error: `Invalid type: ${row.type}` }); continue; }

        let options: string[];
        try {
          const parsed = JSON.parse(row.choices);
          options = Array.isArray(parsed) ? parsed : row.choices.split("|").map((s) => s.trim());
        } catch {
          options = row.choices.split("|").map((s) => s.trim());
        }

        if (options.length < 2) { errors.push({ row: i + 2, error: "Need at least 2 options" }); continue; }

        if (!row.correct_answer) { errors.push({ row: i + 2, error: "Missing correct_answer" }); continue; }

        const existingCount = await prisma.question.count({ where: { quizId: id } });

        await prisma.question.create({
          data: {
            quizId: id,
            text: row.question_text,
            type,
            options: JSON.stringify(options),
            correctAnswer: row.correct_answer,
            explanation: row.explanation_text || null,
            points: 10,
            sortOrder: existingCount + 1,
          },
        });
        created.push(row.question_text);
      } catch (e) {
        errors.push({ row: i + 2, error: e instanceof Error ? e.message : "Unknown error" });
      }
    }

    return NextResponse.json({
      success: true,
      data: { imported: created.length, errors, total: rows.length },
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
