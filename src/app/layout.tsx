
import type { Metadata } from "next";
import { AuthProvider } from "@/contexts/auth-context";
import { ThemeProvider } from "@/contexts/theme-provider";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FirebaseErrorListener } from "@/components/FirebaseErrorListener";
import { NotificationPermissionPrompt } from "@/components/NotificationPermissionPrompt";
import { ReminderManager } from "@/components/ReminderManager";
import { SplashManager } from "@/components/SplashManager";
import { LiveSessionIndicator } from "@/components/live-session-indicator";
import Script from "next/script";

export const metadata: Metadata = {
  title: "FOLK Spiritual Gems",
  description: "A contact management center for FOLK.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FOLK GEMS",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#3F51B5" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
      </head>
      <body className="font-body antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SplashManager>
            <TooltipProvider>
              <AuthProvider>
                <FirebaseErrorListener />
                <NotificationPermissionPrompt />
                <ReminderManager />
                <LiveSessionIndicator />
                {children}
                <Toaster />
              </AuthProvider>
            </TooltipProvider>
          </SplashManager>
        </ThemeProvider>
        <Script id="register-sw" strategy="afterInteractive">
          {`
            if ('serviceWorker' in navigator) {
              window.addEventListener('load', function() {
                navigator.serviceWorker.register('/sw.js').then(function(registration) {
                  console.log('ServiceWorker registration successful');
                }, function(err) {
                  console.log('ServiceWorker registration failed: ', err);
                });
              });
            }
          `}
        </Script>
      </body>
    </html>
  );
}
