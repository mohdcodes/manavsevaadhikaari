import { getAd, getBreaking, getSections, getSettings } from "@/lib/data";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Ticker } from "@/components/site/Ticker";
import { AdSlot, FloatingContact } from "@/components/site/Misc";
import { SITE_NAME, SITE_NAME_EN, SITE_URL } from "@/lib/env";
import type { SiteSettings } from "@/lib/types";

/** Organization + WebSite structured data: tells Google/AI tools who publishes the site. */
function siteJsonLd(s: SiteSettings) {
  const sameAs = [s.facebook, s.youtube, s.instagram, s.x].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsMediaOrganization",
        "@id": `${SITE_URL}/#org`,
        name: SITE_NAME,
        alternateName: SITE_NAME_EN,
        url: SITE_URL,
        logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png`, width: 512, height: 512 },
        email: s.email || undefined,
        telephone: s.phone ? `+91${s.phone}` : undefined,
        address: s.address ? { "@type": "PostalAddress", streetAddress: s.address, addressCountry: "IN" } : undefined,
        sameAs: sameAs.length ? sameAs : undefined,
        publishingPrinciples: `${SITE_URL}/editorial-policy`,
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        alternateName: SITE_NAME_EN,
        inLanguage: "hi-IN",
        publisher: { "@id": `${SITE_URL}/#org` },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [sections, settings, breaking, headerAd] = await Promise.all([
    getSections(),
    getSettings(),
    getBreaking(),
    getAd("header"),
  ]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-ink focus:text-white focus:px-3 focus:py-2">
        मुख्य सामग्री पर जाएं
      </a>
      <SiteHeader sections={sections} settings={settings} />
      <Ticker items={breaking} fallback={settings.tickerFallback} />
      {headerAd && (
        <div className="mx-auto max-w-5xl px-4 pt-4">
          <AdSlot ad={headerAd} />
        </div>
      )}
      <main id="main" className="mx-auto max-w-7xl px-4 pt-6">
        {children}
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd(settings)).replace(/</g, "\\u003c") }}
      />
      <SiteFooter sections={sections} settings={settings} />
      <FloatingContact settings={settings} />
    </>
  );
}
