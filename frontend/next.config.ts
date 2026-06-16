import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
   * If Server-Side Rendering (SSR) or server logic (like API Routes or Middleware) is not required,
   * you can change the 'output' option to 'export' to enable a Static Export (SSG). This will generate
   * static HTML/CSS/JS files in the 'out/' folder, which can easily be served via Nginx, S3, or similar.
   */
  typescript: {
    // Dangerously allow production builds to successfully complete even if
    // your project has type errors.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
