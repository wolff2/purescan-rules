# purescan-rules

The open rules engine behind [PureScan](https://purescan.health), a free Android app and web guide that helps people with allergies, children and religious or ethical diets understand packaged-food labels.

Food labels are messy: ingredient lists arrive in dozens of languages, with OCR errors, truncated text, regional spellings and legal boilerplate ("may contain traces of…", "free from pork"). This repository contains the TypeScript modules that turn that text into structured results, together with a regression suite built from real labels.

## What is inside

| Module (`src/lib`) | Purpose |
| --- | --- |
| `harmfulKeywords.ts` | Detects ~40 additive families of concern (colours, sweeteners, preservatives, emulsifiers, …) from names and E-numbers in many languages; handles bare INS lists like `(150d)`. |
| `additiveEvidence.ts` | Evidence table with primary sources (EFSA, IARC, WHO/JECFA) per additive. |
| `allergyMatch.ts`, `allergenKeywords.ts`, `allergenLabels.ts` | Allergen detection for the major allergen groups, "contains" vs "may contain" separation, facility/trace phrases, non-allergen phrases (e.g. nutmeg is not a tree nut). |
| `religiousText.ts` | Halal/kosher definite-violation detection, negated statements ("contains no pork"), warnings that are not ingredients. |
| `ingredientText.ts`, `offCanonical.ts`, `eCodes.ts` | Ingredient-text cleanup, truncation and untranslated-text detection, E-code helpers. |
| `nutriScore.ts`, `purescanScore.ts`, `productFamily.ts` | Nutri-Score estimate, transparent PureScan score, product-family detection. |

Source comments are mostly in Turkish (the project's original language); identifiers, data and tests are language-neutral.

## Run the tests

```bash
npm install
npm test
```

`scripts/test-additives.mjs` contains 1,100+ checks built from real products from many countries. Every false positive or missed ingredient found by our nightly audit becomes a permanent regression check, and fixes are written as general rules rather than per-product patches.

## Data sources

The app itself uses Open Food Facts (and its sister projects Open Products/Beauty/Pet Food Facts) and USDA FoodData Central for product data. This repository contains rules only, no product data.

## Status and scope

Early-stage project; the rules reflect what we found while auditing real labels and may be incomplete. **Not medical advice.** People with allergies must always read the physical packaging.

## Contributing

Issues with a real label (barcode, label text, what the engine got wrong) are the most useful contribution. Pull requests that add a spelling or language, with a test, are very welcome.

## License

MIT, see `LICENSE`.
