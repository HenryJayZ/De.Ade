import { APP_VERSION, DEFAULT_AVATAR, PAGE_HELP, SUPPORT_EMAIL } from "./config.js";
import { $, $$, Sound, esc, sGet, sSet, toast, visibleNotifs } from "./utils.js";
import { persistUiState, state } from "./state.js";
import { canPostPulse, isAdmin, isTutorOnly, isTutorOrAdmin, renderAuthPage, sweepExpiredEvents, userInitial } from "./auth.js";
import { Analytics } from "./analytics.js";
import { renderMarket, setAdsUserPaused, startAdsCarousel, stopAdsCarousel, stopProdCarousel } from "./modules/market.js";
import { myStore, renderVendorStudio } from "./modules/vendor.js";
import { renderEvents, renderSpotlightPage, renderSugPage, startPulseStrip, stopPulseStrip } from "./modules/pulse.js";
import { renderStudy } from "./modules/study.js";
import { initLeaflet, openKekeSoon, renderKeke, renderMap, setLeafletMap } from "./modules/map.js";
import { renderAdminPage } from "./modules/admin.js";
import { flushPendingCrop } from "./modules/modals.js";

let renderQueued = false;

function scheduleRender() { if (renderQueued) return; renderQueued = true; requestAnimationFrame(() => { renderQueued = false; renderStage(); }); }

export function renderStage() {
  sweepExpiredEvents();
  const stage = $("mainStage"); if (!stage) return;
  if (isTutorOnly() && state.activeTab !== "study" && state.activeTab !== "auth") {
    state.activeTab = "study";
    state.roleMode = "student";
  }
  let html;
  if (state.spotlightSlideId) html = renderSpotlightPage(state.spotlightSlideId);
  else if (state.activeTab === "auth") html = renderAuthPage();
  else if (state.roleMode === "vendor" && !isTutorOnly()) html = renderVendorStudio();
  else if (state.activeTab === "admin" && isAdmin()) html = renderAdminPage();
  else if (state.activeTab === "market") html = renderMarket();
  else if (state.activeTab === "events") html = renderEvents();
  else if (state.activeTab === "sug") html = renderSugPage();
  else if (state.activeTab === "study") html = renderStudy();
  else if (state.activeTab === "map") html = renderMap();
  else if (state.activeTab === "keke") html = renderKeke();
  else html = renderMarket();
  stage.innerHTML = html;
  if (state.activeTab === "market" && state.roleMode === "student") startAdsCarousel(); else stopAdsCarousel();
  if (state.activeTab === "map" && state.mapLayerStyle !== "google" && state.roleMode === "student") setTimeout(initLeaflet, 40);
  if (state.activeTab === "events") setTimeout(startPulseStrip, 140); else stopPulseStrip();
  observeReveals(); updateChrome(); renderHelpFab(); persistUiState();
}

let io = null;

