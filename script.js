const $ = (id) => document.getElementById(id);
const d = SITE_DATA;
$("artist-name").textContent = d.artistName;
$("footer-name").textContent = d.artistName;
$("hero-eyebrow").textContent = d.heroEyebrow;
$("hero-title").innerHTML = d.heroTitle;
$("hero-description").textContent = d.heroDescription;
$("open-status").textContent = d.status;
$("status-note").textContent = d.statusNote;
$("schedule-note").textContent = d.scheduleNote;
$("contact-description").textContent = d.contactDescription;
$("contact-button").href = d.contactUrl;
$("contact-alt").textContent = d.contactAlt;
$("year").textContent = new Date().getFullYear();

$("price-list").innerHTML = d.prices.map((p, i) => `
  <article class="price-card ${i === 1 ? "featured" : ""}">
    <div class="card-number">0${i + 1}</div><h3>${p.name}</h3><div class="price">${p.price}</div>
    <p>${p.description}</p><div class="tags">${(p.tags || []).map(t => `<span>${t}</span>`).join("")}</div>
  </article>`).join("");

$("rules-list").innerHTML = d.rules.map((r, i) => `
  <article class="rule-item"><span class="rule-number">0${i + 1}</span>
  <div><h3>${r.title}</h3><p>${r.body}</p></div></article>`).join("");

$("news-list").innerHTML = d.news.map(n => `
  <article class="news-item"><time>${n.date}</time><div><span class="news-label">${n.label}</span><h3>${n.title}</h3><p>${n.body}</p></div><span class="news-arrow">↗</span></article>`).join("");

$("schedule-list").innerHTML = d.schedule.map(s => `
  <article class="schedule-item"><div class="schedule-period">${s.period}</div>
  <div class="schedule-content"><h3>${s.title}</h3><p>${s.detail}</p></div>
  <span class="schedule-state">${s.state}</span></article>`).join("");

$("menu-toggle").addEventListener("click", () => $("nav").classList.toggle("show"));
document.querySelectorAll("#nav a").forEach(a => a.addEventListener("click", () => $("nav").classList.remove("show")));