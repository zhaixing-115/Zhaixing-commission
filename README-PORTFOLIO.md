# The Green Gazette — 作品集功能更新

這個更新包是在原有網站上加入 GitHub 圖片作品集，不會更動 Supabase 資料表或登入設定。

## 更新檔案

將以下檔案覆蓋／新增到 GitHub 專案根目錄：

- `index.html`（覆蓋）
- `style.css`（覆蓋）
- `portfolio.js`（新增）
- `portfolio.json`（新增）
- `assets/images/`（新增，放你的作品圖片）

`app.js` 保留原本版本，這次不需要修改。

## 上傳第一張作品

1. 在 `assets/images/` 上傳圖片，例如 `portrait-01.jpg`。
2. 打開根目錄的 `portfolio.json`，填入作品資料。範例如下：

```json
[
  {
    "image": "assets/images/portrait-01.jpg",
    "title": "作品名稱",
    "category": "角色插畫",
    "year": "2026",
    "description": "作品簡介（可留空）",
    "alt": "作品的簡短替代文字"
  }
]
```

3. 儲存並推送到 GitHub。GitHub Pages 更新後，作品就會出現在「作品典藏」。

## 新增更多作品

在 JSON 陣列中以逗號分隔，每個作品一個 `{ ... }` 物件。圖片路徑大小寫必須與 GitHub 上的檔名完全一致。建議使用 `.jpg`、`.png` 或 `.webp`，檔名使用英文、數字及連字號。

分類會依照 `category` 自動建立篩選按鈕。點擊作品可開啟大圖，按右上角 ×、點擊背景或按 Escape 關閉。

## 注意

- 作品圖片是公開網站內容，任何訪客都能看到；不要放私人或未經同意公開的圖片。
- GitHub 適合作品集等由站主手動更新的靜態圖片，不適合讓客戶直接上傳檔案。
- `portfolio.json` 必須是有效 JSON：字串使用雙引號，最後一筆資料後不要加逗號。
- 請保留原本的 `config.js`、`supabase/` 等專案檔案，不要用本更新包刪除它們。
