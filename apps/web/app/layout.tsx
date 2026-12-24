import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CodeVision — Understand Code. Visualize Intelligence. Build Better Software.",
  description:
    "An AI-powered software intelligence platform that understands your codebase, visualizes its architecture, and helps you build better software.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-cv-bg font-sans text-cv-text antialiased">
        {children}
      </body>
    </html>
  );
}
