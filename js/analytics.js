import { APP_VERSION, IS_SECURE_CTX, SUPABASE_CONFIG } from "./config.js";
import { Sound, cleanInput, esc, fmtDuration, sGet, sJSON, sSet, toast } from "./utils.js";
import { state } from "./state.js";
import { isAdmin } from "./auth.js";
import { renderStage } from "./ui.js";

export const Analytics = (function () {
  const DEVICE_KEY = "de_ade_device_id_v1";
  const BUCKET_KEY = "de_ade_diag_bucket_v1";
  const FLUSH_INTERVAL_MS = 25000;
  const MAX_ACTIVE_STEP_SEC = 60;
  const CAPS = {
    tabs: 32,
    actions: 40,
    products: 40,
    stores: 30,
    categories: 30,
    searches: 25,
    zeroSearches: 20,
    errors: 8
  };

  let bucket = null;
  let dirty = false;
  let flushTimer = null;
  let activeTimer = null;
  let lastTickAt = Date.now();
  let tableUnavailableUntil = 0;

  function todayKey(d) {
    const dt = d || new Date();
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const day = String(dt.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function hourKey() {
    return String(new Date().getHours()).padStart(2, "0");
  }

  function getDeviceId() {
    let id = sGet(DEVICE_KEY);
    if (id && /^d_[a-z0-9_-]{8,36}$/i.test(id)) return id;
    let rand = "";
    try {
      if (window.crypto && typeof window.crypto.randomUUID === "function") {
        rand = window.crypto.randomUUID().replace(/-/g, "").slice(0, 16);
      }
    } catch (e) {}
    if (!rand) {
      rand = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    }
    id = "d_" + rand;
    sSet(DEVICE_KEY, id);
    return id;
  }

  function detectOS() {
    const ua = navigator.userAgent || "";
    if (/android/i.test(ua)) return "Android";
    if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "iOS";
    if (/windows|macintosh|linux|cros/i.test(ua)) return "Desktop";
    return "Other";
  }

  function detectDisplayMode() {
    try {
      if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return "APK/PWA";
      if (window.navigator && window.navigator.standalone === true) return "APK/PWA";
    } catch (e) {}
    return "Browser";
  }

  function detectNet() {
    if (!navigator.onLine) return "offline";
    try {
      const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (c && c.effectiveType) return String(c.effectiveType).slice(0, 12);
    } catch (e) {}
    return "unknown";
  }

  function detectRole() {
    return (state.currentUser && state.currentUser.role) ? String(state.currentUser.role) : "guest";
  }

  function detectLoadMs() {
    try {
      const nav = performance && performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
      if (nav && Number.isFinite(nav.domContentLoadedEventEnd) && nav.domContentLoadedEventEnd > 0) {
        return Math.min(60000, Math.max(0, Math.round(nav.domContentLoadedEventEnd)));
      }
    } catch (e) {}
    return 0;
  }

  function freshBucket(day) {
    return {
      v: 1,
      day: day,
      deviceId: getDeviceId(),
      meta: {
        os: detectOS(),
        mode: detectDisplayMode(),
        role: detectRole(),
        theme: state.theme || "light",
        wall: state.wallpaper3d ? 1 : 0,
        net: detectNet(),
        scr: (window.innerWidth || 0) + "x" + (window.innerHeight || 0),
        ver: APP_VERSION,
        sessions: 0,
        activeSec: 0,
        loadMs: 0,
        offlineHits: 0
      },
      tabs: {},
      actions: {},
      products: {},
      stores: {},
      categories: {},
      searches: {},
      zeroSearches: {},
      hours: {},
      errors: []
    };
  }

  function loadBucket() {
    const today = todayKey();
    const saved = sJSON(BUCKET_KEY, null);
    if (saved && saved.day === today && saved.deviceId) {
      bucket = Object.assign(freshBucket(today), saved);
      bucket.meta = Object.assign(freshBucket(today).meta, saved.meta || {});
      return;
    }
    if (saved && saved.day && saved.day !== today && saved.deviceId) {
      sendBucket(saved, true);
    }
    bucket = freshBucket(today);
    saveLocal();
  }

  function ensureToday() {
    if (!bucket) loadBucket();
    const today = todayKey();
    if (bucket.day !== today) {
      const prev = bucket;
      sendBucket(prev, true);
      bucket = freshBucket(today);
      bucket.meta.sessions = 1;
      dirty = true;
      saveLocal();
    }
    bucket.meta.role = detectRole();
    bucket.meta.theme = state.theme || "light";
    bucket.meta.wall = state.wallpaper3d ? 1 : 0;
    bucket.meta.net = detectNet();
    bucket.meta.ver = APP_VERSION;
  }

  function saveLocal() {
    if (!bucket) return;
    try { sSet(BUCKET_KEY, JSON.stringify(bucket)); } catch (e) {}
  }

  function incMap(map, key, cap) {
    if (!key) return;
    const k = String(key).slice(0, 48);
    if (Object.prototype.hasOwnProperty.call(map, k)) {
      map[k] = (Number(map[k]) || 0) + 1;
    } else if (Object.keys(map).length < cap) {
      map[k] = 1;
    }
  }

  function incNamedMap(map, id, name, cap) {
    if (!id) return;
    const k = String(id).slice(0, 48);
    const label = cleanInput(name || id, 42);
    if (Object.prototype.hasOwnProperty.call(map, k)) {
      map[k].c = (Number(map[k].c) || 0) + 1;
      if (label) map[k].n = label;
    } else if (Object.keys(map).length < cap) {
      map[k] = { c: 1, n: label };
    }
  }

  function sanitizeSearchTerm(raw) {
    let s = String(raw || "").toLowerCase().trim();
    if (!s || s.length < 2) return "";
    if (/@/.test(s) || /\d{7,}/.test(s)) return "";
    s = s.replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 32);
    return s.length >= 2 ? s : "";
  }

  function markDirty() {
    dirty = true;
    incMap(bucket.hours, hourKey(), 24);
    if (!navigator.onLine) bucket.meta.offlineHits = (Number(bucket.meta.offlineHits) || 0) + 1;
    saveLocal();
    scheduleFlush();
  }

  function scheduleFlush() {
    if (flushTimer || !state.diagEnabled) return;
    flushTimer = setTimeout(function () {
      flushTimer = null;
      flush(false);
    }, FLUSH_INTERVAL_MS);
  }

  function sendBucket(targetBucket, useKeepalive) {
    if (!state.diagEnabled || !targetBucket || !SUPABASE_CONFIG.publishableKey || !IS_SECURE_CTX) return;
    if (!navigator.onLine) return;
    if (Date.now() < tableUnavailableUntil) return;
    const row = {
      id: targetBucket.day + "_" + targetBucket.deviceId,
      day: targetBucket.day,
      device_id: targetBucket.deviceId,
      payload: targetBucket,
      updated_at: new Date().toISOString()
    };
    const url = SUPABASE_CONFIG.url + "/rest/v1/" + SUPABASE_CONFIG.analyticsTable;
    try {
      fetch(url, {
        method: "POST",
        keepalive: !!useKeepalive,
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_CONFIG.publishableKey,
          Authorization: "Bearer " + SUPABASE_CONFIG.publishableKey,
          Prefer: "resolution=merge-duplicates,return=minimal"
        },
        body: JSON.stringify([row])
      }).then(function (res) {
        if (res && (res.status === 404 || res.status === 400)) {
          tableUnavailableUntil = Date.now() + 120000;
        }
      }).catch(function () {});
    } catch (e) {}
  }

  function flush(useKeepalive) {
    if (!state.diagEnabled || !bucket || !dirty) return;
    ensureToday();
    dirty = false;
    saveLocal();
    sendBucket(bucket, useKeepalive);
  }

  function tickActiveTime() {
    const now = Date.now();
    const deltaSec = Math.floor((now - lastTickAt) / 1000);
    lastTickAt = now;
    if (!state.diagEnabled || document.hidden || deltaSec <= 0) return;
    ensureToday();
    bucket.meta.activeSec = (Number(bucket.meta.activeSec) || 0) + Math.min(MAX_ACTIVE_STEP_SEC, deltaSec);
    dirty = true;
    saveLocal();
  }

  function init() {
    if (!state.diagEnabled) return;
    loadBucket();
    ensureToday();
    bucket.meta.sessions = (Number(bucket.meta.sessions) || 0) + 1;
    const lm = detectLoadMs();
    if (lm > 0) {
      const prev = Number(bucket.meta.loadMs) || 0;
      bucket.meta.loadMs = prev > 0 ? Math.round((prev + lm) / 2) : lm;
    }
    incMap(bucket.tabs, state.activeTab || "market", CAPS.tabs);
    markDirty();

    if (!activeTimer) {
      activeTimer = setInterval(tickActiveTime, 15000);
    }

    window.addEventListener("error", function (ev) {
      trackError((ev && ev.message) || "Runtime error", (ev && ev.filename ? ev.filename.split("/").pop() + ":" + (ev.lineno || 0) : "script"));
    });
    window.addEventListener("unhandledrejection", function (ev) {
      const reason = ev && ev.reason ? (ev.reason.message || String(ev.reason)) : "Unhandled promise rejection";
      trackError(reason, "promise");
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        tickActiveTime();
        flush(true);
      } else {
        lastTickAt = Date.now();
      }
    });
    window.addEventListener("pagehide", function () {
      tickActiveTime();
      flush(true);
    });
    window.addEventListener("online", function () {
      flush(false);
    });
  }

  function trackTab(tabName) {
    if (!state.diagEnabled || !tabName) return;
    ensureToday();
    incMap(bucket.tabs, String(tabName).toLowerCase(), CAPS.tabs);
    markDirty();
  }

  function trackAction(actionName) {
    if (!state.diagEnabled || !actionName) return;
    ensureToday();
    incMap(bucket.actions, String(actionName).toLowerCase(), CAPS.actions);
    markDirty();
  }

  function trackProduct(v, p) {
    if (!state.diagEnabled || !p) return;
    ensureToday();
    incNamedMap(bucket.products, p.id, p.name, CAPS.products);
    if (v && v.category) incMap(bucket.categories, v.category, CAPS.categories);
    incMap(bucket.actions, "product_view", CAPS.actions);
    markDirty();
  }

  function trackStore(v) {
    if (!state.diagEnabled || !v) return;
    ensureToday();
    incNamedMap(bucket.stores, v.id, v.name, CAPS.stores);
    incMap(bucket.actions, "store_view", CAPS.actions);
    markDirty();
  }

  function trackCategory(cat) {
    if (!state.diagEnabled || !cat || cat === "All") return;
    ensureToday();
    incMap(bucket.categories, cat, CAPS.categories);
    markDirty();
  }

  function trackSearch(query, resultCount) {
    if (!state.diagEnabled) return;
    const term = sanitizeSearchTerm(query);
    if (!term) return;
    ensureToday();
    incMap(bucket.searches, term, CAPS.searches);
    if (Number(resultCount) === 0) incMap(bucket.zeroSearches, term, CAPS.zeroSearches);
    incMap(bucket.actions, "search", CAPS.actions);
    markDirty();
  }

  function trackError(msg, src) {
    if (!state.diagEnabled) return;
    ensureToday();
    const cleanMsg = cleanInput(String(msg || "Unknown error"), 140);
    const cleanSrc = cleanInput(String(src || "app"), 60);
    if (!cleanMsg) return;
    const list = Array.isArray(bucket.errors) ? bucket.errors : (bucket.errors = []);
    const existing = list.find(function (x) { return x && x.m === cleanMsg; });
    if (existing) {
      existing.c = (Number(existing.c) || 0) + 1;
    } else if (list.length < CAPS.errors) {
      list.push({ m: cleanMsg, s: cleanSrc, c: 1 });
    }
    markDirty();
  }

  return {
    init: init,
    flush: flush,
    todayKey: todayKey,
    trackTab: trackTab,
    trackAction: trackAction,
    trackProduct: trackProduct,
    trackStore: trackStore,
    trackCategory: trackCategory,
    trackSearch: trackSearch,
    trackError: trackError
  };
})();

