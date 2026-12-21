const $ = (id) => document.getElementById(id);
const cfg = window.APP_CONFIG || {};
const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR_PROJECT") &&
                   cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");
const db = configured && window.supabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
let currentUser = null, isAdmin = false, activeAdminTab = "orders";
$("year").textContent = new Date().getFullYear();

function esc(value="") { return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function formatDateTime(value) {
  if(!value)return "未提供";
  const date=new Date(value);
  if(Number.isNaN(date.getTime()))return "時間格式錯誤";
  return new Intl.DateTimeFormat("zh-TW",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(date);
}
function formatCommissionOpenDateTime(value) {
  if(!value)return "未提供";
  const date=new Date(value);
  if(Number.isNaN(date.getTime()))return "時間格式錯誤";
  const taipeiTime = new Intl.DateTimeFormat("zh-TW",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit",hour:"numeric",minute:"2-digit",hourCycle:"h12"}).format(date);
  return `${taipeiTime}（台灣時間 UTC+8）`;
}
function renderMarkdownInline(value) {
  const links=[];
  const withTokens=String(value||"").replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(_,label,url)=>{
    try { const parsed=new URL(url); if(parsed.protocol!=="https:"&&parsed.protocol!=="http:")return `${label} (${url})`; }
    catch { return `${label} (${url})`; }
    const token=`@@NEWSSTAND_LINK_${links.length}@@`;
    links.push(`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`);
    return token;
  });
  let html=esc(withTokens)
    .replace(/`([^`]+)`/g,"<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>")
    .replace(/__([^_]+)__/g,"<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+)\*/g,"$1<em>$2</em>")
    .replace(/(^|[^_])_([^_]+)_/g,"$1<em>$2</em>");
  links.forEach((link,i)=>{html=html.replace(`@@NEWSSTAND_LINK_${i}@@`,link);});
  return html;
}
function renderMarkdown(value) {
  const lines=String(value||"").replace(/\r/g,"").split("\n");
  const out=[]; let paragraph=[]; let listType=null; let listItems=[];
  const flushParagraph=()=>{if(paragraph.length){out.push(`<p>${renderMarkdownInline(paragraph.join(" "))}</p>`);paragraph=[];}};
  const flushList=()=>{if(listType){out.push(`<${listType}>${listItems.map(x=>`<li>${renderMarkdownInline(x)}</li>`).join("")}</${listType}>`);listType=null;listItems=[];}};
  for(const line of lines){
    const trimmed=line.trim();
    if(!trimmed){flushParagraph();flushList();continue;}
    const heading=trimmed.match(/^(#{1,3})\s+(.+)$/);
    if(heading){flushParagraph();flushList();const level=heading[1].length;out.push(`<h${level}>${renderMarkdownInline(heading[2])}</h${level}>`);continue;}
    if(/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)){flushParagraph();flushList();out.push("<hr>");continue;}
    const quote=trimmed.match(/^>\s?(.*)$/);
    if(quote){flushParagraph();flushList();out.push(`<blockquote>${renderMarkdownInline(quote[1])}</blockquote>`);continue;}
    const unordered=trimmed.match(/^[-*+]\s+(.+)$/), ordered=trimmed.match(/^\d+\.\s+(.+)$/);
    if(unordered||ordered){flushParagraph();const type=unordered?"ul":"ol";if(listType&&listType!==type)flushList();listType=type;listItems.push((unordered||ordered)[1]);continue;}
    flushList();paragraph.push(trimmed);
  }
  flushParagraph();flushList();
  return out.join("")||"<p></p>";
}
function msg(id, text, kind="") { const el=$(id); if(el){el.textContent=text;el.className="message "+kind;} }
function dateText(v) { return v ? new Date(v+"T00:00:00").toLocaleDateString("zh-TW") : "未設定"; }

// Translate order and payment states for the member-facing order tracker.
const orderStatusLabels = {
  submitted:"已提交", reviewing:"審核中", accepted:"已接受", rejected:"已拒絕",
  drafting:"繪製中", waiting_approval:"等待確認", finalizing:"完稿中",
  delivered:"已交付", cancelled:"已取消"
};
const paymentStatusLabels = {
  unconfirmed:"尚未確認", unpaid:"尚未付款", deposit_paid:"已付訂金",
  paid:"已全額付款", refunded:"已退款"
};
function orderStatusText(value) { return orderStatusLabels[value] || value || "處理中"; }
function paymentStatusText(value) { return paymentStatusLabels[value] || value || "尚未確認"; }

function safeContactUrl(value, type="url") {
  const raw=String(value||"").trim();
  if(!raw)return "";
  if(type==="email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw) ? `mailto:${raw}` : "";
  try { const u=new URL(raw); return u.protocol==="https:" ? u.href : ""; } catch { return ""; }
}
function renderContact(settings={}) {
  const items=[
    {label:"THREADS",name:"Threads",value:settings.contact_threads,href:safeContactUrl(settings.contact_threads),note:"Follow the studio"},
    {label:"FACEBOOK",name:"Facebook",value:settings.contact_facebook,href:safeContactUrl(settings.contact_facebook),note:"Visit the page"},
    {label:"EMAIL",name:"Gmail",value:settings.contact_email,href:safeContactUrl(settings.contact_email,"email"),note:"Commission inquiries"},
    {label:"DISCORD",name:"Discord",value:settings.contact_discord,href:safeContactUrl(settings.contact_discord),note:"Join the community"}
  ].filter(x=>x.value);
  const section=$("contact");
  if(!section)return;
  section.classList.toggle("hidden",items.length===0);
  $("contact-list").innerHTML=items.map(x=>`<article class="contact-entry"><small>${x.label}</small><h3>${x.name}</h3><p>${esc(x.note)}</p>${x.href?`<a href="${esc(x.href)}" target="_blank" rel="noopener noreferrer">${esc(x.value)} <span aria-hidden="true">↗</span></a>`:`<span class="contact-value">${esc(x.value)}</span>`}</article>`).join("");
}


// Monthly schedule calendar: date ranges use schedules.start_date and schedules.end_date.
let scheduleCalendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selectedScheduleDate = null;
let publicScheduleItems = [];

function isoLocalDate(date) {
  const y=date.getFullYear(), m=String(date.getMonth()+1).padStart(2,"0"), d=String(date.getDate()).padStart(2,"0");
  return `${y}-${m}-${d}`;
}
function renderScheduleList(items) {
  const list=$("schedule-list");
  if(!list)return;
  const visible=selectedScheduleDate
    ? items.filter(x=>x.start_date && x.start_date<=selectedScheduleDate && (x.end_date||x.start_date)>=selectedScheduleDate)
    : items;
  list.innerHTML=(visible||[]).map(x=>{
    const end=x.end_date||x.start_date;
    const range=end && end!==x.start_date ? `${dateText(x.start_date)} – ${dateText(end)}` : dateText(x.start_date);
    return `<article class="news"><time>${range}</time><div><small>${esc(x.status||"排程")}</small><h3>${esc(x.title)}</h3><p>${esc(x.description||"")}</p></div></article>`;
  }).join("")
    || `<div class="empty">${selectedScheduleDate?"這一天沒有公開日程。":"目前沒有公開日程。"}</div>`;
  const label=$("schedule-filter-label");
  if(label) label.textContent=selectedScheduleDate
    ? `${dateText(selectedScheduleDate)} 的日程`
    : "所有公開日程";
  const reset=$("schedule-show-all");
  if(reset) reset.classList.toggle("hidden",!selectedScheduleDate);
}
function renderScheduleCalendar() {
  const root=$("schedule-calendar");
  if(!root)return;
  const y=scheduleCalendarMonth.getFullYear(), m=scheduleCalendarMonth.getMonth();
  const first=new Date(y,m,1), offset=first.getDay(), days=new Date(y,m+1,0).getDate();
  const today=isoLocalDate(new Date());
  const eventDates=new Set();
  publicScheduleItems.forEach(item=>{
    if(!item.start_date)return;
    const start=new Date(`${item.start_date}T00:00:00`);
    const end=new Date(`${(item.end_date||item.start_date)}T00:00:00`);
    if(Number.isNaN(start.getTime())||Number.isNaN(end.getTime())||end<start)return;
    // Mark every calendar day covered by the published schedule.
    for(const cursor=new Date(start);cursor<=end;cursor.setDate(cursor.getDate()+1)) eventDates.add(isoLocalDate(cursor));
  });
  const cells=[];
  for(let i=0;i<offset;i++) cells.push('<span class="calendar-empty" aria-hidden="true"></span>');
  for(let day=1;day<=days;day++){
    const date=isoLocalDate(new Date(y,m,day));
    const hasEvent=eventDates.has(date), selected=selectedScheduleDate===date;
    cells.push(`<button type="button" class="calendar-day${hasEvent?" has-event":""}${selected?" selected":""}${date===today?" today":""}" data-calendar-date="${date}" aria-label="${date}${hasEvent?" 有日程":""}" aria-pressed="${selected}"><span>${day}</span>${hasEvent?'<i aria-hidden="true"></i>':""}</button>`);
  }
  root.innerHTML=`<div class="calendar-toolbar"><button type="button" class="calendar-nav" id="schedule-month-prev" aria-label="上個月">‹</button><h3>${y} 年 ${m+1} 月</h3><button type="button" class="calendar-nav" id="schedule-month-next" aria-label="下個月">›</button></div><div class="calendar-weekdays">${["日","一","二","三","四","五","六"].map(d=>`<span>${d}</span>`).join("")}</div><div class="calendar-grid">${cells.join("")}</div><p class="calendar-legend"><i></i> 有公開日程　<span>點選日期可篩選下方列表</span></p>`;
  $("schedule-month-prev").onclick=()=>{scheduleCalendarMonth=new Date(y,m-1,1);renderScheduleCalendar();};
  $("schedule-month-next").onclick=()=>{scheduleCalendarMonth=new Date(y,m+1,1);renderScheduleCalendar();};
  root.querySelectorAll("[data-calendar-date]").forEach(btn=>btn.onclick=()=>{
    selectedScheduleDate=selectedScheduleDate===btn.dataset.calendarDate?null:btn.dataset.calendarDate;
    renderScheduleCalendar();renderScheduleList(publicScheduleItems);
  });
}

function taipeiDateTimeInput(value) {
  if(!value)return "";
  const d=new Date(value); if(Number.isNaN(d.getTime()))return "";
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(d);
  const get=t=>parts.find(x=>x.type===t)?.value||"";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}
function inputDateTimeToIso(value) {
  if(!value)return null;
  // datetime-local is interpreted as Taiwan wall time, then converted to UTC.
  return new Date(`${value}:00+08:00`).toISOString();
}
async function getCommissionGate() {
  const {data:settings,error:settingsError}=await db.from("site_settings").select("commission_open_at,commission_close_at,commission_order_limit,commission_manual_closed,commission_received_count").eq("id",1).maybeSingle();
  if(settingsError)throw settingsError;
  const now=Date.now(), received=Number(settings?.commission_received_count)||0, limit=settings?.commission_order_limit==null?null:Number(settings.commission_order_limit);
  const openAt=settings?.commission_open_at?new Date(settings.commission_open_at).getTime():null;
  const closeAt=settings?.commission_close_at?new Date(settings.commission_close_at).getTime():null;
  let reason="open";
  if(settings?.commission_manual_closed)reason="manual";
  else if(openAt!==null&&now<openAt)reason="not-yet";
  else if(closeAt!==null&&now>=closeAt)reason="time-ended";
  else if(limit!==null&&limit>0&&received>=limit)reason="full";
  return {settings:settings||{},received,limit,openAt,closeAt,reason,isOpen:reason==="open"};
}
function commissionGateText(gate) {
  if(gate.reason==="manual")return "目前暫停收件。";
  if(gate.reason==="not-yet")return `委託尚未開放，預定於 ${formatCommissionOpenDateTime(gate.settings.commission_open_at)} 開放。`;
  if(gate.reason==="time-ended")return "本次委託收件時間已結束。";
  if(gate.reason==="full")return `本次委託已額滿（${gate.received}／${gate.limit} 張）。`;
  return gate.limit!==null&&gate.limit>0?`目前收件：${gate.received}／${gate.limit} 張。`:"目前開放委託。";
}
async function refreshCommissionGate() {
  if(!db)return;
  try {
    const gate=await getCommissionGate();
    const status=$("commission-status"); if(status)status.textContent=commissionGateText(gate);
    const form=$("order-form"); if(form){
      let banner=$("commission-gate-message");
      if(!banner){banner=document.createElement("p");banner.id="commission-gate-message";banner.className="message";form.prepend(banner);}
      banner.textContent=commissionGateText(gate); banner.className="message "+(gate.isOpen?"success":"error");
      const submit=form.querySelector('button[type="submit"]'); if(submit){submit.disabled=!gate.isOpen;submit.setAttribute("aria-disabled",String(!gate.isOpen));}
      form.querySelectorAll("input,select,textarea").forEach(el=>{el.disabled=!gate.isOpen;});
    }
    return gate;
  } catch(error) {
    const status=$("commission-status");if(status)status.textContent="委託狀態暫時無法確認";
    const form=$("order-form");if(form){let banner=$("commission-gate-message");if(!banner){banner=document.createElement("p");banner.id="commission-gate-message";form.prepend(banner);}banner.className="message error";banner.textContent="目前無法確認收件狀態，請稍後再試。";const submit=form.querySelector('button[type="submit"]');if(submit)submit.disabled=true;}
    console.error("Commission gate check failed",error);return null;
  }
}

async function loadPublic() {
  if (!db) {
    $("price-list").innerHTML = '<div class="empty">完成 Supabase 設定後，價目表會從資料庫載入。</div>';
    $("rule-list").innerHTML = '<div class="empty">尚未連接資料庫。</div>';
    $("news-list").innerHTML = '<div class="empty">尚未連接資料庫。</div>';
    $("schedule-list").innerHTML = '<div class="empty">尚未連接資料庫。</div>'; $("schedule-calendar").innerHTML="";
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
    renderContact(s);
  } else { renderContact({}); }
  await refreshCommissionGate();
  const p=prices.data||[];
  $("price-list").innerHTML=p.length?p.map(x=>{
    const paths=Array.isArray(x.image_paths)?x.image_paths:[];
    const urls=paths.map(path=>priceImageUrl(path));
    const gallery=urls.length
      ? `<div class="price-gallery"><button type="button" class="price-gallery-main" data-price-open="${esc(x.id)}" data-image-index="0" aria-label="檢視${esc(x.name)}作品"><img src="${esc(urls[0])}" alt="${esc(x.name)}作品"><span>${urls.length} 張作品 ↗</span></button>${urls.length>1?`<div class="price-gallery-thumbs">${urls.slice(1,3).map((url,i)=>`<button type="button" data-price-open="${esc(x.id)}" data-image-index="${i+1}" aria-label="檢視第 ${i+2} 張圖片"><img src="${esc(url)}" alt=""></button>`).join("")}${urls.length>3?`<button type="button" class="price-more" data-price-open="${esc(x.id)}" data-image-index="3">+${urls.length-3}</button>`:""}</div>`:""}</div>`
      : '<div class="price-gallery price-gallery-empty"><span>NO IMAGE</span></div>';
    return `<article class="card price-card">${gallery}<div class="price-card-copy"><small>${esc(x.category||"COMMISSION")}</small><h3>${esc(x.name)}</h3><strong>${esc(x.price_text)}</strong><div class="markdown-body">${renderMarkdown(x.description||"")}</div></div></article>`;
  }).join(""):'<div class="empty">目前尚無公開價目。</div>';
  window.priceGalleryItems=p;
  $("commission-type").innerHTML='<option value="">請選擇</option>'+p.map(x=>`<option>${esc(x.name)}</option>`).join("");
  $("rule-list").innerHTML=(rules.data||[]).map((x,i)=>`<article class="rule"><b>0${i+1}</b><div><h3>${esc(x.title)}</h3><div class="markdown-body">${renderMarkdown(x.body)}</div></div></article>`).join("")||'<div class="empty">目前尚無公開規則。</div>';
  $("news-list").innerHTML=(news.data||[]).map(x=>`<article class="news"><time>${dateText(x.publish_date)}</time><div><small>${esc(x.category||"公告")}</small><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p></div></article>`).join("")||'<div class="empty">目前沒有公告。</div>';
  publicScheduleItems=schedules.data||[]; renderScheduleCalendar(); renderScheduleList(publicScheduleItems);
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

  const gate=await refreshCommissionGate();
  if(!gate||!gate.isOpen){msg("order-message",gate?commissionGateText(gate):"目前無法確認收件狀態，請稍後再試。","error");return;}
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
    if(error){
      const closed=/COMMISSION_CLOSED|COMMISSION_FULL|COMMISSION_NOT_OPEN|COMMISSION_MANUAL_CLOSED/.test(error.message||"");
      msg("order-message",closed?"本次委託已停止收件或達到收件上限，請重新整理頁面確認。":"送出失敗："+error.message,"error");
      await refreshCommissionGate();return;
    }

    form.reset();
    $("order-email").value=currentUser.email||"";
    msg("order-message","✓ 委託申請已成功送出！訂單編號：「"+data.order_no+"」。你可以前往會員中心查看訂單狀態與後續進度。","success");
    message?.scrollIntoView({behavior:"smooth",block:"center"});
    await loadMyOrders();
    await refreshCommissionGate();
  } catch(error) {
    msg("order-message","送出時發生問題："+(error?.message||"請稍後再試。"),"error");
  } finally {
    if(submitButton)submitButton.innerHTML='送出委託申請 <span>→</span>';
    await refreshCommissionGate();
  }
});

async function loadMyOrders(){
  if(!currentUser||!db)return;
  const {data,error}=await db.from("orders").select("*,progress_updates(*)").eq("user_id",currentUser.id).order("created_at",{ascending:false});
  if(error){$("my-orders").innerHTML='<p class="message error">無法載入訂單。</p>';return;}
  $("my-orders").innerHTML=data.length?data.map(o=>`<article class="order-card"><div class="order-top"><b>${esc(o.order_no)}</b><span class="status-pill">${esc(orderStatusText(o.status))}</span></div><h3>${esc(o.commission_type)}</h3><p>${esc(o.description)}</p><div class="order-meta">報價：${o.quoted_price==null?"尚未報價":"NT$ "+Number(o.quoted_price).toLocaleString("zh-TW")}　｜　付款：${esc(paymentStatusText(o.payment_status))}</div><div class="order-meta">預計交期：${dateText(o.deadline)}</div><div class="progress">${(o.progress_updates||[]).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).map(u=>`<p><b>${esc(orderStatusText(u.stage))}</b> · ${esc(u.note||"")}</p>`).join("")}</div></article>`).join(""):'<div class="empty">目前還沒有委託紀錄。</div>';
}

document.querySelectorAll(".admin-tabs button").forEach(b=>b.onclick=async()=>{document.querySelectorAll(".admin-tabs button").forEach(x=>x.classList.remove("active"));b.classList.add("active");activeAdminTab=b.dataset.tab;await loadAdminTab();});
async function loadAdminTab(){
  if(!isAdmin)return;
  const root=$("admin-content");
  if(activeAdminTab==="orders"){
    const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false});
    if(error){root.textContent=error.message;return;}
const statusLabels = {submitted:"已提交",reviewing:"審核中",accepted:"已接受",rejected:"已拒絕",drafting:"繪製中",waiting_approval:"等待確認",finalizing:"完稿中",delivered:"已交付",cancelled:"已取消"};const paymentLabels={unconfirmed:"尚未確認",unpaid:"尚未付款",deposit_paid:"已付訂金",paid:"已全額付款",refunded:"已退款"};
root.innerHTML=`<h3>所有委託（${data.length}）</h3>`+(data.map(o=>`<article class="admin-order"><div><b>${esc(o.order_no)}｜${esc(o.client_name)}</b><p>${esc(o.email)} · ${esc(o.commission_type)} · ${esc(formatDateTime(o.created_at))}</p><p>${esc(o.description)}</p></div><div class="admin-fields"><select data-status="${o.id}">${Object.entries(statusLabels).map(([v,label])=>`<option ${o.status===v?"selected":""} value="${v}">${label}</option>`).join("")}</select><input type="number" min="0" placeholder="報價金額" data-price="${o.id}" value="${o.quoted_price??""}"><select data-payment="${o.id}">${Object.entries(paymentLabels).map(([v,label])=>`<option value="${v}" ${o.payment_status===v?"selected":""}>${label}</option>`).join("")}</select><button class="small-button" data-save-order="${o.id}">儲存</button><input placeholder="進度備註" data-note="${o.id}"><button class="small-button secondary" data-progress="${o.id}">新增進度</button><button type="button" class="small-button danger" data-delete-order="${o.id}">刪除委託</button></div></article>`).join("")||'<p>目前沒有委託。</p>');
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
    const {data,error}=await db.from("prices").select("*").order("sort_order");
    if(error){root.innerHTML=`<p class="message error">無法載入價目：${esc(error.message)}</p>`;return;}
    root.innerHTML=`<h3>價目表管理</h3><p class="message">每個價目都能上傳多張圖片。說明欄支援 Markdown（**粗體**、*斜體*、標題、清單、引用及 [超連結](https://example.com)）。建議使用 JPG、PNG 或 WebP，單張圖片上限 8 MB。</p><form id="price-add" class="admin-form"><input name="name" required placeholder="項目名稱"><input name="price_text" required placeholder="價格，例如 NT$ 800 起"><textarea name="description" rows="5" placeholder="說明（可使用 Markdown）"></textarea><input name="category" placeholder="分類"><button class="small-button">新增項目</button></form>`+(data||[]).map(x=>{
      const paths=Array.isArray(x.image_paths)?x.image_paths:[];
      return `<section class="price-manage-card" data-sort-row="price" data-sort-id="${esc(x.id)}"><div class="price-manage-head"><strong>${esc(x.name)}｜${esc(x.price_text)}</strong><div class="sort-controls"><button type="button" class="small-button secondary" data-move-price="${esc(x.id)}" data-sort-delta="-1" ${data.indexOf(x)===0?"disabled":""} aria-label="價目上移">↑</button><button type="button" class="small-button secondary" data-move-price="${esc(x.id)}" data-sort-delta="1" ${data.indexOf(x)===data.length-1?"disabled":""} aria-label="價目下移">↓</button><button type="button" class="small-button secondary" data-toggle-price-edit="${esc(x.id)}">編輯內容</button><button type="button" class="small-button danger" data-delete-price="${esc(x.id)}">刪除價目</button></div></div><form class="admin-form inline-edit-form hidden" data-price-edit-form="${esc(x.id)}"><input name="name" required aria-label="項目名稱" value="${esc(x.name)}"><input name="price_text" required aria-label="價格" value="${esc(x.price_text)}"><input name="category" aria-label="分類" value="${esc(x.category||"")}" placeholder="分類"><textarea name="description" aria-label="說明（支援 Markdown）" placeholder="說明（可使用 Markdown）">${esc(x.description||"")}</textarea><button class="small-button">儲存價目修改</button></form><label class="price-upload-label">新增作品圖片（可多選）<input type="file" accept="image/*" multiple data-price-files="${esc(x.id)}"></label><div class="price-admin-gallery">${paths.map((path,i)=>`<div class="price-admin-image"><img src="${esc(priceImageUrl(path))}" alt="${esc(x.name)}圖片 ${i+1}"><div><button type="button" class="small-button secondary" data-image-move="${esc(x.id)}" data-image-index="${i}" data-image-delta="-1" ${i===0?"disabled":""}>←</button><button type="button" class="small-button secondary" data-image-move="${esc(x.id)}" data-image-index="${i}" data-image-delta="1" ${i===paths.length-1?"disabled":""}>→</button><button type="button" class="small-button danger" data-image-delete="${esc(x.id)}" data-image-index="${i}">移除</button></div></div>`).join("")||'<span class="message">尚未上傳圖片。</span>'}</div><button type="button" class="small-button" data-upload-price="${esc(x.id)}">上傳選取圖片</button></section>`;
    }).join("")||'<p class="empty">目前沒有價目項目。</p>';
    $("price-add").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const next=(data||[]).reduce((n,x)=>Math.max(n,Number(x.sort_order)||0),0)+1;const {error}=await db.from("prices").insert({name:f.get("name"),price_text:f.get("price_text"),description:f.get("description"),category:f.get("category"),sort_order:next,image_paths:[],is_active:true});if(error)alert(error.message);else await loadAdminTab();};
    root.querySelectorAll("[data-toggle-price-edit]").forEach(btn=>btn.onclick=()=>{const form=root.querySelector(`[data-price-edit-form="${btn.dataset.togglePriceEdit}"]`);form?.classList.toggle("hidden");});
    root.querySelectorAll("[data-price-edit-form]").forEach(form=>form.onsubmit=async e=>{e.preventDefault();const id=form.dataset.priceEditForm;const f=new FormData(form);const {error}=await db.from("prices").update({name:f.get("name").trim(),price_text:f.get("price_text").trim(),category:f.get("category").trim(),description:f.get("description").trim()}).eq("id",id);if(error)alert("價目修改失敗："+error.message);else{alert("價目已更新。");await loadAdminTab();await loadPublic();}});
    root.querySelectorAll("[data-upload-price]").forEach(btn=>btn.onclick=async()=>{
      const id=btn.dataset.uploadPrice, input=root.querySelector(`[data-price-files="${id}"]`), files=Array.from(input?.files||[]);
      if(!files.length){alert("請先選擇要上傳的圖片。");return;}
      const record=(data||[]).find(x=>String(x.id)===String(id)); if(!record)return;
      const paths=Array.isArray(record.image_paths)?[...record.image_paths]:[]; const uploaded=[];
      btn.disabled=true;btn.textContent="上傳中…";
      try{
        for(const file of files){
          if(!file.type.startsWith("image/")){throw new Error(`${file.name} 不是圖片檔。`);}
          if(file.size>8*1024*1024){throw new Error(`${file.name} 超過 8 MB，請縮小後再上傳。`);}
          const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"-");
          const path=`${id}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
          const {error:uploadError}=await db.storage.from("price-images").upload(path,file,{contentType:file.type,upsert:false});
          if(uploadError)throw uploadError;
          uploaded.push(path);paths.push(path);
        }
        const {error:updateError}=await db.from("prices").update({image_paths:paths}).eq("id",id);
        if(updateError){await db.storage.from("price-images").remove(uploaded);throw updateError;}
        await loadAdminTab();
      }catch(err){alert("圖片上傳失敗："+(err?.message||"請稍後再試。"));btn.disabled=false;btn.textContent="上傳選取圖片";}
    });
    root.querySelectorAll("[data-image-delete]").forEach(btn=>btn.onclick=async()=>{
      const record=(data||[]).find(x=>String(x.id)===String(btn.dataset.imageDelete));if(!record)return;
      const paths=Array.isArray(record.image_paths)?[...record.image_paths]:[];const index=Number(btn.dataset.imageIndex);const removed=paths.splice(index,1)[0];
      const {error}=await db.from("prices").update({image_paths:paths}).eq("id",record.id);
      if(error){alert("更新圖片清單失敗："+error.message);return;}
      if(removed){const {error:storageError}=await db.storage.from("price-images").remove([removed]);if(storageError)alert("圖片已從價目移除，但 Storage 清理失敗："+storageError.message);}
      await loadAdminTab();
    });
    root.querySelectorAll("[data-image-move]").forEach(btn=>btn.onclick=async()=>{
      const record=(data||[]).find(x=>String(x.id)===String(btn.dataset.imageMove));if(!record)return;
      const paths=Array.isArray(record.image_paths)?[...record.image_paths]:[];const index=Number(btn.dataset.imageIndex),next=index+Number(btn.dataset.imageDelta);
      if(next<0||next>=paths.length)return;[paths[index],paths[next]]=[paths[next],paths[index]];
      const {error}=await db.from("prices").update({image_paths:paths}).eq("id",record.id);
      if(error)alert("調整圖片順序失敗："+error.message);else await loadAdminTab();
    });
    root.querySelectorAll("[data-delete-price]").forEach(btn=>btn.onclick=async()=>{
      const record=(data||[]).find(x=>String(x.id)===String(btn.dataset.deletePrice));if(!record)return;
      if(!confirm("確定刪除此價目及其圖片？此操作無法復原。"))return;
      const {error}=await db.from("prices").delete().eq("id",record.id);
      if(error){alert("刪除失敗："+error.message);return;}
      const paths=Array.isArray(record.image_paths)?record.image_paths:[];
      if(paths.length){const {error:storageError}=await db.storage.from("price-images").remove(paths);if(storageError)alert("價目已刪除，但部分圖片未能清理："+storageError.message);}
      await loadAdminTab();await loadPublic();
    });
    root.querySelectorAll("[data-move-price]").forEach(btn=>btn.onclick=async()=>{
      await moveOrderedItem("prices",data,btn.dataset.movePrice,Number(btn.dataset.sortDelta));
    });
  } else if(activeAdminTab==="rules"){
    const {data,error}=await db.from("rules").select("*").order("sort_order");
    if(error){root.innerHTML=`<p class="message error">無法載入規則：${esc(error.message)}</p>`;return;}
    root.innerHTML=`<h3>委託規則管理</h3><p class="message">規則內容支援 Markdown：# 標題、**粗體**、*斜體*、清單、引用及 [超連結](https://example.com)。使用 ↑／↓ 調整前台順序。</p><form id="rule-add" class="admin-form"><input name="title" required placeholder="規則標題"><textarea name="body" required rows="7" placeholder="# 規則標題\n**重要提醒**\n- 第一項\n- 第二項\n[參考連結](https://example.com)"></textarea><button class="small-button">新增規則</button></form>`+(data||[]).map((x,i)=>`<section class="manage-row rule-manage-row" data-sort-row="rule" data-sort-id="${esc(x.id)}"><div class="rule-manage-copy"><strong>${esc(x.title)}</strong><div class="markdown-body">${renderMarkdown(x.body)}</div></div><div class="sort-controls"><button type="button" class="small-button secondary" data-move-rule="${esc(x.id)}" data-sort-delta="-1" ${i===0?"disabled":""} aria-label="規則上移">↑</button><button type="button" class="small-button secondary" data-move-rule="${esc(x.id)}" data-sort-delta="1" ${i===(data||[]).length-1?"disabled":""} aria-label="規則下移">↓</button><button type="button" class="small-button secondary" data-toggle-rule-edit="${esc(x.id)}">編輯</button><button type="button" class="small-button danger" data-delete-rule="${esc(x.id)}">刪除</button></div><form class="admin-form inline-edit-form hidden" data-rule-edit-form="${esc(x.id)}"><input name="title" required value="${esc(x.title)}"><textarea name="body" required rows="8">${esc(x.body)}</textarea><button class="small-button">儲存規則修改</button></form></section>`).join("")||'<p class="empty">目前沒有規則。</p>';
    $("rule-add").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const next=(data||[]).reduce((n,x)=>Math.max(n,Number(x.sort_order)||0),0)+1;const {error}=await db.from("rules").insert({title:f.get("title").trim(),body:f.get("body"),sort_order:next,is_published:true});if(error)alert("新增規則失敗："+error.message);else{await loadAdminTab();await loadPublic();}};
    root.querySelectorAll("[data-toggle-rule-edit]").forEach(btn=>btn.onclick=()=>root.querySelector(`[data-rule-edit-form="${btn.dataset.toggleRuleEdit}"]`)?.classList.toggle("hidden"));
    root.querySelectorAll("[data-rule-edit-form]").forEach(form=>form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form);const {error}=await db.from("rules").update({title:f.get("title").trim(),body:f.get("body")}).eq("id",form.dataset.ruleEditForm);if(error)alert("規則修改失敗："+error.message);else{alert("規則已更新。");await loadAdminTab();await loadPublic();}});
    root.querySelectorAll("[data-delete-rule]").forEach(b=>b.onclick=async()=>{if(confirm("確定刪除此規則？")){const {error}=await db.from("rules").delete().eq("id",b.dataset.deleteRule);if(error)alert(error.message);else{await loadAdminTab();await loadPublic();}}});
    root.querySelectorAll("[data-move-rule]").forEach(btn=>btn.onclick=async()=>{await moveOrderedItem("rules",data,btn.dataset.moveRule,Number(btn.dataset.sortDelta));});
  } else if(activeAdminTab==="news"||activeAdminTab==="schedule"){
    const news=activeAdminTab==="news", table=news?"announcements":"schedules";
    const {data,error}=await db.from(table).select("*").order(news?"created_at":"start_date",{ascending:news?false:true});
    if(error){root.innerHTML=`<p class="message error">無法載入${news?"公告":"日程"}：${esc(error.message)}</p>`;return;}
    root.innerHTML=`<h3>${news?"公告管理":"日程管理"}</h3>${news?"":'<p class="message">可設定單日或連續日期區間；可編輯既有日程，也能調整是否公開。</p>'}<form id="content-add" class="admin-form"><input name="title" required placeholder="標題"><label>${news?"發布日期":"開始日期"}<input name="${news?"publish_date":"start_date"}" type="date" ${news?"":"required"}></label>${news?"":'<label>結束日期<input name="end_date" type="date" required></label>'}<input name="${news?"category":"status"}" placeholder="${news?"分類":"狀態"}"><textarea name="${news?"body":"description"}" placeholder="內容"></textarea><button class="small-button">新增並發布</button></form>`+(data||[]).map(x=>{const dateLabel=news?dateText(x.publish_date):`${dateText(x.start_date)}${x.end_date&&x.end_date!==x.start_date?` – ${dateText(x.end_date)}`:""}`;return `<section class="manage-row content-manage-row"><div><strong>${esc(x.title)}</strong><small class="schedule-admin-date">${esc(dateLabel)}${!news&&!x.is_published?" · 未公開":""}</small></div><div class="sort-controls">${news?"":`<button type="button" class="small-button secondary" data-toggle-schedule-edit="${esc(x.id)}">編輯</button>`}<button type="button" class="small-button danger" data-delete-content="${esc(x.id)}">刪除</button></div>${news?"":`<form class="admin-form inline-edit-form hidden" data-schedule-edit-form="${esc(x.id)}"><input name="title" required value="${esc(x.title)}" placeholder="標題"><label>開始日期<input name="start_date" type="date" required value="${esc(x.start_date||"")}"></label><label>結束日期<input name="end_date" type="date" required value="${esc(x.end_date||x.start_date||"")}"></label><input name="status" value="${esc(x.status||"")}" placeholder="狀態"><textarea name="description" placeholder="內容">${esc(x.description||"")}</textarea><label class="inline-check"><input type="checkbox" name="is_published" ${x.is_published?"checked":""}> 公開顯示</label><button class="small-button">儲存日程修改</button></form>`}</section>`;}).join("")||`<p class="empty">目前沒有${news?"公告":"日程"}。</p>`;
    $("content-add").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const start=f.get("start_date"),end=f.get("end_date");if(!news&&start&&end<start){alert("結束日期不能早於開始日期。");return;}const row={title:f.get("title").trim(),[news?"publish_date":"start_date"]:f.get(news?"publish_date":"start_date")||null,...(!news?{end_date:end||null}:{}),[news?"category":"status"]:f.get(news?"category":"status"),[news?"body":"description"]:f.get(news?"body":"description"),is_published:true};const {error}=await db.from(table).insert(row);if(error)alert(error.message);else{await loadAdminTab();await loadPublic();}};
    root.querySelectorAll("[data-toggle-schedule-edit]").forEach(btn=>btn.onclick=()=>root.querySelector(`[data-schedule-edit-form="${btn.dataset.toggleScheduleEdit}"]`)?.classList.toggle("hidden"));
    root.querySelectorAll("[data-schedule-edit-form]").forEach(form=>form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form),start=f.get("start_date"),end=f.get("end_date");if(end<start){alert("結束日期不能早於開始日期。");return;}const row={title:f.get("title").trim(),start_date:start,end_date:end,status:f.get("status").trim(),description:f.get("description"),is_published:f.has("is_published")};const {error}=await db.from("schedules").update(row).eq("id",form.dataset.scheduleEditForm);if(error)alert("日程修改失敗："+error.message);else{alert("日程已更新。");await loadAdminTab();await loadPublic();}});
    root.querySelectorAll("[data-delete-content]").forEach(b=>b.onclick=async()=>{if(confirm("確定刪除？")){const {error}=await db.from(table).delete().eq("id",b.dataset.deleteContent);if(error)alert(error.message);else{await loadAdminTab();await loadPublic();}}});
  } else if(activeAdminTab==="contact"){
    const {data,error}=await db.from("site_settings").select("*").eq("id",1).maybeSingle();
    if(error){root.innerHTML=`<p class="message error">無法讀取聯絡資訊：${esc(error.message)}</p>`;return;}
    root.innerHTML=`<h3>聯絡方式管理</h3><p class="message">填寫後會顯示在網站前台的 Contact 區塊。留空的欄位不會顯示；網址請使用 https:// 開頭。</p><form id="contact-form" class="admin-form contact-admin-form"><label>Threads 網址<input name="contact_threads" type="url" placeholder="https://www.threads.com/@yourname" value="${esc(data?.contact_threads||"")}"></label><label>Facebook 網址<input name="contact_facebook" type="url" placeholder="https://www.facebook.com/yourpage" value="${esc(data?.contact_facebook||"")}"></label><label>Gmail 聯絡信箱<input name="contact_email" type="email" placeholder="you@example.com" value="${esc(data?.contact_email||"")}"></label><label>Discord 群組邀請網址<input name="contact_discord" type="url" placeholder="https://discord.gg/yourinvite" value="${esc(data?.contact_discord||"")}"></label><button class="small-button">儲存聯絡方式</button></form>`;
    // If this is the first setup, prefill the owner's supplied public contact details.
    const form=$("contact-form");
    if(!data?.contact_threads)form.elements.contact_threads.value="https://www.threads.com/@stringer_supreme?hl=zh-tw";
    if(!data?.contact_facebook)form.elements.contact_facebook.value="https://www.facebook.com/zhai.xing.432971";
    if(!data?.contact_email)form.elements.contact_email.value="yophiel333@gmail.com";
    if(!data?.contact_discord)form.elements.contact_discord.value="https://discord.gg/FuAqZNxBuF";
    form.onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const row={id:1,contact_threads:f.get("contact_threads").trim(),contact_facebook:f.get("contact_facebook").trim(),contact_email:f.get("contact_email").trim(),contact_discord:f.get("contact_discord").trim()};const {error}=await db.from("site_settings").update(row).eq("id",1);alert(error?"儲存失敗："+error.message:"聯絡方式已儲存。");if(!error){await loadPublic();}};
  } else {
    const {data}=await db.from("site_settings").select("*").eq("id",1).single();
    root.innerHTML=`<h3>網站設定</h3><form id="settings-form" class="admin-form"><label>繪師／工作室名稱<input name="artist_name" value="${esc(data?.artist_name||"")}"></label><label>首頁主標題<input name="hero_title" value="${esc(data?.hero_title||"把你的想像，")}"></label><label>首頁副標題<input name="hero_subtitle" value="${esc(data?.hero_subtitle||"交給我來描繪。")}"></label><label>簡介<textarea name="intro">${esc(data?.intro||"")}</textarea></label><label>委託狀態文字<input name="commission_status" value="${esc(data?.commission_status||"開放委託")}"></label><hr><h3>委託開放排程</h3><p class="message">時間皆以台灣時間（UTC+8）計算。日期留空代表不限制該項目。</p><label>開放時間<input name="commission_open_at" type="datetime-local" value="${esc(taipeiDateTimeInput(data?.commission_open_at))}"></label><label>關閉時間<input name="commission_close_at" type="datetime-local" value="${esc(taipeiDateTimeInput(data?.commission_close_at))}"></label><label>最多收件張數<input name="commission_order_limit" type="number" min="1" step="1" placeholder="留空代表不限張數" value="${data?.commission_order_limit==null?"":esc(data.commission_order_limit)}"></label><label>本次已收件張數<input name="commission_received_count" type="number" min="0" step="1" value="${Number(data?.commission_received_count)||0}"></label><p class="message">新一輪開放時，可將「本次已收件張數」重設為 0。刪除訂單不會自動扣回收件數。</p><label class="inline-check"><input type="checkbox" name="commission_manual_closed" ${data?.commission_manual_closed?"checked":""}> 手動暫停收件</label><p class="message">達到收件上限或關閉時間後，系統會自動停止新委託。修改時間或上限即可調整下一次開放。</p><button class="small-button">儲存網站設定</button></form>`;
    $("settings-form").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const open=f.get("commission_open_at"),close=f.get("commission_close_at"),limit=f.get("commission_order_limit");if(open&&close&&new Date(`${open}:00+08:00`)>=new Date(`${close}:00+08:00`)){alert("關閉時間必須晚於開放時間。");return;}if(limit&&(!Number.isInteger(Number(limit))||Number(limit)<1)){alert("收件上限請填寫大於 0 的整數。");return;}const received=f.get("commission_received_count");if(!Number.isInteger(Number(received))||Number(received)<0){alert("已收件張數請填寫 0 或正整數。");return;}const row={artist_name:f.get("artist_name"),hero_title:f.get("hero_title"),hero_subtitle:f.get("hero_subtitle"),intro:f.get("intro"),commission_status:f.get("commission_status"),commission_open_at:inputDateTimeToIso(open),commission_close_at:inputDateTimeToIso(close),commission_order_limit:limit?Number(limit):null,commission_received_count:Number(received),commission_manual_closed:f.has("commission_manual_closed")};const {error}=await db.from("site_settings").update(row).eq("id",1);alert(error?"儲存失敗："+error.message:"設定已儲存");if(!error){await loadPublic();await loadAdminTab();}};
  }
}

