# Quotient Familial (fr-quotient-familial)

**Region**: `FR` (France) — **Class (A) Region-Specific Tax Estimator**

A 100% client-side, offline-ready French income tax calculator (*impôt sur le revenu*) for **2026 (2025 income)**. Calculates household tax shares (*parts fiscales*), marginal tax bracket (*TMI*), *décote*, effective tax rate, and *plafonnement du quotient familial* cap savings using the double liquidation method (CGI art. 194, 195, 197).

## Features

- **Parts fiscales**: Single, Married/PACS couple, Widowed, sole-custody & shared-custody children, *Parent isolé (Case T)*, and disability/CMI/veteran half-share.
- **Double liquidation & Plafonnement**: Compares base-share tax against real-share tax and shows whether the €1,807 / €4,262 / €5,625 / €3,608 legal advantage caps apply.
- **2026 Scale & Décote**: Complete 5-bracket breakdown (`0%`, `11%`, `30%`, `41%`, `45%`) and automatic *décote* check.
- **100% Local & Offline**: Zero uploads, zero external runtime CDNs. Works offline and as a standalone downloadable HTML file (`Ctrl+S` / `⌘S`).
- **Languages**: French (`fr`) and English (`en`) UI per Class (A) region exemption; unsupported browser languages fall back to `en`.

## Disclaimer

For local estimation and educational use only. Based on the 2026 French progressive scale (2025 income, CGI art. 194, 195, 197). Does not include tax credits/reductions, CEHR surtax, or withholding reconciliation, and does not constitute official legal or tax advice. Consult `impots.gouv.fr` or `service-public.fr` for official filings.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/fr-quotient-familial/`. The request uses a fixed title and a random cache buster, excluding URL parameters, fragments, and user inputs. Local previews, offline launches, and downloaded files skip counting.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
