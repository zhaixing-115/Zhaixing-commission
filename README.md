# Commission Studio — 完整委託管理平台 MVP

這是以 GitHub Pages + Supabase 建立的完整委託管理平台起始版本。

## 已包含
- 公開網站：價目表、委託規則、公告、日程、委託狀態
- Email Magic Link 登入（免密碼）
- 委託人會員中心：提交委託、查詢自己的訂單、查看進度與付款狀態
- 繪師管理後台：訂單狀態、報價、付款狀態、進度紀錄、價目、公告、日程、首頁設定
- Supabase Row Level Security（RLS）資料存取政策

## 1. 建立 Supabase 專案
1. 到 https://supabase.com/ 建立新專案。
2. 開啟 SQL Editor，貼上並執行 `supabase/schema.sql` 全文。
3. 到 Project Settings → API，複製 Project URL 和 anon/public key。
4. 編輯 `config.js`，填入 `SUPABASE_URL` 和 `SUPABASE_ANON_KEY`。
5. 絕對不要把 `service_role` key 放進前端、GitHub 或 `config.js`。

## 2. 設定登入 Email
1. Supabase → Authentication → URL Configuration。
2. Site URL 填入 GitHub Pages 網址，例如 `https://你的帳號.github.io/你的repo/`。
3. Redirect URLs 也加入相同網址（可視部署網址再加本機測試網址）。
4. Authentication → Providers 確認 Email 登入已啟用。
5. 可在 Authentication → Email Templates 調整登入信件內容。

## 3. 建立管理員帳號
1. 先從網站的登入功能輸入自己的 Email，點擊收到的登入連結。
2. 登入成功後，回到 Supabase → SQL Editor。
3. 執行以下 SQL，把自己的帳號設為管理員（將信箱換成自己的）：

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users where email = '你的Email'
);
```

4. 重新整理網站，即可看到繪師管理後台。

## 4. 部署到 GitHub Pages
1. 將 `index.html`、`style.css`、`config.js`、`app.js` 和 `supabase` 資料夾上傳到 Repository 根目錄。
2. Repository → Settings → Pages。
3. Source 選 Deploy from a branch；Branch 選 `main`；Folder 選 `/(root)`。
4. 儲存，等待部署完成。

## 5. 訂單狀態建議
- submitted：已送出
- reviewing：審核中
- accepted：已接受
- rejected：未承接
- drafting：草稿繪製中
- waiting_approval：等待委託人確認
- finalizing：完稿中
- delivered：已交付
- cancelled：已取消

付款狀態：
- unconfirmed：尚未確認
- unpaid：待付款
- deposit_paid：已付訂金
- paid：已付清
- refunded：已退款

## 安全與目前版本限制
- 這是可部署的 MVP 起始版，尚未包含線上刷卡／自動對帳。
- 委託人需使用 Email Magic Link 登入後才可送單及查看自己的訂單。
- RLS 限制客戶只能查看自己的訂單；管理操作僅限 profiles.role='admin' 的帳號。
- 目前參考圖以連結欄位收集，尚未啟用檔案上傳。若之後要上傳圖片，建議加上私有 Storage bucket 與每筆訂單的檔案權限政策。
- 管理員升權 SQL 只能由你在 Supabase Dashboard 的 SQL Editor 執行；不可在前端提供管理員升權按鈕。
- 上線前請自行補充隱私權告知，說明蒐集目的、資料保存期限及聯絡方式。
- 本版本的管理後台可編輯價目、公告、日程及首頁基本設定；規則管理、作品集上傳、完整行事曆、通知信與匯出功能可作為下一階段。