export function observeReveals() {
  if (!("IntersectionObserver" in window)) { $$(".reveal").forEach(e => e.classList.add("in")); return; }
  if (io) io.disconnect();
  io = new IntersectionObserver(en => { en.forEach(x => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }); }, { rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach(e => io.observe(e));
}

const TABS = [
  { id: "market", label: "Market", icon: "ph-storefront" },
  { id: "events", label: "Pulse", icon: "ph-confetti" },
  { id: "study", label: "Study", icon: "ph-graduation-cap" },
  { id: "map", label: "Map", icon: "ph-map-trifold" },
  { id: "keke", label: "Keke", icon: "ph-moped", soon: true }
];

function visibleTabs() {
  if (isTutorOnly()) return TABS.filter(t => t.id === "study");
  const list = TABS.slice();
  if (isAdmin()) list.push({ id: "admin", label: "Admin", icon: "ph-shield-check" });
  return list;
}

export function switchTab(tab) {
  if (isTutorOnly() && tab !== "study" && tab !== "auth") {
    Sound.err();
    toast("Tutor accounts only have access to the Study Hub.");
    tab = "study";
  }
  if (tab === "keke") { Sound.tone(540, .05); openKekeSoon("Campus Keke Dispatch"); return; }
  Sound.tone(480, .04);
  if (state.activeTab !== "auth") state.prevTab = state.activeTab;
  state.roleMode = "student"; state.forceCreateNewStore = false; state.activeTab = tab;
  Analytics.trackTab(tab);
  if (tab === "market") setAdsUserPaused(false);
  if (tab === "study") state.studySubTab = "hub";
  if (tab === "map") { state.mapSubTab = "boxes"; setLeafletMap(null); }
  buildNav();
  renderStage(); window.scrollTo({ top: 0, behavior: "smooth" });
}

export function buildNav() {
  const tabs = visibleTabs();
  $("topNavTabs").innerHTML = tabs.map(t => `<button class="top-tab-btn" id="tnav-${t.id}" data-act="tab" data-tab="${t.id}"><i class="ph-duotone ${t.icon}"></i><span>${t.label}</span>${t.soon ? '<span class="soon-tag">SOON</span>' : ""}</button>`).join("");
  const bnav = $("bottomNav");
  if (bnav) {
    bnav.style.gridTemplateColumns = `repeat(${tabs.length + 1}, minmax(0, 1fr))`;
    bnav.innerHTML = tabs.map(t => `<button class="b-nav-btn" id="bnav-${t.id}" data-act="${t.id === "keke" ? "keke" : "tab"}" data-tab="${t.id}"><i class="ph-duotone ${t.icon}"></i><span>${t.label}</span></button>`).join("") +
      `<button class="b-nav-btn menu-highlight" data-act="drawer-open"><i class="ph-bold ph-list"></i><span>Menu</span></button>`;
  }
}

function updateNavActive() {
  visibleTabs().forEach(t => {
    const a = $("tnav-" + t.id), b = $("bnav-" + t.id);
    const on = t.id === state.activeTab && state.roleMode === "student";
    if (a) a.classList.toggle("active", on);
    if (b) b.classList.toggle("active", on);
  });
}

function buildDrawer() {
  const ms = myStore();
  let items;
  if (isTutorOnly()) {
    items = [
      ["graduation-cap", "Ambassador Studio (Tutor)", "tutor-studio", "<i class=&quot;ph-duotone ph-graduation-cap&quot;></i>"],
      ["key", "Change My Password", "change-pw", ""],
      ["gear-six", "Settings (Sound & Theme)", "settings", ""],
      ["student", "Account: " + state.currentUser.name, "auth", ""],
      ["file-text", "Terms & Privacy Policy", "open-terms", ""]
    ];
  } else {
    items = [
      ["plus-circle", "Create New Store (+ Store)", "new-store", ""],
      ["storefront", ms ? "Manage Store (" + ms.name + ")" : "Manage My Store", "manage-store", ""],
      ["megaphone", "Run Homepage Rolling Ad (₦1k)", "run-ad", "HOT"],
      ["shield-check", "Payment Safety & Verification Info", "trust-safety", "SAFE"],
      ["gear-six", "Settings (Sound, Theme & GPS)", "settings", ""],
      ["device-mobile", "Install App (iOS / Android / QR)", "install", ""],
      ["lifebuoy", sGet("de_ade_help_fab_hidden") === "true" ? "Show Floating Help Button" : "Hide Floating Help Button", "toggle-help-fab", ""],
      ["student", state.currentUser ? "Account: " + state.currentUser.name : "Sign In / Sign Up Page", "auth", ""],
      ["moped", "Send Keke (Coming Soon)", "keke", "SOON"],
      ["hand-heart", "Donate / Support De-Ade Devs", "donate", "<i class=&quot;ph-fill ph-heart&quot;></i>"],
      ["receipt", "Vendor Receipt Generator", "receipt", ""],
      ["arrows-clockwise", "Force Update App (Clear Cache)", "hard-refresh", "v" + APP_VERSION],
      ["file-text", "Terms & Privacy Policy", "open-terms", ""]
    ];
    if (canPostPulse()) items.splice(3, 0, ["confetti", "Publish Campus Event (Pulse)", "create-event", "SUG/ADMIN"]);
    if (state.currentUser) items.splice(4, 0, ["key", "Change My Password", "change-pw", ""]);
    if (isTutorOrAdmin()) items.splice(7, 0, ["graduation-cap", "Ambassador Studio (Tutor)", "tutor-studio", "<i class=&quot;ph-duotone ph-graduation-cap&quot;></i>"]);
    if (isAdmin()) {
      items.unshift(["shield-check", "Admin Moderation Page", "admin", "<i class=&quot;ph-fill ph-crown&quot;></i>"]);
      items.splice(4, 0, ["wallet", "Payments & EmailJS Hub", "payments", "<i class=&quot;ph-duotone ph-coins&quot;></i>"]);
    }
  }
  const helpSvg = `<svg viewBox="0 0 24 24" style="width:18px;height:18px;stroke:var(--amber);stroke-width:2.2;fill:none;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0"><circle cx="12" cy="12" r="9.5"></circle><path d="M9.2 9.2a2.8 2.8 0 1 1 4.3 2.4c-.9.6-1.5 1.1-1.5 2.2"></path><circle cx="12" cy="17.2" r=".8" fill="var(--amber)"></circle></svg>`;
  const roleLabel = state.currentUser ? (state.currentUser.role === "admin" ? "<i class=&quot;ph-fill ph-crown&quot;></i> Admin" : (state.currentUser.role === "sug" ? "<i class=&quot;ph-duotone ph-confetti&quot;></i> SUG Executive" : (state.currentUser.role === "tutor" ? "<i class=&quot;ph-duotone ph-graduation-cap&quot;></i> Tutor" : (state.currentUser.role === "staff" ? "<i class=&quot;ph-duotone ph-bank&quot;></i> Staff / Lecturer" : (state.currentUser.role === "vendor" ? "<i class=&quot;ph-duotone ph-storefront&quot;></i> Vendor" : "✓ Student"))))) : "";
  $("drawerPanel").innerHTML =
    `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:8px">
       <div style="min-width:0"><strong style="font-size:15px;color:var(--amber);display:block">De-Ade Menu</strong>
       <span style="font-size:11px;color:var(--em);font-weight:700">Digital Adelabu · UniAbuja</span></div>
       <button class="close-btn" data-act="drawer-close">✕</button></div>
     ${state.currentUser ? `<div style="background:var(--bg-solid);border:1px solid var(--line-border);border-radius:10px;padding:9px 10px;display:flex;align-items:center;gap:9px">
        <img src="${esc(state.currentUser.avatarUrl || DEFAULT_AVATAR)}" style="width:38px;height:38px;border-radius:50%;border:1.5px solid var(--amber);object-fit:cover;background:#0B2214" onerror="this.style.visibility='hidden'">
        <div style="min-width:0;flex:1">
          <div style="font-weight:800;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(state.currentUser.name)}</div>
          <span class="role-badge ${state.currentUser.role}">${roleLabel}</span>
        </div>
        <button class="btn-emerald-outline" style="height:28px;padding:0 8px;font-size:10px" data-act="logout">Log out</button></div>` : ""}
     ${items.map(i => `<button class="drawer-item" data-act="${i[2]}">
        <span class="drawer-item-left"><i class="ph-duotone ph-${i[0]}"></i><span>${esc(i[1])}</span></span>
        ${i[3] ? `<span class="soon-tag">${i[3]}</span>` : '<i class="ph-bold ph-caret-right"></i>'}</button>`).join("")}
     <button class="drawer-item" style="border-color:var(--amber);background:linear-gradient(135deg,rgba(245,158,11,.15),rgba(52,211,153,.12));margin-top:4px" data-act="help">
        <span class="drawer-item-left">${helpSvg}<span>Help &amp; Contact (${SUPPORT_EMAIL})</span></span>
        <span class="soon-tag">HELP</span>
     </button>`;
}

export function updateChrome() {
  const unread = visibleNotifs().filter(n => n.unread).length;
  const nb = $("notifBadge"); if (nb) { nb.textContent = unread; nb.style.display = unread ? "flex" : "none"; }
  const cb = $("cartBadge"); if (cb) { cb.textContent = state.cartItems.length; cb.style.display = state.cartItems.length ? "flex" : "none"; }
  const ab = $("topAuthBtn"), al = $("topAuthBtnLabel");
  if (ab && al) {
    al.textContent = userInitial();
    if (state.currentUser) {
      ab.style.background = isAdmin() ? "linear-gradient(135deg,#F59E0B,#FF7A1A)" : "linear-gradient(135deg,#059669,#34D399)";
      ab.style.color = isAdmin() ? "#241300" : "#052016";
    } else { ab.style.background = ""; ab.style.color = ""; }
  }
  const ti = $("themeIcon"); if (ti) ti.className = state.theme === "light" ? "ph-duotone ph-moon-stars" : "ph-duotone ph-sun";
  buildNav(); buildDrawer(); updateNavActive();
}

export function openDrawer(open) {
  Sound.tone(500, .04);
  const bd = $("hamburgerBackdrop");
  bd.classList.toggle("open", !!open);
  if (open && history.pushState) history.pushState({ deAde: "drawer" }, "");
}

export function openModal(html, fullBleed, preserveScroll) {
  const box = $("modalContent"), bd = $("modalBackdrop");
  const was = bd.classList.contains("open");
  const prevScroll = (was || preserveScroll) ? box.scrollTop : 0;
  box.innerHTML = html;
  box.classList.toggle("full-bleed-store", !!fullBleed);
  bd.classList.add("open");
  box.scrollTop = (was || preserveScroll) ? prevScroll : 0;
  if (!was && history.pushState) history.pushState({ deAde: "modal" }, "");
}

export function closeModal() {
  flushPendingCrop();
  stopProdCarousel();
  const bd = $("modalBackdrop");
  if (bd) bd.classList.remove("open");
}

export function modalHead(title, icon) {
  return `<div class="modal-header"><h3>${icon ? `<i class="ph-duotone ${icon}" style="color:var(--amber)"></i>` : ""}<span>${title}</span></h3><button class="close-btn" data-act="close-modal">✕</button></div>`;
}

function helpTopicForPage() {
  if (state.activeTab === "admin") return PAGE_HELP.admin;
  if (state.roleMode === "vendor" && state.activeTab !== "auth") return PAGE_HELP.vendor;
  switch (state.activeTab) {
    case "market": return PAGE_HELP.market;
    case "events": return PAGE_HELP.events;
    case "sug": return PAGE_HELP.events;
    case "study": return PAGE_HELP.study;
    case "map": return PAGE_HELP.map;
    case "keke": return PAGE_HELP.keke;
    case "auth": return PAGE_HELP.auth;
    default: return PAGE_HELP.market;
  }
}

function isHelpFabHidden() { return sGet("de_ade_help_fab_hidden") === "true"; }

function renderHelpFab() {
  let fab = document.getElementById("helpFab");
  if (isHelpFabHidden()) { if (fab) fab.remove(); return; }
  if (!fab) {
    fab = document.createElement("button");
    fab.id = "helpFab";
    fab.className = "help-fab";
    fab.type = "button";
    fab.setAttribute("data-act", "help-fab");
    fab.setAttribute("aria-label", "Quick help for this page");
    fab.innerHTML = '<i class="ph-bold ph-question"></i><span class="help-fab-x" data-act="help-fab-hide" role="button" aria-label="Hide floating help button" title="Hide this button">✕</span>';
    document.body.appendChild(fab);
  }
}

export function openPageHelp() {
  const t = helpTopicForPage();
  Sound.tone(540, .04);
  openModal(`${modalHead(t.title, "ph-lifebuoy")}
    <p style="font-size:11px;color:var(--text-muted);margin-bottom:10px">Quick help tailored to this exact page <i class=&quot;ph-fill ph-lightbulb&quot;></i></p>
    <div style="display:flex;flex-direction:column;gap:8px;margin:0 0 12px">
      ${t.tips.map(tip => `<div style="display:flex;gap:8px;align-items:flex-start;background:var(--bg-solid);border:1px solid var(--line-border);border-radius:9px;padding:8px 10px;font-size:12px;color:var(--text-sub)"><i class="ph-fill ph-check-circle" style="color:var(--em);font-size:16px;flex-shrink:0;margin-top:1px"></i><span>${tip}</span></div>`).join("")}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button class="btn-emerald-outline" style="height:38px" data-act="help"><i class="ph-bold ph-compass"></i><span>Interactive Tour &amp; Contact</span></button>
      <button class="btn-danger-outline" style="height:38px" data-act="help-fab-hide"><i class="ph-bold ph-eye-slash"></i><span>Hide This Button</span></button>
    </div>
    <p style="font-size:10px;color:var(--text-muted);margin-top:8px;text-align:center">Changed your mind? <i class=&quot;ph-bold ph-list&quot;></i> Menu → Show Floating Help Button</p>`, false);
}

export function hideHelpFab() {
  sSet("de_ade_help_fab_hidden", "true");
  const fab = document.getElementById("helpFab"); if (fab) fab.remove();
  closeModal();
  toast(" Floating help hidden · re-enable from  Menu");
}

export function toggleHelpFab() {
  const now = isHelpFabHidden();
  sSet("de_ade_help_fab_hidden", now ? "false" : "true");
  renderHelpFab();
  if (typeof buildDrawer === "function") buildDrawer();
  toast(now ? " Floating help button is back!" : "Floating help button hidden");
}

export function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
  const ti = $("themeIcon"); if (ti) ti.className = state.theme === "light" ? "ph-duotone ph-moon-stars" : "ph-duotone ph-sun";
}

