const CATS = {
"membership": { name: "会员代充", icon: "👑", sub: "ChatGPT / Claude / Gemini 等大模型会员代充、成品号、合租，带价格"},
"relay": { name: "API中转", icon: "🔁", sub: "国内团队运营的 API 中转站，倍率计费、支付宝/微信充值"},
"aggregator": { name: "国际聚合", icon: "🌐", sub: "国际 API 聚合/网关与模型云平台，一个 Key 调用多家模型"}
};
const SITE_URL = "https://jxsite.github.io/ai-nav/";
const REPO = "https://github.com/jxsite/ai-nav";
const PAGE_SIZE = 30;
/* 约算汇率（仅供价格排序与参考显示，实际以各站标价为准） */
const RATE = { CNY: 1, USD: 7.2, EUR: 7.8, GBP: 9.1, JPY: 0.048, HKD: 0.92, TWD: 0.23, PKR: 0.026, INR: 0.086, BDT: 0.06, VND: 0.00029, PHP: 0.12, MYR: 1.55, SGD: 5.35, IDR: 0.00045, THB: 0.21 };
const MODELS = ["ChatGPT Plus", "ChatGPT Pro", "Claude Pro", "Claude Max", "Gemini", "Midjourney", "其他"];
let view = "all", query = "", page = 1;
let modelSel = "ChatGPT Plus", modelSort = "price";

function scoreClass(s){ return s >= 80 ? "s-high" : s >= 55 ? "s-mid" : "s-low"; }
function hostOf(u){ try { return new URL(u).host; } catch(e){ return u; } }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

function modelOf(name){
const s = String(name || "").toLowerCase();
if (/midjourney|mid journey/.test(s)) return "Midjourney";
if (/gemini|google ai/.test(s)) return "Gemini";
if (/claude/.test(s) && /max/.test(s) && !/pro\/max/.test(s)) return "Claude Max";
if (/claude/.test(s)) return "Claude Pro";
if (/chatgpt pro|gpt pro|chatgpt\s*\d+x/.test(s)) return "ChatGPT Pro";
if (/plus/.test(s)) return "ChatGPT Plus";
return "其他";
}
function cnyOf(o){ return o.price * (RATE[o.currency] || 1); }
function fmtPrice(o){
const p = (Math.round(o.price * 100) / 100).toString();
if (o.currency === "CNY") return "¥" + p;
return esc(o.currency) + " " + p;
}
function fmtCny(o){
if (o.currency === "CNY") return "";
const v = cnyOf(o);
return "≈¥" + (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10);
}
/* 全部在售报价（下线站不参与价格/模型排行） */
function allOffers(){
const rows = [];
SITES.forEach(s => {
if (s.status === "down") return;
(s.offers || []).forEach(o => rows.push({ site: s, offer: o, model: modelOf(o.name), cny: cnyOf(o) }));
});
return rows;
}

function tweetText(s){
const d = s.desc.length > 36 ? s.desc.slice(0, 36) + "…" : s.desc;
return `${s.name}｜${d} ${s.url} 可靠度${s.score}/100 👉 ${SITE_URL}`;
}
function toast(msg){
const t = document.getElementById("toast");
t.textContent = msg; t.classList.add("show");
setTimeout(() => t.classList.remove("show"), 1800);
}
function copyText(txt, okMsg){
const done = () => toast(okMsg || "已复制，去 X 粘贴发布吧");
if (navigator.clipboard && navigator.clipboard.writeText){
navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done));
} else fallbackCopy(txt, done);
}
function fallbackCopy(txt, done){
const ta = document.createElement("textarea");
ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
document.body.appendChild(ta); ta.select();
try { document.execCommand("copy"); done(); } catch(e){ toast("复制失败，请长按复制"); }
document.body.removeChild(ta);
}
function copyTweet(i){ copyText(tweetText(SITES[i])); }

function sortedSites(list){
return list.slice().sort((a, b) => {
const da = a.status === "down" ? 1 : 0, db = b.status === "down" ? 1 : 0;
if (da !== db) return da - db;
if (b.score !== a.score) return b.score - a.score;
return String(b.verified || "").localeCompare(String(a.verified || ""));
});
}
function matchQuery(s){
if (!query) return true;
const offers = (s.offers || []).map(o => o.name).join(" ");
const hay = (s.name + " " + s.desc + " " + s.url + " " + (s.models || "") + " " + (s.tags || []).join(" ") + " " + offers).toLowerCase();
return hay.includes(query.toLowerCase());
}
function matchOffer(r){
if (!query) return true;
const hay = (r.site.name + " " + r.offer.name + " " + r.model + " " + r.site.url).toLowerCase();
return hay.includes(query.toLowerCase());
}

