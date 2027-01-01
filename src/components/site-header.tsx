import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { APP_NAME, APP_SUBTITLE, DATASET_NOTE, formatReceiptDate } from "@/lib/app-meta";

const navLink =
  "inline-flex min-h-11 shrink-0 items-center whitespace-nowrap border-b-2 border-transparent text-[13px] font-medium leading-none text-muted-foreground transition-colors hover:text-[#c2185b] sm:text-sm";
const navActive = { className: "border-[#c2185b] text-[#c2185b]" };

export function SiteHeader() {
  // Today's date is only known in the browser, so the folio fills it in after the page loads.
  const [today, setToday] = useState<string | null>(null);
  const [lang, setLang] = useState("en");
  useEffect(() => { setToday(formatReceiptDate(new Date())); const saved = localStorage.getItem("ccc-lang"); const detected = saved || navigator.language?.slice(0,2) || "en"; setLang(detected); document.documentElement.lang = detected; }, []);

  return (
    <header className="print:hidden">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pb-3 pt-4">
          <Link to="/" search={{}} className="flex min-h-11 min-w-0 items-stretch gap-3">
            <img src="/logo.webp?v=ccc3" alt="" width={56} height={56} className="aspect-square h-[46px] w-[46px] shrink-0 self-center object-cover" />
            <span className="flex min-w-0 flex-col justify-center">
              <span className="whitespace-nowrap font-display text-[clamp(1.25rem,5.6vw,1.5rem)] font-semibold leading-none text-primary">
                {APP_NAME}
              </span>
              <span className="mt-1 text-[13px] font-medium leading-snug text-[#c2185b]">{APP_SUBTITLE}</span>
            </span>
          </Link>
          <nav aria-label="Main" className="flex w-full flex-wrap items-center gap-x-5 gap-y-1 sm:w-auto sm:gap-7">
            <Link to="/" search={{}} className={navLink} activeProps={navActive} activeOptions={{ exact: true }}>
              Search
            </Link>
            <Link to="/about" className={navLink} activeProps={navActive}>
              About
            </Link>
            <Link to="/browse" className={navLink} activeProps={navActive}>
              Browse
            </Link>
            <Link to="/check" className={navLink} activeProps={navActive}>
              Check a link
            </Link>
            <Link to="/methodology" className={navLink} activeProps={navActive}>
              Methodology
            </Link>
            <Link to="/scope" className={navLink} activeProps={navActive}>
              Scope
            </Link>
          <label className="text-[13px] text-muted-foreground">Language <select aria-label="Language override" value={lang} onChange={(e)=>{setLang(e.target.value);localStorage.setItem("ccc-lang",e.target.value);document.documentElement.lang=e.target.value;}} className="min-h-11 bg-transparent font-medium text-foreground"><option value="en">English</option><option value="es">Español</option><option value="fr">Français</option><option value="de">Deutsch</option><option value="pt">Português</option><option value="ar">العربية</option><option value="ja">日本語</option><option value="zh">中文</option></select></label></nav>
        </div>
        <div className="border-y border-[#f3c6d8] py-1.5 text-[13px] text-muted-foreground">Catalog of cultural credits with the source behind each name. Open the source before you publish.</div>
      </div>
    </header>
  );
}
