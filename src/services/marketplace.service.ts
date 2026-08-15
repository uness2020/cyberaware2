import { prisma } from "@/lib/prisma";
import { marketplaceCatalog, type MarketplacePackage } from "@/data/marketplace-catalog";

async function fetchRemoteCatalog(): Promise<MarketplacePackage[]> {
  const url = process.env.MARKETPLACE_CATALOG_URL;
  if (!url) return [];
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const data = await res.json();
    const raw = Array.isArray(data) ? data : data?.packages;
    if (!Array.isArray(raw)) return [];
    return raw.filter((p): p is MarketplacePackage => !!p && typeof p?.id === "string" && typeof p?.title === "string");
  } catch {
    return [];
  }
}

export class MarketplaceService {
  async getCatalog(): Promise<MarketplacePackage[]> {
    const remote = await fetchRemoteCatalog();
    const seen = new Set(marketplaceCatalog.map((p) => p.id));
    const uniqueRemote = remote.filter((p) => !seen.has(p.id));
    return [...marketplaceCatalog, ...uniqueRemote];
  }

  async getPackage(packageId: string): Promise<MarketplacePackage | null> {
    const catalog = await this.getCatalog();
    return catalog.find((p) => p.id === packageId) || null;
  }

  async importPackage(tenantId: string, packageId: string): Promise<{ courseId: string; quizId: string | null; created: boolean }> {
    const pkg = await this.getPackage(packageId);
    if (!pkg) throw new Error("Marketplace package not found");

    const existing = await prisma.course.findFirst({
      where: { tenantId, title: pkg.title },
      include: { quizzes: { select: { id: true } } },
    });
    if (existing) {
      return { courseId: existing.id, quizId: existing.quizzes[0]?.id || null, created: false };
    }

    let category = await prisma.category.findUnique({
      where: { tenantId_name: { tenantId, name: pkg.category } },
    });
    if (!category) {
      category = await prisma.category.create({
        data: {
          tenantId,
          name: pkg.category,
          color: pkg.categoryColor,
          description: `Imported from ${pkg.provider}`,
        },
      });
    }

    const course = await prisma.course.create({
      data: {
        tenantId,
        categoryId: category.id,
        title: pkg.title,
        description: pkg.summary,
        content: pkg.content,
        contentType: pkg.contentType,
        difficulty: pkg.difficulty,
        status: "PUBLISHED",
        required: pkg.required,
        estimatedMinutes: pkg.estimatedMinutes,
      },
    });

    let quizId: string | null = null;
    if (pkg.quiz && pkg.quiz.questions.length > 0) {
      const quiz = await prisma.quiz.create({
        data: {
          courseId: course.id,
          title: pkg.quiz.title,
          passingScore: pkg.quiz.passingScore,
          maxAttempts: pkg.quiz.maxAttempts,
          status: "PUBLISHED",
          questions: {
            create: pkg.quiz.questions.map((q, i) => ({
              text: q.text,
              options: q.options,
              correctAnswer: q.correctAnswer,
              explanation: q.explanation,
              points: q.points,
              sortOrder: i,
            })),
          },
        },
      });
      quizId = quiz.id;
    }

    return { courseId: course.id, quizId, created: true };
  }
}

export const marketplaceService = new MarketplaceService();
