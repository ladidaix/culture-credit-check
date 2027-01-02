# Translation and language

The interface is published in English today. The page declares
`lang="en"` truthfully so Chrome, Safari, and Edge can offer their
built-in translation on phones and computers. A language menu that only
relabels the page without translating the interface would suppress that
browser prompt and mislead screen readers, so there is no such menu.
The header carries a Translate note explaining the browser option.

Rules:

- Original titles and names stay exactly as the source states them.
  They are marked `translate="no"` so browser translation leaves them
  alone, and record titles carry a `lang` tag when the source states a
  language we can map to BCP 47.
- A translated title is shown only when a source supplies it, labeled
  as a translation, beside the original. Machine translation is never
  presented as a sourced credit or as human-reviewed text. A browser
  translation is a reading aid for the reader, not evidence.
- Search matches original titles as stored. Native-language search
  beside English titles is fellowship work.
- hreflang lists only `en` and `x-default`, both at the canonical URL,
  because English is the only published interface language. A locale
  is added only when its route ships with human-reviewed interface
  strings, open-source message catalogs, and right-to-left layout
  checked where the language needs it.
- Fellowship build: human-reviewed UI translations, locale routes with
  matching hreflang, read-aloud receipts in the reader's chosen
  language, and community translation files under the project license.
