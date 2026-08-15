import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  authenticateSCIMRequest,
  scimError,
  scimGroup,
} from "@/lib/scim";

async function findTeamInTenant(tenantId: string, id: string) {
  return prisma.team.findFirst({
    where: { id, tenantId },
    include: {
      members: { include: { user: { select: { id: true, firstName: true, lastName: true } } } },
    },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateSCIMRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const team = await findTeamInTenant(auth.tenantId, id);
    if (!team) return scimError(404, "Group not found", "notFound");

    return NextResponse.json(
      scimGroup({
        id: team.id,
        name: team.name,
        members: team.members.map((m) => ({
          id: m.user.id,
          displayName: `${m.user.firstName} ${m.user.lastName}`,
        })),
        metaCreated: team.createdAt,
        metaUpdated: team.updatedAt,
      })
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get group";
    return scimError(500, message);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateSCIMRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const team = await findTeamInTenant(auth.tenantId, id);
    if (!team) return scimError(404, "Group not found", "notFound");

    const body = await request.json();
    const displayName = typeof body?.displayName === "string" ? body.displayName.trim() : team.name;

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

    const existingMemberIds = team.members.map((m) => m.userId);

    const toDelete = existingMemberIds.filter((uid) => !memberIds.includes(uid));
    const toAdd = memberIds.filter((uid) => !existingMemberIds.includes(uid));

    await prisma.team.update({
      where: { id: team.id },
      data: {
        name: displayName,
        members: {
          deleteMany: toDelete.length > 0 ? { userId: { in: toDelete } } : undefined,
          create: toAdd.map((userId) => ({ userId })),
        },
      },
    });

    const updated = await findTeamInTenant(auth.tenantId, id);
    return NextResponse.json(
      scimGroup({
        id: team.id,
        name: updated?.name || displayName,
        members: (updated?.members || []).map((m) => ({
          id: m.user.id,
          displayName: `${m.user.firstName} ${m.user.lastName}`,
        })),
      })
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update group";
    return scimError(500, message);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateSCIMRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const team = await findTeamInTenant(auth.tenantId, id);
    if (!team) return scimError(404, "Group not found", "notFound");

    await prisma.team.delete({ where: { id: team.id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete group";
    return scimError(500, message);
  }
}
