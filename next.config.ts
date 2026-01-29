import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'mvqfbhrdhasnlfprzarl.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com', // Doing this just in case we use mock data or other sources
      }
    ],
  },
};

export default nextConfig;
