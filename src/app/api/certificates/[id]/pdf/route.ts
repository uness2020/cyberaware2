import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import QRCode from "qrcode";
import PDFDocument from "pdfkit";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const cert = await prisma.certificate.findFirst({
      where: { OR: [{ id }, { certificateId: id }, { verificationCode: id }] },
      include: {
        user: {
          select: {
            firstName: true, lastName: true, email: true,
            tenant: { include: { companySettings: true } },
          },
        },
        course: { select: { title: true, difficulty: true, estimatedMinutes: true } },
      },
    });
    if (!cert) return NextResponse.json({ success: false, error: "Certificate not found" }, { status: 404 });

    const companySettings = Array.isArray(cert.user.tenant?.companySettings)
      ? cert.user.tenant?.companySettings[0]
      : cert.user.tenant?.companySettings;
    const companyName = companySettings?.companyName || "CyberAware";
    const logoUrl = companySettings?.logoUrl;

    let logoBuffer: Buffer | null = null;
    if (logoUrl) {
      try {
        const logoRes = await fetch(logoUrl);
        if (logoRes.ok) {
          const arrayBuffer = await logoRes.arrayBuffer();
          logoBuffer = Buffer.from(arrayBuffer);
        }
      } catch {
        // skip logo if fetch fails
      }
    }

    const qrData = `Verify: ${cert.verificationCode} | Course: ${cert.course.title} | User: ${cert.user.firstName} ${cert.user.lastName}`;
    const qrBuffer = await QRCode.toBuffer(qrData, { width: 120, margin: 1 });

    const issuedDate = new Date(cert.issuedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

    const doc = new PDFDocument({ size: "A4 landscape", margin: 50 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));

    const pdfEnd = new Promise<Buffer>((resolve, reject) => {
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", (err) => reject(err));
    });

    // Border
    doc.rect(30, 30, doc.page.width - 60, doc.page.height - 60).lineWidth(2).stroke("#d4d4d8");
    doc.rect(36, 36, doc.page.width - 72, doc.page.height - 72).lineWidth(0.5).stroke("#e4e4e7");

    // Header
    if (logoBuffer) {
      doc.image(logoBuffer, doc.page.width / 2 - 40, 55, { width: 80, height: 80 });
      doc.fontSize(22).font("Helvetica-Bold").text(companyName, 50, 140, { align: "center" });
    } else {
      doc.fontSize(28).font("Helvetica-Bold").text(companyName, 50, 70, { align: "center" });
    }
    const headerBottomY = logoBuffer ? 165 : 105;
    doc.fontSize(10).font("Helvetica").fillColor("#888888").text("CERTIFICATE OF COMPLETION", 50, headerBottomY, { align: "center", characterSpacing: 3 });

    // Divider line
    doc.moveTo(doc.page.width / 2 - 100, 125).lineTo(doc.page.width / 2 + 100, 125).lineWidth(0.5).stroke("#cccccc");

    // Body
    doc.fontSize(10).fillColor("#888888").font("Helvetica").text("This certifies that", 50, 155, { align: "center" });
    doc.moveDown(0.3);
    doc.fontSize(26).fillColor("#18181b").font("Helvetica-Bold").text(`${cert.user.firstName} ${cert.user.lastName}`, 50, doc.y, { align: "center" });
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#888888").font("Helvetica").text("has successfully completed the course", 50, doc.y, { align: "center" });
    doc.moveDown(0.3);
    doc.fontSize(14).fillColor("#18181b").font("Helvetica-Bold").text(cert.course.title, 50, doc.y, { align: "center" });

    // Details row
    doc.moveDown(1.5);
    const detailY = doc.y;
    const centerX = doc.page.width / 2;

    doc.fontSize(8).fillColor("#aaaaaa").font("Helvetica").text("DATE ISSUED", centerX - 180, detailY, { align: "center", width: 120 });
    doc.fontSize(10).fillColor("#3f3f46").font("Helvetica-Bold").text(issuedDate, centerX - 180, detailY + 14, { align: "center", width: 120 });

    doc.fontSize(8).fillColor("#aaaaaa").font("Helvetica").text("DIFFICULTY", centerX - 40, detailY, { align: "center", width: 80 });
    doc.fontSize(10).fillColor("#3f3f46").font("Helvetica-Bold").text(cert.course.difficulty, centerX - 40, detailY + 14, { align: "center", width: 80 });

    doc.fontSize(8).fillColor("#aaaaaa").font("Helvetica").text("DURATION", centerX + 80, detailY, { align: "center", width: 120 });
    doc.fontSize(10).fillColor("#3f3f46").font("Helvetica-Bold").text(`${cert.course.estimatedMinutes} minutes`, centerX + 80, detailY + 14, { align: "center", width: 120 });

    // Footer signatures
    const footerY = doc.page.height - 100;
    doc.moveTo(70, footerY).lineTo(210, footerY).lineWidth(0.5).stroke("#cccccc");
    doc.fontSize(8).fillColor("#3f3f46").font("Helvetica").text(`${companyName} Platform`, 70, footerY + 5, { width: 140, align: "center" });
    doc.fontSize(7).fillColor("#aaaaaa").text("ISSUING AUTHORITY", 70, footerY + 16, { width: 140, align: "center" });

    doc.moveTo(250, footerY).lineTo(390, footerY).lineWidth(0.5).stroke("#cccccc");
    doc.fontSize(8).fillColor("#3f3f46").text(issuedDate, 250, footerY + 5, { width: 140, align: "center" });
    doc.fontSize(7).fillColor("#aaaaaa").text("DATE OF ISSUE", 250, footerY + 16, { width: 140, align: "center" });

    // QR code
    doc.image(qrBuffer, doc.page.width - 140, footerY - 40, { width: 70, height: 70 });
    doc.fontSize(6).fillColor("#aaaaaa").text("Scan to verify", doc.page.width - 140, footerY + 35, { width: 70, align: "center" });
    doc.fontSize(6).fillColor("#cccccc").font("Helvetica").text(cert.certificateId, doc.page.width - 140, footerY + 45, { width: 70, align: "center" });

    doc.end();
    const pdfBuffer = await pdfEnd;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="certificate-${cert.certificateId}.pdf"`,
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("PDF generation error:", error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
