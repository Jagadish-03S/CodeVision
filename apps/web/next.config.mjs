/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["three", "@react-three/fiber"],
  experimental: {
    externalDir: true,
  },
};

export default nextConfig;
