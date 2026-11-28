import PublicPageShell, { getSiteSettings } from '../../components/PublicPageShell';
import LogoSlider from '../../components/LogoSlider';

export const metadata = {
  title: 'About Us | Millennium Trading',
  description: 'Learn about Millennium Trading Co LLC — your global partner in printing machinery, industrial equipment, and worldwide logistics.',
};

function getYouTubeId(url) {
  if (!url) return '';
  const patterns = [/[?&]v=([^&]+)/, /youtu\.be\/([^?&]+)/, /\/embed\/([^?&]+)/];
  for (const pattern of patterns) {
    const match = String(url).match(pattern);
    if (match) return match[1];
  }
  return '';
}

export default async function AboutPage() {
  const settings = await getSiteSettings();
  const videoId = getYouTubeId(settings.aboutYoutubeUrl);

  return (
    <PublicPageShell settings={settings}>
      <div className="site-container py-14 md:py-20">
        <div className="mb-12 max-w-3xl">
          <h1 className="mb-4 text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">
            About Millennium Trading
          </h1>
          <p className="text-lg leading-relaxed text-white/80">
            Millennium Trading Co LLC is a trusted supplier and exporter of high-quality printing machinery,
            bindery equipment, and industrial assets. With decades of international trade experience,
            we connect equipment owners and buyers across the globe with transparent transactions and dependable logistics.
          </p>
        </div>

        {videoId ? (
          <div className="mb-16 overflow-hidden rounded-xl border border-white/10 shadow-2xl">
            <iframe
              title="About Millennium Trading Video"
              src={`https://www.youtube-nocookie.com/embed/${videoId}`}
              className="aspect-video w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          </div>
        ) : null}

        <div className="mb-16">
          <h2 className="mb-8 text-2xl font-bold uppercase tracking-wide text-[#ffb716]">
            Shipping &amp; Logistics Assistance
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              ['Worldwide Delivery', 'We coordinate shipping by ocean container, air freight, or dedicated overland transport to any destination worldwide.'],
              ['Export Packing & Loading', 'Heavy industrial machines are cleaned, blocked, braced, and moisture-protected inside containers for safe ocean voyages.'],
              ['Documentation & Customs', 'Our team prepares commercial invoices, bills of lading, and export compliance documents to ensure swift customs clearance.'],
            ].map(([title, text]) => (
              <div key={title} className="rounded-lg border border-white/10 bg-[#141414] p-6">
                <h3 className="mb-2 text-lg font-semibold text-white">{title}</h3>
                <p className="text-sm leading-relaxed text-white/70">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {settings.aboutPaymentLogoUrl && (
        <section className="border-y border-white/10 bg-[#0d0d0d] py-8">
          <div className="site-container flex flex-col items-center justify-center gap-4 text-center">
            <p className="text-xs uppercase tracking-widest text-white/60">Accepted Payment Methods</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={settings.aboutPaymentLogoUrl.startsWith('http') ? settings.aboutPaymentLogoUrl : `${(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '')}${settings.aboutPaymentLogoUrl}`}
              alt="Accepted payment methods"
              className="h-14 w-auto object-contain"
            />
          </div>
        </section>
      )}

      <LogoSlider slides={settings.aboutLogoSlides || []} />

      <section className="site-container py-16 text-center">
        <h2 className="mb-4 text-2xl font-bold uppercase tracking-wide text-white">Trusted by the Best</h2>
        <p className="mx-auto max-w-2xl text-base leading-relaxed text-white/70">
          Our reputation is built on reliability, accurate condition reporting, and long-standing relationships
          with print shops, equipment dealers, and manufacturers worldwide.
        </p>
      </section>
    </PublicPageShell>
  );
}