const $ = (id) => document.getElementById(id);
const cfg = window.APP_CONFIG || {};
const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR_PROJECT") &&
                   cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");
const db = configured && window.supabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
let currentUser = null, isAdmin = false, activeAdminTab = "orders";
$("year").textContent = new Date().getFullYear();

function esc(value="") { return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function msg(id, text, kind="") { const el=$(id); if(el){el.textContent=text;el.className="message "+kind;} }
function dateText(v) { return v ? new Date(v+"T00:00:00").toLocaleDateString("zh-TW") : "未設定"; }

async function loadPublic() {
  if (!db) {
    $("price-list").innerHTML = '<div class="empty">完成 Supabase 設定後，價目表會從資料庫載入。</div>';
    $("rule-list").innerHTML = '<div class="empty">尚未連接資料庫。</div>';
    $("news-list").innerHTML = '<div class="empty">尚未連接資料庫。</div>';
    $("schedule-list").innerHTML = '<div class="empty">尚未連接資料庫。</div>';
    $("commission-status").textContent = "尚未設定";
    return;
  }
  const [settings, prices, rules, news, schedules] = await Promise.all([
    db.from("site_settings").select("*").eq("id",1).maybeSingle(),
    db.from("prices").select("*").eq("is_active",true).order("sort_order"),
    db.from("rules").select("*").eq("is_published",true).order("sort_order"),
    db.from("announcements").select("*").eq("is_published",true).order("created_at",{ascending:false}),
    db.from("schedules").select("*").eq("is_published",true).order("start_date")
  ]);
  if(settings.data){
    const s=settings.data; $("brand-name").textContent=s.artist_name||"COMMISSION STUDIO"; $("footer-name").textContent=s.artist_name||"COMMISSION STUDIO";
    $("hero-title").innerHTML=esc(s.hero_title||"把你的想像，")+'<br><em>'+esc(s.hero_subtitle||"交給我來描繪。")+'</em>';
    $("hero-intro").textContent=s.intro||""; $("commission-status").textContent=s.commission_status||"委託狀態請洽詢";
    document.title=(s.artist_name||"Commission")+"｜繪畫委託";
  }
  const p=prices.data||[];
  $("price-list").innerHTML=p.length?p.map(x=>`<article class="card"><small>${esc(x.category||"COMMISSION")}</small><h3>${esc(x.name)}</h3><strong>${esc(x.price_text)}</strong><p>${esc(x.description||"")}</p></article>`).join(""):'<div class="empty">目前尚無公開價目。</div>';
  $("commission-type").innerHTML='<option value="">請選擇</option>'+p.map(x=>`<option>${esc(x.name)}</option>`).join("");
  $("rule-list").innerHTML=(rules.data||[]).map((x,i)=>`<article class="rule"><b>0${i+1}</b><div><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p></div></article>`).join("")||'<div class="empty">目前尚無公開規則。</div>';
  $("news-list").innerHTML=(news.data||[]).map(x=>`<article class="news"><time>${dateText(x.publish_date)}</time><div><small>${esc(x.category||"公告")}</small><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p></div></article>`).join("")||'<div class="empty">目前沒有公告。</div>';
  $("schedule-list").innerHTML=(schedules.data||[]).map(x=>`<article class="news"><time>${dateText(x.start_date)}</time><div><small>${esc(x.status||"排程")}</small><h3>${esc(x.title)}</h3><p>${esc(x.description||"")}${x.end_date?"　至 "+dateText(x.end_date):""}</p></div></article>`).join("")||'<div class="empty">目前沒有公開日程。</div>';
}

async function refreshSession() {
  if(!db) return;
  const {data}=await db.auth.getSession();
  currentUser=data.session?.user||null;
  await updateAuthUI();
}
async function updateAuthUI() {
  $("auth-panel").classList.toggle("hidden",!!currentUser);
  $("member-panel").classList.toggle("hidden",!currentUser);
  $("account-btn").textContent=currentUser?"會員中心":"登入／會員中心";
  if(!currentUser){$("admin").classList.add("hidden");return;}
  $("member-email").textContent=currentUser.email||"已登入";
  $("order-email").value=currentUser.email||"";
  const {data:profile}=await db.from("profiles").select("role").eq("id",currentUser.id).maybeSingle();
  isAdmin=profile?.role==="admin";
  $("admin").classList.toggle("hidden",!isAdmin);
  await loadMyOrders();
  if(isAdmin) await loadAdminTab();
}
async function sendMagicLink(email, targetId) {
  if(!db){msg(targetId,"請先完成 config.js 的 Supabase 設定。","error");return;}
  const {error}=await db.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname}});
  msg(targetId,error?error.message:"登入連結已寄出，請查看 Email（也請檢查垃圾郵件）。",error?"error":"success");
}
$("login-form").addEventListener("submit",e=>{e.preventDefault();sendMagicLink($("login-email").value,"auth-message");});
$("modal-login-form").addEventListener("submit",e=>{e.preventDefault();sendMagicLink($("modal-email").value,"modal-message");});
$("account-btn").onclick=()=>{if(currentUser)$("account").scrollIntoView({behavior:"smooth"});else $("auth-modal").classList.remove("hidden");};
$("modal-close").onclick=()=>$("auth-modal").classList.add("hidden");
$("logout-btn").onclick=async()=>{await db.auth.signOut();currentUser=null;await updateAuthUI();};
db?.auth.onAuthStateChange(async()=>{await refreshSession();});