function cardHtml(s, rank){
const i = SITES.indexOf(s);
const chips = (s.tags || []).map(t => `<span class="chip">${esc(t)}</span>`).join("");
const down = s.status === "down" ? `<div class="risk">⚠️ 已连续 ${s.down_days || 1} 天无法访问</div>` : "";
const risk = s.risks ? `<div class="risk">⚠️ ${esc(s.risks)}</div>` : "";
const pricing = s.pricing ? `<div class="meta">计费：<b>${esc(s.pricing)}</b></div>` : "";
const offers = (s.offers && s.offers.length) ? `<div class="offers">` + s.offers.map(o => `<span class="offer">${esc(o.name)} <b>${fmtPrice(o)}</b></span>`).join("") + `</div>` : "";
const pay = s.pay ? `<div class="meta">支付：${esc(s.pay)}</div>` : "";
const models = s.models ? `<div class="meta">模型：${esc(s.models)}</div>` : "";
return `<article class="card">
<div class="chead">
<div class="c-icon">${CATS[s.cat] ? CATS[s.cat].icon : "🔌"}</div>
<div class="c-names">
<div class="c-name">${esc(s.name)}</div>
<div class="c-sub">${CATS[s.cat] ? CATS[s.cat].name : ""} · ${esc(hostOf(s.url))}</div>
</div>
<span class="score ${scoreClass(s.score)}">可靠度 ${s.score}</span>
</div>
<div class="desc">${esc(s.desc)}</div>
${models}${pricing}${offers}${pay}
${chips ? `<div class="chips">${chips}</div>` : ""}
${down}${risk}
<div class="verified">第 ${rank} 名 · 最近验证 ${esc(s.verified || "")}</div>
<div class="actions">
<a class="btn-visit" href="${esc(s.url)}" target="_blank" rel="noopener nofollow">访问网站</a>
<button class="btn-tweet" onclick="copyTweet(${i})">复制推文</button>
</div>
</article>`;
}
function offerRowHtml(r, rank){
const s = r.site, o = r.offer;
return `<div class="orow">
<div class="o-rank">${rank}</div>
<div class="o-main">
<div class="o-name">${esc(o.name)}<span class="o-model">${esc(r.model)}</span></div>
<div class="o-site"><a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.name)}</a> · ${esc(hostOf(s.url))} · <span class="score ${scoreClass(s.score)}">可靠度 ${s.score}</span></div>
</div>
<div class="o-price"><b>${fmtPrice(o)}</b>${fmtCny(o) ? `<span>${fmtCny(o)}</span>` : ""}</div>
</div>`;
}
function pagerHtml(total){
const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
if (pages <= 1) return "";
let btns = `<button ${page <= 1 ? "disabled" : ""} onclick="gotoPage(${page - 1})">上一页</button>`;
for (let p = 1; p <= pages; p++){
btns += `<button class="${p === page ? "active" : ""}" onclick="gotoPage(${p})">${p}</button>`;
}
btns += `<button ${page >= pages ? "disabled" : ""} onclick="gotoPage(${page + 1})">下一页</button>`;
return `<div class="pager">${btns}<span class="p-info">第 ${page} / ${pages} 页 · 共 ${total} 条 · 每页 ${PAGE_SIZE} 条</span></div>`;
}
function pageSlice(list){
const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
if (page > pages) page = pages;
if (page < 1) page = 1;
return list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
}


function pinnedHTML(){
const today = new Date().toISOString().slice(0,10);
const top = SITES.filter(s => s.pinned_until && s.pinned_until >= today && s.status !== "down");
if (!top.length) return "";
return `<section class="cat"><h2>📌 置顶推荐 <span class="count">广告</span></h2>
<div class="feat-grid">` + top.map(s => `<article class="feat-card">
<div class="f-top"><div class="f-icon">${CATS[s.cat] ? CATS[s.cat].icon : "🔌"}</div>
<h3>${esc(s.name)}</h3><span class="f-score">可靠度 ${s.score}</span></div>
<div class="f-desc">${esc(s.desc)}</div>
<a class="f-go" href="${esc(s.url)}" target="_blank" rel="noopener nofollow">访问 ${esc(hostOf(s.url))} →</a>
</article>`).join("") + `</div></section>`;
}

