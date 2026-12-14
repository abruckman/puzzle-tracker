import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Daily Board",
  description: "Track your daily puzzle streaks with friends.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-text antialiased">{children}</body>
    </html>
  );
}
