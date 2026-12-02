import "./globals.css";
import React from "react";
import SiteTitleLink from "./components/SiteTitleLink/SiteTitleLink";
import Footer from "./components/Footer/Footer";
import { AuthProvider } from "./components/auth/AuthProvider";
import { TutorialProvider } from "./components/TutorialEngine/TutorialContext";
import TutorialEngine from "./components/TutorialEngine/TutorialEngine";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-cn" data-theme="dark">
      <body>
        <AuthProvider>
          <TutorialProvider>
            <TutorialEngine />
            <div className="flex min-h-screen flex-col">
              <header className="site-title-header">
                <SiteTitleLink />
              </header>
              <main className="flex-1">{children}</main>
              <Footer />
            </div>
          </TutorialProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
