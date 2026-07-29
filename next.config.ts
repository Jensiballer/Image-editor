import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sharp is a native module; keep it external for the Node runtime.
  serverExternalPackages: ["sharp"],
  experimental: {
    serverActions: {
      bodySizeLimit: "25mb",
    },
  },
};

export default nextConfig;
