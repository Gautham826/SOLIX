import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  // Old page addresses from before the 6-page layout keep working.
  async redirects() {
    return [
      { source: "/optimize", destination: "/plan", permanent: false },
      { source: "/recommendations", destination: "/plan?tab=actions", permanent: false },
      { source: "/surplus", destination: "/sell", permanent: false },
      { source: "/market", destination: "/sell?tab=market", permanent: false },
      { source: "/analytics", destination: "/insights", permanent: false },
      { source: "/reports", destination: "/insights?tab=reports", permanent: false },
      { source: "/ingestion", destination: "/settings?tab=data", permanent: false },
    ];
  },
};

export default nextConfig;