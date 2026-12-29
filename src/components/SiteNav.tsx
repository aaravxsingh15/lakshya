"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/#overview", "Overview"],
  ["/#ideas", "Ideas"],
  ["/#planner", "Planner"],
  ["/#principle", "Principle"],
];

export function Logo({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} text-accent`} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

export default function SiteNav() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 h-[52px] border-b border-line bg-[rgba(3,4,4,0.86)] backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-[max(16px,4vw)] xl:px-6">
        <Link href="/" className="flex items-center gap-2">
          <Logo />
          <span className="text-[15px] font-semibold tracking-tight text-ink">Lakshya</span>
          <span className="mono-label hidden sm:inline">/ goal planner</span>
        </Link>
        <nav className="hidden items-center gap-1 text-[13px] md:flex">
          {LINKS.map(([href, label]) => {
            const active = (href === "/#overview" && path === "/");
            return (
              <Link key={href} href={href} className={`rounded-full px-3 py-1.5 transition ${active ? "bg-white/10 text-ink" : "text-ink2 hover:text-ink"}`}>
                {label}
              </Link>
            );
          })}
        </nav>
        <Link href="/#planner" className="rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-semibold text-bg transition hover:bg-white">
          Plan my goals
        </Link>
      </div>
    </header>
  );
}