async function moveOrderedItem(table, rows, id, delta) {
  const ordered=[...(rows||[])].sort((a,b)=>(Number(a.sort_order)||0)-(Number(b.sort_order)||0));
  const index=ordered.findIndex(x=>String(x.id)===String(id)), target=index+delta;
  if(index<0||target<0||target>=ordered.length)return;
  [ordered[index],ordered[target]]=[ordered[target],ordered[index]];
  // Normalize the full sequence so older rows with empty/duplicate sort_order values
  // also become deterministic after the first reorder.
  for(let i=0;i<ordered.length;i++){
    const {error}=await db.from(table).update({sort_order:i+1}).eq("id",ordered[i].id);
    if(error){alert("調整順序失敗："+error.message);return;}
  }
  await loadAdminTab();
  await loadPublic();
}

function priceImageUrl(path){
  if(!db||!path)return "";
  return db.storage.from("price-images").getPublicUrl(path).data.publicUrl;
}
let activePriceImages=[],activePriceImageIndex=0;
function openPriceLightbox(priceId,index){
  const item=(window.priceGalleryItems||[]).find(x=>String(x.id)===String(priceId));
  if(!item)return;
  activePriceImages=(Array.isArray(item.image_paths)?item.image_paths:[]).map(priceImageUrl);
  if(!activePriceImages.length)return;
  activePriceImageIndex=Math.max(0,Math.min(Number(index)||0,activePriceImages.length-1));
  renderPriceLightbox();$("price-lightbox").classList.remove("hidden");document.body.style.overflow="hidden";
}
function renderPriceLightbox(){
  const item=(window.priceGalleryItems||[]).find(x=>String(x.id)===String($("price-lightbox").dataset.priceId));
  $("price-lightbox-image").src=activePriceImages[activePriceImageIndex]||"";
  $("price-lightbox-title").textContent=item?.name||"委託作品";
  $("price-lightbox-meta").textContent=`${activePriceImageIndex+1} / ${activePriceImages.length}`;
  $("price-lightbox-prev").disabled=activePriceImageIndex===0;
  $("price-lightbox-next").disabled=activePriceImageIndex===activePriceImages.length-1;
}
document.addEventListener("click",e=>{
  const trigger=e.target.closest("[data-price-open]");
  if(trigger){const id=trigger.dataset.priceOpen;$("price-lightbox").dataset.priceId=id;openPriceLightbox(id,trigger.dataset.imageIndex);}
});
$("price-lightbox-close").onclick=()=>{$("price-lightbox").classList.add("hidden");$("price-lightbox-image").src="";document.body.style.overflow="";};
$("price-lightbox-prev").onclick=()=>{if(activePriceImageIndex>0){activePriceImageIndex--;renderPriceLightbox();}};
$("price-lightbox-next").onclick=()=>{if(activePriceImageIndex<activePriceImages.length-1){activePriceImageIndex++;renderPriceLightbox();}};
$("price-lightbox").addEventListener("click",e=>{if(e.target===$("price-lightbox"))$("price-lightbox-close").click();});
document.addEventListener("keydown",e=>{if($("price-lightbox").classList.contains("hidden"))return;if(e.key==="Escape")$("price-lightbox-close").click();if(e.key==="ArrowLeft")$("price-lightbox-prev").click();if(e.key==="ArrowRight")$("price-lightbox-next").click();});

$("schedule-show-all")?.addEventListener("click",()=>{selectedScheduleDate=null;renderScheduleCalendar();renderScheduleList(publicScheduleItems);});

loadPublic();
if(db) refreshSession();
else { $("auth-message").textContent="請先依照 README.md 建立 Supabase 專案並設定 config.js。"; }
