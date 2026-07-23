import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

export class CertificateService {
  async getForUser(userId: string) {
    return prisma.certificate.findMany({
      where: { userId },
      include: { course: { select: { id: true, title: true, difficulty: true } } },
      orderBy: { issuedAt: "desc" },
    });
  }

  async verify(certificateId: string) {
    const cert = await prisma.certificate.findFirst({
      where: { OR: [{ certificateId }, { verificationCode: certificateId }] },
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        course: { select: { title: true, difficulty: true, estimatedMinutes: true } },
      },
    });
    if (!cert) throw new Error("Certificate not found");
    return cert;
  }

  async generateForCompletion(userId: string, courseId: string) {
    const existing = await prisma.certificate.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (existing) return existing;

    const enrollment = await prisma.courseEnrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment || enrollment.status !== "COMPLETED") {
      throw new Error("Course not completed");
    }

    const certId = `CERT-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const verificationCode = randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase();

    const cert = await prisma.certificate.create({
      data: {
        userId,
        courseId,
        certificateId: certId,
        verificationCode,
      },
      include: {
        user: { select: { firstName: true, lastName: true } },
        course: { select: { title: true } },
      },
    });

    prisma.activity.create({
      data: { userId, action: "CERTIFICATE_GENERATED", details: `Certificate "${certId}" issued for course "${cert.course?.title || courseId}"`, entityType: "CERTIFICATE", entityId: cert.id },
    }).catch(() => {});

    return cert;
  }

  async getAll(tenantId: string, page: number = 1, pageSize: number = 20) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      prisma.certificate.findMany({
        where: { user: { tenantId } },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true, department: true } },
          course: { select: { id: true, title: true, difficulty: true } },
        },
        orderBy: { issuedAt: "desc" },
        skip,
        take: pageSize,
      }),
      prisma.certificate.count({ where: { user: { tenantId } } }),
    ]);

    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async getStats(tenantId: string) {
    const total = await prisma.certificate.count({ where: { user: { tenantId } } });
    const thisMonth = await prisma.certificate.count({
      where: {
        user: { tenantId },
        issuedAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
      },
    });
    return { total, thisMonth };
  }
}

export const certificateService = new CertificateService();
