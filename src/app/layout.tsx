import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "../styles/globals.css";
import "../styles/auth.css";
import "../styles/dashboard.css";
import "../styles/services.css";
import "../styles/pricing.css";
import "../styles/how-it-works.css";
import "../styles/faq.css";
import "../styles/contact.css";
import "../styles/about.css";
import "../styles/legal.css";
import "../styles/admin.css";
import "../styles/chat.css";
import "../styles/invoice.css";
import "../styles/screen.css";
import NextTopLoader from "nextjs-toploader";
import ScrollToTop from "../components/ScrollToTop";
import Analytics from "../components/Analytics";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
});

const BASE_URL = "https://www.helpdeskxpert.com";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "HelpDeskXpert — Customer Support for Shopify & Online Stores",
    template: "%s | HelpDeskXpert",
  },
  description:
    "Customer support for Shopify and online stores. We answer customer emails, handle returns and refunds, and help with PayPal and Klarna disputes, including on weekends and holidays.",
  keywords: [
    "outsourced customer support",
    "Shopify customer support",
    "customer support outsourcing",
    "ecommerce customer service",
    "live chat support",
    "help desk outsourcing",
    "chargeback help",
    "returns and refunds support",
  ],
  authors: [{ name: "HelpDeskXpert", url: BASE_URL }],
  creator: "HelpDeskXpert",
  publisher: "HelpDeskXpert",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: BASE_URL,
    siteName: "HelpDeskXpert",
    title: "HelpDeskXpert — Customer Support for Shopify & Online Stores",
    description:
      "Customer support for Shopify and online stores. We answer customer emails, handle returns and refunds, and help with PayPal and Klarna disputes, including on weekends and holidays.",
    images: [
      {
        url: "/img/og-default.png",
        width: 1200,
        height: 630,
        alt: "HelpDeskXpert — Customer Support for Shopify & Online Stores",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@helpdeskxpert",
    creator: "@helpdeskxpert",
    title: "HelpDeskXpert — Customer Support for Shopify & Online Stores",
    description:
      "Customer support for Shopify and online stores. We answer customer emails, handle returns and refunds, and help with PayPal and Klarna disputes, including on weekends and holidays.",
    images: ["/img/og-default.png"],
  },
  icons: {
    icon: [
      { url: "/img/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/img/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/img/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/img/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/img/favicon-16x16.png",
    apple: "/img/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  alternates: {
    canonical: BASE_URL,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={inter.variable}
    >
      <body>
        <Analytics />
        <NextTopLoader color="#ff5c35" height={2} showSpinner={false} />
        {children}
        <ScrollToTop />
      </body>
    </html>
  );
}
