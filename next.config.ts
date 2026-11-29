import type { NextConfig } from "next";

// 手机通过局域网访问 dev server 时，把来源写进 .env.local 的 DEV_ORIGINS（逗号分隔）。
// 不要把具体 IP 提交进仓库：每台机器都不一样。
const devOrigins = (process.env.DEV_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  allowedDevOrigins: devOrigins,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      // Tailwind 4 的官方 loader 走 PostCSS；这里用 turbopack loader，省掉 postcss 配置
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;