const english = document.documentElement.lang === 'en';
for (const link of document.querySelectorAll('[data-language-switch]')) {
  link.addEventListener('click', () => {
    link.hash = window.location.hash;
  });
}
for (const button of document.querySelectorAll('[data-copy]')) {
  button.hidden = false;
  let timer;
  button.addEventListener('click', async () => {
    const status = button.parentElement.querySelector('.copy-status');
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      status.textContent = english ? 'Copied.' : 'コピーしました。';
      timer = setTimeout(() => { status.textContent = ''; }, 2500);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(button.parentElement.querySelector('code'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = english ? 'Press Ctrl+C to copy the selected path.' : '選択したパスを Ctrl+C でコピーしてください。';
    }
  });
}

const text = (ja, en) => english ? en : ja;
// Include intermediate pin and color numbers in grouped labels.
const expandRange = str => str.replace(/([A-Za-z ]+)(\d)–(\d)/g, (_, label, a, b) =>
  Array.from({length:b - a + 1}, (v, i) => label + (i + Number(a))).join(" "));
const normalize = str => expandRange(str).normalize("NFKC").toLowerCase().replace(/[\s_·/–-]+/g, "");
const matches = (query, value) => {
  const target = normalize(value);
  return query.trim().split(/\s+/).every(word => target.includes(normalize(word)));
};
// The localized aliases also work when a Japanese query is carried over to EN.
const keywords = [
  [/^size$|^scale\b/i, "拡大 縮小 サイズ 大きさ 倍率"],
  [/opacity|alpha/i, "透明度 不透明度 透過"],
  [/transparent/i, "透明 背景透過"],
  [/color|tint/i, "色 カラー 配色"],
  [/speed/i, "速度 速さ スピード"],
  [/position|translation/i, "位置 移動 座標"],
  [/rotation|spin/i, "回転 角度"],
  [/width/i, "幅 太さ"],
  [/\bpins?\b/i, "ピン"],
  [/sway/i, "揺れ 揺らす"],
  [/formula/i, "数式 関数"],
  [/font/i, "フォント 書体 文字"],
  [/blur|bokeh/i, "ぼかし ボケ"],
  [/^point count/i, "点の数 粒子数 パーティクル"],
  [/\bglow\b/i, "発光 グロー"],
  [/^write$/i, "書き順 書き出し 描画"],
  [/^erase$/i, "消去 消す"],
  [/background/i, "背景"],
  [/camera/i, "カメラ 視点"],
  [/resolution|samples/i, "解像度 滑らかさ 画質 負荷"],
  [/axis|axes/i, "軸 座標軸 目盛り"],
  [/grid/i, "グリッド 格子 格子線"],
  [/guide/i, "補助線 ガイド 座標値"],
  [/boundary/i, "境界 境界線 線"],
  [/region/i, "領域 塗りつぶし"],
  [/shading|light/i, "陰影 影 光 ライティング"],
  [/facet/i, "面 ポリゴン ポリ"],
  [/beam/i, "ビーム パルス 光線"],
  [/wave/i, "波 波形"],
  [/noise/i, "ノイズ ゆらぎ 揺らぎ"],
  [/depth/i, "奥行き 深度 z"],
  [/vignette/i, "ビネット 周辺減光 四隅"],
  [/chromatic/i, "色収差 にじみ"],
  [/reveal/i, "登場 出現 アニメーション"],
  [/protection|root lock/i, "保護 固定 顔 根元"],
  [/displace/i, "変位 ディスプレイス マップ"]
];
function aliases(label) {
  return keywords.filter(([pattern]) => pattern.test(label)).map(([,words]) => words).join(" ");
}
const input = document.querySelector('input[type="search"]');
if (input) {
  input.parentElement.hidden = false;
  input.addEventListener("keydown", event => {
    if (event.key === "Escape" && !event.isComposing) {
      input.value = "";
      input.dispatchEvent(new Event("input"));
    }
  });
}

const preference = "soyorica.graphEdition";
function remember(edition) {
  try { sessionStorage.setItem(preference,edition); } catch { /* Local file storage can be disabled. */ }
}
function preferredEdition() {
  try { return sessionStorage.getItem(preference); } catch { return null; }
}
const graphPage = location.pathname.match(/\/mathmotiongraph(-lite)?-(usage|faq|install)\.html$/);
if (graphPage) {
  const edition = graphPage[1] ? "lite" : "full";
  remember(edition);
  for (const a of document.querySelectorAll('header a[href="index.html"]')) a.search = "?edition=" + edition;
}

function setupCatalogue() {
  const params = new URLSearchParams(location.search);
  const buttons = [...document.querySelectorAll(".editions button")];
  const versions = [...document.querySelectorAll("#mathmotiongraph .edition")];
  const graphTitle = document.querySelector("#mathmotiongraph h3 a");
  const language = document.querySelector("[data-language-switch]");
  const cards = [...document.querySelectorAll(".product")];
  const results = document.querySelector("#results");
  const list = results.querySelector("div");
  const title = document.querySelector("#plugins");
  const names = {};
  const productAliases = {
    reticulum:"レティキュラム 粒子 パーティクル ネットワーク",
    hairsway:"ヘアスウェイ 髪 揺れ",
    mathmotiongraph:"製品版 フル Full グラフ",
    "mathmotiongraph-lite":"ライト版 Lite グラフ",
    mathtext:"マステキスト 数式 LaTeX"
  };
  for (const item of document.querySelectorAll(".edition")) {
    names[item.querySelector("a").getAttribute("href").replace("-usage.html","")] = item.dataset.name;
  }
  let preferred = (params.get("edition") || preferredEdition()) === "lite" ? 1 : 0;
  input.value = params.get("q") || "";
  function selectVersion(index) {
    versions.forEach((version, i) => {
      version.hidden = i !== index;
      buttons[i].setAttribute("aria-pressed", String(i === index));
    });
    graphTitle.setAttribute("href", versions[index].querySelector("a").getAttribute("href"));
    graphTitle.setAttribute("aria-label", versions[index].dataset.name + text(" の使い方"," usage"));
    const state = new URLSearchParams({edition: index === 1 ? "lite" : "full"});
    if (input.value.trim()) state.set("q", input.value.trim());
    language.search = state.toString();
  }
  document.querySelector(".editions").hidden = false;
  versions.forEach((version, i) => {
    version.querySelector("strong").hidden = true;
    buttons[i].addEventListener("click", () => {
      preferred = i;
      remember(i ? "lite" : "full");
      selectVersion(i);
    });
  });
  const rows = (typeof guideIndex === "undefined" ? [] : guideIndex).map(([key,group,label,desc,id]) => {
    const product = names[key];
    const extra = aliases(label) + " " + aliases(group);
    return {key,group,label,desc,id,product,extra,
      terms: [product,productAliases[key],group,label,extra,desc].join(" ")};
  });
  function rank(row,q) {
    const label = normalize(row.label);
    if (label === q) return 0;
    if (label.startsWith(q)) return 1;
    if (label.includes(q)) return 2;
    if (normalize(row.extra).includes(q)) return 3;
    if (normalize(row.group).includes(q)) return 4;
    return 5;
  }
  function update() {
    const query = input.value.trim();
    const q = normalize(query);
    let count = 0;
    for (const card of cards) {
      const found = [...card.querySelectorAll(".edition")].map(item => {
        const key = item.querySelector("a").getAttribute("href").replace("-usage.html","");
        return matches(query, [item.dataset.name, productAliases[key], item.querySelector("p").textContent].join(" "));
      });
      card.hidden = !found.some(Boolean);
      if (!card.hidden) count++;
      if (found.length === 2) selectVersion(found[0] === found[1] ? preferred : Number(found[1]));
    }
    title.hidden = title.nextElementSibling.hidden = !count;
    list.replaceChildren();
    results.hidden = true;
    if (!q) return;
    const hits = rows.filter(row => !matches(query,row.product + " " + productAliases[row.key]) && matches(query,row.terms));
    if (!hits.length && count) return;
    const grouped = new Map();
    for (const row of hits.sort((a,b) => rank(a,q)-rank(b,q))) {
      if (!grouped.has(row.key)) grouped.set(row.key,[]);
      grouped.get(row.key).push(row);
    }
    results.hidden = false;
    results.querySelector("h2").textContent = hits.length ?
      text("設定と作例の検索結果（" + hits.length + "件）", "Settings and looks (" + hits.length + ")") :
      text("該当する項目がありません", "No matches found");
    if (!hits.length) list.textContent = text("製品名や設定名の一部で試してください。", "Try part of a product or parameter name.");
    for (const [key,items] of grouped) {
      const heading = document.createElement("h3");
      heading.textContent = names[key] + " (" + items.length + ")";
      list.append(heading);
      for (const row of items) {
        const a = document.createElement("a");
        a.href = row.key + "-usage.html#" + row.id;
        for (const [tag,value] of [["small",row.group],["strong",row.label],["p",row.desc]]) {
          const el = document.createElement(tag);
          el.textContent = value;
          a.append(el);
        }
        list.append(a);
      }
    }
  }
  input.addEventListener("input",update);
  input.addEventListener("keydown", e => {
    if (e.isComposing || e.key !== "Enter" || !input.value.trim()) return;
    const first = document.querySelector(".product:not([hidden]) h3 a") || list.querySelector("a");
    first?.focus();
  });
  update();
  window.addEventListener("pageshow", e => {
    if (e.persisted) preferred = preferredEdition() === "lite" ? 1 : 0;
    update();
  });
}

// Keep the DOM order aligned with the two-row header on narrow screens.
const compactHeader = matchMedia("(max-width:800px)");
const languages = document.querySelector(".languages");
const menu = document.querySelector(".menu");
function orderHeader() {
  if (compactHeader.matches) menu.before(languages);
  else menu.after(languages);
}
orderHeader();
compactHeader.addEventListener("change", orderHeader);

const reference = document.querySelector(".reference");
function setupReference() {
  const groups = [...reference.querySelectorAll(".param-section")];
  const status = reference.querySelector('[role="status"]');
  let saved = null;
  function filter() {
    const query = input.value.trim();
    let count = 0;
    if (query && !saved) saved = groups.map(group => group.open);
    groups.forEach((group, index) => {
      const title = group.querySelector("summary").textContent;
      let found = false;
      for (const section of group.querySelectorAll(".param-group")) {
        const heading = title + " " + (section.querySelector("h3")?.textContent || "");
        const pairs = [...section.querySelectorAll("dl > div")];
        let visible = false;
        for (const pair of pairs.length ? pairs : [section]) {
          const label = pair.querySelector("dt")?.firstChild.textContent || heading;
          const content = heading + " " + pair.textContent + " " + aliases(label) + " " + aliases(heading);
          pair.hidden = !matches(query,content);
          if (!pair.hidden) {
            count++;
            visible = true;
          }
        }
        section.hidden = !visible;
        if (visible) found = true;
      }
      group.hidden = !found;
      if (query) group.open = found;
      else if (saved) group.open = saved[index];
    });
    if (!query) saved = null;
    status.textContent = !query ? "" : count ? text(count + " 件", count + " results") :
      text("該当なし。別の語でお試しください。", "No matches. Try another word.");
  }
  input.addEventListener("input",filter);
  if (input.value) filter();
}

// Disclosures stay usable without JavaScript. Follow a deep link through
// both the outer reference and its group, including clicks on the same hash.
function reveal(hash) {
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  if (reference?.contains(target) && target.closest("[hidden]")) {
    input.value = "";
    input.dispatchEvent(new Event("input"));
  }
  const panels = [];
  for (let panel = target.closest("article details"); panel; panel = panel.parentElement.closest("article details")) {
    panels.unshift(panel);
  }
  for (const panel of panels) panel.open = true;
  if (panels.length) target.scrollIntoView();
}
const disclosures = [...document.querySelectorAll("article details")];
for (const panel of disclosures) {
  panel.addEventListener("toggle", () => {
    if (panel.open || !location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target && panel.contains(target)) {
      history.replaceState(history.state, "", location.href.split("#")[0]);
    }
  });
}
document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey) reveal(link.hash);
});
window.addEventListener("hashchange", () => reveal(location.hash));
window.addEventListener("pageshow", e => {
  if (!e.persisted && location.hash) reveal(location.hash);
});
window.addEventListener("beforeprint", () => {
  const closed = disclosures.filter(panel => !panel.open);
  closed.forEach(panel => panel.open = true);
  window.addEventListener("afterprint", () => closed.forEach(panel => panel.open = false), {once:true});
});

