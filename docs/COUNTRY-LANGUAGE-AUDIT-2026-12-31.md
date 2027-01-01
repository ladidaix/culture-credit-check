# Country and language coverage audit, Dec 31, 2026

Corpus after this tranche: 4.5 million credits across 3.5 million records, rounded. Country is stated on about 1.5 million credits and not stated on about 2.9 million; language is not stated on most credits. Country and language are never guessed.

## United Nations coverage

All 193 UN member states plus the two observer states, Holy See (Vatican City) and State of Palestine, have stated-country credits. Denmark is present as Denmark and Kingdom of Denmark. No UN country is at zero.

Thin is not the same as covered well. Before this tranche, 33 UN countries had under 100 stated-country credits and 93 had under 600. This tranche targeted those 93 through Wikidata citizenship (P27) plus occupation (P106), and works with stated country of origin (P495), creator, and language (P407) where stated. Occupation wording is preserved in type and reference; the searchable role is normalized to the existing role vocabulary so the search index stays bounded.

Thinnest after: Marshall Islands, Lesotho, Eritrea, Kiribati, Tuvalu, Nauru, Cape Verde, Comoros, Palau, South Sudan, Sierra Leone, Federated States of Micronesia, Kyrgyzstan, Mauritania, Equatorial Guinea, Mauritius, Saint Kitts and Nevis, Liberia, Central African Republic, and Brunei, each roughly 120 to 280 stated-country credits across 9 to 20 sectors. Sector breadth is therefore partial for small island and low-catalog states; claiming all 25 sectors for every country would be false today.

Territories and non-UN places are present where sources state them, including Taiwan, Faroe Islands, and Greenland, but several are very thin. Next legitimate lanes: national libraries and archives, official gazettes and legislatures, Olympics and federation rosters, MusicBrainz area data, Open Library place subjects, and vetted local publisher RSS, each with stated country only.

## Languages, including historical and Indigenous languages

Open Library catalog language fields were imported for historical languages (Latin, Ancient Greek, Sanskrit, Coptic, Old English, Old Norse, Gothic, Akkadian, Ancient Egyptian, Old Persian, Avestan, Pali, Syriac, Aramaic, and Church Slavonic; Sumerian returned no author-bearing catalog rows in this pass), Indigenous and minority languages (including Quechua, Aymara, Guarani, Nahuatl, Zapotec, Mixtec, Cherokee, Navajo, Sami, Welsh-adjacent Celtic lanes where catalog codes matched, Breton, Basque-adjacent lanes where codes matched, Yiddish, and Ladino), and official or widely used languages across Africa, Asia, Europe, the Pacific, and the Americas. Original titles are kept as cataloged, language codes are the catalog's stated codes, and no translation is substituted for an original title. Where a subtitle is cataloged it is labeled as cataloged subtitle, not presented as a verified translation.

Some catalog code spellings returned zero in this pass (for example Sumerian, Malay under msa, Burmese under mya, Tibetan under bod, Czech under ces, Slovak under slk, Icelandic under isl, Welsh under cym, Basque under eus, Romanian under ron, Persian under fas, Maori under mri, and Nauruan under nauru). Those are code-mapping gaps to fix with the catalog's own language vocabulary, not proof that no sources exist.

## Integrity rules applied

- Wikidata is CC0; Open Library rows are catalog metadata linked per work.
- Citizenship, occupation, country of origin, creator, and language are credited only as stated.
- Identity is evidence only; no race, gender, sexual orientation, religion, or Indigenous identity is inferred from country, language, name, or occupation.
- Candidates pass the same dedupe gate; duplicate claims are dropped, never double-counted across sectors.
