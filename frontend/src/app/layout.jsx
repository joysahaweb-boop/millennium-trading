import "./globals.css";
import "../components/common/site-design.css";
import SiteFavicon from "../components/SiteFavicon";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { getApiUrl } from "../lib/apiUrl";

const SITE_URL = "https://www.millennium-trading.com";

const DEFAULT_SITE_TITLE = "At Millennium Trading - we specialize in sourcing and exporting high-quality used printing equipment.";

export async function generateMetadata() {
  let title = DEFAULT_SITE_TITLE;
  try {
    const response = await fetch(`${getApiUrl()}/settings`, { cache: "no-store" });
    if (response.ok) {
      const settings = await response.json();
      if (typeof settings.siteTitle === "string" && settings.siteTitle.trim()) {
        title = settings.siteTitle.trim();
      }
    }
  } catch {
    // Keep the default title if the settings API is unavailable.
  }

  return {
    title,
    description:
      "Explore expert articles on technology, financial markets, trading, and personal growth.",
    metadataBase: new URL(SITE_URL),
  };
}

export default function RootLayout({ children }) {
  const sameAsLinks = [
    "https://api.whatsapp.com/send/?phone=12489176810",
    "https://www.facebook.com/people/Millennium-Trading/100015857493045/",
    "https://msng.link/o?12489176810=vi",
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Millennium Trading",
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/logo.png`,
        },
        sameAs: sameAsLinks,
        contactPoint: [
          {
            "@type": "ContactPoint",
            telephone: "+12489176810",
            contactType: "customer service",
            availableLanguage: ["English", "Bengali"],
          },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "Millennium Trading",
        publisher: {
          "@id": `${SITE_URL}/#organization`,
        },
      },
    ],
  };

  const jsonLdString = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

  return (
    <html lang="en">
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString }}
        />
        <SiteFavicon />
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
