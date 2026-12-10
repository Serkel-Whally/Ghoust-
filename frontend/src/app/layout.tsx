import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ghoust — Access Another Side of the Market",
  description: "Discover niche finds, independent creators and specialist services on Ghoust.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
