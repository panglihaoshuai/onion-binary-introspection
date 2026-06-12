import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "剥洋葱二分树",
  description: "可编辑二分查找树式内心探索工具",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
