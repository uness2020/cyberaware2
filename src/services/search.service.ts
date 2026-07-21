import { prisma } from "@/lib/prisma";

export class SearchService {
  async globalSearch(tenantId: string, query: string, filters?: { types?: string[] }) {
    const q = query.toLowerCase();
    const types = filters?.types || ["course", "quiz", "user", "team", "category"];
    const results: Array<{ type: string; id: string; title: string; description: string | null; url: string; relevance: number }> = [];

    if (types.includes("course")) {
      const courses = await prisma.course.findMany({
        where: {
          tenantId,
          OR: [
            { title: { contains: q } },
            { description: { contains: q } },
          ],
        },
        select: { id: true, title: true, description: true, status: true },
        take: 10,
      });
      for (const c of courses) {
        let relevance = 0;
        if (c.title.toLowerCase().includes(q)) relevance += 10;
        if (c.description?.toLowerCase().includes(q)) relevance += 5;
        results.push({ type: "course", id: c.id, title: c.title, description: c.description, url: `/dashboard/courses/${c.id}`, relevance });
      }
    }

    if (types.includes("quiz")) {
      const quizzes = await prisma.quiz.findMany({
        where: {
          course: { tenantId },
          OR: [
            { title: { contains: q } },
            { description: { contains: q } },
          ],
        },
        select: { id: true, title: true, description: true },
        take: 10,
      });
      for (const qz of quizzes) {
        let relevance = 0;
        if (qz.title.toLowerCase().includes(q)) relevance += 10;
        if (qz.description?.toLowerCase().includes(q)) relevance += 5;
        results.push({ type: "quiz", id: qz.id, title: qz.title, description: qz.description, url: `/dashboard/quizzes/${qz.id}`, relevance });
      }
    }

    if (types.includes("user")) {
      const users = await prisma.user.findMany({
        where: {
          tenantId,
          OR: [
            { firstName: { contains: q } },
            { lastName: { contains: q } },
            { email: { contains: q } },
          ],
        },
        select: { id: true, firstName: true, lastName: true, email: true, department: true },
        take: 10,
      });
      for (const u of users) {
        const fullName = `${u.firstName} ${u.lastName}`;
        let relevance = 0;
        if (fullName.toLowerCase().includes(q)) relevance += 10;
        if (u.email.toLowerCase().includes(q)) relevance += 8;
        results.push({ type: "user", id: u.id, title: fullName, description: `${u.email} - ${u.department || "No department"}`, url: `/dashboard/users`, relevance });
      }
    }

    if (types.includes("team")) {
      const teams = await prisma.team.findMany({
        where: {
          tenantId,
          OR: [
            { name: { contains: q } },
            { description: { contains: q } },
          ],
        },
        select: { id: true, name: true, description: true },
        take: 10,
      });
      for (const t of teams) {
        let relevance = 0;
        if (t.name.toLowerCase().includes(q)) relevance += 10;
        if (t.description?.toLowerCase().includes(q)) relevance += 5;
        results.push({ type: "team", id: t.id, title: t.name, description: t.description, url: `/dashboard/teams`, relevance });
      }
    }

    if (types.includes("category")) {
      const categories = await prisma.category.findMany({
        where: {
          tenantId,
          OR: [
            { name: { contains: q } },
            { description: { contains: q } },
          ],
        },
        select: { id: true, name: true, description: true },
        take: 10,
      });
      for (const c of categories) {
        let relevance = 0;
        if (c.name.toLowerCase().includes(q)) relevance += 10;
        if (c.description?.toLowerCase().includes(q)) relevance += 5;
        results.push({ type: "category", id: c.id, title: c.name, description: c.description, url: `/dashboard/categories`, relevance });
      }
    }

    results.sort((a, b) => b.relevance - a.relevance);
    return results.slice(0, 30);
  }
}

export const searchService = new SearchService();
