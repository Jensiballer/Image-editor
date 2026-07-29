import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native / Node-oriented packages stay external on the server.
  serverExternalPackages: ["sharp", "@gradio/client"],
  experimental: {
    serverActions: {
      bodySizeLimit: "25mb",
    },
  },
};

export default nextConfig;
