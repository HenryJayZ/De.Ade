import { APP_VERSION, DEFAULT_ORDER_WA, EMAILJS_DEFAULTS, IS_SECURE_CTX } from "./config.js";
import { $, sGet, sSet } from "./utils.js";
import { restoreAccountStateFromUser, restoreUiState, setBootPersistBlocked, state } from "./state.js";
import { normalizeVendorsList, pullCloud } from "./cloud.js";
import { Analytics } from "./analytics.js";
import { applyTheme, buildNav, renderStage, syncMobileBottomBar, updateChrome } from "./ui.js";
import { findProduct, openProduct, openStoreProfile } from "./modules/market.js";
import { focusLiveLocation, parseLocParam } from "./modules/map.js";
import { openAppTour, openVendorOnboarding } from "./modules/modals.js";
import "./events.js";

function checkDeepLink() {
  try {
    const p = new URLSearchParams(location.search);
    const sid = p.get("store"), pid = p.get("product"), onboard = p.get("onboard"), tour = p.get("tour"), loc = p.get("loc");
    if (onboard) { setTimeout(openVendorOnboarding, 420); return; }
    if (tour) { setTimeout(() => openAppTour(0), 420); return; }
    if (pid) { const f = findProduct(sid, pid); if (f.p) { setTimeout(() => openProduct(f.v.id, f.p.id), 420); return; } }
    if (sid) { const v = state.vendors.find(x => x.id === sid); if (v) { setTimeout(() => openStoreProfile(v.id), 420); const lp = parseLocParam(loc); if (lp) setTimeout(() => focusLiveLocation(lp.lat, lp.lng, v.name, v.id), 640); } }
  } catch (e) {}
}

function migrate() {
  const legacyMap = [
    ["de" + "ade_registered_users_master", "de_ade_registered_users_master"],
    ["de" + "ade_session_v23", "de_ade_session_v26"],
    ["de" + "ade_vendors_v140", "de_ade_vendors_v26"],
    ["de" + "ade_events_v4", "de_ade_events_v26"],
    ["de" + "ade_sponsored_ads_v17", "de_ade_sponsored_ads_v26"],
    ["de" + "ade_pdf_bank_v18", "de_ade_pdf_bank_v26"],
    ["de" + "ade_cbt_quizzes_v18", "de_ade_cbt_quizzes_v26"],
    ["de" + "ade_owned_store_ids", "de_ade_owned_store_ids"]
  ];
  legacyMap.forEach(pair => {
    const oldVal = sGet(pair[0]);
    if (oldVal && !sGet(pair[1])) sSet(pair[1], oldVal);
    try { localStorage.removeItem(pair[0]); } catch (e) {}
  });
  const DEMO = ["v1", "v2", "v3", "v4", "v5", "v6"];
  if (state.myVendorId && DEMO.indexOf(state.myVendorId) >= 0 && !state.ownedStoreIds.length && !state.currentUser) {
    state.myVendorId = null; sSet("de_ade_my_vendor_id", "");
  }
  const privIds = ["usr_web_admin", "usr_henry", "usr_jerry", "usr_sug", "usr_tutor"];
  state.users = (state.users || []).filter(u => u && privIds.indexOf(u.id) < 0);
  state.payConfig.emailjsServiceId = state.payConfig.emailjsServiceId || EMAILJS_DEFAULTS.serviceId;
  state.payConfig.emailjsTemplateId = state.payConfig.emailjsTemplateId || EMAILJS_DEFAULTS.templateId;
  state.payConfig.emailjsPublicKey = state.payConfig.emailjsPublicKey || EMAILJS_DEFAULTS.publicKey;
  state.payConfig.welcomeTemplateId = state.payConfig.welcomeTemplateId || "iu67ykj";
  state.events.forEach(ev => {
    if (!ev.flyerRatio) ev.flyerRatio = "auto";
    if (!Array.isArray(ev.volunteersNeeded)) ev.volunteersNeeded = ["Media / Photography", "Ushering"];
    if (!ev.organizerPhone || ev.organizerPhone === "2349024726564") ev.organizerPhone = DEFAULT_ORDER_WA;
    if (ev.creatorEmail === undefined) ev.creatorEmail = "";
    if (!ev.photoUrl || ev.photoUrl.indexOf("1508098682722-e99c43a406b2") >= 0) {
      ev.photoUrl = "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=600&q=80";
    }
  });
  normalizeVendorsList(state.vendors);
  if (state.wallpaper3d) document.body.classList.add("use-3d-wallpaper");
}

function bootPWA() {
  if (!IS_SECURE_CTX || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js?v=" + APP_VERSION).then(reg => reg.update()).catch(() => {});
  });
}

function boot() {
  setBootPersistBlocked(true);
  migrate();
  restoreUiState();
  syncMobileBottomBar();
  if (state.currentUser) restoreAccountStateFromUser(state.currentUser);
  buildNav();
  applyTheme();
  bootPWA();
  updateChrome();
  renderStage();
  Analytics.init();
  try { if (state._restoreScrollY > 0) window.scrollTo(0, state._restoreScrollY); } catch (e) {}
  setBootPersistBlocked(false);
  checkDeepLink();
  if (state.cloudSyncEnabled) setTimeout(() => pullCloud(false), 700);
  setTimeout(() => { const sp = $("deAdeLaunchSplash"); if (sp) sp.classList.add("hide-splash"); }, 650);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
