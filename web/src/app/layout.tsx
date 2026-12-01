import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { NavigationProgress } from "@/components/navigation-progress";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Catálogo UPC",
  description: "Administración del catálogo de productos UPC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Las variables de fuente van en <html> porque globals.css aplica `font-sans` sobre html.
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="antialiased">
        {/* useSearchParams requiere un límite de Suspense */}
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <TooltipProvider>{children}</TooltipProvider>
        {/* La app solo tiene tema claro: se fija para que los avisos no sigan el modo oscuro del sistema. */}
        <Toaster
          theme="light"
          position="top-right"
          toastOptions={{
            classNames: {
              toast: "cn-toast !bg-background !text-foreground !border-border shadow-lg",
              description: "!text-muted-foreground",
              success: "[&_[data-icon]]:text-emerald-600",
              error: "[&_[data-icon]]:text-destructive",
              warning: "[&_[data-icon]]:text-amber-500",
              info: "[&_[data-icon]]:text-primary",
            },
          }}
        />
      </body>
    </html>
  );
}
