import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import { AuthProvider } from "./context/AuthProvider";
import FloatingClientButtons from "../components/FloatingClientButtons";
import ToastProvider from "../components/ToastProvider";
import ErrorBoundary from "../components/ErrorBoundary";

const dmSans = DM_Sans({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "RentHub - Find Your Perfect Rental Home in Uganda",
  description: "Curated short-term rentals in Uganda, secured with local Mobile Money and supported by 24/7 AI assistance. Find apartments, houses, villas, and more.",
  keywords: "rentals, Uganda, short-term rentals, apartments, houses, vacation rentals, accommodation",
  authors: [{ name: "RentHub" }],
  openGraph: {
    title: "RentHub - Find Your Perfect Rental Home in Uganda",
    description: "Curated short-term rentals in Uganda, secured with local Mobile Money and supported by 24/7 AI assistance.",
    url: "https://renthub.vercel.app",
    siteName: "RentHub",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "RentHub - Find Your Perfect Rental Home in Uganda",
    description: "Curated short-term rentals in Uganda, secured with local Mobile Money and supported by 24/7 AI assistance.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={dmSans.className}>
        <Providers>
          <AuthProvider>
            <ErrorBoundary>
              <main>{children}</main>
            </ErrorBoundary>
            <FloatingClientButtons />
            <ToastProvider />
          </AuthProvider>
        </Providers>
      </body>
    </html>
  );
}
