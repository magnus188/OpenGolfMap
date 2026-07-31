import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenGolfMap",
  description:
    "API-first SVG, PNG, and render-model graphics for golf courses, Raspberry Pi displays, and embedded clients.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
