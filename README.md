# 個人繪畫委託網站（GitHub Pages）

這是一個不需要資料庫、可免費部署在 GitHub Pages 的靜態網站。包含：
- 委託價目表
- 委託規則
- 委託公告
- 委託日程
- 目前委託狀態
- 委託表單／聯絡連結
- 手機版版面

## 一、如何修改網站內容

主要只需要修改 `data.js`：

1. 在 GitHub Repository 中點開 `data.js`。
2. 點擊鉛筆（Edit this file）。
3. 修改 `artistName`、`prices`、`rules`、`news`、`schedule` 等資料。
4. 點擊 **Commit changes**。
5. 等待 GitHub Pages 自動更新（通常數分鐘內）。

`data.js` 中每個欄位都有範例。新增價目或公告時，複製同一組 `{ ... }` 格式即可。請保留逗號與引號，避免 JavaScript 語法錯誤。

## 二、部署到 GitHub Pages

1. 登入 GitHub，建立一個新的 Repository，例如 `my-commission-site`。
2. 選擇 **Public**（GitHub 免費方案的 Pages 通常可用於公開 Repository）。
3. 將本資料夾內的所有檔案上傳到 Repository 根目錄：`index.html`、`style.css`、`data.js`、`script.js`。
4. 進入 Repository 的 **Settings → Pages**。
5. 在 **Build and deployment** 中選擇 **Deploy from a branch**。
6. Branch 選 `main`，資料夾選 `/(root)`，按 **Save**。
7. 等待部署完成，GitHub 會提供網站網址，格式通常是 `https://你的帳號.github.io/my-commission-site/`。

若 Repository 名稱是 `你的帳號.github.io`，網站網址通常會是 `https://你的帳號.github.io/`。

## 三、設定委託表單

建議先建立 Google 表單，收集：
- 委託人稱呼與聯絡方式
- 委託項目
- 角色設定／參考圖連結
- 委託用途（個人／商用）
- 希望交期
- 其他需求

接著把表單網址填入 `data.js` 的 `contactUrl`。

## 四、重要限制與安全提醒

- 這是前台資訊網站，不包含會員登入、線上付款或後台管理系統。
- 編輯內容的方式是登入 GitHub 修改 `data.js` 並提交；更新後網站會自動重新部署。
- 不要把密碼、身分證字號、私人地址或 API 金鑰放進 `data.js`，因為網站原始碼是公開可讀的。
- 如果需要不登入 GitHub 就能在網頁後台編輯內容，需要額外串接 CMS 或資料庫服務；這個版本先以免費、簡單、容易維護為主。
- `data.js` 的公告日期與排程是範例，請部署前自行更新。
