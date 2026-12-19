const CATS = {
"membership": { name: "会员代充", icon: "👑", sub: "ChatGPT / Claude / Gemini 等大模型会员代充、成品号、合租，带价格"},
"relay": { name: "API中转", icon: "🔁", sub: "国内团队运营的 API 中转站，倍率计费、支付宝/微信充值"},
"aggregator": { name: "国际聚合", icon: "🌐", sub: "国际 API 聚合/网关与模型云平台，一个 Key 调用多家模型"}
};
const SITE_URL = "https://jxsite.github.io/ai-nav/";
const REPO = "https://github.com/jxsite/ai-nav";
let activeCat = "all", query = "";

function scoreClass(s){ return s >= 80? "s-high": s >= 55? "s-mid": "s-low";}
function hostOf(u){ try { return new URL(u).host;} catch(e){ return u;}}
function esc(s){ return String(s == null? "": s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

function tweetText(s){
const d = s.desc.length > 36? s.desc.slice(0, 36) + "…": s.desc;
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
try { document.execCommand("copy"); done();} catch(e){ toast("复制失败，请长按复制");}
document.body.removeChild(ta);
}
function copyTweet(i){ copyText(tweetText(SITES[i]));}

function sortedSites(list){
return list.slice().sort((a, b) => {
const da = a.status === "down"? 1: 0, db = b.status === "down"? 1: 0;
if (da!== db) return da - db;
if (b.score!== a.score) return b.score - a.score;
return String(b.verified || "").localeCompare(String(a.verified || ""));
});
}
function matchQuery(s){
if (!query) return true;
const hay = (s.name + " " + s.desc + " " + s.url + " " + (s.models || "") + " " + (s.tags || []).join(" ")).toLowerCase();
return hay.includes(query.toLowerCase());
}
function cardHtml(s, rank){
const i = SITES.indexOf(s);
const chips = (s.tags || []).map(t => `<span class="chip">${esc(t)}</span>`).join("");
const down = s.status === "down"? `<div class="risk">⚠️ 已连续 ${s.down_days || 1} 天无法访问</div>`: "";
const risk = s.risks? `<div class="risk">⚠️ ${esc(s.risks)}</div>`: "";
const pricing = s.pricing? `<div class="meta">计费：<b>${esc(s.pricing)}</b></div>`: "";
const offers = (s.offers && s.offers.length)? `<div class="offers">` + s.offers.map(o => `<span class="offer">${esc(o.name)} <b>${o.currency === "CNY"? "¥": esc(o.currency) + " "}${o.price}</b></span>`).join("") + `</div>`: "";
const pay = s.pay? `<div class="meta">支付：${esc(s.pay)}</div>`: "";
const models = s.models? `<div class="meta">模型：${esc(s.models)}</div>`: "";
return `<article class="card">
<div class="chead">
<div class="c-icon">${CATS[s.cat]? CATS[s.cat].icon: "🔌"}</div>
<div class="c-names">
<div class="c-name">${esc(s.name)}</div>
<div class="c-sub">${CATS[s.cat]? CATS[s.cat].name: ""} · ${esc(hostOf(s.url))}</div>
</div>
<span class="score ${scoreClass(s.score)}">可靠度 ${s.score}</span>
</div>
<div class="desc">${esc(s.desc)}</div>
${models}${pricing}${offers}${pay}
${chips? `<div class="chips">${chips}</div>`: ""}
${down}${risk}
<div class="verified">第 ${rank} 名 · 最近验证 ${esc(s.verified || "")}</div>
<div class="actions">
<a class="btn-visit" href="${esc(s.url)}" target="_blank" rel="noopener nofollow">访问网站</a>
<button class="btn-tweet" onclick="copyTweet(${i})">复制推文</button>
</div>
</article>`;
}
function renderFeatured(){
const top = sortedSites(SITES.filter(s => s.status!== "down")).slice(0, 4);
if (!top.length) return "";
return `<section class="cat"><h2>⭐ 精选推荐 <span class="count">可靠度前 ${top.length}</span></h2>
<div class="feat-grid">` + top.map(s => `<article class="feat-card">
<div class="f-top"><div class="f-icon">${CATS[s.cat]? CATS[s.cat].icon: "🔌"}</div>
<h3>${esc(s.name)}</h3><span class="f-score">可靠度 ${s.score}</span></div>
<div class="f-desc">${esc(s.desc)}</div>
${s.pricing? `<div class="meta">计费：<b>${esc(s.pricing)}</b></div>`: ""}
<a class="f-go" href="${esc(s.url)}" target="_blank" rel="noopener nofollow">访问 ${esc(hostOf(s.url))} →</a>
</article>`).join("") + `</div></section>`;
}
function renderNav(){
const counts = {};
SITES.forEach(s => counts[s.cat] = (counts[s.cat] || 0) + 1);
const nav = document.getElementById("catnav");
let html = `<button class="${activeCat === "all"? "active": ""}" onclick="setCat('all')">全部 ${SITES.length}</button>`;
Object.keys(CATS).forEach(c => {
if (!counts[c]) return;
html += `<button class="${activeCat === c? "active": ""}" onclick="setCat('${c}')">${CATS[c].icon} ${CATS[c].name} ${counts[c]}</button>`;
});
nav.innerHTML = html;
}
function render(){
renderNav();
document.getElementById("updated").textContent = `共收录 ${SITES.length} 站 · 数据更新于 ${UPDATED_AT} · 每日自动验证`;
const main = document.getElementById("main");
let html = "";
if (activeCat === "all" &&!query) html += renderFeatured();
let any = false;
Object.keys(CATS).forEach(c => {
if (activeCat!== "all" && activeCat!== c) return;
const list = sortedSites(SITES.filter(s => s.cat === c && matchQuery(s)));
if (!list.length) return;
any = true;
html += `<section class="cat"><h2>${CATS[c].icon} ${CATS[c].name} <span class="count">${list.length} 站 · ${CATS[c].sub}</span></h2>
<div class="grid">${list.map((s, idx) => cardHtml(s, idx + 1)).join("")}</div></section>`;
});
if (!any) html += `<div class="empty">没有找到匹配的网站，换个关键词试试，或在下方提交收录。</div>`;
main.innerHTML = html;
}
function setCat(c){ activeCat = c; render();}
function doSearch(){
query = document.getElementById("q").value.trim();
render();
document.getElementById("main").scrollIntoView();
}
document.getElementById("q").addEventListener("input", e => { query = e.target.value.trim(); render();});
document.getElementById("q").addEventListener("keydown", e => { if (e.key === "Enter") doSearch();});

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
const body = encodeURIComponent(`网站名称：${d.name}\n网站地址：${d.url}\n分类：${CATS[d.cat]? CATS[d.cat].name: d.cat}\n简介：${d.desc}\n联系方式：${d.contact}`);
window.open(`${REPO}/issues/new?title=${title}&body=${body}`, "_blank");
return false;
}
function submitByMail(){
const d = submitData();
if (!d.name ||!d.url){ toast("请先填网站名称和地址"); return;}
const subject = encodeURIComponent(`[AI会员导航提交收录] ${d.name}`);
const body = encodeURIComponent(`网站名称：${d.name}\n网站地址：${d.url}\n分类：${CATS[d.cat]? CATS[d.cat].name: d.cat}\n简介：${d.desc}\n联系方式：${d.contact}`);
location.href = `mailto:hhvip8@gmail.com?subject=${subject}&body=${body}`;
}
render();