function renderFeatured(){
const top = sortedSites(SITES.filter(s => s.status !== "down")).slice(0, 4);
if (!top.length) return "";
return `<section class="cat"><h2>⭐ 精选推荐 <span class="count">可靠度前 ${top.length}</span></h2>
<div class="feat-grid">` + top.map(s => `<article class="feat-card">
<div class="f-top"><div class="f-icon">${CATS[s.cat] ? CATS[s.cat].icon : "🔌"}</div>
<h3>${esc(s.name)}</h3><span class="f-score">可靠度 ${s.score}</span></div>
<div class="f-desc">${esc(s.desc)}</div>
${s.pricing ? `<div class="meta">计费：<b>${esc(s.pricing)}</b></div>` : ""}
<a class="f-go" href="${esc(s.url)}" target="_blank" rel="noopener nofollow">访问 ${esc(hostOf(s.url))} →</a>
</article>`).join("") + `</div></section>`;
}
function renderNav(){
const counts = {};
SITES.forEach(s => counts[s.cat] = (counts[s.cat] || 0) + 1);
const nav = document.getElementById("catnav");
let html = `<button class="${view === "all" ? "active" : ""}" onclick="setView('all')">全部 ${SITES.length}</button>`;
Object.keys(CATS).forEach(c => {
if (!counts[c]) return;
html += `<button class="${view === c ? "active" : ""}" onclick="setView('${c}')">${CATS[c].icon} ${CATS[c].name} ${counts[c]}</button>`;
});
html += `<button class="${view === "price" ? "active" : ""}" onclick="setView('price')">💰 价格排行</button>`;
html += `<button class="${view === "model" ? "active" : ""}" onclick="setView('model')">🧩 按模型比价</button>`;
html += `<button onclick="document.getElementById('submit-panel').scrollIntoView({behavior:'smooth'})">📮 提交收录</button>`;
nav.innerHTML = html;
}
function renderModelChips(){
const el = document.getElementById("modelchips");
if (!el) return;
const counts = {};
allOffers().forEach(r => counts[r.model] = (counts[r.model] || 0) + 1);
el.innerHTML = `<span class="mc-label">按模型找最便宜：</span>` + MODELS.filter(m => counts[m]).map(m =>
`<button class="mchip" onclick="openModel('${m}')">${m} ${counts[m]}</button>`).join("");
}
function renderSiteList(){
let list, title, sub;
if (view === "all"){
list = sortedSites(SITES.filter(matchQuery));
title = "🏆 全部站点排行"; sub = "按可靠度从高到低";
} else {
list = sortedSites(SITES.filter(s => s.cat === view && matchQuery(s)));
title = `${CATS[view].icon} ${CATS[view].name}`; sub = CATS[view].sub;
}
if (!list.length) return `<div class="empty">没有找到匹配的网站，换个关键词试试，或在下方提交收录。</div>`;
const slice = pageSlice(list);
const base = (page - 1) * PAGE_SIZE;
return `<section class="cat"><h2>${title} <span class="count">${list.length} 站 · ${sub}</span></h2>
<div class="grid">${slice.map((s, idx) => cardHtml(s, base + idx + 1)).join("")}</div>
${pagerHtml(list.length)}</section>`;
}
function renderPriceList(){
const rows = allOffers().filter(matchOffer).sort((a, b) => a.cny - b.cny || b.site.score - a.site.score);
if (!rows.length) return `<div class="empty">没有找到匹配的报价，换个关键词试试。</div>`;
const slice = pageSlice(rows);
const base = (page - 1) * PAGE_SIZE;
return `<section class="cat"><h2>💰 价格排行 <span class="count">${rows.length} 条报价 · 价格从低到高（外币按约算汇率折人民币排序）</span></h2>
<div class="olist">${slice.map((r, idx) => offerRowHtml(r, base + idx + 1)).join("")}</div>
${pagerHtml(rows.length)}</section>`;
}
function renderModelList(){
const all = allOffers();
const counts = {};
all.forEach(r => counts[r.model] = (counts[r.model] || 0) + 1);
const chips = MODELS.filter(m => counts[m]).map(m =>
`<button class="mchip ${m === modelSel ? "active" : ""}" onclick="setModel('${m}')">${m} ${counts[m]}</button>`).join("");
let rows = all.filter(r => r.model === modelSel && matchOffer(r));
if (modelSort === "score") rows.sort((a, b) => b.site.score - a.site.score || a.cny - b.cny);
else rows.sort((a, b) => a.cny - b.cny || b.site.score - a.site.score);
const sortbar = `<div class="sortbar">
<button class="${modelSort === "price" ? "active" : ""}" onclick="setModelSort('price')">价格从低到高</button>
<button class="${modelSort === "score" ? "active" : ""}" onclick="setModelSort('score')">可靠度从高到低</button>
</div>`;
if (!rows.length) return `<section class="cat"><h2>🧩 按模型比价</h2><div class="modelchips inpage">${chips}</div>${sortbar}<div class="empty">这个模型暂时没有匹配的报价。</div></section>`;
const slice = pageSlice(rows);
const base = (page - 1) * PAGE_SIZE;
const cheapest = rows.slice().sort((a, b) => a.cny - b.cny)[0];
return `<section class="cat"><h2>🧩 ${esc(modelSel)} <span class="count">${rows.length} 条报价 · 最便宜 ${fmtPrice(cheapest.offer)}${fmtCny(cheapest.offer) ? "（" + fmtCny(cheapest.offer) + "）" : ""} @ ${esc(cheapest.site.name)}（可靠度 ${cheapest.site.score}）</span></h2>
<div class="modelchips inpage">${chips}</div>
${sortbar}
<div class="olist">${slice.map((r, idx) => offerRowHtml(r, base + idx + 1)).join("")}</div>
${pagerHtml(rows.length)}</section>`;
}
function render(){
renderNav();
renderModelChips();
document.getElementById("updated").textContent = `共收录 ${SITES.length} 站 · 数据更新于 ${UPDATED_AT} · 每日自动验证`;
const main = document.getElementById("main");
let html = "";
if (view === "all" && !query && page === 1) html += pinnedHTML() + renderFeatured();
if (view === "price") html += renderPriceList();
else if (view === "model") html += renderModelList();
else html += renderSiteList();
main.innerHTML = html;
}
function scrollToList(){
const nav = document.getElementById("catnav");
if (nav) nav.scrollIntoView({ behavior: "smooth", block: "start" });
}
function setView(v){ view = v; page = 1; render(); scrollToList(); }
function setCat(c){ setView(c); }
function openModel(m){ view = "model"; modelSel = m; modelSort = "price"; page = 1; render(); scrollToList(); }
function setModel(m){ modelSel = m; page = 1; render(); }
function setModelSort(s){ modelSort = s; page = 1; render(); }
function gotoPage(p){ page = p; render(); scrollToList(); }
function doSearch(){
query = document.getElementById("q").value.trim();
page = 1;
render();
scrollToList();
}
document.getElementById("q").addEventListener("input", e => { query = e.target.value.trim(); page = 1; render(); });
document.getElementById("q").addEventListener("keydown", e => { if (e.key === "Enter") doSearch(); });

