import PublicPageShell, { getSiteSettings } from '../../components/PublicPageShell';
import ContactForm from '../../components/ContactForm';
import SocialIcon from '../../components/SocialIcon';

export const metadata = { title: 'Contact Us | Millennium Trading' };

const HOURS = [
  ['Mon – Fri', '8:30 AM – 5:00 PM'],
  ['Saturday', '9:00 AM – 1:00 PM'],
  ['Sunday', 'Closed'],
];

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const socials = [
    ['whatsapp', settings.whatsappUrl, '#20cf68'],
    ['messenger', settings.messengerUrl, '#087cff'],
    ['viber', settings.viberUrl, '#6754ad'],
  ].filter(([, url]) => url);

  return (
    <PublicPageShell settings={settings}>
      <div className="site-container py-14 md:py-20">
        <h1 className="mb-10 text-4xl font-bold md:text-5xl">Contact Us</h1>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.2fr_1fr]">
          <ContactForm />
          <aside className="space-y-8 text-white/80">
            <div>
              <h2 className="mb-2 text-2xl font-semibold text-white">Millennium Trading Co LLC</h2>
              <p>1280 East Oaktree Drive, Suite A, Pasadena, CA 91106</p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-white">Contact Info</h3>
              <p>Phone: <a href="tel:+12486267261">{settings.phone || '+1 (248) 626-7261'}</a></p>
              <p>Email: <a href={`mailto:${settings.email || 'info@millennium-trading.com'}`}>{settings.email || 'info@millennium-trading.com'}</a></p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-white">Business Hours</h3>
              {HOURS.map(([day, time]) => (
                <p key={day} className="flex justify-between gap-6 border-b border-white/10 pb-1">
                  <span>{day}</span>
                  <span>{time}</span>
                </p>
              ))}
            </div>
            {socials.length > 0 && (
              <div className="flex items-center gap-4">
                {socials.map(([name, url, color]) => (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={name}
                    style={{ backgroundColor: color }}
                    className="flex h-11 w-11 items-center justify-center rounded text-white [&>svg]:h-6 [&>svg]:w-6"
                  >
                    <SocialIcon type={name} />
                  </a>
                ))}
              </div>
            )}
          </aside>
        </div>
        <iframe
          title="Millennium Trading location"
          src="https://maps.google.com/maps?q=1280%20East%20Oaktree%20Drive%20Pasadena%20CA&t=&z=14&ie=UTF8&iwloc=&output=embed"
          className="mt-12 h-[420px] w-full rounded border border-white/10"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </PublicPageShell>
  );
}