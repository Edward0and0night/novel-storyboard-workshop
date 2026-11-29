import type { Metadata } from "next";
import { Cinzel } from "next/font/google";
import "./globals.css";

// 标题里的数字 / 英文用 Cinzel，构建期自托管，运行时不发第三方请求
const cinzel = Cinzel({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-cinzel",
});

export const metadata: Metadata = {
  title: "小说分镜工坊",
  description: "粘贴小说章节，生成竖屏短剧分镜表：镜头、机位、对白与画面提示词，可一键导出 Markdown。",
  openGraph: {
    title: "小说分镜工坊",
    description: "粘贴小说章节，生成竖屏短剧分镜表，可一键导出 Markdown。",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`h-full antialiased ${cinzel.variable}`}>
      <body className="min-h-full flex flex-col bg-background text-bone">{children}</body>
    </html>
  );
}