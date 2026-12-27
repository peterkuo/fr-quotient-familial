# fr-quotient-familial 接手紀錄

> **待 GH 發布員統一建倉發布**：本專案已完成本機 `v001 · Beta` 實作、自動化驗收與乾淨本機 Git 提交，**未執行** `gh repo create`、`git push` 或 Pages 部署，待常駐「GH 發布員」依序單線排隊建倉發布並投遞 `directory-queue`。

## 地區分類與公開清單設定

- **分類**：(A) 類硬法規／硬格式地區限定
- **公開清單屬性**：`data-region="FR"`
- **目標 GitHub 遠端**：`peterkuo/fr-quotient-familial`（Pages 正式網址預定：`https://peterkuo.github.io/fr-quotient-familial/`）
- **UI 語系設定**：依 `languages.md` (A) 類硬地區限定條款，產品 UI 實作目標國母語（`fr`）＋英文（`en`），其餘語系安全回退至 `en`；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並註明法國地區。

## 目標與使用情境

- 專為法國報稅家戶與在法外籍人士設計的 **100% 本機離線 Quotient Familial 試算工具**：
  - 輸入年度淨應稅所得（*Revenu net imposable*）、家戶狀態（Seul(e) / Couple / Veuf(ve)）、扶養子女數（全額／共同監護 garde alternée）與特殊加計（Parent isolé Case T、Invalidité / CMI）。
  - 即時計算總份數（*parts fiscales*）、每份所得（*quotient par part*）、邊際稅率（TMI）、平均稅率、*décote* 減免與 *plafonnement du quotient familial* 節稅額／上限影響（Double liquidation）。
  - 內建「Barème 2026（2025 所得）」五段級距表與雙重清算明細、一鍵分享摘要＋情景 `#` 參數連結、含 4.5 秒 Undo 的重設防誤觸，以及免責聲明。

## 預覽編號與版號狀態

- **當前版本**：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）
- **離線單檔**：已透過 `node tools/prepare-preview.mjs` 建置 `offline.html` 並通過一致性檢查。

## 法規常數與資料來源

- **Barème progressif 2026 (revenus 2025)**：`0%` (≤ 11 600 €)、`11%` (11 601–29 579 €)、`30%` (29 580–84 577 €)、`41%` (84 578–181 917 €)、`45%` (> 181 917 €)
- **Plafonnement du quotient familial (CGI art. 197)**：`1 807 €` / demi-part、`4 262 €` (Case T 第 1 位扶養子女，garde alternée 為 `2 131 €`)、`5 625 €` (Veuf/veuve 維持配偶份數合計上限)、`3 608 €` (Invalidité / CMI / Ancien combattant 半份合計上限)
- **Décote 2026**：單身門檻 `1 982 €` (`897 - 45,25% × impôt brut`)、夫妻門檻 `3 277 €` (`1 483 - 45,25% × impôt brut`)

## 共用測試清單與發布待辦

- **本機測試清單（`catalog.local`）**：已執行 `node C:\projects\webApp\webapp-kit\tools\catalog.mjs --add fr-quotient-familial` 登記。
- **待辦（由 GH 發布員統一處理）**：
  1. 建立 `peterkuo/fr-quotient-familial` 公開儲存庫並推送 `main`
  2. 啟用 GitHub Pages (`main` `/`)
  3. 投遞 `directory-queue`（帶 `data-region="FR"` 與 `Beta` 標籤）
  4. 日後轉正前依 `PERSONA-QA.md` 進行黑盒假人驗貨並評估補齊全 18 語系或維持雙語例外。

## 已測項目與結果

- `node tools/prepare-preview.mjs`：PASS（產出 `v001` 離線單檔 `offline.html`）
- `node --test tools/verify.mjs`：PASS（含法國 2026 Quotient Familial 雙重清算、Case T、Garde alternée、Veuf、Décote 與 `directory-names.json` 18 語系單元測試）
- `node ..\webapp-kit\tools\stability-lint.mjs fr-quotient-familial`：PASS（0 error, 0 warn）
- `node ..\webapp-kit\tools\stability-smoke.mjs fr-quotient-familial`：PASS（5/5 headless browser gates）
- `node tools/smoke.mjs`（若本機已安裝 Playwright）或等效本機互動／雙視窗檢查：請見最終回報實際執行結果。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T10:57:01.063Z
- **GitHub 儲存庫**：https://github.com/peterkuo/fr-quotient-familial（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/fr-quotient-familial/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs fr-quotient-familial --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
