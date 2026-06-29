import type { Metadata } from 'next';
import Script from 'next/script';
import { Playfair_Display, Lato, Space_Mono } from 'next/font/google';
import './globals.css';
import AnalyticsProvider from '@/components/analytics/AnalyticsProvider';
import UTMCapture from '@/components/analytics/UTMCapture';

// ISR: revalidate public pages every 60 seconds by default (Req 14.3)
export const revalidate = 60;

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const lato = Lato({
  subsets: ['latin'],
  weight: ['300', '400', '700', '900'],
  variable: '--font-body',
  display: 'swap',
});

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  verification: {
    google: '33129b2b511a8630',
  },
  title: {
    default: 'EcoExplores — Himalayan Tours & Treks',
    template: '%s | EcoExplores',
  },
  description:
    'Handcrafted eco-conscious tours across Himachal Pradesh, Uttarakhand and Leh Ladakh. Free consultation. Expert local guides.',
  openGraph: {
    title: 'EcoExplores — Himalayan Tours & Treks',
    description:
      'Handcrafted eco-conscious tours across Himachal Pradesh, Uttarakhand and Leh Ladakh.',
    type: 'website',
    locale: 'en_IN',
    siteName: 'EcoExplores',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'EcoExplores — Himalayan Tours & Treks',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EcoExplores — Himalayan Tours & Treks',
    description: 'Handcrafted eco-conscious tours across Himachal Pradesh, Uttarakhand and Leh Ladakh.',
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://ecoexplores.com'),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <html lang="en" className={`${playfair.variable} ${lato.variable} ${spaceMono.variable}`}>
      <head>
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script
              id="google-analytics"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${gaId}');
                `,
              }}
            />
          </>
        )}
      </head>
      <body>
        <AnalyticsProvider
          plausibleDomain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN}
          gtmId={process.env.NEXT_PUBLIC_GTM_ID}
          gaId={process.env.NEXT_PUBLIC_GA_ID}
        >
          <UTMCapture />
          {children}
        </AnalyticsProvider>
      </body>
    </html>
  );
}