$("order-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.currentTarget;
  const submitButton=form.querySelector('button[type="submit"]');
  const message=$("order-message");
  if(!db){msg("order-message","網站尚未完成資料庫設定。","error");return;}
  if(!currentUser){msg("order-message","請先登入會員，再送出委託單。","error");$("auth-modal").classList.remove("hidden");return;}

  if(submitButton){submitButton.disabled=true;submitButton.textContent="正在送出…";}
  if(message){message.setAttribute("role","status");message.setAttribute("aria-live","polite");}
  try {
    const f=new FormData(form);
    const payload={
      user_id:currentUser.id,client_name:f.get("client_name"),email:currentUser.email,
      social_contact:f.get("social_contact"),commission_type:f.get("commission_type"),
      character_count:f.get("character_count"),usage:f.get("usage"),reference_links:f.get("reference_links"),
      description:f.get("description"),budget:f.get("budget"),deadline:f.get("deadline")||null,
      extras:f.get("extras"),notes:f.get("notes"),status:"submitted",payment_status:"unconfirmed"
    };
    const {data,error}=await db.from("orders").insert(payload).select("order_no").single();
    if(error){msg("order-message","送出失敗："+error.message,"error");return;}

    form.reset();
    $("order-email").value=currentUser.email||"";
    msg("order-message","✓ 委託申請已成功送出！訂單編號：「"+data.order_no+"」。你可以前往會員中心查看訂單狀態與後續進度。","success");
    message?.scrollIntoView({behavior:"smooth",block:"center"});
    await loadMyOrders();
  } catch(error) {
    msg("order-message","送出時發生問題："+(error?.message||"請稍後再試。"),"error");
  } finally {
    if(submitButton){submitButton.disabled=false;submitButton.innerHTML='送出委託申請 <span>→</span>';}
  }
});

async function loadMyOrders(){
  if(!currentUser||!db)return;
  const {data,error}=await db.from("orders").select("*,progress_updates(*)").eq("user_id",currentUser.id).order("created_at",{ascending:false});
  if(error){$("my-orders").innerHTML='<p class="message error">無法載入訂單。</p>';return;}
  $("my-orders").innerHTML=data.length?data.map(o=>`<article class="order-card"><div class="order-top"><b>${esc(o.order_no)}</b><span class="status-pill">${esc(o.status)}</span></div><h3>${esc(o.commission_type)}</h3><p>${esc(o.description)}</p><div class="order-meta">報價：${o.quoted_price==null?"尚未報價":"NT$ "+Number(o.quoted_price).toLocaleString("zh-TW")}　｜　付款：${esc(o.payment_status)}</div><div class="order-meta">預計交期：${dateText(o.deadline)}</div><div class="progress">${(o.progress_updates||[]).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).map(u=>`<p><b>${esc(u.stage)}</b> · ${esc(u.note||"")}</p>`).join("")}</div></article>`).join(""):'<div class="empty">目前還沒有委託紀錄。</div>';
}

