import type { NextConfig } from "next";

/** Sent with every page. */
const everywhere = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Donors' private links carry a secret in the address. Never pass it to another site.
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

/** Pages that show one person's data (or the admin's): never stored by a browser or a shared cache. */
const privateNoStore = [{ key: "Cache-Control", value: "private, no-store" }];

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Keep the dev-only badge off the sidebar’s Sign out button. It does not exist in production.
  devIndicators: { position: "bottom-right" },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: everywhere },
      { source: "/admin/:path*", headers: privateNoStore },
      { source: "/me/:path*", headers: privateNoStore },
      { source: "/r/:path*", headers: privateNoStore },
    ];
  },
};

export default nextConfig;
