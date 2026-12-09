import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefReady — From vague requests to clear commitments",
  description:
    "Transform vague client project requests into structured, evidence-backed project briefs, confirmed deliverables checklists, and prioritized clarification questions.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F8FA] text-[#18212B] antialiased">
        <a href="#main-content" className="sr-skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