document.querySelectorAll(".admin-tabs button").forEach(b=>b.onclick=async()=>{document.querySelectorAll(".admin-tabs button").forEach(x=>x.classList.remove("active"));b.classList.add("active");activeAdminTab=b.dataset.tab;await loadAdminTab();});
async function loadAdminTab(){
  if(!isAdmin)return;
  const root=$("admin-content");
  if(activeAdminTab==="orders"){
    const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false});
    if(error){root.textContent=error.message;return;}
    root.innerHTML=`<h3>所有委託（${data.length}）</h3>`+(data.map(o=>`<article class="admin-order"><div><b>${esc(o.order_no)}｜${esc(o.client_name)}</b><p>${esc(o.email)} · ${esc(o.commission_type)} · ${esc(o.created_at.slice(0,10))}</p><p>${esc(o.description)}</p></div><div class="admin-fields"><select data-status="${o.id}">${["submitted","reviewing","accepted","rejected","drafting","waiting_approval","finalizing","delivered","cancelled"].map(v=>`<option ${o.status===v?"selected":""} value="${v}">${v}</option>`).join("")}</select><input type="number" min="0" placeholder="報價金額" data-price="${o.id}" value="${o.quoted_price??""}"><select data-payment="${o.id}">${["unconfirmed","unpaid","deposit_paid","paid","refunded"].map(v=>`<option ${o.payment_status===v?"selected":""}>${v}</option>`).join("")}</select><button class="small-button" data-save-order="${o.id}">儲存</button><input placeholder="進度備註" data-note="${o.id}"><button class="small-button secondary" data-progress="${o.id}">新增進度</button><button type="button" class="small-button danger" data-delete-order="${o.id}">刪除委託</button></div></article>`).join("")||'<p>目前沒有委託。</p>');
    root.querySelectorAll("[data-delete-order]").forEach(btn=>btn.onclick=async()=>{
      const id=btn.dataset.deleteOrder;
      const orderLabel=btn.closest(".admin-order")?.querySelector("b")?.textContent||"這筆委託";
      if(!confirm(`確定要永久刪除「${orderLabel}」嗎？此操作無法復原。若資料庫設定為級聯刪除，相關進度紀錄也會一併刪除。`))return;
      btn.disabled=true;
      const originalText=btn.textContent;
      btn.textContent="刪除中…";
      const {error}=await db.from("orders").delete().eq("id",id);
      if(error){
        alert("刪除失敗："+error.message+"\n\n如果錯誤提到 progress_updates 外鍵限制，代表相關進度紀錄尚未設定級聯刪除，需要先調整資料庫關聯設定。");
        btn.disabled=false;
        btn.textContent=originalText;
        return;
      }
      alert("委託單已刪除。");
      await loadAdminTab();
      await loadMyOrders();
    });
    root.querySelectorAll("[data-save-order]").forEach(btn=>btn.onclick=async()=>{const id=btn.dataset.saveOrder;const status=root.querySelector(`[data-status="${id}"]`).value;const price=root.querySelector(`[data-price="${id}"]`).value;const payment_status=root.querySelector(`[data-payment="${id}"]`).value;const {error}=await db.from("orders").update({status,quoted_price:price===""?null:Number(price),payment_status}).eq("id",id);alert(error?error.message:"訂單已更新");await loadAdminTab();});
    root.querySelectorAll("[data-progress]").forEach(btn=>btn.onclick=async()=>{const id=btn.dataset.progress;const note=root.querySelector(`[data-note="${id}"]`).value;const stage=root.querySelector(`[data-status="${id}"]`).selectedOptions[0].text;const {error}=await db.from("progress_updates").insert({order_id:id,stage,note});alert(error?error.message:"進度已新增");});
  } else if(activeAdminTab==="prices"){
    const {data}=await db.from("prices").select("*").order("sort_order");
    root.innerHTML=`<h3>價目表管理</h3><form id="price-add" class="admin-form"><input name="name" required placeholder="項目名稱"><input name="price_text" required placeholder="價格，例如 NT$ 800 起"><input name="description" placeholder="說明"><input name="category" placeholder="分類"><button class="small-button">新增項目</button></form>`+(data||[]).map(x=>`<div class="manage-row"><span>${esc(x.name)}｜${esc(x.price_text)}</span><button class="small-button danger" data-delete-price="${x.id}">刪除</button></div>`).join("");
    $("price-add").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await db.from("prices").insert({name:f.get("name"),price_text:f.get("price_text"),description:f.get("description"),category:f.get("category"),is_active:true});if(error)alert(error.message);else loadAdminTab();};
    root.querySelectorAll("[data-delete-price]").forEach(b=>b.onclick=async()=>{if(confirm("確定刪除此價目？")){await db.from("prices").delete().eq("id",b.dataset.deletePrice);loadAdminTab();}});
  } else if(activeAdminTab==="rules"){
    const {data}=await db.from("rules").select("*").order("sort_order");
    root.innerHTML=`<h3>委託規則管理</h3><form id="rule-add" class="admin-form"><input name="title" required placeholder="規則標題"><textarea name="body" required placeholder="規則內容"></textarea><button class="small-button">新增規則</button></form>`+(data||[]).map(x=>`<div class="manage-row"><span>${esc(x.title)}｜${esc(x.body)}</span><button class="small-button danger" data-delete-rule="${x.id}">刪除</button></div>`).join("");
    $("rule-add").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await db.from("rules").insert({title:f.get("title"),body:f.get("body"),is_published:true});if(error)alert(error.message);else loadAdminTab();};
    root.querySelectorAll("[data-delete-rule]").forEach(b=>b.onclick=async()=>{if(confirm("確定刪除此規則？")){await db.from("rules").delete().eq("id",b.dataset.deleteRule);loadAdminTab();}});
  } else if(activeAdminTab==="news"||activeAdminTab==="schedule"){
    const news=activeAdminTab==="news", table=news?"announcements":"schedules";
    const {data}=await db.from(table).select("*").order("created_at",{ascending:false});
    root.innerHTML=`<h3>${news?"公告管理":"日程管理"}</h3><form id="content-add" class="admin-form"><input name="title" required placeholder="標題"><input name="${news?"publish_date":"start_date"}" type="date"><input name="${news?"category":"status"}" placeholder="${news?"分類":"狀態"}"><textarea name="${news?"body":"description"}" placeholder="內容"></textarea><button class="small-button">新增並發布</button></form>`+(data||[]).map(x=>`<div class="manage-row"><span>${esc(x.title)}</span><button class="small-button danger" data-delete-content="${x.id}">刪除</button></div>`).join("");
    $("content-add").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const row={title:f.get("title"),[news?"publish_date":"start_date"]:f.get(news?"publish_date":"start_date")||null,[news?"category":"status"]:f.get(news?"category":"status"),[news?"body":"description"]:f.get(news?"body":"description"),is_published:true};const {error}=await db.from(table).insert(row);if(error)alert(error.message);else loadAdminTab();};
    root.querySelectorAll("[data-delete-content]").forEach(b=>b.onclick=async()=>{if(confirm("確定刪除？")){await db.from(table).delete().eq("id",b.dataset.deleteContent);loadAdminTab();}});
  } else {
    const {data}=await db.from("site_settings").select("*").eq("id",1).single();
    root.innerHTML=`<h3>網站設定</h3><form id="settings-form" class="admin-form"><label>繪師／工作室名稱<input name="artist_name" value="${esc(data?.artist_name||"")}"></label><label>首頁主標題<input name="hero_title" value="${esc(data?.hero_title||"把你的想像，")}"></label><label>首頁副標題<input name="hero_subtitle" value="${esc(data?.hero_subtitle||"交給我來描繪。")}"></label><label>簡介<textarea name="intro">${esc(data?.intro||"")}</textarea></label><label>委託狀態<input name="commission_status" value="${esc(data?.commission_status||"開放委託")}"></label><button class="small-button">儲存網站設定</button></form>`;
    $("settings-form").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const row=Object.fromEntries(f.entries());const {error}=await db.from("site_settings").upsert({id:1,...row});alert(error?error.message:"設定已儲存");await loadPublic();};
  }
}
loadPublic();
if(db) refreshSession();
else { $("auth-message").textContent="請先依照 README.md 建立 Supabase 專案並設定 config.js。"; }
