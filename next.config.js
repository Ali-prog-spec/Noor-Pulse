/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // Dev server and `next build` use separate output folders so a build can never corrupt a running dev server.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  experimental: { serverComponentsExternalPackages: ["better-sqlite3"] },
};
