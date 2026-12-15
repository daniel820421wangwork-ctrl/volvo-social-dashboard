/*
  全站共用導覽：電腦版是左側欄（可收合成圖示列，會記住上次的選擇），窄螢幕是上方列＋滑出選單；
  並標出這一頁屬於研究的哪一步、狀態、上一步／下一步
  - 頁面清單在下方 PAGES；步驟與狀態來自 progress_data.js（03_程式碼/dashboard/build_progress.py 的 STEPS）
  - 每頁只要在 </body> 前載入 progress_data.js 與 nav.js 即可，不需要其他設定
  - 字體大小：電腦版在每頁右上角與側欄下方、窄螢幕在上方列的 A−／A＋，放大各頁的 .wrap（CSS zoom，圖表會重畫），會記住選擇；目前倍率在 CSS 變數 --fs
  - 內容寬度改變時（載入完成、收合或展開側欄、調整字體）會送出 "layoutchange" 事件，圖表頁面用它重畫
*/
(function () {
  const PAGES = [
    { href: "index.html", label: "研究進度", group: "首頁", icon: "home" },
    { href: "timeline.html", label: "研究時間線", group: "首頁", icon: "clock" },
    { href: "meetings.html", label: "會議紀錄與待辦", group: "會議", icon: "notes" },
    { href: "agenda3.html", label: "會議 3：討論重點", group: "會議", icon: "three" },
    { href: "agenda.html", label: "會議 2：討論重點", group: "會議", icon: "two" },
    { href: "discussion.html", label: "會議 1：中庸與反諷", group: "會議", icon: "one" },
    { href: "browse.html", label: "資料瀏覽", group: "資料", icon: "search" },
    { href: "blind.html", label: "人工盲標", group: "標註", icon: "pen" },
    { href: "kappa.html", label: "模型一致性", group: "標註", icon: "grid" },
    { href: "review.html", label: "AI 試標檢查", group: "標註", icon: "check" },
    { href: "topic_map.html", label: "主題地圖", group: "分析", icon: "map" },
    { href: "compare.html", label: "主題模型比較", group: "分析", icon: "tune" },
    { href: "trend.html", label: "議題趨勢", group: "分析", icon: "trend" },
    { href: "validation.html", label: "驗證方法（草案）", group: "分析", icon: "shield" },
    { href: "references.html", label: "參考文獻", group: "文獻", icon: "book" },
  ];
  const ICONS = {
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    clock: '<path d="M7 4v16"/><circle cx="7" cy="7" r="2"/><circle cx="7" cy="16" r="2"/><path d="M12 7h8M12 16h6"/>',
    notes: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 2v4M15 2v4M9 11h6M9 15h4"/>',
    one: '<path d="M4 5h16v11H11l-4 4v-4H4z"/><path d="M11 8.5l1.5-1V13.5"/>',
    two: '<path d="M4 5h16v11H11l-4 4v-4H4z"/><path d="M10.3 8.800c.5-1.5 3.4-1.4 3.4.4 0 1.3-2 2.2-3.4 4.100h3.6"/>',
    three: '<path d="M4 5h16v11H11l-4 4v-4H4z"/><path d="M10.300 8.300c.6-1 3.400-1 3.400.6 0 .9-.8 1.300-1.700 1.300.9 0 1.900.4 1.900 1.400 0 1.700-3 1.800-3.700.6"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    check: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12.500l3 3 5-6.5"/>',
    pen: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z"/><path d="M13.5 7l3.5 3.5"/>',
    map: '<circle cx="7" cy="8" r="2.5"/><circle cx="17" cy="7" r="1.8"/><circle cx="15" cy="16" r="3"/><circle cx="6.5" cy="17" r="1.5"/>',
    trend: '<path d="M4 4v16h16"/><path d="M7.5 15l4-4.5 3 2.500L20 7"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    tune: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    fold: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M9.5 5v14M16 9.500L13.5 12l2.5 2.5"/>',
    shield: '<path d="M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
    book: '<path d="M5 4.500A1.500 1.500 0 0 1 6.500 3H19v15H6.500A1.500 1.500 0 0 0 5 19.500z"/><path d="M5 19.500A1.500 1.500 0 0 0 6.500 21H19"/><path d="M9 7.500h6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  const STATUS = { done: "完成", doing: "進行中", todo: "未開始" };
  const KEY = "sidebar-collapsed";
  const file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const D = window.PROGRESS_DATA;
  const root = document.documentElement;
  const narrow = matchMedia("(max-width: 1099px)");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const css = `
  :root { --fs: 1; --ns: calc(1 + (var(--fs) - 1) / 2); --side-w: calc(224px * var(--ns)); }
  :root.side-min { --side-w: 60px; }
  .wrap { zoom: var(--fs); }
  .stepbar .in { zoom: var(--ns); }
  .snav-links, .snav-head, .fsz { zoom: var(--ns); }
  :root.side-min .snav-links, :root.side-min .snav-head, :root.side-min .fsz { zoom: 1; }
  .tip, #tooltip { font-size: calc(13px * var(--fs)) !important; }
  .tip *, #tooltip * { font-size: inherit !important; }
  .fsz { display: flex; align-items: center; gap: 2px; }
  .fsz button { flex: none; min-width: 40px; height: 40px; padding: 0 6px; border: 0; border-radius: 8px; background: none; color: var(--text-2, #52514e); font: inherit; cursor: pointer; white-space: nowrap; }
  .fsz button:hover:not(:disabled) { background: var(--surface-2, #f0efec); color: var(--text, #0b0b0b); }
  .fsz button:disabled { opacity: .4; cursor: default; }
  .fsz .now { font-size: 13px; font-variant-numeric: tabular-nums; min-width: 52px; }
  .fsz .up { font-size: 17px; }
  .snav .fsz { padding: 8px 10px; border-top: 1px solid var(--border, #e2e1dc); }
  .snav .fsz .lb { flex: 1; padding-left: 10px; color: var(--text-3, #7a7974); font-size: 12px; white-space: nowrap; }
  .stepbar { display: flex; align-items: center; }
  .stepbar .in { flex: 1; min-width: 0; }
  .stepbar .fsz { zoom: 1; flex: none; margin: 6px 16px 6px 0; border: 1px solid var(--border, #e2e1dc); border-radius: 10px; background: var(--surface, #fcfcfb); font-size: 15px; }
  .stepbar .fsz .lb { padding: 0 4px 0 12px; font-size: 13px; }
  .stepbar .fsz button { height: 36px; color: var(--text, #0b0b0b); }
  .fsz button:focus-visible { outline: 2px solid var(--accent, #2a78d6); outline-offset: -2px; }
  .sntop .fsz { margin-left: auto; zoom: 1; }
  .sntop .fsz .lb, .sntop .fsz .now { display: none; }
  body { padding-left: var(--side-w); }
  .snav, .sntop { font: 14px/1.5 "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif; }
  .snav { position: fixed; left: 0; top: 0; bottom: 0; z-index: 40; width: var(--side-w); display: flex; flex-direction: column; background: var(--surface, #fcfcfb); border-right: 1px solid var(--border, #e2e1dc); }
  .snav-head { display: flex; align-items: center; justify-content: space-between; min-height: 56px; padding: 0 10px 0 20px; }
  .snav-head .brand, .sntop .brand { font-weight: 600; font-size: 15px; color: var(--text, #0b0b0b); text-decoration: none; white-space: nowrap; }
  .snav .ibtn, .sntop .ibtn { flex: none; display: grid; place-items: center; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 8px; background: none; color: var(--text-2, #52514e); cursor: pointer; }
  .snav .ibtn:hover, .sntop .ibtn:hover { background: var(--surface-2, #f0efec); color: var(--text, #0b0b0b); }
  .snav-links { flex: 1; overflow-y: auto; overflow-x: hidden; padding: 0 10px 16px; }
  .snav .grp { color: var(--text-3, #7a7974); font-size: 12px; padding: 14px 10px 4px; white-space: nowrap; }
  .snav .grp:first-child { padding-top: 4px; }
  .snav a.lk { display: flex; align-items: center; gap: 10px; min-height: 38px; padding: 0 10px; border-radius: 8px; color: var(--text-2, #52514e); text-decoration: none; white-space: nowrap; }
  .snav a.lk svg { flex: none; }
  .snav a.lk:hover { color: var(--text, #0b0b0b); background: var(--surface-2, #f0efec); }
  .snav a.lk.on { color: var(--accent, #2a78d6); background: var(--accent-soft, rgba(42,120,214,.12)); font-weight: 600; }
  .snav a:focus-visible, .snav button:focus-visible, .sntop a:focus-visible, .sntop button:focus-visible { outline: 2px solid var(--accent, #2a78d6); outline-offset: -2px; }
  .sntop, .snav-back { display: none; }
  .stepbar { border-bottom: 1px solid var(--border, #e2e1dc); background: var(--surface-2, #f0efec); font: 13px/1.5 "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif; color: var(--text-2, #52514e); }
  .stepbar .in { max-width: 1200px; margin: 0 auto; padding: 7px 16px; display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap; }
  .stepbar .crumb { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; }
  .stepbar .crumb a { color: var(--text-2, #52514e); }
  .stepbar .crumb b { color: var(--text, #0b0b0b); font-weight: 600; }
  .stepbar .sp { flex: 1; }
  .stepbar .pv a { display: inline-block; color: var(--accent, #2a78d6); text-decoration: none; white-space: nowrap; }
  .stepbar .pv a + a { margin-left: 14px; }
  .snpill { font-size: 12px; padding: 0 9px; border-radius: 999px; white-space: nowrap; }
  .snpill.done { background: var(--ok-bg, #e3f3e3); color: var(--ok, #0f7a0f); }
  .snpill.doing { background: var(--doing-bg, #fbefd6); color: var(--doing, #8a5a00); }
  .snpill.todo { background: var(--todo-bg, #ecebe7); color: var(--todo, #6b6a65); }
  @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .snpill.done { background: #16301a; color: #7fd17f; } :root:not([data-theme="light"]) .snpill.doing { background: #3a2c10; color: #f2c066; } :root:not([data-theme="light"]) .snpill.todo { background: #262624; color: #a8a79f; } }
  :root[data-theme="dark"] .snpill.done { background: #16301a; color: #7fd17f; } :root[data-theme="dark"] .snpill.doing { background: #3a2c10; color: #f2c066; } :root[data-theme="dark"] .snpill.todo { background: #262624; color: #a8a79f; }
  @media (min-width: 1100px) {
    :root.side-min .snav-head { padding: 0 10px; }
    :root.side-min .snav-head .brand, :root.side-min .snav a.lk span { display: none; }
    :root.side-min .snav .fold svg { transform: scaleX(-1); }
    :root.side-min .snav .grp { height: 1px; padding: 0; margin: 8px 6px; background: var(--border, #e2e1dc); font-size: 0; }
    :root.side-min .snav .grp:first-child { display: none; }
    :root.side-min .snav .fsz { flex-direction: column-reverse; }
    :root.side-min .snav .fsz .lb, :root.side-min .snav .fsz .now { display: none; }
  }
  @media (max-width: 1099px) {
    body { padding-left: 0; }
    .stepbar .fsz, .stepbar.home { display: none; }
    .sntop { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; gap: 6px; min-height: 48px; padding: 0 8px; background: var(--surface, #fcfcfb); border-bottom: 1px solid var(--border, #e2e1dc); }
    .sntop .here { color: var(--text-2, #52514e); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .snav { width: min(280px, 84vw); visibility: hidden; transform: translateX(-100%); transition: transform .18s ease, visibility .18s; }
    .snav a.lk { min-height: 44px; }
    .side-open .snav { visibility: visible; transform: none; transition: transform .18s ease; box-shadow: 0 0 32px rgba(0,0,0,.2); }
    .side-open .snav-back { display: block; position: fixed; inset: 0; z-index: 30; background: rgba(0,0,0,.4); }
  }
  @media (prefers-reduced-motion: reduce) { .snav, .side-open .snav { transition: none; } }
  @media print { :root { --fs: 1 !important; } .snav, .sntop, .stepbar { display: none; } body { padding-left: 0; } }`;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  // 側欄選單
  let links = "", last = "";
  PAGES.forEach((p) => {
    if (p.group !== last) { links += `<div class="grp">${esc(p.group)}</div>`; last = p.group; }
    const on = p.href === file;
    links += `<a class="lk${on ? " on" : ""}" href="${p.href}" aria-label="${esc(p.label)}"${on ? ' aria-current="page"' : ""}>${svg(p.icon)}<span>${esc(p.label)}</span></a>`;
  });
  const sizer = `<div class="fsz" role="group" aria-label="字體大小"><span class="lb">字體大小</span><button class="down" type="button" aria-label="縮小字體" title="縮小字體">A−</button><button class="now" type="button" title="恢復原本大小"></button><button class="up" type="button" aria-label="放大字體" title="放大字體">A＋</button></div>`;
  const side = document.createElement("nav");
  side.className = "snav";
  side.id = "sidenav";
  side.setAttribute("aria-label", "全站導覽");
  side.innerHTML = `<div class="snav-head"><a class="brand" href="index.html">Volvo 論文</a><button class="ibtn fold" type="button" aria-controls="sidenav">${svg("fold")}</button></div><div class="snav-links">${links}</div>${sizer}`;

  // 窄螢幕的上方列與遮罩
  const here = PAGES.find((p) => p.href === file);
  const top = document.createElement("div");
  top.className = "sntop";
  top.innerHTML = `<button class="ibtn" type="button" aria-label="開啟選單" aria-controls="sidenav" aria-expanded="false">${svg("menu")}</button><a class="brand" href="index.html">Volvo 論文</a><span class="here">${here ? "／ " + esc(here.label) : ""}</span>${sizer}`;
  const back = document.createElement("div");
  back.className = "snav-back";

  const fold = side.querySelector(".fold"), burger = top.querySelector(".ibtn");
  const changed = () => dispatchEvent(new Event("layoutchange"));
  // 收合後只剩圖示，用 title 提示頁名
  const sync = () => {
    const min = root.classList.contains("side-min") && !narrow.matches;
    const text = narrow.matches ? "關閉選單" : min ? "展開側欄" : "收合側欄";
    fold.setAttribute("aria-label", text);
    fold.title = text;
    fold.setAttribute("aria-expanded", !min);
    side.querySelectorAll("a.lk").forEach((a) => { if (min) a.title = a.getAttribute("aria-label"); else a.removeAttribute("title"); });
  };
  const drawer = (open) => {
    root.classList.toggle("side-open", open);
    burger.setAttribute("aria-expanded", open);
    (open ? fold : burger).focus();
  };
  fold.addEventListener("click", () => {
    if (narrow.matches) return drawer(false);
    const min = root.classList.toggle("side-min");
    try { localStorage.setItem(KEY, min ? "1" : "0"); } catch (e) {}
    sync();
    changed();
  });
  burger.addEventListener("click", () => drawer(true));
  back.addEventListener("click", () => drawer(false));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("side-open")) drawer(false); });
  narrow.addEventListener("change", () => { root.classList.remove("side-open"); burger.setAttribute("aria-expanded", false); sync(); changed(); });
  try { if (localStorage.getItem(KEY) === "1") root.classList.add("side-min"); } catch (e) {}
  sync();

  // 每頁最上方的列：左邊是所屬步驟（下面填入），右邊是字體大小
  const bar = document.createElement("div");
  bar.className = "stepbar" + (file === "index.html" ? " home" : "");
  bar.innerHTML = `<div class="in"><div class="crumb"><b>${here ? esc(here.label) : ""}</b></div></div>${sizer}`;

  // 字體大小：縮放後讓原本看到的段落留在原位
  // 手機畫面窄，最大到 130%，再大版面會超出畫面
  const SIZES = innerWidth <= 600 ? [1, 1.15, 1.3] : [1, 1.15, 1.3, 1.5], FKEY = "font-scale";
  let size = 0;
  const setSize = (i) => {
    size = Math.max(0, Math.min(SIZES.length - 1, i));
    const el = scrollY > 0 && (document.elementsFromPoint(innerWidth / 2, innerHeight / 3) || []).find((e) => e.closest(".wrap") && !e.matches(".wrap"));
    const y = el ? el.getBoundingClientRect().top : 0;
    root.style.setProperty("--fs", SIZES[size]);
    changed();
    if (el && el.isConnected) scrollBy({ top: el.getBoundingClientRect().top - y, behavior: "instant" });
    document.querySelectorAll(".fsz").forEach((g) => {
      const pct = Math.round(SIZES[size] * 100) + "%", now = g.querySelector(".now");
      now.textContent = pct;
      now.setAttribute("aria-label", `目前 ${pct}，按一下恢復原本大小`);
      g.querySelector(".down").disabled = size === 0;
      g.querySelector(".up").disabled = size === SIZES.length - 1;
    });
  };
  const pickSize = (e) => {
    const b = e.target.closest(".fsz button");
    if (!b) return;
    setSize(b.matches(".now") ? 0 : size + (b.matches(".up") ? 1 : -1));
    try { localStorage.setItem(FKEY, SIZES[size]); } catch (err) {}
  };
  side.addEventListener("click", pickSize);
  top.addEventListener("click", pickSize);
  bar.addEventListener("click", pickSize);

  // 這一頁屬於哪個步驟：找 pages 裡網址（不含 #）等於本頁的步驟，沒有錨點的優先
  if (D && D.steps && file !== "index.html") {
    const flat = [];
    D.steps.forEach((s) => s.items.forEach((it) => { if (it.pages && it.pages.length) flat.push({ stage: s.stage, ...it }); }));
    const hits = flat.filter((it) => it.pages.some((p) => p.href.split("#")[0] === file));
    hits.sort((a, b) => (a.pages.some((p) => p.href === file) ? 0 : 1) - (b.pages.some((p) => p.href === file) ? 0 : 1));
    const cur = hits[0];
    if (cur) {
      const i = flat.indexOf(cur), prev = flat[i - 1], next = flat[i + 1];
      const go = (it, arrow) => `<a href="${it.pages[0].href}" title="${esc(it.stage)}">${arrow === "←" ? "← " : ""}${esc(it.id)} ${esc(it.name.length > 14 ? it.name.slice(0, 13) + "…" : it.name)}${arrow === "→" ? " →" : ""}</a>`;
      const others = hits.slice(1).map((it) => `<span>・也屬於 ${esc(it.id)}</span>`).join("");
      bar.querySelector(".in").innerHTML = `<div class="crumb"><a href="index.html#steps">${esc(cur.stage)}</a><span>›</span><b>${esc(cur.id)} ${esc(cur.name)}</b><span class="snpill ${cur.status}">${STATUS[cur.status]}</span>${others}</div><span class="sp"></span><div class="pv">${prev ? go(prev, "←") : ""}${next ? go(next, "→") : ""}</div>`;
    }
  }
  document.body.prepend(...[side, back, top, bar]);
  let saved = 0;
  try { saved = SIZES.filter((v) => v <= +localStorage.getItem(FKEY)).length - 1; } catch (e) {}
  setSize(saved);
})();
