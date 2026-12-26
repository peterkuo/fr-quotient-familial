# fr-quotient-familial 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

## 本專案分類與語系例外

- **地區代碼（ISO 3166-1 alpha-2）**：`FR`（法國）
- **地區分類**：**(A) 類硬法規／硬格式地區限定**（`data-region="FR"`），綁定法國《Code général des impôts (CGI)》所得稅累進級距、家庭商數（Quotient Familial）與 Plafonnement 上限法規。
- **介面語系豁免（Beta 期）**：依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，產品內文 UI **僅實作目標國母語（`fr`）＋英文（`en`）**，其餘語系安全回退至 `en`。公開清單用的 `tools/directory-names.json` 仍須維持全 18 語系簡短名稱（含適用地區標示）。
- **免責聲明底線**：結果區與「？」說明頁須清楚標示「僅供本機試算參考，非正式法律／稅務意見」與依據法規／年度常數（Barème 2026 sur les revenus 2025, CGI art. 194, 195, 197）。

## 共通施工與收尾規範

- 每次施工先依共用開工流程檢查規範更新，核對 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`、`docs/RIGHTS.md` 和 Git 工作區。
- 寫入前透過 `../webapp-kit/tools/lock.mjs` 取得鎖，完成後執行 `node tools/prepare-preview.mjs`、`node --test tools/verify.mjs`、`node ../webapp-kit/tools/stability-lint.mjs fr-quotient-familial` 與 `node ../webapp-kit/tools/stability-smoke.mjs fr-quotient-familial`。
- 版號使用小寫 `v` 加三位以上整數（目前為 `v001 · Beta`）。
