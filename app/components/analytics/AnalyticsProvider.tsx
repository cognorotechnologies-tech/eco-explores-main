"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

interface AnalyticsProviderProps {
  plausibleDomain?: string;
  gtmId?: string;
  gaId?: string;
  children: React.ReactNode;
}

/**
 * Client component that conditionally renders Plausible Analytics and
 * Google Tag Manager scripts on all public pages.
 *
 * - Excludes all /admin paths (no analytics on admin portal).
 * - Gracefully handles missing/empty env vars by rendering nothing.
 */
export default function AnalyticsProvider({
  plausibleDomain,
  gtmId,
  gaId,
  children,
}: AnalyticsProviderProps) {
  const pathname = usePathname();

  // Exclude admin paths from analytics tracking
  const isAdminPath = pathname.startsWith("/admin");

  // Determine if Plausible should render (non-empty, non-whitespace domain)
  const shouldRenderPlausible =
    !isAdminPath &&
    typeof plausibleDomain === "string" &&
    plausibleDomain.trim().length > 0;

  // Determine if GTM should render (non-empty gtmId)
  const shouldRenderGtm =
    !isAdminPath && typeof gtmId === "string" && gtmId.trim().length > 0;

  // Determine if direct GA4 should render (non-empty gaId)
  const shouldRenderGa =
    !isAdminPath &&
    typeof gaId === "string" &&
    gaId.trim().length > 0;

  return (
    <>
      {/* Plausible Analytics Script */}
      {shouldRenderPlausible && (
        <Script
          src="https://plausible.io/js/script.js"
          data-domain={plausibleDomain!.trim()}
          defer
          strategy="afterInteractive"
        />
      )}

      {/* Google Analytics 4 - Direct (when GTM is not used) */}
      {shouldRenderGa && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId!.trim()}`}
            strategy="afterInteractive"
          />
          <Script
            id="ga4-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId!.trim()}');
              `,
            }}
          />
        </>
      )}

      {/* Google Tag Manager - Script */}
      {shouldRenderGtm && (
        <Script
          id="gtm-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','${gtmId!.trim()}');
            `,
          }}
        />
      )}

      {/* Page content */}
      {children}

      {/* GTM noscript fallback - rendered after children */}
      {shouldRenderGtm && (
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${gtmId!.trim()}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager (noscript)"
          />
        </noscript>
      )}
    </>
  );
}
