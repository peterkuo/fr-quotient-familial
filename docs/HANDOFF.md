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

## v003 本機候選版

FR-QUOTIENT-FAMILIAL-P0-001 法國家庭商數沿用整歐元輸入。法文空格分組及英文逗號分組逐串檢查，拒絕小數、負號、空白、超界與錯誤分組，不顯示舊估算或分享。夫妻一子 65000 恢復 3960。依 [CGI 第 193 條](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000026946646) 核對家庭商數範圍，整數限制為本工具政策，未改稅額公式。 未驗實機。保留既有說明彈窗缺回主頁連結 lint 錯誤及 10 警告。 未提交、未發布。

## v003 本機靜態檢查續修

依 [法國稅法第 197 條](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542636/2026-08-26) 標記 2026-02-21 生效的 2025 收入級距，下一年度 2027-01-01 提醒查新。修正手機格線、頂距、說明內目錄連結及複製備援。封存只容許精確固定目錄連結，重複、參數和改址均拒絕。 複製測具模擬權限拒絕及備援成功、失敗，未讀寫系統剪貼簿。stability 關閉瀏覽器超時、暫存清理 EPERM。未驗實機，待獨立複驗。 未提交或發布。

## v003 calculator-kit v1.0 同位取代（Wave-1 App #2）

- **架構升級**：全面由共用母版 `calculator-kit`（純 L1 宣告式 DAG 描述檔 `calc-descriptor.js`／`tools/calculator-kit/descriptor.json`＋零浮點誤差 `BigInt` 比例級距引擎＋宣告式自動外殼 `mountCalculatorWorkbench`／`createStrictStateSchema` `calc-kit.js`＋單一真相薄轉接層 `calc.js`）原位取代舊版手寫浮點試算與 DOM 管線，完整保留既有 `app.js` CommonJS 匯出介面（21/21 `tools/verify.mjs` 全綠）與 `v003` 工作樹所有防護。
- **Parity Matrix（功能對照與隱藏法規／浮點缺陷修正）**：
  - `preserved`：整歐元語系分組輸入（`fr` 空格／窄不換行空格分組、拒絕逗號與小數；`en` 逗號與空格分組）、快速範例鈕、家戶狀態三選一、專屬／共同監護子女計數器、Case T 與 CMI／Invalidité 加計、五段級距表與雙重清算明細、`#r=...` 顯式選用情境分享連結、`#moreApps` 固定回主頁連結、`LAW_META`（`2026-02-21` 生效、`2027-01-01` 年度查新提醒）。
  - `corrected`（附獨立條文與對拍證據）：
    1. `FR-QF-EXACT-HALF-EURO-84578`：修正舊版 JavaScript IEEE-754 浮點數在精確 `0,50 €` 半歐元邊界之捨入偏差（單身 `1,00 part`、年淨應稅所得 `84 578 €`：`1 977,69 + 16 499,40 + 0,41 = 18 477,50 €`，舊版 JS 浮點算出 `18477.499999999996` 誤捨為 `18 477 €`；新版 `BigInt` 精確比例運算依 `CGI art. 1649 undecies / 1657 / 1724`「`0,50 €` 計入 `1 €`」精確進位為 **`18 478 €`**）。
    2. `FR-QF-CASE-T-2SHARED-100K-CGI194`／`FR-QF-CASE-T-3SHARED-120K-CGI197`（Codex 獨立審查抓獲）：修正舊版在單親 `Case T` 且「`0` 名專屬子女＋`2` 名以上共同監護子女（garde alternée）」時漏計第 2 名共同監護子女的 `+0,25 part` 與 `2 131 €` 上限（依 `CGI art. 194 II` 與 `CGI art. 197 I-2`，每名前兩位共同監護子女各享 `+0,25 part` 與 `2 131 €` 上限，合計 `+0,50 part`／`4 262 €`；於 `100 000 €` 情境下修正舊版多算 **`1 227 €`** 稅額之偏差，由 `21 766 €` 校正為法定 **`20 539 €`**）。
  - `improved`：預設隱私保護分享（`#shareIncludeScenarioBtn` 預設關閉，僅分享乾淨工具網址，勾選後才附帶 `#r=` 所得與家戶參數）、焦點安全外部 `#r=` 同步、嚴格 `createStrictStateSchema` `v1 ↔ v2` 驗證與雙向無損鏡像回退、50 步 `Undo / Redo`（含草稿嚴格隔離）、Web Locks＋二階段孤兒鎖修復多分頁安全儲存、UTF-8 BOM 多語 CSV 匯出、列印後自動還原 `<details>` 之 A4 `@media print` 報表，以及二段式剪貼簿＋可選取 `<textarea>` 複製備援。
- **驗收紀錄**：
  - `node C:\projects\webApp\webapp-kit\tools\verify-calc-app.mjs fr-quotient-familial --smoke`：PASS（11 Oracles、21/21 `tools/verify.mjs`、6/6 R230 probes、`0 error / 0 warn` strict lint、8/8 `stability-smoke`）
  - `webapp-kit/tests/calculator-kit.test.mjs`：全量 15,200 組四方不抽樣對拍（`0 regressions / 0 unresolved / 0 invariantFailures`）＋雙向遷移回退演練全綠。
