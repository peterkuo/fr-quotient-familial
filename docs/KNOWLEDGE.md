# fr-quotient-familial 專案知識庫

> 最後壓縮日期：2026-12-26
> 本檔為 `fr-quotient-familial` 專案專屬知識（隨專案 Git 保存）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 提供給法國納稅人與在法外籍人士一個極簡、100% 本機離線、零上傳的法國《Quotient Familial（家庭商數）》所得稅試算工具，一眼看懂份數（parts fiscales）、邊際稅率（TMI）與 Plafonnement 上限實際省稅或加稅額度。

### 🏛️ 不可動憲法原則
- **(A) 類硬地區限定 (`data-region="FR"`)**：僅適用法國所得稅制，結果區與「？」必須清楚標示免責聲明與依據年份／CGI 條文。
- **零上傳隱私底線**：收入與家庭組成僅留本機 `localStorage` 或分享時僅置於 URL `#` fragment，絕不送出至伺服器或統計端點。
- **Muji 實體工具美學**：遵守 `TASTE.md`，無廉價 emoji、等寬數字防抖動、手機單手直覺、離線單檔完整可用。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-26`｜**UI 語系 (A) 類豁免**：依 `languages.md` 豁免條款，Beta 期內文 UI 僅做 `fr` 與 `en`（其餘語系回退 `en`），同時 `tools/directory-names.json` 維持全 18 語系簡短名稱，兼顧開發效率與公開目錄搜尋。
- `2026-12-26`｜**Double liquidation 與 Plafonnement 精確算法**：當 Plafonnement 生效時，表面 Quotient 的 TMI 可能低於實際最後一歐元的稅率（實際邊際稅率會回到基礎 1/2 份的 TMI）；結果卡同時呈現兩者，避免使用者誤判邊際稅率。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-26`｜將 `#language` 語系切換收折至「？」頂端（R100），主頂列僅保留標題、`FR · 2026` 標籤、`v001 · Beta by TaiOne` 與 `?` 鍵，保護 `390×844` 首屏空間。
- `2026-12-26`｜主結果卡內置 R053「Partager l’estimation / Share summary」與含 4.5s Undo 保護的「Réinitialiser / Reset」（R099）。

### 🚫 故意不做／已否決方案
- `2026-12-26`｜不於主頁或說明頁放置外連 `service-public.fr` / `impots.gouv.fr` 的 `<a href>`，以免觸犯 `offline.html` 零外部連結靜態檢查，改以純文字註明官方來源。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
