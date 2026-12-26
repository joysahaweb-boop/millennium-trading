import PublicPageShell, {
  getSiteSettings,
} from "../../components/PublicPageShell";
import LogoSlider from "../../components/common/LogoSlider";
import { CircleCheck } from "lucide-react";
import { getApiUrl } from "../../lib/apiUrl";

const API = getApiUrl();
const BACKEND_ORIGIN = API.replace(/\/api\/?$/, "");

export const metadata = {
  title: "About Us | Millennium Trading",
  description:
    "Learn about Millennium Trading Co LLC — your global partner in printing machinery, industrial equipment, and worldwide logistics.",
};

function getYouTubeId(url) {
  if (!url) return "";
  const patterns = [
    /[?&]v=([^&]+)/,
    /youtu\.be\/([^?&]+)/,
    /\/embed\/([^?&]+)/,
  ];
  for (const pattern of patterns) {
    const match = String(url).match(pattern);
    if (match) return match[1];
  }
  return "";
}

export default async function AboutPage() {
  const settings = await getSiteSettings();
  const videoId = getYouTubeId(settings.aboutYoutubeUrl);

  return (
    <PublicPageShell settings={settings}>
      <link rel="preconnect" href="https://www.youtube-nocookie.com" />
      <link rel="preconnect" href="https://i.ytimg.com" />
      <main className="mx-auto w-full max-w-[1180px] px-4 pb-[72px] pt-[46px] md:pt-[46px]">
        {videoId && (
          <section
            className="about-video-section"
            aria-label="Millennium Trading introduction video"
          >
            <div className="relative aspect-video w-full bg-[radial-gradient(ellipse_at_72%_40%,#2b0634_0%,#160a19_32%,#101010_68%)]">
              <iframe
                title="About Millennium Trading Video"
                src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="eager"
                fetchPriority="high"
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
          </section>
        )}

        <section className="mx-auto max-w-[1420px] px-[18px] pb-3 pt-[42px] text-center md:px-0 md:pb-3 md:pt-[72px]">
          <h1 className="mb-5 text-[30px] font-bold leading-tight text-white md:mb-7 md:text-[42px] md:leading-[1.2] md:font-['PT_Sans',sans-serif]">
            Our Mission
          </h1>
          <p className="mb-2 text-base leading-[1.4] text-[#f3f3f3] md:text-[21px] md:leading-[1.25] md:font-['PT_Sans',sans-serif]">
            At <strong>Millennium Trading Company LLC</strong>, our mission is
            simple:{" "}
            <strong>
              To serve our customers with integrity, accuracy, and efficiency.
            </strong>
            <br />
            With over 40 years of combined experience, we are a team of highly
            detailed, goal-oriented professionals recognized for our
            professionalism and customer-focused approach. We take pride in
            being a trusted resource — helping clients find the right equipment
            while staying within budget.
          </p>
          <p className="mb-2 text-base leading-[1.4] text-[#f3f3f3] md:text-[21px] md:leading-[1.25] md:font-['PT_Sans',sans-serif]">
            We believe in forward-thinking and proactive planning to reduce
            risks and ensure smooth transactions. Our commitment to exceptional
            customer service and operational efficiency drives every
            interaction.
          </p>
          <p className="mb-2 text-base leading-[1.4] text-[#f3f3f3] md:text-[21px] md:leading-[1.25] md:font-['PT_Sans',sans-serif]">
            From export documentation to freight logistics, we offer hands-on
            support throughout the entire process, making global equipment
            delivery seamless and stress-free.
          </p>
          <p className="mb-2 text-base leading-[1.4] text-[#f3f3f3] md:text-[21px] md:leading-[1.25] md:font-['PT_Sans',sans-serif]">
            <strong>Let’s connect.</strong> Whether you’re looking for a
            specific item or want expert guidance on your next printing
            investment, the Millennium Trading team is here to help.
          </p>
        </section>

        <section
          className="mx-auto grid max-w-[1500px] grid-cols-1 gap-7 px-[18px] pb-[46px] pt-12 text-center md:grid-cols-3 md:gap-[38px] md:px-0 md:pb-[78px] md:pt-[90px]"
          aria-label="Shipping assistance"
        >
          {[1, 2, 3].map((item) => (
            <article key={item}>
              <h2 className="mb-2.5 text-[19px] font-medium uppercase leading-tight text-white md:text-[21px] md:font-['Oswald',sans-serif]">
                Shipping Assistance
              </h2>
              <p className="text-base leading-[1.3] text-[#f3f3f3] md:text-xl md:font-['PT_Sans',sans-serif]">
                We will file your export documentation and help you to arrange
                trucking and/or shipping.
              </p>
            </article>
          ))}
        </section>

        {settings.aboutPaymentLogoUrl && (
          <section className="p-0" aria-label="Accepted payment methods">
            <img
              src={
                settings.aboutPaymentLogoUrl.startsWith("http")
                  ? settings.aboutPaymentLogoUrl
                  : `${BACKEND_ORIGIN}${settings.aboutPaymentLogoUrl}`
              }
              alt="Accepted payment methods"
              className="mx-auto mb-12 block h-auto max-h-[60px] w-[min(calc(100%-32px),530px)] object-contain md:mb-20 md:max-h-[86px]"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </section>
        )}

        <section
          className="pb-[25px] pt-6 text-center"
          aria-label="Trusted by the best"
        >
          <h2 className="flex items-center justify-center gap-[9px] text-[25px] font-bold leading-tight text-white md:gap-[14px] md:text-[38px] md:font-['PT_Sans',sans-serif]">
            <CircleCheck
              aria-hidden="true"
              className="h-[29px] w-[29px] fill-white text-black [stroke-width:3] md:h-[38px] md:w-[38px]"
            />
            Trusted by the best
          </h2>
        </section>
        <LogoSlider slides={settings.aboutLogoSlides || []} />
      </main>
    </PublicPageShell>
  );
}
