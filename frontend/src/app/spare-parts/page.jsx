import Link from 'next/link';
import PublicPageShell, { getSiteSettings } from '../../components/PublicPageShell';

export const metadata = {
  title: 'Spare Parts & Consumables | Millennium Trading',
  description: 'Sourcing and supply of original and replacement spare parts for offset presses and finishing machinery.',
};

export default async function SparePartsPage() {
  const settings = await getSiteSettings();

  return (
    <PublicPageShell settings={settings}>
      <div className="site-container py-14 md:py-20">
        <div className="max-w-3xl">
          <h1 className="mb-4 text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">
            Spare Parts Sourcing
          </h1>
          <p className="mb-8 text-lg leading-relaxed text-white/80">
            Need hard-to-find original parts, electronic circuit boards, rollers, or mechanical replacements for your press?
            Our worldwide sourcing network helps you find parts fast to keep downtime minimal.
          </p>
          <div className="mb-10 rounded-lg border border-white/10 bg-[#141414] p-6 text-white/80">
            <h2 className="mb-3 text-xl font-semibold text-white">How to Inquire for Parts:</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
              <li>Machine Make and Model (e.g. Heidelberg Speedmaster SM 74, Komori Lithrone 40).</li>
              <li>Part Number, electrical diagram tag, or serial plate photo.</li>
              <li>Urgency and destination delivery address.</li>
            </ul>
          </div>
          <Link
            href="/contact"
            className="inline-flex min-h-12 items-center justify-center bg-[#ffb716] px-8 py-3 text-base font-semibold uppercase text-white transition-all duration-300 ease-out hover:scale-105 hover:bg-white hover:text-[#046BD2]"
          >
            Contact Our Parts Team
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}