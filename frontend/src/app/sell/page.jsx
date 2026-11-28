import PublicPageShell, { getSiteSettings } from '../../components/PublicPageShell';
import SellForm from '../../components/SellForm';

export const metadata = {
  title: 'Sell Your Equipment | Millennium Trading',
  description: 'Sell your surplus industrial and graphic equipment directly to Millennium Trading. Fast evaluation and top market prices.',
};

const STEPS = [
  ['1. Tell us about your equipment', 'Share the make, model, year of manufacture, current condition, and location.'],
  ['2. We review and value it', 'Our technical specialists analyze your machine details and calculate fair market value.'],
  ['3. Get a written offer', 'Receive a fast, transparent, no-obligation purchase offer.'],
  ['4. Fast payment & pickup', 'Once terms are agreed, we handle prompt payment before arranging professional dismantling and pickup.'],
];

export default async function SellPage() {
  const settings = await getSiteSettings();

  return (
    <PublicPageShell settings={settings}>
      <div className="site-container py-14 md:py-20">
        <div className="mb-12 max-w-3xl">
          <h1 className="mb-4 text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">
            Sell Your Equipment
          </h1>
          <p className="text-lg leading-relaxed text-white/75">
            Turn your surplus graphic machinery and industrial equipment into immediate working capital.
            Millennium Trading buys single machines or complete plant equipment worldwide with prompt payment.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div className="space-y-6">
            <h2 className="text-2xl font-bold uppercase text-[#ffb716]">
              How to Turn Your Equipment Into Money
            </h2>
            <div className="space-y-4">
              {STEPS.map(([title, text]) => (
                <div key={title} className="rounded-lg border border-white/10 bg-[#141414] p-5">
                  <h3 className="mb-1 text-lg font-semibold text-white">{title}</h3>
                  <p className="text-sm leading-relaxed text-white/70">{text}</p>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-[#ffb716]/30 bg-[#ffb716]/10 p-5 text-white/85">
              <p className="text-sm font-semibold text-[#ffb716]">Direct Contact</p>
              <p className="mt-1 text-sm">
                Prefer to speak directly? Call us at{' '}
                <a href={`tel:${(settings.phone || '+12486267261').replace(/[^+\d]/g, '')}`} className="underline hover:text-[#ffb716]">
                  {settings.phone || '+1 (248) 626-7261'}
                </a>{' '}
                or send equipment lists to{' '}
                <a href={`mailto:${settings.email || 'info@millennium-trading.com'}`} className="underline hover:text-[#ffb716]">
                  {settings.email || 'info@millennium-trading.com'}
                </a>
              </p>
            </div>
          </div>

          <SellForm />
        </div>
      </div>
    </PublicPageShell>
  );
}