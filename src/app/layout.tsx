import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Line Stop Log",
  description: "Record and review assembly line stops.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