function setupContents() {
  const aside = document.querySelector(".toc");
  const details = aside.querySelector("details");
  const nav = details.querySelector("nav");
  const compact = matchMedia("(max-width:920px)");
  const sections = [...nav.querySelectorAll("a")].map(link => ({
    link, heading:document.getElementById(link.hash.slice(1))
  }));
  const shortcut = document.createElement("button");
  shortcut.type = "button";
  shortcut.className = "contents-button";
  shortcut.textContent = text("目次","Contents");
  shortcut.setAttribute("aria-haspopup","dialog");
  shortcut.hidden = true;
  const dialog = document.createElement("dialog");
  dialog.className = "toc sheet";
  dialog.setAttribute("aria-label",nav.getAttribute("aria-label"));
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = text("閉じる","Close");
  dialog.append(close);
  document.body.append(shortcut,dialog);
  let returnFocus = false;
  shortcut.addEventListener("click", () => {
    returnFocus = true;
    dialog.append(nav);
    dialog.showModal();
    nav.querySelector('[aria-current]')?.scrollIntoView({block:"nearest"});
  });
  function restoreNav() {
    if (nav.parentElement !== details) details.append(nav);
    if (returnFocus) {
      returnFocus = false;
      if (!shortcut.hidden) shortcut.focus();
    }
  }
  function dismiss(focusShortcut = true) {
    returnFocus = focusShortcut;
    if (dialog.open) dialog.close();
    else restoreNav();
  }
  close.addEventListener("click", () => dismiss(true));
  dialog.addEventListener("cancel", restoreNav);
  dialog.addEventListener("close", restoreNav);
  dialog.addEventListener("click", e => { if (e.target === dialog) dismiss(true); });
  nav.addEventListener("click", e => {
    if (!compact.matches || !e.target.closest("a")) return;
    if (dialog.open) dismiss(false);
    details.open = false;
  });
  const adapt = () => {
    if (dialog.open) dismiss(false);
    details.open = !compact.matches;
    schedule();
  };
  let pending = false;
  let active;
  function refresh() {
    pending = false;
    const bottom = document.documentElement.scrollHeight - innerHeight - scrollY;
    shortcut.hidden = !compact.matches || aside.getBoundingClientRect().bottom >= 0 || bottom < 90;
    const visible = sections.filter(s => s.heading?.getClientRects().length && !s.link.hidden);
    const target = bottom <= 2 && document.querySelector("article :target");
    const endTarget = target && target.getBoundingClientRect().top >= 0 &&
      target.closest(".reference") && visible.findLast(s => s.heading.closest(".reference") &&
        (s.heading === target || s.heading.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING));
    const current = endTarget || (bottom <= 2 && scrollY > 0 ? visible.at(-1) :
      visible.filter(s => s.heading.getBoundingClientRect().top < 130).pop() || visible[0]);
    if (active === current) return;
    active?.link.removeAttribute("aria-current");
    active = current;
    active?.link.setAttribute("aria-current","location");
    const topics = nav.querySelector(".topics");
    if (topics) topics.classList.toggle("current", !!active && topics.contains(active.link));
    if (!compact.matches && active && details.open) {
      const item = active.link.offsetHeight ? active.link : topics?.querySelector("summary");
      if (!item) return;
      const box = aside.getBoundingClientRect();
      const pos = item.getBoundingClientRect();
      if (pos.bottom > box.bottom) aside.scrollTop += pos.bottom - box.bottom;
      else if (pos.top < box.top) aside.scrollTop -= box.top - pos.top;
    }
  }
  function schedule() {
    if (!pending) requestAnimationFrame(refresh);
    pending = true;
  }
  compact.addEventListener("change",adapt);
  for (const name of ["scroll","resize","pageshow","hashchange"]) window.addEventListener(name,schedule);
  new ResizeObserver(schedule).observe(document.querySelector("article"));
  adapt();
}
if (document.querySelector(".products")) setupCatalogue();
if (reference) setupReference();
if (document.querySelector(".toc")) setupContents();