function diagCutoffDay(range) {
  if (range === "all") return null;
  const dt = new Date();
  const daysBack = range === "today" ? 0 : (range === "30d" ? 29 : 6);
  dt.setDate(dt.getDate() - daysBack);
  return Analytics.todayKey(dt);
}

export async function fetchAdminDiagnostics(force) {
  if (!isAdmin()) return;
  if (!force && state.diagLoading) return;
  if (!force && state.diagLastFetched && (Date.now() - state.diagLastFetched) < 15000 && state.diagRows.length) return;
  state.diagLoading = true;
  state.diagError = "";
  if (state.activeTab === "admin" && state.adminSubTab === "diagnostics") renderStage();
  try {
    Analytics.flush(false);
    const cutoff = diagCutoffDay(state.diagRange || "7d");
    let url = SUPABASE_CONFIG.url + "/rest/v1/" + SUPABASE_CONFIG.analyticsTable + "?select=id,day,device_id,payload,updated_at&order=updated_at.desc&limit=1000";
    if (cutoff) url += "&day=gte." + encodeURIComponent(cutoff);
    const res = await fetch(url, {
      cache: "no-store",
      headers: {
        apikey: SUPABASE_CONFIG.publishableKey,
        Authorization: "Bearer " + SUPABASE_CONFIG.publishableKey
      }
    });
    if (!res.ok) {
      state.diagError = res.status === 404
        ? "Table public.deade_analytics not found yet. Run the SQL setup query in Supabase SQL Editor, then tap Refresh."
        : "Could not load diagnostics (HTTP " + res.status + ").";
      state.diagRows = [];
    } else {
      const rows = await res.json();
      state.diagRows = Array.isArray(rows) ? rows : [];
      state.diagLastFetched = Date.now();
    }
  } catch (e) {
    state.diagError = "Network error while loading diagnostics. Check your internet connection and tap Refresh.";
  }
  state.diagLoading = false;
  if (state.activeTab === "admin" && state.adminSubTab === "diagnostics") renderStage();
}

