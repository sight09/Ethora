/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  experimental: {
    outputFileTracingIncludes: {
      "/api/**": ["./prisma/ethora.db"],
    },
  },
  webpack: (config) => {
    config.cache = false;
    return config;
  },
};

export default nextConfig;
