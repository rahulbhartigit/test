import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Archive — YouTube Growth Intelligence",
  description: "AI-powered analytics and content strategy for YouTube creators",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
