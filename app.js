const $ = (id) => document.getElementById(id);
let quotes = [];
let current = null;
let dayKey = new Date().toLocaleDateString("en-CA", {timeZone:"Asia/Tokyo"});
const storageKey = "one-daily-quote-v1";

function seededIndex(items, seed) {
  let hash = 2161;
  for (const ch of seed) hash = (hash * 33 + ch.charCodeAt(0)) >>> 0;
  return items.length ? hash % items.length : 0;
}
function chooseQuote(force = false) {
  const sport = $("sportFilter").value;
  const pool = sport === "all" ? quotes : quotes.filter(q => q.sport === sport);
  if (!pool.length) return null;
  const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
  const savedId = !force && saved.day === dayKey && saved.sport === sport ? saved.id : null;
  let chosen = pool.find(q => q.id === savedId);
  if (!chosen) {
    chosen = pool[seededIndex(pool, dayKey + "|" + sport + (force ? "|" + Date.now() : ""))];
    localStorage.setItem(storageKey, JSON.stringify({day:dayKey, sport, id:chosen.id}));
  }
  return chosen;
}
function render() {
  current = chooseQuote();
  if (!current) {
    $("quoteText").textContent = "No quotes in this category yet.";
    $("translation").textContent = "このカテゴリーにはまだ名言がありません。";
    $("person").textContent = "";
    $("meta").textContent = "";
    $("sourceLink").classList.add("hidden");
    return;
  }
  $("quoteText").textContent = current.quote;
  $("translation").textContent = current.translation;
  $("person").textContent = current.person;
  $("meta").textContent = `${current.sport} · ${current.country} · ${current.year}`;
  $("sourceLink").href = current.source;
  $("sourceLink").classList.remove("hidden");
}
function init() {
  const date = new Date();
  $("dateLabel").textContent = date.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric",timeZone:"Asia/Tokyo"}).toUpperCase();
  fetch("./quotes.json").then(r => r.json()).then(data => {
    quotes = data;
    const sports = [...new Set(quotes.map(q => q.sport))].sort();
    sports.forEach(sport => {
      const option = document.createElement("option");
      option.value = sport; option.textContent = sport;
      $("sportFilter").appendChild(option);
    });
    render();
  }).catch(() => {
    $("quoteText").textContent = "Quotes could not be loaded.";
    $("translation").textContent = "名言データを読み込めませんでした。";
  });
  $("sportFilter").addEventListener("change", () => {
    localStorage.removeItem(storageKey);
    render();
  });
  $("anotherBtn").addEventListener("click", () => {
    const sport = $("sportFilter").value;
    const pool = sport === "all" ? quotes : quotes.filter(q => q.sport === sport);
    if (pool.length < 2) return;
    const alternatives = pool.filter(q => q.id !== current?.id);
    const next = alternatives[Math.floor(Math.random()*alternatives.length)];
    current = next;
    localStorage.setItem(storageKey, JSON.stringify({day:dayKey,sport,id:next.id}));
    $("quoteText").textContent = next.quote;
    $("translation").textContent = next.translation;
    $("person").textContent = next.person;
    $("meta").textContent = `${next.sport} · ${next.country} · ${next.year}`;
    $("sourceLink").href = next.source;
  });
  $("settingsBtn").addEventListener("click", openSettings);
  $("closeSettings").addEventListener("click", closeSettings);
  $("scrim").addEventListener("click", closeSettings);
  $("notifyBtn").addEventListener("click", async () => {
    if (!("Notification" in window)) {
      $("notifyHelp").textContent = "このブラウザは通知に対応していません。";
      return;
    }
    const permission = await Notification.requestPermission();
    $("notifyStatus").textContent = permission === "granted" ? "許可済み" : "未許可";
    $("notifyHelp").textContent = permission === "granted"
      ? "通知は許可されました。毎朝07:00の自動配信には、別途プッシュ通知サーバーの設定が必要です。"
      : "通知は許可されませんでした。ブラウザまたはiPhoneの設定から変更できます。";
  });
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").catch(()=>{});
  }
}
function openSettings() {
  $("settingsPanel").classList.remove("hidden");
  $("scrim").classList.remove("hidden");
  if ("Notification" in window) $("notifyStatus").textContent = Notification.permission === "granted" ? "許可済み" : "未設定";
}
function closeSettings() {
  $("settingsPanel").classList.add("hidden");
  $("scrim").classList.add("hidden");
}
init();
