import PublicPageShell, {
  getSiteSettings,
} from "../../components/PublicPageShell";
import ContactForm from "../../components/ContactForm";
import { FaWhatsapp, FaFacebookF } from "react-icons/fa6";

export const metadata = {
  title: "Contact Us about Used Printing Equipment | Millennium Trading",
  description:
    "Get in touch with Millennium Trading Co LLC. Location, phone, email, hours, and contact form.",
};

export default async function ContactPage() {
  const settings = await getSiteSettings();

  const phone = settings.phone || "+ 1 (248) 626-7261";
  const email = settings.email || "info@millennium-trading.com";
  const whatsappUrl =
    settings.whatsappUrl || "https://api.whatsapp.com/send/?phone=12489176810";
  const facebookUrl =
    settings.messengerUrl ||
    "https://www.facebook.com/people/Millennium-Trading/100015857493045/";

  return (
    <PublicPageShell settings={settings}>
      {/* Black 2-Column Section */}
      <section className="bg-black pb-16 pt-[34px] text-white md:pb-20">
        <div className="mx-auto w-full max-w-[1180px] px-3.5 md:px-5">
          <div className="grid min-h-0 grid-cols-1 items-start gap-12 lg:min-h-[620px] lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] lg:gap-[clamp(48px,6vw,80px)]">
            {/* Left Column: Form */}
            <div>
              <h1 className="mb-[27px] text-[31px] font-bold uppercase leading-tight tracking-wide text-white md:text-[34px] md:font-['Roboto',sans-serif]">
                CONTACT US
              </h1>
              <ContactForm />
            </div>

            {/* Right Column: Company Info */}
            <div className="pt-0 lg:pt-0">
              <h2 className="mb-7 text-[25px] font-bold uppercase leading-tight tracking-wide text-white md:mb-[35px] md:text-[30px] md:font-['Roboto',sans-serif]">
                MILLENNIUM TRADING CO., LLC.
              </h2>

              <div className="mb-[27px] md:mb-[34px]">
                <h3 className="mb-[13px] text-[25px] font-bold uppercase leading-tight tracking-wide text-white md:text-[29px] md:font-['Roboto',sans-serif]">
                  LOCATION
                </h3>
                <address className="text-[15px] not-italic leading-[1.25] text-[#f2f2f2] md:text-base">
                  4930 Allen Genoa Rd.
                  <br />
                  Suite C<br />
                  Pasadena, Texas 77504
                  <br />
                  USA
                </address>
              </div>

              <div className="mb-[27px] md:mb-[34px]">
                <h3 className="mb-[13px] text-[25px] font-bold uppercase leading-tight tracking-wide text-white md:text-[29px] md:font-['Roboto',sans-serif]">
                  CONTACT US
                </h3>
                <p className="text-[15px] leading-[1.25] text-[#f2f2f2] md:text-base">
                  Phone :{" "}
                  <a
                    href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                    className="hover:text-[#ffb716] transition-colors"
                  >
                    {phone}
                  </a>
                  <br />
                  Email :{" "}
                  <a
                    href={`mailto:${email}`}
                    className="hover:text-[#ffb716] transition-colors"
                  >
                    {email}
                  </a>
                </p>
              </div>

              <div className="mb-[27px] md:mb-[34px]">
                <h3 className="mb-[13px] text-[25px] font-bold uppercase leading-tight tracking-wide text-white md:text-[29px] md:font-['Roboto',sans-serif]">
                  OUR HOURS
                </h3>
                <p className="text-[15px] leading-[1.25] text-[#f2f2f2] md:text-base">
                  MON – FRI
                  <br />
                  09:00 AM – 06:00 PM
                </p>
              </div>

              <div>
                <h3 className="mb-3.5 text-[25px] font-bold uppercase leading-tight tracking-wide text-white md:text-[29px] md:font-['Roboto',sans-serif]">
                  FOLLOW US
                </h3>
                <div className="flex items-center gap-3">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="w-10 h-10 rounded-full bg-[#20cf68] text-white flex items-center justify-center hover:opacity-90 hover:scale-105 transition-all shadow-sm"
                  >
                    <FaWhatsapp className="w-5 h-5 fill-current" />
                  </a>
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="w-10 h-10 rounded-full bg-[#1877f2] text-white flex items-center justify-center hover:opacity-90 hover:scale-105 transition-all shadow-sm"
                  >
                    <FaFacebookF className="w-4 h-4 fill-current" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Google Map Embed matching live site */}
      <section className="w-full overflow-hidden leading-none bg-black">
        <iframe
          loading="lazy"
          src="https://maps.google.com/maps?q=4930%20Allen%20Genoa%20Rd.%2C%20%20Suite%20C%20Pasadena%2C%20Texas%2077504%20USA&t=m&z=10&output=embed&iwloc=near"
          title="4930 Allen Genoa Rd., Suite C Pasadena, Texas 77504 USA"
          aria-label="4930 Allen Genoa Rd., Suite C Pasadena, Texas 77504 USA"
          className="block h-[380px] w-full border-0 md:h-[clamp(360px,37vw,500px)]"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
        />
      </section>
    </PublicPageShell>
  );
}
