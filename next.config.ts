import type { NextConfig } from "next";

const isGitHubPagesPreview = process.env.BINX_PAGES_PREVIEW === "true";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  ...(isGitHubPagesPreview
    ? {
        output: "export" as const,
        basePath: "/binX",
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        async headers() {
          return [{
            source: "/(.*)",
            headers: [
              { key: "X-Content-Type-Options", value: "nosniff" },
              { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
              { key: "X-Frame-Options", value: "DENY" },
              { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }
            ]
          }];
        }
      })
};

export default nextConfig;