export async function pruneOldDiagnostics(daysToKeep) {
  if (!isAdmin()) return;
  const dt = new Date();
  dt.setDate(dt.getDate() - (Number(daysToKeep) || 30));
  const cutoff = Analytics.todayKey(dt);
  try {
    const url = SUPABASE_CONFIG.url + "/rest/v1/" + SUPABASE_CONFIG.analyticsTable + "?day=lt." + encodeURIComponent(cutoff);
    const res = await fetch(url, {
      method: "DELETE",
      headers: {
        apikey: SUPABASE_CONFIG.publishableKey,
        Authorization: "Bearer " + SUPABASE_CONFIG.publishableKey
      }
    });
    if (res.ok) {
      Sound.chime();
      toast("Pruned diagnostics older than " + cutoff);
      fetchAdminDiagnostics(true);
    } else {
      Sound.err();
      toast("Prune failed (HTTP " + res.status + ")");
    }
  } catch (e) {
    Sound.err();
    toast("Network error while pruning old diagnostics");
  }
}

function aggregateDiagnostics(rows, excludeAdmin) {
  const agg = {
    rowCount: 0,
    uniqueDevices: {},
    sessions: 0,
    totalActiveSec: 0,
    loadMsSum: 0,
    loadMsCount: 0,
    offlineHits: 0,
    tabs: {},
    actions: {},
    products: {},
    stores: {},
    categories: {},
    searches: {},
    zeroSearches: {},
    roles: {},
    os: {},
    modes: {},
    themes: {},
    wallpapers: { on: 0, off: 0 },
    nets: {},
    hours: {},
    days: {},
    errors: {}
  };
  for (let h = 0; h < 24; h++) agg.hours[String(h).padStart(2, "0")] = 0;

  (rows || []).forEach(function (r) {
    const p = (r && r.payload && typeof r.payload === "object") ? r.payload : null;
    if (!p) return;
    const m = p.meta || {};
    const role = String(m.role || "guest");
    if (excludeAdmin && role === "admin") return;

    agg.rowCount++;
    const dev = String(r.device_id || p.deviceId || r.id || "");
    const day = String(r.day || p.day || "");
    if (dev) agg.uniqueDevices[dev] = true;
    if (day) agg.days[day] = (agg.days[day] || 0) + 1;

    agg.sessions += Math.max(0, Number(m.sessions) || 0);
    agg.totalActiveSec += Math.max(0, Number(m.activeSec) || 0);
    const lm = Number(m.loadMs) || 0;
    if (lm > 0 && lm <= 60000) { agg.loadMsSum += lm; agg.loadMsCount++; }
    agg.offlineHits += Math.max(0, Number(m.offlineHits) || 0);

    agg.roles[role] = (agg.roles[role] || 0) + 1;
    const os = String(m.os || "Other");
    agg.os[os] = (agg.os[os] || 0) + 1;
    const mode = String(m.mode || "Browser");
    agg.modes[mode] = (agg.modes[mode] || 0) + 1;
    const th = String(m.theme || "light");
    agg.themes[th] = (agg.themes[th] || 0) + 1;
    if (m.wall) agg.wallpapers.on++; else agg.wallpapers.off++;
    const net = String(m.net || "unknown");
    agg.nets[net] = (agg.nets[net] || 0) + 1;

    const addMap = function (src, dst) {
      if (!src || typeof src !== "object") return;
      Object.keys(src).forEach(function (k) {
        const val = Number(src[k]) || 0;
        if (val > 0) dst[k] = (dst[k] || 0) + val;
      });
    };
    addMap(p.tabs, agg.tabs);
    addMap(p.actions, agg.actions);
    addMap(p.categories, agg.categories);
    addMap(p.searches, agg.searches);
    addMap(p.zeroSearches, agg.zeroSearches);
    addMap(p.hours, agg.hours);

    if (p.products && typeof p.products === "object") {
      Object.keys(p.products).forEach(function (pid) {
        const item = p.products[pid];
        const c = (item && typeof item === "object") ? (Number(item.c) || 0) : (Number(item) || 0);
        const n = (item && typeof item === "object" && item.n) ? String(item.n) : pid;
        if (c <= 0) return;
        if (!agg.products[pid]) agg.products[pid] = { id: pid, name: n, count: 0 };
        agg.products[pid].count += c;
        if (n && n !== pid) agg.products[pid].name = n;
      });
    }
    if (p.stores && typeof p.stores === "object") {
      Object.keys(p.stores).forEach(function (vid) {
        const item = p.stores[vid];
        const c = (item && typeof item === "object") ? (Number(item.c) || 0) : (Number(item) || 0);
        const n = (item && typeof item === "object" && item.n) ? String(item.n) : vid;
        if (c <= 0) return;
        if (!agg.stores[vid]) agg.stores[vid] = { id: vid, name: n, count: 0 };
        agg.stores[vid].count += c;
        if (n && n !== vid) agg.stores[vid].name = n;
      });
    }
    if (Array.isArray(p.errors)) {
      p.errors.forEach(function (er) {
        if (!er || !er.m) return;
        const key = String(er.m);
        if (!agg.errors[key]) agg.errors[key] = { msg: key, src: String(er.s || "app"), count: 0, devices: 0 };
        agg.errors[key].count += Math.max(1, Number(er.c) || 1);
        agg.errors[key].devices += 1;
      });
    }
  });

  agg.deviceCount = Object.keys(agg.uniqueDevices).length;
  agg.avgSessionSec = agg.sessions > 0 ? Math.round(agg.totalActiveSec / agg.sessions) : 0;
  agg.avgLoadMs = agg.loadMsCount > 0 ? Math.round(agg.loadMsSum / agg.loadMsCount) : 0;
  agg.totalErrors = Object.keys(agg.errors).reduce(function (s, k) { return s + agg.errors[k].count; }, 0);
  return agg;
}

