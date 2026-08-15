import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import {
  authenticateSCIMRequest,
  scimError,
  scimUser,
  scimListResponse,
  parsePagination,
  getSCIMEmail,
  getSCIMUserName,
  getSCIMName,
  getSCIMActive,
} from "@/lib/scim";
import { hashPassword } from "@/lib/auth";
import { randomBytes } from "crypto";

export async function GET(request: NextRequest) {
  const auth = await authenticateSCIMRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { startIndex, count, filter } = parsePagination(request);
    const where: Prisma.UserWhereInput = { tenantId: auth.tenantId };

    if (filter && typeof filter === "string") {
      const emailMatch = filter.match(/userName eq "([^"]+)"/i);
      if (emailMatch) {
        where.email = { contains: emailMatch[1].toLowerCase() };
      } else {
        return scimError(400, `Unsupported filter expression: ${filter}`, "invalidFilter");
      }
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "asc" },
        skip: startIndex - 1,
        take: count,
      }),
      prisma.user.count({ where }),
    ]);

    return NextResponse.json(
      scimListResponse(
        users.map((u) =>
          scimUser({
            id: u.id,
            firstName: u.firstName,
            lastName: u.lastName,
            email: u.email,
            active: u.status === "ACTIVE",
            metaCreated: u.createdAt,
            metaUpdated: u.updatedAt,
          })
        ),
        total,
        startIndex,
        count
      )
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list users";
    return scimError(500, message);
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateSCIMRequest(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const email = getSCIMEmail(body) || getSCIMUserName(body);
    if (!email) {
      return scimError(400, "A valid email (emails[0].value) is required to create a user", "invalidValue");
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return scimError(409, `User with email ${email} already exists`, "uniqueness");
    }

    const role = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!role) return scimError(500, "USER role is not configured on this instance");

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: await hashPassword(randomBytes(24).toString("hex")),
        ...getSCIMName(body),
        tenantId: auth.tenantId,
        roleId: role.id,
        status: getSCIMActive(body) ? "ACTIVE" : "SUSPENDED",
        emailVerified: true,
      },
    });

    await prisma.activity.create({
      data: {
        userId: user.id,
        action: "SCIM_PROVISIONED",
        details: `User created via SCIM 2.0 (${email})`,
        entityType: "USER",
        entityId: user.id,
      },
    }).catch(() => {});

    return NextResponse.json(
      scimUser({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        active: user.status === "ACTIVE",
        metaCreated: user.createdAt,
        metaUpdated: user.updatedAt,
      }),
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create user";
    return scimError(500, message);
  }
}
