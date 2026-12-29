import PathsHero from "@/components/PathsHero";
import Planner from "@/components/Planner";
import Footer from "@/components/Footer";

const IDEAS = [
  { n: "01", tag: "Inflation", title: ["₹25 lakh today", "isn't ₹25 lakh then."], body: "At 5.5% inflation prices double roughly every 13 years, and college fees rise even faster. Every goal is priced in the money of the year you need it, along a randomly varying inflation path.", stat: "₹25 L of college fees today ≈ ₹90 L+ in 15 years" },
  { n: "02", tag: "Compounding", title: ["Time does", "the heavy lifting."], body: "A SIP started ten years earlier can need less than half the monthly amount. Stepping up your SIP each year as your salary grows is the single biggest lever most people ignore.", stat: "10% yearly step-up ≈ 2–3× more corpus over 25 years" },
  { n: "03", tag: "Volatility", title: ["Averages lie.", "Ranges don't."], body: "Markets don't return 12% every year. Lakshya simulates 1,500 futures with booms, crashes and swings, so you see your chance of making it, not one optimistic number.", stat: "1,500 market + inflation paths per plan" },
  { n: "04", tag: "Glide path", title: ["Brave early.", "Safe near the end."], body: "Each goal starts equity-heavy and shifts to debt as its date approaches, so a crash in the final year can't wreck your child's admission or your down payment.", stat: "~70% equity at 10 years → ~5% in the last year" },
];

export default function Home() {
  return (
    <>
      <section id="overview" className="relative overflow-hidden bg-[#030404]">
        <div className="relative z-10 mx-auto max-w-[1200px] px-[max(16px,4vw)] pt-20 text-center md:pt-24">
          <p className="eyebrow">Goal-based money planner</p>
          <h1 className="mt-5 select-none">
            <span className="display block text-[clamp(72px,13vw,170px)] text-ink">Lakshya</span>
            <span className="deva mt-1 block text-[clamp(36px,6vw,78px)] text-[#8d9598]">लक्ष्य</span>
          </h1>
          <p className="mx-auto mt-6 max-w-[740px] text-[clamp(17px,1.6vw,21px)] leading-relaxed text-ink2">
            A house. Your child&apos;s college. Retiring without worry. Add your goals, and Lakshya prices them in future rupees, simulates 1,500 market futures and
            tells you how much SIP each goal really needs, and your honest chance of getting there.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
            <a href="#planner" className="btn px-6 py-3 text-[15px]">Plan my goals</a>
            <a href="#ideas" className="link-accent text-[15px]">How it works <span aria-hidden>›</span></a>
          </div>
        </div>
        <div className="relative mx-auto h-[380px] max-w-[1200px] px-[max(16px,4vw)] md:h-[440px]">
          <PathsHero />
        </div>
      </section>

      <section className="bg-paper text-paper-ink">
        <div className="mx-auto grid max-w-[1200px] grid-cols-2 px-[max(16px,4vw)] md:grid-cols-4">
          {[
            ["1,500", "Futures", "Market and inflation paths simulated for every plan you try."],
            ["8", "Goal types", "Retirement, education, house, car, wedding, travel, emergency and more."],
            ["3", "Asset classes", "Equity, debt and gold, with a glide path for each goal."],
            ["0", "Data sent", "Everything runs in your browser. No sign-up, nothing stored."],
          ].map(([v, l, d], i) => (
            <div key={l} className={`py-10 pr-6 ${i > 0 ? "md:border-l md:border-paper-line md:pl-8" : ""} ${i % 2 ? "border-l border-paper-line pl-6 md:pl-8" : ""}`}>
              <div className="headline text-[clamp(36px,4vw,52px)]">{v}</div>
              <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.2em] text-accent-deep">{l}</div>
              <p className="mt-2 text-sm text-paper-ink2">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="ideas" className="grid-bg scroll-mt-14 border-b border-line">
        <div className="mx-auto max-w-[1200px] px-[max(16px,4vw)] py-24">
          <div className="flex items-end justify-between">
            <h2 className="headline text-[clamp(26px,2.6vw,34px)]">Four ideas behind every plan.</h2>
            <span className="mono-label hidden md:block">Ideas 01 — 04</span>
          </div>
          <div className="mt-16 grid gap-x-16 gap-y-20 md:grid-cols-2">
            {IDEAS.map((s) => (
              <div key={s.n} className="max-w-[480px]">
                <div className="eyebrow">{s.n} · {s.tag}</div>
                <h3 className="headline mt-4 text-[clamp(34px,3.6vw,52px)]">{s.title[0]}<br />{s.title[1]}</h3>
                <p className="mt-4 text-[16px] leading-relaxed text-ink2">{s.body}</p>
                <div className="mt-5 border-t border-line pt-4 font-mono text-[13px] text-ink">{s.stat}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="planner" className="scroll-mt-14 bg-[#030404]">
        <div className="mx-auto max-w-[1200px] px-[max(16px,4vw)] py-24">
          <div className="mb-10 max-w-[780px]">
            <div className="eyebrow">The planner</div>
            <h2 className="headline mt-4 text-[clamp(40px,5vw,72px)]">Every goal. One plan.</h2>
            <p className="mt-4 text-lg text-ink2">
              Start from a profile or enter your own goals. Set what you can invest each month, and see what every goal needs, where your money goes and how likely you
              are to get there.
            </p>
          </div>
          <Planner />
        </div>
      </section>

      <section id="principle" className="scroll-mt-14 bg-paper text-paper-ink">
        <div className="mx-auto max-w-[1200px] px-[max(16px,4vw)] py-28">
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent-deep">The principle</div>
          <p className="headline mt-6 max-w-[1000px] text-[clamp(32px,4.2vw,60px)]">
            A goal without a number is a wish. <span className="text-accent-deep">A number without a range is a guess.</span>
            <span className="text-paper-ink3"> Plan for the futures you might actually get.</span>
          </p>
        </div>
      </section>

      <Footer />
    </>
  );
}
