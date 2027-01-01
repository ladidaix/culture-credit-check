import { Link } from "@tanstack/react-router";

const link =
  "inline-flex min-h-11 items-center whitespace-nowrap text-[13px] font-medium text-[#c2185b] underline decoration-[#e84393] underline-offset-4 transition-colors hover:text-[#a80f4a] hover:decoration-[#a80f4a] sm:text-sm";
const secondary =
  "inline-flex min-h-11 items-center whitespace-nowrap text-[13px] font-medium text-muted-foreground underline decoration-[#f3c6d8] underline-offset-4 transition-colors hover:text-[#c2185b]";

export function SiteFooter() {
  return (
    <footer className="mt-14 print:hidden">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="border-t-[3px] border-[#c2185b] py-8">
          <div className="flex items-center justify-center gap-4">
            <img src="/logo.webp?v=ccc3" alt="" width={64} height={64} className="aspect-square h-14 w-14 shrink-0 object-cover sm:h-16 sm:w-16" />
            <span className="flex min-w-0 flex-col justify-center">
              <span className="whitespace-nowrap font-display text-[clamp(1.2rem,5.4vw,1.6rem)] font-semibold leading-none text-primary">Culture Credit Check</span>
              <span className="mt-1.5 max-w-[15.5rem] text-[13px] font-medium leading-snug text-[#c2185b] sm:max-w-none">Source-linked credit checks for cultural journalism</span>
            </span>
          </div>
          <nav aria-label="Footer" className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:justify-between sm:gap-x-6">
            <Link to="/about" className={link}>About</Link>
            <Link to="/methodology" className={link}>Methodology</Link>
            <Link to="/methodology" className={link}>Sources</Link>
            <Link to="/browse" className={link}>Browse</Link>
            <a href="https://github.com/ladidaix/culture-credit-check-agpl" className={link}>GitHub</a>
            <span aria-hidden="true" className="w-full sm:hidden" />
            <Link to="/commons" className={link}>Open source</Link>
            <Link to="/accessibility" className={link}>Accessibility</Link>
            <Link to="/privacy" className={link}>Privacy</Link>
          </nav>
          <nav aria-label="More" className="mt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
            <Link to="/commons" className={secondary}>The commons</Link>
            <Link to="/queue" className={secondary}>Re-verification queue</Link>
            <Link to="/notes" className={secondary}>Community notes</Link>
            <Link to="/feedback" className={secondary}>Beta feedback</Link>
            <Link to="/guide" className={secondary}>Newsroom guide</Link>
          </nav>
        </div>
        <p className="w-full text-balance border-t border-[#f3c6d8] py-5 text-center text-sm leading-relaxed text-muted-foreground">
          Free for journalists, creators, and the public. Open source under AGPL-3.0-or-later. This tool never guesses a credit.
        </p>
      </div>
    </footer>
  );
}
