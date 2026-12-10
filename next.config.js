/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // Dev server and `next build` use separate output folders so a build can never corrupt a running dev server.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
      ],
    }];
  },
  experimental: { serverComponentsExternalPackages: ["better-sqlite3"] },
};
