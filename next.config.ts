import type { NextConfig } from "next";

const isStaticExport = process.env.NEXT_STATIC_EXPORT === 'true';

const nextConfig: NextConfig = {
  // pdf-parse and mammoth are CommonJS and reach for optional native deps at
  // require time; leaving them external keeps the server bundle from trying to
  // trace files that never ship.
  serverExternalPackages: ["pdf-parse", "mammoth", "@prisma/client"],
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
  output: isStaticExport ? 'export' : undefined,
  images: {
    unoptimized: isStaticExport,
  },
  trailingSlash: isStaticExport,
};

export default nextConfig;