function rankedEntries(obj, limit) {
  return Object.keys(obj || {})
    .map(function (k) { return { key: k, val: Number(obj[k]) || 0 }; })
    .filter(function (x) { return x.val > 0; })
    .sort(function (a, b) { return b.val - a.val; })
    .slice(0, limit || 10);
}

function diagBarsHtml(entries, labelMap, dangerStyle) {
  if (!entries.length) return '<div style="font-size:11.5px;color:var(--text-muted);padding:4px 0">No recorded activity in this timeframe yet.</div>';
  const total = entries.reduce(function (s, e) { return s + e.val; }, 0);
  const maxVal = entries[0].val || 1;
  return entries.map(function (e) {
    const pctTotal = total > 0 ? Math.round((e.val / total) * 100) : 0;
    const pctWidth = Math.max(4, Math.round((e.val / maxVal) * 100));
    const lbl = (labelMap && labelMap[e.key]) ? labelMap[e.key] : e.key;
    return `<div class="diag-bar-row">
      <div class="diag-bar-top">
        <span class="diag-bar-name" title="${esc(lbl)}">${esc(lbl)}</span>
        <span class="diag-bar-val">${e.val.toLocaleString()} (${pctTotal}%)</span>
      </div>
      <div class="diag-bar-track"><div class="diag-bar-fill ${dangerStyle ? "danger" : ""}" style="width:${pctWidth}%"></div></div>
    </div>`;
  }).join("");
}

