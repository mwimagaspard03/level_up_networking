import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "../src/styles/landing-v2.css";
import "../src/styles/auth-v2.css";
import "../src/styles/learning-v2.css";
import "../src/styles/legal-v2.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-space-grotesk",
});

function resolveSiteUrl(value: string): URL {
  try {
    return new URL(value);
  } catch {
    return new URL(`https://${value.replace(/^\/+/, "")}`);
  }
}

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://level-up-networking.vercel.app";

const description =
  "Développe tes compétences en réseaux informatiques grâce à des cours accessibles et des ressources pratiques. Apprentissage 100 % gratuit.";

export const metadata: Metadata = {
  metadataBase: resolveSiteUrl(siteUrl),
  title: {
    default: "NETWORKING LEVEL UP — Apprendre les réseaux, gratuitement",
    template: "%s · NETWORKING LEVEL UP",
  },
  description,
  applicationName: "NETWORKING LEVEL UP",
  keywords: [
    "réseaux informatiques",
    "cours réseaux",
    "IPv4",
    "subnetting",
    "Packet Tracer",
    "CCNA",
    "apprendre les réseaux",
  ],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "NETWORKING LEVEL UP",
    url: "/",
    title: "NETWORKING LEVEL UP — Apprendre les réseaux, gratuitement",
    description,
    images: [
      {
        url: "/og-default.png",
        width: 1200,
        height: 630,
        alt: "NETWORKING LEVEL UP — Apprendre les réseaux, gratuitement",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NETWORKING LEVEL UP — Apprendre les réseaux, gratuitement",
    description,
    images: ["/og-default.png"],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body>
        <a className="skip-link" href="#main-content">
          Passer au contenu principal
        </a>
        {children}
      </body>
    </html>
  );
}
