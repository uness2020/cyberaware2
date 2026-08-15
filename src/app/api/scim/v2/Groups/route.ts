import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import {
  authenticateSCIMRequest,
  scimError,
  scimGroup,
  scimListResponse,
  parsePagination,
} from "@/lib/scim";

export async function GET(request: NextRequest) {
  const auth = await authenticateSCIMRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { startIndex, count, filter } = parsePagination(request);
    const where: Prisma.TeamWhereInput = { tenantId: auth.tenantId };

    if (filter && typeof filter === "string") {
      const nameMatch = filter.match(/displayName eq "([^"]+)"/i);
      if (nameMatch) {
        where.name = { contains: nameMatch[1] };
      } else {
        return scimError(400, `Unsupported filter expression: ${filter}`, "invalidFilter");
      }
    }

    const [teams, total] = await Promise.all([
      prisma.team.findMany({
        where,
        include: {
          members: { include: { user: { select: { id: true, firstName: true, lastName: true } } } },
        },
        orderBy: { createdAt: "asc" },
        skip: startIndex - 1,
        take: count,
      }),
      prisma.team.count({ where }),
    ]);

    return NextResponse.json(
      scimListResponse(
        teams.map((t) =>
          scimGroup({
            id: t.id,
            name: t.name,
            members: t.members.map((m) => ({
              id: m.user.id,
              displayName: `${m.user.firstName} ${m.user.lastName}`,
            })),
            metaCreated: t.createdAt,
            metaUpdated: t.updatedAt,
          })
        ),
        total,
        startIndex,
        count
      )
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list groups";
    return scimError(500, message);
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateSCIMRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const displayName = typeof body?.displayName === "string" ? body.displayName.trim() : "";
    if (!displayName) {
      return scimError(400, "displayName is required to create a group", "invalidValue");
    }

    const existing = await prisma.team.findFirst({
      where: { tenantId: auth.tenantId, name: displayName },
    });
    if (existing) {
      return scimError(409, `Group with displayName ${displayName} already exists`, "uniqueness");
    }

    const memberIds: string[] = [];
    if (Array.isArray(body?.members)) {
      for (const m of body.members) {
        if (typeof m?.value === "string") {
          const user = await prisma.user.findFirst({
            where: { id: m.value, tenantId: auth.tenantId },
          });
          if (user) memberIds.push(user.id);
        }
      }
    }

    const admin = await prisma.user.findFirst({
      where: { tenantId: auth.tenantId, role: { name: "ADMIN" } },
    });

    const anyUser = await prisma.user.findFirst({ where: { tenantId: auth.tenantId } });
    const managerId = admin?.id || memberIds[0] || anyUser?.id;
    if (!managerId) {
      return scimError(400, "Cannot create group: no user exists in this tenant to act as manager", "invalidValue");
    }

    const team = await prisma.team.create({
      data: {
        name: displayName,
        tenantId: auth.tenantId,
        managerId,
        members: {
          create: memberIds.map((userId) => ({ userId })),
        },
      },
    });

    return NextResponse.json(
      scimGroup({
        id: team.id,
        name: team.name,
        members: memberIds.map((id) => ({ id, displayName: id })),
      }),
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create group";
    return scimError(500, message);
  }
}
