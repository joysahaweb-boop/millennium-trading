import "./globals.css";
import "../components/common/site-design.css";
import SiteFavicon from "../components/SiteFavicon";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const SITE_URL = "https://www.millennium-trading.com";

export const metadata = {
  title: "Millennium Blog - Expert Insights & Articles",
  description:
    "Explore expert articles on technology, financial markets, trading, and personal growth.",
  metadataBase: new URL(SITE_URL),
};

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
