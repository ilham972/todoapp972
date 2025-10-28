import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ConvexClientProvider } from "./ConvexClientProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TodoApp",
  description: "Practice app with Next.js + TypeScript + Convex",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`} suppressHydrationWarning >
        
        <div className="mx-auto max-w-2xl p-6">
          <header className="mb-6">
            <h1 className="text-3xl font-bold">TodoApp</h1>
            <p className="text-sm text-gray-600">Next.js + TypeScript (Convex soon)</p>
          </header>
          <main><ConvexClientProvider>{children}</ConvexClientProvider></main>
        </div>
      </body>
    </html>
  );
}