export function toggleTheme() { Sound.chime(); state.theme = state.theme === "dark" ? "light" : "dark"; sSet("de_ade_theme_mode", state.theme); applyTheme(); toast(state.theme === "light" ? "☀️ Daylight mode" : "🌙 Dark Forest mode"); }

export function toggleSound() {
  state.soundEnabled = !state.soundEnabled; sSet("de_ade_sound_enabled", state.soundEnabled ? "true" : "false");
  if (state.soundEnabled) { Sound.chime(); toast("🔊 App sounds enabled"); } else toast("🔇 App sounds muted");
}

export function toggleWall() {
  Sound.chime(); state.wallpaper3d = !state.wallpaper3d; sSet("de_ade_3d_wallpaper", state.wallpaper3d ? "true" : "false");
  document.body.classList.toggle("use-3d-wallpaper", state.wallpaper3d);
  toast(state.wallpaper3d ? "3D topographic wallpaper enabled" : "Solid clean background");
}

export function togglePreview() {
  Sound.tone(520, .05); state.mobilePreview = !state.mobilePreview;
  $("appWrapper").classList.toggle("mobile-preview-mode", state.mobilePreview);
  toast(state.mobilePreview ? "2-column mobile preview" : "Full-screen widescreen grid");
}

export async function hardRefresh() {
  toast("Clearing old cached version…");
  try {
    if ("serviceWorker" in navigator) { const regs = await navigator.serviceWorker.getRegistrations(); for (const r of regs) await r.unregister(); }
    if ("caches" in window) { const ks = await caches.keys(); for (const k of ks) await caches.delete(k); }
  } catch (e) {}
  setTimeout(() => { location.href = location.pathname + "?v=" + Date.now(); }, 320);
}

export function syncMobileBottomBar() {
  const updateVV = () => {
    if (!window.visualViewport) return;
    const vv = window.visualViewport;
    const offsetBottom = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
    document.documentElement.style.setProperty("--vv-offset-bottom", offsetBottom + "px");
  };
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", updateVV, { passive: true });
    window.visualViewport.addEventListener("scroll", updateVV, { passive: true });
    updateVV();
  }
  window.addEventListener("resize", updateVV, { passive: true });
}
