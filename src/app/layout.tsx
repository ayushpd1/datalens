import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "DataLens AI — Intelligent Data Dictionary",
  description: "Understand, explore, and document your databases instantly with AI-powered schema analysis, data lineage, and quality audits.",
  keywords: ["data dictionary", "database analytics", "AI data analysis", "schema documentation", "data lineage"],
  openGraph: {
    title: "DataLens AI",
    description: "Understand your data instantly.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased ambient-bg min-h-screen">
        {children}
        <Toaster
          position="bottom-right"
          richColors
          theme="dark"
          toastOptions={{
            style: {
              background: "hsl(222 16% 9%)",
              border: "1px solid hsl(222 14% 16%)",
              color: "hsl(210 20% 95%)",
            },
          }}
        />
      </body>
    </html>
  );
}
