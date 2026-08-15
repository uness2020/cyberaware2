import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import {
  authenticateSCIMRequest,
  scimError,
  scimUser,
  getSCIMEmail,
  getSCIMName,
  getSCIMActive,
} from "@/lib/scim";

async function findUserInTenant(tenantId: string, id: string) {
  return prisma.user.findFirst({ where: { id, tenantId } });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateSCIMRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const user = await findUserInTenant(auth.tenantId, id);
    if (!user) return scimError(404, "User not found", "notFound");

    return NextResponse.json(
      scimUser({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        active: user.status === "ACTIVE",
        metaCreated: user.createdAt,
        metaUpdated: user.updatedAt,
      })
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get user";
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
    const user = await findUserInTenant(auth.tenantId, id);
    if (!user) return scimError(404, "User not found", "notFound");

    const body = await request.json();
    const name = getSCIMName(body);
    const active = getSCIMActive(body);
    const email = getSCIMEmail(body) || body?.userName;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(email ? { email: String(email).toLowerCase() } : {}),
        firstName: name.firstName,
        lastName: name.lastName,
        status: active ? "ACTIVE" : "SUSPENDED",
      },
    });

    return NextResponse.json(
      scimUser({
        id: updated.id,
        firstName: updated.firstName,
        lastName: updated.lastName,
        email: updated.email,
        active: updated.status === "ACTIVE",
        metaCreated: updated.createdAt,
        metaUpdated: updated.updatedAt,
      })
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update user";
    return scimError(500, message);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateSCIMRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id } = await params;
    const user = await findUserInTenant(auth.tenantId, id);
    if (!user) return scimError(404, "User not found", "notFound");

    const body = await request.json();
    const data: Prisma.UserUpdateInput = {};

    if (Array.isArray(body?.Operations)) {
      for (const op of body.Operations) {
        if (op.op === "replace" && op.value) {
          const name = getSCIMName(op.value);
          const email = getSCIMEmail(op.value);
          const active = getSCIMActive(op.value);
          data.firstName = name.firstName;
          data.lastName = name.lastName;
          if (email) data.email = String(email).toLowerCase();
          data.status = active ? "ACTIVE" : "SUSPENDED";
        } else if (op.op === "add" && op.value) {
          const email = getSCIMEmail(op.value);
          if (email) data.email = String(email).toLowerCase();
        }
      }
    } else if (body?.active !== undefined) {
      data.status = body.active ? "ACTIVE" : "SUSPENDED";
    } else {
      const name = getSCIMName(body);
      const email = getSCIMEmail(body);
      data.firstName = name.firstName;
      data.lastName = name.lastName;
      if (email) data.email = String(email).toLowerCase();
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
    });

    return NextResponse.json(
      scimUser({
        id: updated.id,
        firstName: updated.firstName,
        lastName: updated.lastName,
        email: updated.email,
        active: updated.status === "ACTIVE",
        metaCreated: updated.createdAt,
        metaUpdated: updated.updatedAt,
      })
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to patch user";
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
    const user = await findUserInTenant(auth.tenantId, id);
    if (!user) return scimError(404, "User not found", "notFound");

    await prisma.user.update({
      where: { id: user.id },
      data: { status: "DELETED" },
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to deactivate user";
    return scimError(500, message);
  }
}
