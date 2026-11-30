import PublicPageShell, { getSiteSettings } from '../../components/PublicPageShell';
import SellForm from '../../components/SellForm';

export const metadata = {
  title: 'Sell Printing Equipment | Bindery Equipment | Millennium Trading',
  description: 'Looking to sell printing equipment? Millennium Trading buys single machines or complete printing plants with fast, cash-in-hand payment.',
};

export default async function SellPage() {
  const settings = await getSiteSettings();

  return (
    <PublicPageShell settings={settings}>
      <section className="bg-black pb-12 pt-8 text-white md:pb-28 md:pt-[42px]">
        <div className="mx-auto w-full max-w-[1180px] px-3.5 md:px-5">
          {/* Top Intro Section */}
          <div className="mb-10 md:mb-14">
            <h1 className="mb-[26px] text-[30px] font-bold uppercase leading-tight tracking-wide text-white md:mb-[34px] md:text-[clamp(30px,3.3vw,48px)] md:font-['Roboto',sans-serif]">
              LOOKING TO SELL PRINTING EQUIPMENT? WE WANT TO BUY IT!
            </h1>
            <p className="mb-5 text-[17px] leading-[1.45] text-[#f4f4f4] md:text-xl md:font-['Roboto',sans-serif]">
              Looking to Sell Printing Equipment? Millennium Trading offers the printing industry a{' '}
              <strong className="font-bold text-white">less-hassle, cash-in-hand</strong> method of liquidating equipment you no longer use.
            </p>
            <p className="text-[17px] leading-[1.45] text-[#f4f4f4] md:text-xl md:font-['Roboto',sans-serif]">
              Only looking to <strong className="font-bold text-white">sell a single piece?</strong> We’re interested. Ready to{' '}
              <strong className="font-bold text-white">liquidate your entire plant?</strong> Let’s start the conversation.
            </p>
          </div>

          {/* Process Section */}
          <div className="mb-[58px] md:mb-16 md:mt-[120px]">
            <h2 className="mb-6 text-[29px] font-bold uppercase leading-tight tracking-wide text-white md:mb-9 md:text-[clamp(29px,3vw,42px)] md:font-['Roboto',sans-serif]">
              HOW TO TURN YOUR EQUIPMENT INTO MONEY
            </h2>
            <div className="space-y-1 text-[17px] leading-[1.45] text-[#f4f4f4] md:text-xl md:font-['Roboto',sans-serif]">
              <p>1. To start the process, either call us or fill out the form below.</p>
              <p>2. We’ll ask you for detailed photos and Information of the equipment you’d like to sell.</p>
              <p>3. We’ll contact you with an offer for the equipment.</p>
              <p>4. Once an agreement has been met, we’ll schedule a pick-up date and time.</p>
            </div>
          </div>

          {/* Selling Form Section */}
          <div className="mt-[58px] w-full md:mt-[82px]">
            <h2 className="mb-[26px] text-[34px] font-bold uppercase leading-tight tracking-wide text-white md:mb-[34px] md:text-[40px] md:font-['Roboto',sans-serif]">
              SELLING
            </h2>
            <SellForm />
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}