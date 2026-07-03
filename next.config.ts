import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel handles Next.js builds natively — no `output: "standalone"` needed.
  // The standalone output is for Docker / bare-metal deployments only.
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: true,
};

export default nextConfig;
