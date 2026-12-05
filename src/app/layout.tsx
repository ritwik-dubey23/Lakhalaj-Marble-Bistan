import type { Metadata } from 'next';
import { Outfit, Hanken_Grotesk, Noto_Sans_Devanagari } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-outfit',
  display: 'swap',
});

const hankenGrotesk = Hanken_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-hanken',
  display: 'swap',
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-devanagari',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'लखलाज मार्बल — Lakhalaj Marble Bistan Showroom',
  description:
    'Premium marble, tiles, and granite showroom catalog and inventory management system for Lakhalaj Marble, Bistan.',
  openGraph: {
    title: 'लखलाज मार्बल — Lakhalaj Marble Bistan Showroom',
    description:
      'Premium marble, tiles, and granite showroom catalog and inventory management system for Lakhalaj Marble, Bistan.',
    type: 'website',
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
      className={`${outfit.variable} ${hankenGrotesk.variable} ${notoSansDevanagari.variable}`}
    >
      <body className="min-h-screen bg-[#fcf9f3] text-[#1c1c18] antialiased selection:bg-[#fed892] selection:text-[#06080a]">
        {children}
      </body>
    </html>
  );
}
