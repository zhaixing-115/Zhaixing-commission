/*
  網站內容編輯區
  以 GitHub 開啟此檔案，按鉛筆圖示修改文字，再按 Commit changes 即可更新網站。
  價格請直接填數字或文字，例如「NT$ 1,200 起」。
*/
const SITE_DATA = {
  artistName: "YOUR ART NAME",
  heroEyebrow: "ILLUSTRATION COMMISSION",
  heroTitle: "把你的想像，<br><em>交給我來描繪。</em>",
  heroDescription: "歡迎來到我的委託資訊站。這裡整理了委託項目、注意事項與目前排程，期待和你的角色相遇。",
  status: "開放委託",
  statusNote: "目前可接少量新委託，排單前請先私訊確認。",
  prices: [
    { name: "頭像／胸像", price: "NT$ 800 起", description: "適合角色頭像、社群使用。", tags: ["單人", "簡單背景"] },
    { name: "半身插圖", price: "NT$ 1,400 起", description: "包含角色上半身與簡易背景。", tags: ["單人", "可加差分"] },
    { name: "全身插圖", price: "NT$ 2,000 起", description: "完整角色立繪，細節依設定複雜度調整。", tags: ["全身", "透明背景"] }
  ],
  rules: [
    { title: "委託流程", body: "提出需求與參考資料 → 確認報價與排程 → 付款 → 草稿確認 → 完稿交付。實際流程可依雙方約定調整。" },
    { title: "修改範圍", body: "草稿階段可提出合理修改；進入完稿後若需大幅修改，可能另外收取費用。請盡量在草稿階段確認構圖與設定。" },
    { title: "付款與取消", body: "付款方式、訂金比例與取消規範請在正式接單前雙方確認。未確認報價與付款方式前，不會開始繪製。" },
    { title: "使用範圍", body: "個人收藏與非商業使用為基本範圍。商用、印製、授權或其他用途請事先告知並另行討論。" },
    { title: "其他注意事項", body: "請提供清楚的角色設定與需求。若有不接的題材、急件費或加價項目，請在此補充。" }
  ],
  news: [
    { date: "2026.12.16", label: "委託資訊", title: "委託網站正式啟用", body: "價目與排程將不定期更新，送出需求前請再次確認最新資訊。" },
    { date: "2026.12.01", label: "提醒", title: "排單前請先確認檔期", body: "目前採預約制，私訊確認名額後才算完成登記。" }
  ],
  schedule: [
    { period: "12 月下旬", title: "委託洽談與排單", state: "開放中", detail: "可先提出需求，確認名額與交期。" },
    { period: "1 月上旬", title: "草稿與構圖確認", state: "預計安排", detail: "依實際接單順序安排。" },
    { period: "1 月中旬", title: "完稿與交付", state: "預計安排", detail: "完成後以約定方式交付檔案。" }
  ],
  scheduleNote: "此處為預估時程，實際交期會在確認委託時告知。若有進度異動，會同步更新公告。",
  contactDescription: "請先閱讀委託規則，再透過下方連結提供委託需求與參考資料。",
  contactUrl: "https://forms.gle/你的Google表單ID",
  contactAlt: "也可以將你的社群帳號或電子郵件填寫在 data.js 的 contactAlt 欄位。"
};