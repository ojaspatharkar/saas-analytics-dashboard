import type { Metadata } from "next";
import { Suspense } from "react";
import { Providers } from "@/components/Providers";
import { Sidebar } from "@/components/Sidebar";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Pulse — SaaS analytics dashboard", template: "%s · Pulse" },
  description:
    "A SaaS analytics dashboard built with Next.js, React, TanStack Query, Recharts and Tailwind CSS. KPIs, interactive charts, URL-synced filters and a sortable data table.",
};

const themeScript = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full font-sans">
        <Providers>
          <div className="flex min-h-screen flex-col lg:flex-row">
            <Suspense>
              <Sidebar />
            </Suspense>
            <div className="min-w-0 flex-1">{children}</div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
