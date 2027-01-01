import { CAMPUS_ZONES, DEFAULT_ORDER_WA, IS_SECURE_CTX } from "./config.js";
import { persist, state } from "./state.js";
import { updateChrome } from "./ui.js";

export const $ = id => document.getElementById(id);

export const $$ = sel => Array.prototype.slice.call(document.querySelectorAll(sel));

export function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

export function stripHtml(s) { return String(s == null ? "" : s).replace(/<[^>]*>/g, ""); }

export function sGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

export function sSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

export function sJSON(k, fb) { try { const r = JSON.parse(localStorage.getItem(k)); return r == null ? fb : r; } catch (e) { return fb; } }

const SHUFFLE_SEED = (Math.random() * 0x7fffffff) | 0;

export function marketShuffleKey(s) {
  let h = SHUFFLE_SEED ^ 0x9e3779b9;
  const str = String(s);
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 2654435761); h ^= h >>> 13; }
  return h >>> 0;
}

export function debounce(fn, ms) { let t; return function () { const a = arguments, c = this; clearTimeout(t); t = setTimeout(() => fn.apply(c, a), ms); }; }

export function naira(n) { return "₦" + Number(n || 0).toLocaleString(); }

export function fmtViews(n) { n = Number(n) || 0; return n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n); }

export function cleanReviewerName(name) {
  return String(name || "Student").replace(/\s*\([^)]*\)\s*/g, "").trim() || "Student";
}

export function cleanInput(raw, maxLen) {
  let s = String(raw == null ? "" : raw)
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, "")
    .replace(/[<>{}\[\]\\^~`|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (maxLen && s.length > maxLen) s = s.slice(0, maxLen).trim();
  return s;
}

export function cleanMultiline(raw, maxLen) {
  let s = String(raw == null ? "" : raw)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, "")
    .replace(/[<>{}\[\]\\^~`|]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (maxLen && s.length > maxLen) s = s.slice(0, maxLen).trim();
  return s;
}

export function hasRealText(s, minAlphaNum) {
  const cleaned = cleanInput(s);
  if (!cleaned) return false;
  const alnum = cleaned.replace(/[^a-zA-Z0-9]/g, "");
  return alnum.length >= (minAlphaNum || 2);
}

