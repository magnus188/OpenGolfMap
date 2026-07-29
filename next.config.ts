import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a minimal server bundle that can be copied into the self-hosted
  // Docker image without shipping the full build toolchain.
  output: "standalone",
};

export default nextConfig;