function submitData(){
return {
name: document.getElementById("f-name").value.trim(),
url: document.getElementById("f-url").value.trim(),
cat: document.getElementById("f-cat").value,
desc: document.getElementById("f-desc").value.trim(),
contact: document.getElementById("f-contact").value.trim()
};
}
function submitSite(ev){
ev.preventDefault();
const d = submitData();
const title = encodeURIComponent(`[提交收录] ${d.name}`);
const body = encodeURIComponent(`网站名称：${d.name}\n网站地址：${d.url}\n分类：${CATS[d.cat] ? CATS[d.cat].name : d.cat}\n简介：${d.desc}\n联系方式：${d.contact}`);
window.open(`${REPO}/issues/new?title=${title}&body=${body}`, "_blank");
return false;
}
function submitByMail(){
const d = submitData();
if (!d.name || !d.url){ toast("请先填网站名称和地址"); return; }
const subject = encodeURIComponent(`[AI会员导航提交收录] ${d.name}`);
const body = encodeURIComponent(`网站名称：${d.name}\n网站地址：${d.url}\n分类：${CATS[d.cat] ? CATS[d.cat].name : d.cat}\n简介：${d.desc}\n联系方式：${d.contact}`);
location.href = `mailto:hhvip8@gmail.com?subject=${subject}&body=${body}`;
}
render();
