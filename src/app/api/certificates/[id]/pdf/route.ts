import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import QRCode from "qrcode";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const cert = await prisma.certificate.findFirst({
      where: { OR: [{ id }, { certificateId: id }, { verificationCode: id }] },
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        course: { select: { title: true, difficulty: true, estimatedMinutes: true } },
      },
    });
    if (!cert) return NextResponse.json({ success: false, error: "Certificate not found" }, { status: 404 });

    const qrData = `Verify: ${cert.verificationCode} | Course: ${cert.course.title} | User: ${cert.user.firstName} ${cert.user.lastName}`;
    const qrCodeDataUrl = await QRCode.toDataURL(qrData, { width: 120, margin: 1, color: { dark: "#0a0a0a", light: "#ffffff" } });

    const issuedDate = new Date(cert.issuedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Inter', sans-serif; background: #f5f5f5; display: flex; justify-content: center; align-items: center; min-height: 100vh; padding: 20px; }
    .certificate {
      width: 800px; height: 565px; background: white; border-radius: 16px; overflow: hidden;
      box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); position: relative;
    }
    .border-pattern {
      position: absolute; inset: 12px; border: 2px solid #e4e4e7; border-radius: 12px; pointer-events: none;
    }
    .border-inner {
      position: absolute; inset: 16px; border: 1px solid #f4f4f5; border-radius: 10px; pointer-events: none;
    }
    .header { text-align: center; padding: 45px 60px 0; position: relative; z-index: 1; }
    .logo { font-size: 28px; font-weight: 700; color: #18181b; letter-spacing: -0.5px; }
    .logo span { color: #71717a; font-weight: 400; }
    .subtitle { font-size: 11px; text-transform: uppercase; letter-spacing: 3px; color: #a1a1aa; margin-top: 4px; }
    .body { text-align: center; padding: 20px 60px; position: relative; z-index: 1; }
    .title { font-size: 14px; text-transform: uppercase; letter-spacing: 4px; color: #71717a; margin-bottom: 8px; }
    .recipient { font-size: 36px; font-weight: 300; color: #18181b; margin: 8px 0; }
    .course-line { font-size: 14px; color: #52525b; margin-top: 6px; }
    .course-name { font-weight: 600; color: #18181b; }
    .details { display: flex; justify-content: center; gap: 40px; margin-top: 20px; font-size: 12px; color: #71717a; }
    .detail-item { text-align: center; }
    .detail-label { font-size: 10px; text-transform: uppercase; letter-spacing: 1.5px; color: #a1a1aa; }
    .detail-value { font-weight: 500; color: #3f3f46; margin-top: 2px; }
    .footer { position: absolute; bottom: 30px; left: 0; right: 0; display: flex; justify-content: space-between; align-items: flex-end; padding: 0 60px; z-index: 1; }
    .signatures { display: flex; gap: 60px; }
    .signature { text-align: center; }
    .sig-line { width: 140px; border-bottom: 1px solid #d4d4d8; margin-bottom: 4px; }
    .sig-name { font-size: 11px; color: #3f3f46; }
    .sig-title { font-size: 9px; color: #a1a1aa; text-transform: uppercase; letter-spacing: 1px; }
    .qr { text-align: center; }
    .qr img { width: 70px; height: 70px; }
    .qr-text { font-size: 8px; color: #a1a1aa; margin-top: 2px; letter-spacing: 0.5px; }
    .cert-id { font-size: 9px; color: #d4d4d8; text-align: center; margin-top: 5px; font-family: monospace; }
    @media print { body { background: white; padding: 0; } .certificate { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="certificate">
    <div class="border-pattern"></div>
    <div class="border-inner"></div>
    <div class="header">
      <div class="logo">Cyber<span>Aware</span></div>
      <div class="subtitle">Certificate of Completion</div>
    </div>
    <div class="body">
      <div class="title">This certifies that</div>
      <div class="recipient">${cert.user.firstName} ${cert.user.lastName}</div>
      <div class="course-line">has successfully completed the course</div>
      <div class="course-line"><span class="course-name">${cert.course.title}</span></div>
      <div class="details">
        <div class="detail-item">
          <div class="detail-label">Date Issued</div>
          <div class="detail-value">${issuedDate}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Difficulty</div>
          <div class="detail-value">${cert.course.difficulty}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Duration</div>
          <div class="detail-value">${cert.course.estimatedMinutes} minutes</div>
        </div>
      </div>
    </div>
    <div class="footer">
      <div class="signatures">
        <div class="signature">
          <div class="sig-line"></div>
          <div class="sig-name">CyberAware Platform</div>
          <div class="sig-title">Issuing Authority</div>
        </div>
        <div class="signature">
          <div class="sig-line"></div>
          <div class="sig-name">${issuedDate}</div>
          <div class="sig-title">Date of Issue</div>
        </div>
      </div>
      <div class="qr">
        <img src="${qrCodeDataUrl}" alt="QR Code" />
        <div class="qr-text">Scan to verify</div>
        <div class="cert-id">${cert.certificateId}</div>
      </div>
    </div>
  </div>
</body>
</html>`;

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html",
        "Content-Disposition": `inline; filename="certificate-${cert.certificateId}.html"`,
      },
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
  }
}
