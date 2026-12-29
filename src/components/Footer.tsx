import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mx-auto max-w-[1200px] px-[max(16px,4vw)] pt-20 pb-10">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
        <div className="display text-[clamp(80px,13vw,180px)] leading-none text-ink/90">Lakshya</div>
        <div className="deva pb-3 text-[clamp(32px,5vw,64px)] text-ink3">लक्ष्य</div>
      </div>
      <p className="mt-8 max-w-[800px] text-xs leading-relaxed text-ink3">
        An educational planning tool, not investment advice, and not from a SEBI-registered adviser. Returns, volatility and inflation are illustrative long-run
        assumptions; real markets can do better or worse than every simulated path. Figures are pre-tax and ignore fund costs. Nothing you enter leaves your browser.
        Talk to a qualified adviser before making investment decisions.
      </p>
      <div className="mt-8 flex flex-col justify-between gap-4 border-t border-line pt-6 font-mono text-[11px] text-ink3 md:flex-row">
        <span>Lakshya · goal-based money planner</span>
        <nav className="flex flex-wrap gap-5">
          <Link href="/#overview" className="hover:text-ink">Overview</Link>
          <Link href="/#ideas" className="hover:text-ink">Ideas</Link>
          <Link href="/#planner" className="hover:text-ink">Planner</Link>
          <Link href="/#principle" className="hover:text-ink">Principle</Link>
        </nav>
      </div>
    </footer>
  );
}
