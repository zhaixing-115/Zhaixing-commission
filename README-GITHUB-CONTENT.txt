The Green Gazette｜GitHub JSON 管理更新包

請將本資料夾中的 app.js、prices.json、rules.json 上傳到 GitHub 專案根目錄（與 index.html 同一層）。

1. app.js：覆蓋原本的 app.js。
2. prices.json：使用你原本上傳的價目資料，包含「袖珍屋」及「袖珍屋-今天吃什麼呢？」。
3. rules.json：包含你提供的七項委託規則。
4. Commit changes，等待 GitHub Pages 部署完成後，強制重新整理網站。

注意：本版本將價目表與委託規則改為讀取 GitHub JSON；會員登入、委託訂單、公告、日程及網站設定仍由 Supabase 管理。請勿刪除 config.js 或 Supabase 資料表。

如果要更新價目：編輯 prices.json。每個項目需包含 name、price_text、category、description。
如果要更新規則：編輯 rules.json。每個項目需包含 title、body。JSON 字串請使用雙引號，項目間以逗號分隔。
