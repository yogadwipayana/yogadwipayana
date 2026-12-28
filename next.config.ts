import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const withMDX = createMDX({});

// Baseline hardening headers applied to every response. The CSP needs a
// per-request nonce, so it is set in src/proxy.ts (policy: src/lib/csp.ts).
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
];

const nextConfig: NextConfig = {
  // start.sh builds into a separate directory and swaps it in afterwards, so
  // the running server keeps serving from .next until it is restarted.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  allowedDevOrigins: ["yogathedev.com"],
  pageExtensions: ["ts", "tsx", "js", "jsx", "md", "mdx"],
  serverExternalPackages: ["ssh2", "pdf-parse", "docx"],
  turbopack: {
    root: process.cwd(),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default withMDX(nextConfig);