function csvSafeCell(v) {
  let s = String(v == null ? "" : v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

export function exportDiagnostics(format) {
  if (!isAdmin()) return;
  const agg = aggregateDiagnostics(state.diagRows, state.diagExcludeAdmin);
  const stamp = Analytics.todayKey();
  let content = "";
  let mime = "application/json";
  let filename = "de-ade-diagnostics-" + state.diagRange + "-" + stamp + ".json";
  if (format === "csv") {
    mime = "text/csv;charset=utf-8";
    filename = "de-ade-diagnostics-" + state.diagRange + "-" + stamp + ".csv";
    const lines = [["section", "item", "count"].map(csvSafeCell).join(",")];
    const pushRows = function (sec, list) {
      list.forEach(function (x) { lines.push([sec, x.key, x.val].map(csvSafeCell).join(",")); });
    };
    pushRows("tab", rankedEntries(agg.tabs, 50));
    pushRows("action", rankedEntries(agg.actions, 50));
    pushRows("category", rankedEntries(agg.categories, 50));
    pushRows("search", rankedEntries(agg.searches, 50));
    pushRows("zero_search", rankedEntries(agg.zeroSearches, 50));
    pushRows("os", rankedEntries(agg.os, 20));
    pushRows("role", rankedEntries(agg.roles, 20));
    Object.keys(agg.products).forEach(function (k) {
      lines.push(["product", agg.products[k].name, agg.products[k].count].map(csvSafeCell).join(","));
    });
    Object.keys(agg.stores).forEach(function (k) {
      lines.push(["store", agg.stores[k].name, agg.stores[k].count].map(csvSafeCell).join(","));
    });
    Object.keys(agg.errors).forEach(function (k) {
      lines.push(["error", agg.errors[k].msg, agg.errors[k].count].map(csvSafeCell).join(","));
    });
    content = lines.join("\n");
  } else {
    content = JSON.stringify({
      exportedAt: new Date().toISOString(),
      range: state.diagRange,
      excludeAdmin: state.diagExcludeAdmin,
      summary: {
        uniqueDevices: agg.deviceCount,
        sessions: agg.sessions,
        avgSessionSec: agg.avgSessionSec,
        avgLoadMs: agg.avgLoadMs,
        offlineHits: agg.offlineHits,
        totalErrors: agg.totalErrors
      },
      tabs: agg.tabs,
      actions: agg.actions,
      products: agg.products,
      stores: agg.stores,
      categories: agg.categories,
      searches: agg.searches,
      zeroSearches: agg.zeroSearches,
      roles: agg.roles,
      os: agg.os,
      modes: agg.modes,
      themes: agg.themes,
      wallpapers: agg.wallpapers,
      nets: agg.nets,
      hours: agg.hours,
      errors: agg.errors
    }, null, 2);
  }
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 300);
  Sound.chime();
  toast("Exported " + filename);
}

export function renderDiagnosticsTab() {
  if (!isAdmin()) return "";
  const agg = aggregateDiagnostics(state.diagRows, state.diagExcludeAdmin);

  const tabLabels = {
    market: "Market Home",
    events: "Pulse (Events)",
    sug: "Official Hub",
    study: "Study Hub",
    "study:cbt": "Study -> CBT Arena",
    "study:pdf": "Study -> PDF Bank",
    "study:timetable": "Study -> Timetable",
    "study:donate": "Study -> Donate PDF",
    map: "Campus Map",
    keke: "Keke (Coming Soon)",
    vendor_studio: "Vendor Studio",
    admin: "Admin Console",
    auth: "Account / Sign In"
  };

  const actionLabels = {
    product_view: "Product Detail Views",
    store_view: "Store Profile Views",
    order_wa: "WhatsApp Order Taps",
    add_cart: "Add to Cart",
    like: "Product Likes",
    follow_store: "Store Follows",
    search: "Smart Searches",
    event_view: "Event Detail Opens",
    cbt_start: "CBT Exams Started",
    cbt_submit: "CBT Exams Submitted",
    pdf_read: "PDFs Opened",
    pdf_offline: "PDFs Saved Offline",
    ad_click: "Sponsored Ad Clicks",
    keke_click: "Keke Button Taps",
    keke_waitlist: "Keke Waitlist Joins",
    share_product: "Product Links Shared",
    share_store: "Store Links Shared",
    gps_use: "GPS Near Me / Confirm",
    store_create: "New Stores Launched",
    product_publish: "Products Published",
    review_post: "Reviews Posted"
  };

  const topTabs = rankedEntries(agg.tabs, 10);
  const topActions = rankedEntries(agg.actions, 12);
  const topProducts = Object.keys(agg.products)
    .map(function (k) { return { key: agg.products[k].name, val: agg.products[k].count, id: k }; })
    .sort(function (a, b) { return b.val - a.val; })
    .slice(0, 8);
  const topStores = Object.keys(agg.stores)
    .map(function (k) { return { key: agg.stores[k].name, val: agg.stores[k].count, id: k }; })
    .sort(function (a, b) { return b.val - a.val; })
    .slice(0, 8);
  const topCats = rankedEntries(agg.categories, 8);
  const topSearches = rankedEntries(agg.searches, 10);
  const topZeroSearches = rankedEntries(agg.zeroSearches, 8);
  const topErrors = Object.keys(agg.errors)
    .map(function (k) { return agg.errors[k]; })
    .sort(function (a, b) { return b.count - a.count; })
    .slice(0, 8);

  const hourMax = Math.max(1, Math.max.apply(null, Object.keys(agg.hours).map(function (h) { return agg.hours[h] || 0; })));
  const hourBars = Object.keys(agg.hours).sort().map(function (h) {
    const val = agg.hours[h] || 0;
    const pct = val > 0 ? Math.max(8, Math.round((val / hourMax) * 100)) : 3;
    const showLbl = Number(h) % 4 === 0 ? h : "";
    return `<div class="diag-hour-col" title="${h}:00 - ${val} events">
      <div class="diag-hour-bar" style="height:${pct}%;opacity:${val > 0 ? "1" : ".22"}"></div>
      <span class="diag-hour-lbl">${showLbl}</span>
    </div>`;
  }).join("");

  const pillRow = function (obj) {
    const list = rankedEntries(obj, 10);
    if (!list.length) return '<span style="font-size:11px;color:var(--text-muted)">No data yet</span>';
    return '<div class="diag-pill-list">' + list.map(function (x) {
      return `<span class="diag-pill">${esc(x.key)}: <b>${x.val}</b></span>`;
    }).join("") + "</div>";
  };

  return `<div class="diag-toolbar">
      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
        ${[["today", "Today"], ["7d", "7 Days"], ["30d", "30 Days"], ["all", "All Time"]].map(function (r) {
          return `<button type="button" class="filter-pill ${state.diagRange === r[0] ? "active" : ""}" data-act="diag-range" data-range="${r[0]}">${r[1]}</button>`;
        }).join("")}
        <button type="button" class="filter-pill ${state.diagExcludeAdmin ? "active" : ""}" data-act="diag-toggle-admin">${state.diagExcludeAdmin ? "Admin Excluded" : "Including Admin"}</button>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        <button type="button" class="btn-amber" style="height:29px;padding:0 10px;font-size:10.5px" data-act="diag-refresh"><i class="ph-bold ph-arrows-clockwise"></i><span>${state.diagLoading ? "Loading..." : "Refresh"}</span></button>
        <button type="button" class="btn-emerald-outline" style="height:29px;padding:0 9px;font-size:10.5px" data-act="diag-export-csv"><i class="ph-bold ph-file-csv"></i><span>CSV</span></button>
        <button type="button" class="btn-emerald-outline" style="height:29px;padding:0 9px;font-size:10.5px" data-act="diag-export-json"><i class="ph-bold ph-download-simple"></i><span>JSON</span></button>
        <button type="button" class="btn-danger-outline" style="height:29px;padding:0 9px;font-size:10.5px" data-act="diag-prune"><i class="ph-bold ph-broom"></i><span>Prune &gt;30d</span></button>
      </div>
    </div>

    ${state.diagError ? `<div class="locked-note" style="margin-bottom:10px"><i class="ph-bold ph-warning-circle" style="font-size:18px;color:var(--danger);flex-shrink:0"></i><span>${esc(state.diagError)}</span></div>` : ""}

    <div class="diag-kpi-grid">
      <div class="diag-kpi"><span class="diag-kpi-lbl">Unique Devices</span><span class="diag-kpi-val">${agg.deviceCount.toLocaleString()}</span><span class="diag-kpi-sub">${agg.rowCount} device-day records</span></div>
      <div class="diag-kpi"><span class="diag-kpi-lbl">Total Sessions</span><span class="diag-kpi-val">${agg.sessions.toLocaleString()}</span><span class="diag-kpi-sub">Avg ${fmtDuration(agg.avgSessionSec)} / session</span></div>
      <div class="diag-kpi"><span class="diag-kpi-lbl">WhatsApp Orders</span><span class="diag-kpi-val">${(agg.actions.order_wa || 0).toLocaleString()}</span><span class="diag-kpi-sub">${(agg.actions.add_cart || 0).toLocaleString()} cart adds</span></div>
      <div class="diag-kpi"><span class="diag-kpi-lbl">Avg Load Speed</span><span class="diag-kpi-val">${agg.avgLoadMs ? (agg.avgLoadMs + "ms") : "--"}</span><span class="diag-kpi-sub">${agg.offlineHits} offline actions</span></div>
      <div class="diag-kpi"><span class="diag-kpi-lbl">JS Errors</span><span class="diag-kpi-val" style="color:${agg.totalErrors ? "var(--danger)" : "var(--em)"}">${agg.totalErrors.toLocaleString()}</span><span class="diag-kpi-sub">${topErrors.length} unique issue(s)</span></div>
    </div>

    <div class="diag-grid">
      <div class="diag-card">
        <div class="diag-card-head"><span><i class="ph-duotone ph-squares-four"></i> Most-Used Features &amp; Tabs</span><span style="font-size:10px;color:var(--text-muted)">Ranked</span></div>
        ${diagBarsHtml(topTabs, tabLabels, false)}
      </div>
      <div class="diag-card">
        <div class="diag-card-head"><span><i class="ph-duotone ph-cursor-click"></i> Top User Actions &amp; Funnel</span><span style="font-size:10px;color:var(--text-muted)">Interactions</span></div>
        ${diagBarsHtml(topActions, actionLabels, false)}
      </div>
      <div class="diag-card">
        <div class="diag-card-head"><span><i class="ph-duotone ph-shopping-bag"></i> Most-Viewed Products</span><span style="font-size:10px;color:var(--text-muted)">Top 8</span></div>
        ${diagBarsHtml(topProducts, null, false)}
      </div>
      <div class="diag-card">
        <div class="diag-card-head"><span><i class="ph-duotone ph-storefront"></i> Most-Visited Stores</span><span style="font-size:10px;color:var(--text-muted)">Top 8</span></div>
        ${diagBarsHtml(topStores, null, false)}
      </div>
      <div class="diag-card">
        <div class="diag-card-head"><span><i class="ph-duotone ph-magnifying-glass"></i> Top Campus Searches</span><span style="font-size:10px;color:var(--text-muted)">Demand</span></div>
        ${diagBarsHtml(topSearches, null, false)}
      </div>
      <div class="diag-card">
        <div class="diag-card-head"><span><i class="ph-duotone ph-warning-circle"></i> Zero-Result Searches (Unmet Demand)</span><span style="font-size:10px;color:var(--danger)">Opportunity</span></div>
        ${diagBarsHtml(topZeroSearches, null, true)}
      </div>
      <div class="diag-card">
        <div class="diag-card-head"><span><i class="ph-duotone ph-tag"></i> Popular Categories</span></div>
        ${diagBarsHtml(topCats, null, false)}
      </div>
      <div class="diag-card">
        <div class="diag-card-head"><span><i class="ph-duotone ph-clock"></i> Peak Campus Hours (00-23)</span><span style="font-size:10px;color:var(--text-muted)">Local Time</span></div>
        <div class="diag-hour-chart">${hourBars}</div>
      </div>
    </div>

    <div class="diag-grid">
      <div class="diag-card">
        <div class="diag-card-head"><span><i class="ph-duotone ph-device-mobile"></i> Environment &amp; Preferences</span></div>
        <div style="font-size:10.5px;font-weight:800;color:var(--text-muted)">OPERATING SYSTEM</div>
        ${pillRow(agg.os)}
        <div style="font-size:10.5px;font-weight:800;color:var(--text-muted);margin-top:4px">INSTALL MODE &amp; USER ROLES</div>
        ${pillRow(agg.modes)}
        ${pillRow(agg.roles)}
        <div style="font-size:10.5px;font-weight:800;color:var(--text-muted);margin-top:4px">THEME, WALLPAPER &amp; NETWORK</div>
        ${pillRow(agg.themes)}
        <div class="diag-pill-list">
          <span class="diag-pill">3D Wallpaper ON: <b>${agg.wallpapers.on}</b></span>
          <span class="diag-pill">3D Wallpaper OFF: <b>${agg.wallpapers.off}</b></span>
        </div>
        ${pillRow(agg.nets)}
      </div>
      <div class="diag-card">
        <div class="diag-card-head"><span><i class="ph-duotone ph-bug"></i> Client Runtime Error Log</span><span style="font-size:10px;color:var(--text-muted)">No PII</span></div>
        ${topErrors.length ? topErrors.map(function (er) {
          return `<div class="diag-err-row">
            <div style="min-width:0"><div style="font-weight:800;color:var(--danger);word-break:break-word">${esc(er.msg)}</div><div style="font-size:10px;color:var(--text-muted);margin-top:2px">${esc(er.src)} · ${er.devices} device(s)</div></div>
            <span class="role-badge" style="background:rgba(239,68,68,.18);color:var(--danger);border:1px solid var(--danger);flex-shrink:0">${er.count}x</span>
          </div>`;
        }).join("") : '<div style="font-size:12px;color:var(--em);font-weight:700;padding:8px 0">Zero client-side runtime errors recorded in this period.</div>'}
      </div>
    </div>`;
}
