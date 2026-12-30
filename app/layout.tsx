import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { CustomThemeProvider } from "@/components/theme/CustomThemeProvider";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { AlertDialogContainer } from "@/components/ui/AlertDialogContainer";

function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

const SITE_URL = getSiteUrl();
const SITE_TITLE = "다온큐 (DaonQ) - 올인원 통합 워크스페이스 플랫폼";
const SITE_DESCRIPTION =
  "일정, 업무, 지식, 프로젝트, 커뮤니티, 라이프스타일까지 하나로 연결하는 나만의 올인원 워크스페이스";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/favicon-48x48.png", type: "image/png", sizes: "48x48" },
      { url: "/favicon-96x96.png", type: "image/png", sizes: "96x96" },
      { url: "/icon-192x192.png", type: "image/png", sizes: "192x192" },
      {
        url: "/favicon-48x48.png",
        type: "image/png",
        sizes: "48x48",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/favicon-48x48-dark.png",
        type: "image/png",
        sizes: "48x48",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon-192x192-dark.png",
        type: "image/png",
        sizes: "192x192",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: "다온큐 (DaonQ)",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/OpenGraph.png",
        width: 2688,
        height: 1512,
        alt: "다온큐 (DaonQ) - 나만의 올인원 워크스페이스",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/OpenGraph.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var m=localStorage.getItem("daonq_sidebar_mode")||localStorage.getItem("onequiz_sidebar_mode");if(m!=="hidden"&&m!=="icon"&&m!=="full"){var c=localStorage.getItem("daonq_sidebar_collapsed")??localStorage.getItem("onequiz_sidebar_collapsed");m=c==="true"?"icon":"full";}document.documentElement.dataset.sidebarMode=m;}catch(e){}`,
          }}
        />
        <link
          rel="preload"
          href="/fonts/PretendardVariable.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="font-sans antialiased overflow-x-hidden transition-colors duration-200">
        <Providers>
          <CustomThemeProvider>
            {children}
            <ToastContainer />
            <AlertDialogContainer />
          </CustomThemeProvider>
        </Providers>
      </body>
    </html>
  );
}
