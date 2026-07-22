"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Award, Download, ExternalLink, Shield } from "lucide-react";

interface Certificate {
  id: string;
  certificateId: string;
  verificationCode: string;
  issuedAt: string;
  course: { id: string; title: string; difficulty: string };
}

export default function CertificatesPage() {
  const { data: certificates = [], isLoading } = useQuery<Certificate[]>({
    queryKey: ["certificates"],
    queryFn: async () => { const r = await fetch("/api/certificates"); const d = await r.json(); return d.data; },
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid gap-4 md:grid-cols-2">{[1,2,3,4].map((i) => <Card key={i} className="bg-[#141414] border-white/[0.06]"><CardContent className="p-6"><div className="h-40 bg-white/[0.04] rounded animate-pulse" /></CardContent></Card>)}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Certificates</h1>
          <p className="text-zinc-400 text-sm">Your earned certificates and verification</p>
        </div>
      </div>

      {certificates.length === 0 ? (
        <Card className="bg-[#141414] border-white/[0.06]">
          <CardContent className="p-12 text-center">
            <Award className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-zinc-300 mb-2">No Certificates Yet</h3>
            <p className="text-zinc-500 text-sm">Complete courses to earn certificates.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {certificates.map((cert) => (
            <Card key={cert.id} className="bg-[#141414] border-white/[0.06]">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="h-12 w-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                    <Award className="h-6 w-6 text-purple-400" />
                  </div>
                  <Badge variant="outline" className="border-white/[0.08] text-zinc-400">{cert.course.difficulty}</Badge>
                </div>
                <h3 className="text-lg font-medium text-zinc-100 mb-1">{cert.course.title}</h3>
                <p className="text-zinc-400 text-sm mb-4">Course Completion Certificate</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-zinc-500">Certificate ID</span><span className="text-zinc-300 font-mono text-xs">{cert.certificateId}</span></div>
                  <div className="flex justify-between"><span className="text-zinc-500">Issued</span><span className="text-zinc-300">{new Date(cert.issuedAt).toLocaleDateString()}</span></div>
                  <div className="flex justify-between"><span className="text-zinc-500">Verification</span><span className="text-zinc-300 font-mono text-xs">{cert.verificationCode}</span></div>
                </div>
                <div className="flex gap-2 mt-4">
                  <Button size="sm" variant="outline" className="border-white/[0.08] text-zinc-300 hover:bg-white/[0.04]" onClick={async () => {
                    try {
                      const res = await fetch(`/api/certificates/${cert.id}/pdf`);
                      if (!res.ok) throw new Error("Download failed");
                      const blob = await res.blob();
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `certificate-${cert.certificateId}.pdf`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                    } catch { /* ignore */ }
                  }}>
                    <Download className="h-3.5 w-3.5 mr-1" />Download PDF
                  </Button>
                  <Button size="sm" variant="outline" className="border-white/[0.08] text-zinc-300 hover:bg-white/[0.04]" onClick={() => window.open(`/api/certificates/verify/${cert.verificationCode}`, "_blank")}>
                    <ExternalLink className="h-3.5 w-3.5 mr-1" />Verify
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
