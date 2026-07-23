import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["pdfkit", "qrcode", "node-cron", "speakeasy"],
};

export default nextConfig;
