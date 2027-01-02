// Translation policy helpers. The interface is English today, so the page
// must declare lang="en" truthfully: that is what lets Chrome, Safari, and
// Edge offer their built-in translation. Declaring a language the page is
// not written in would suppress that prompt and mislead screen readers.
// Original titles and names are never machine-translated by us; they carry
// translate="no" plus a lang tag when the source states a language.

const ISO_639_2_TO_1: Record<string, string> = {
  eng: "en", spa: "es", fre: "fr", fra: "fr", ger: "de", deu: "de",
  por: "pt", ita: "it", dut: "nl", nld: "nl", ara: "ar", heb: "he",
  rus: "ru", ukr: "uk", pol: "pl", cze: "cs", ces: "cs", slo: "sk",
  slk: "sk", hun: "hu", ron: "ro", rum: "ro", bul: "bg", hrv: "hr",
  srp: "sr", slv: "sl", dan: "da", swe: "sv", nor: "no", nob: "nb",
  nno: "nn", fin: "fi", isl: "is", ice: "is", gle: "ga", cym: "cy",
  wel: "cy", eus: "eu", baq: "eu", cat: "ca", glg: "gl", ell: "el",
  gre: "el", tur: "tr", fas: "fa", per: "fa", urd: "ur", hin: "hi",
  ben: "bn", tam: "ta", tel: "te", mar: "mr", pan: "pa", guj: "gu",
  kan: "kn", mal: "ml", ory: "or", asm: "as", nep: "ne", sin: "si",
  zho: "zh", chi: "zh", jpn: "ja", kor: "ko", vie: "vi", tha: "th",
  ind: "id", msa: "ms", may: "ms", fil: "fil", tgl: "tl", mya: "my",
  bur: "my", khm: "km", lao: "lo", bod: "bo", tib: "bo", mon: "mn",
  kaz: "kk", uzb: "uz", aze: "az", geo: "ka", kat: "ka", hye: "hy",
  arm: "hy", amh: "am", hau: "ha", yor: "yo", ibo: "ig", swa: "sw",
  zul: "zu", xho: "xh", afr: "af", som: "so", orm: "om", tir: "ti",
  kin: "rw", lug: "lg", mlg: "mg", que: "qu", aym: "ay", grn: "gn",
  nah: "nah", chr: "chr", nav: "nv", yid: "yi", lad: "lad", lat: "la",
  grc: "grc", san: "sa", pli: "pi", heb2: "he", arc: "arc", syr: "syr",
  cop: "cop", ang: "ang", non: "non", got: "got", akk: "akk", egy: "egy",
  peo: "peo", ave: "ae", chu: "cu", sme: "se", bre: "br", ewe: "ee",
  aka: "ak", twi: "tw", wol: "wo", ful: "ff", bam: "bm", sqi: "sq",
  alb: "sq", mkd: "mk", mac: "mk", bos: "bs", est: "et", lav: "lv",
  lit: "lt", mlt: "mt", fao: "fo", glv: "gv", cor: "kw", sco: "sco",
  hbs: "hbs", prs: "prs", pus: "ps", snd: "sd", kur: "ku", ckb: "ckb",
  uig: "ug", kir: "ky", tgk: "tg", tuk: "tk", tat: "tt", bak: "ba",
  che: "ce", abk: "ab", oss: "os", ady: "ady", kbd: "kbd", mri: "mi",
  mao: "mi", haw: "haw", smo: "sm", ton: "to", tah: "ty", fij: "fj",
};

/** BCP 47 tag for a source-stated language code, or undefined if unknown. */
export function recordLangTag(language?: string): string | undefined {
  if (!language) return undefined;
  const code = language.trim().toLowerCase();
  if (!code || code === "und" || code === "zxx" || code === "mul") return undefined;
  if (/^[a-z]{2,3}(-[a-z0-9]+)*$/.test(code) && code.length === 2) return code;
  return ISO_639_2_TO_1[code];
}

export const TRANSLATE_NOTE =
  "This page is in English. Your browser or phone can translate it: look for the translate icon in the address bar, or the translation option in the browser menu. Original titles and names stay as the source states them, and a browser translation is a reading aid, not a sourced credit.";