export function requireSafeText(raw, fieldLabel, minChars, maxLen) {
  const rawStr = String(raw == null ? "" : raw).trim();
  if (!rawStr) {
    Sound.err();
    toast("Please fill in " + fieldLabel + ".");
    return null;
  }
  if (/[<>{}\[\]\\^~`|]/.test(rawStr)) {
    Sound.err();
    toast("Please remove special symbols from " + fieldLabel + ".");
    return null;
  }
  if (maxLen && rawStr.length > maxLen) {
    Sound.err();
    toast(fieldLabel + " cannot exceed " + maxLen + " characters.");
    return null;
  }
  const cleaned = cleanInput(rawStr, maxLen || 160);
  if (!hasRealText(cleaned, minChars || 2)) {
    Sound.err();
    toast("Please enter valid text for " + fieldLabel + ".");
    return null;
  }
  return cleaned;
}

export function safeUrl(raw) {
  const u = String(raw || "").trim();
  if (!u) return "";
  if (/^(https?:|mailto:|tel:|blob:|data:image\/|data:video\/|data:application\/pdf)/i.test(u)) return u;
  if (/^[a-zA-Z0-9_\-./]+\.(jpg|jpeg|png|webp|svg|mp4|pdf)$/i.test(u)) return u;
  return "";
}

export function waPhone(raw) {
  let d = String(raw || "").replace(/[^0-9]/g, "");
  if (!d || d === "2349024726564" || d === "09024726564") return DEFAULT_ORDER_WA;
  if (d.indexOf("00") === 0) d = d.slice(2);
  if (d.indexOf("234") === 0) return d;
  if (d.charAt(0) === "0") return "234" + d.replace(/^0+/, "");
  if (d.length === 10 && /^[789]/.test(d)) return "234" + d;
  return "234" + d;
}

export function openUrl(url) {
  const s = safeUrl(url);
  if (!s) return;
  const a = document.createElement("a"); a.href = s; a.target = "_blank"; a.rel = "noopener noreferrer";
  document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 220);
}

export function waLink(phone, text) { return "https://wa.me/" + waPhone(phone) + "?text=" + encodeURIComponent(text); }

export function baseUrl() {
  const b = (location.origin && location.origin.indexOf("http") === 0) ? location.origin + location.pathname : "https://de-ade.vercel.app/";
  return b.replace(/\/$/, "");
}

export const Sound = {
  ctx: null,
  init() { if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) try { this.ctx = new C(); } catch (e) {} } },
  tone(freq, dur, type) {
    if (state.soundEnabled === false) return;
    try {
      this.init(); if (!this.ctx) return;
      if (this.ctx.state === "suspended") this.ctx.resume();
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(freq || 540, this.ctx.currentTime);
      g.gain.setValueAtTime(0.055, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + (dur || 0.06));
      o.connect(g); g.connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime + (dur || 0.06));
    } catch (e) {}
  },
  chime() { if (state.soundEnabled === false) return; this.tone(587.33, .08, "triangle"); setTimeout(() => this.tone(880, .14, "triangle"), 70); },
  err() { this.tone(220, .1, "sawtooth"); }
};

export function zoneOptions(curLoc) {
  const cur = String(curLoc || "");
  return CAMPUS_ZONES.map(z => `<option value="${esc(z)}" ${cur.indexOf(z) === 0 ? "selected" : ""}>${esc(z)}</option>`).join("") + '<option value="Other / Not on the list">Other / Not on the list</option>';
}

export function fmtDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? (m + "m " + String(r).padStart(2, "0") + "s") : (r + "s");
}

let toastTimer = null;

export function toast(msg, ms) {
  const t = $("toastMsg"); if (!t) return;
  t.textContent = stripHtml(msg); t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), ms || 2400);
}

let pushTimer = null;

function pushBanner(title, body) {
  const b = $("livePushBanner"); if (!b) return;
  $("livePushTitle").textContent = stripHtml(title); $("livePushBody").textContent = stripHtml(body);
  b.classList.add("show");
  if (navigator.vibrate) { try { navigator.vibrate([120, 60, 120]); } catch (e) {} }
  Sound.chime();
  clearTimeout(pushTimer); pushTimer = setTimeout(() => b.classList.remove("show"), 5200);
}

export function hidePush() { const b = $("livePushBanner"); if (b) b.classList.remove("show"); }

export async function deviceNotify(title, body) {
  const cleanTitle = stripHtml(title), cleanBody = stripHtml(body);
  pushBanner(cleanTitle, cleanBody);
  if (!("Notification" in window) || !IS_SECURE_CTX) return;
  try {
    let perm = Notification.permission;
    if (perm === "default") perm = await Notification.requestPermission();
    if (perm !== "granted") return;
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) { await reg.showNotification(cleanTitle, { body: cleanBody, icon: "icon.jpg", badge: "icon.jpg", vibrate: [150, 70, 150], tag: "de-ade-" + Date.now() }); return; }
    }
    new Notification(cleanTitle, { body: cleanBody, icon: "icon.jpg" });
  } catch (e) {}
}

export function visibleNotifs() {
  const me = state.currentUser ? String(state.currentUser.id) : null;
  return state.notifications.filter(n => n && (!n.toUserId || (me && String(n.toUserId) === me)));
}

export function addNotification(vendor, text, pushTitle, targetUserId) {
  const cleanVendor = stripHtml(vendor), cleanText = stripHtml(text);
  state.notifications.unshift({ id: "n_" + Date.now() + "_" + Math.floor(Math.random() * 1000), vendor: cleanVendor, text: cleanText, time: "Just now", unread: true, ts: Date.now(), toUserId: targetUserId || null });
  persist(); updateChrome();
  const forMe = !targetUserId || (state.currentUser && String(state.currentUser.id) === String(targetUserId));
  if (pushTitle && forMe) deviceNotify(stripHtml(pushTitle), cleanText);
}
