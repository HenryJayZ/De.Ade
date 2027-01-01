import { DEFAULT_AVATAR, IS_SECURE_CTX, LANDMARKS, SUPABASE_CONFIG, ZONES_META } from "../config.js";
import { $, Sound, addNotification, baseUrl, esc, fmtDuration, toast } from "../utils.js";
import { persist, state } from "../state.js";
import { pullCloud, pushCloud } from "../cloud.js";
import { canManageStore, isStoreVisible } from "../auth.js";
import { Analytics } from "../analytics.js";
import { closeModal, modalHead, openModal, renderStage } from "../ui.js";
import { myStore } from "./vendor.js";

function zoneOfVendor(v) {
  const p = (v.location || "").toLowerCase();
  if (p.indexOf("adelabu market") >= 0 || p.indexOf("stall") >= 0) return "adelabu";
  if (p.indexOf("plaza") >= 0 || p.indexOf("studio") >= 0 || p.indexOf("creator") >= 0) return "plaza";
  if (p.indexOf("hostel") >= 0) return "hostel";
  if (p.indexOf("science") >= 0 || p.indexOf("slt") >= 0 || p.indexOf("faculty") >= 0 || p.indexOf("library") >= 0) return "faculty";
  if (p.indexOf("mini") >= 0 || p.indexOf("gwagwalada") >= 0) return "mini";
  return "adelabu";
}

function vendorCoords(v, i) {
  if (v && v.liveLocationSharing && typeof v.liveLat === "number" && typeof v.liveLng === "number" && isFinite(v.liveLat) && isFinite(v.liveLng)) return { lat: v.liveLat, lng: v.liveLng };
  if (typeof v.lat === "number" && typeof v.lng === "number") return { lat: v.lat, lng: v.lng };
  const b = ZONES_META[zoneOfVendor(v)] || ZONES_META.adelabu, o = (i + 1) * 0.00025;
  return { lat: b.lat + (i % 2 === 0 ? o : -o), lng: b.lng + o };
}

function mapVisible() {
  const q = (state.mapSearchQuery || "").toLowerCase().trim();
  const stores = state.mapPinTypeFilter === "landmarks" ? [] : (state.mapSoloStoreId ? state.vendors.filter(v => isStoreVisible(v) && v.id === state.mapSoloStoreId) : state.vendors.filter(v => {
    if (!isStoreVisible(v)) return false;
    const okZ = state.mapZoneFilter === "all" || zoneOfVendor(v) === state.mapZoneFilter;
    const okQ = !q || (v.name + " " + v.location + " " + v.category + " " + v.desc).toLowerCase().indexOf(q) >= 0;
    return okZ && okQ;
  }));
  const verifiedLandmarks = LANDMARKS.filter(l => l && l.verified !== false);
  const lms = state.mapPinTypeFilter === "stores" ? [] : (state.mapSoloLandmarkId ? verifiedLandmarks.filter(l => l.id === state.mapSoloLandmarkId) : verifiedLandmarks.filter(l => {
    const okZ = state.mapZoneFilter === "all" || l.zone === "all" || l.zone === state.mapZoneFilter;
    const okQ = !q || (l.name + " " + l.category + " " + l.desc).toLowerCase().indexOf(q) >= 0;
    return okZ && okQ;
  }));
  return { stores, lms, q };
}

export function renderMap() {
  const { stores, lms, q } = mapVisible();
  const zm = ZONES_META[state.mapZoneFilter] || ZONES_META.all;
  const zonePills = [["all", "<i class=\'ph-duotone ph-map-trifold\'></i> All UniAbuja"], ["faculty", "<i class=\'ph-duotone ph-graduation-cap\'></i> Faculties / SLT"], ["adelabu", "<i class=\'ph-duotone ph-bowl-food\'></i> Adelabu Market & SUB"], ["plaza", "<i class=\'ph-fill ph-lightning\'></i> Plaza & Studios"], ["hostel", "<i class=\'ph-duotone ph-house\'></i> Hostels & Clinic"], ["mini", "<i class=\'ph-duotone ph-van\'></i> Mini Campus"]]
    .map(z => `<button class="filter-pill ${state.mapZoneFilter === z[0] ? "active" : ""}" data-act="map-zone" data-z="${z[0]}">${z[1]}</button>`).join("");
  const stage = state.mapLayerStyle === "google"
    ? `<iframe src="https://maps.google.com/maps?q=${zm.g}&t=h&z=${zm.zoom}&ie=UTF8&iwloc=&output=embed" style="width:100%;height:400px;border:0;display:block" allowfullscreen loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Google Maps UniAbuja"></iframe>`
    : `<div id="uniabujaRealMap"></div>`;
  let bottom = "";
  if (state.mapSubTab === "boxes" && !q) {
    bottom = `<div style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;padding:0 2px">
        <strong style="font-size:13px">🧭 Choose Map Directory</strong><span style="font-size:10.5px;color:var(--em);font-weight:700">Tap a square to filter</span></div>
      <div class="study-square-grid" style="grid-template-columns:repeat(2,1fr)">
        <div class="study-square-box reveal" data-act="map-sub" data-sub="stores">
          <span class="study-square-badge">${state.vendors.length} Stores</span>
          <div class="study-square-icon" style="background:rgba(245,158,11,.16);border:1.5px solid var(--amber);color:var(--amber)"><i class="ph-duotone ph-storefront"></i></div>
          <div class="study-square-title">Campus Stores &amp; Stalls</div><div class="study-square-sub">Vendor pins &amp; people on the map</div></div>
        <div class="study-square-box reveal" data-act="map-sub" data-sub="landmarks">
          <span class="study-square-badge">${LANDMARKS.filter(l => l && l.verified !== false).length} Places</span>
          <div class="study-square-icon" style="background:rgba(56,189,248,.16);border:1.5px solid #38BDF8;color:#38BDF8"><i class="ph-duotone ph-buildings"></i></div>
          <div class="study-square-title">School Locations &amp; Buildings</div><div class="study-square-sub">Faculties, SLT, hostels &amp; clinic</div></div>
      </div>`;
  } else if (state.mapSubTab === "stores" || (q && state.mapPinTypeFilter !== "landmarks")) {
    bottom = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px">
        <button class="btn-emerald-outline" style="height:31px;padding:0 11px" data-act="map-sub" data-sub="boxes"><i class="ph-bold ph-arrow-left"></i><span>Back</span></button>
        <div style="font-size:12.5px;font-weight:800;color:var(--amber)"><i class=\'ph-duotone ph-storefront\'></i> Campus Stores &amp; Stalls (${stores.length})</div>
        <button class="btn-emerald-outline" style="height:29px;padding:0 10px;font-size:10.5px" data-act="map-sub" data-sub="landmarks">School Locations →</button></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:6px;margin-bottom:12px">
        ${stores.map((v, i) => { const c = vendorCoords(v, i); return `<div class="map-zone-card reveal">
          <div style="display:flex;align-items:center;gap:9px;min-width:0">
            <img src="${esc(v.avatarUrl || DEFAULT_AVATAR)}" loading="lazy" style="width:42px;height:42px;border-radius:50%;border:2px solid var(--amber);flex-shrink:0;object-fit:cover" alt="" onerror="this.style.visibility='hidden'">
            <div style="min-width:0"><div style="font-weight:800;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(v.name)}</div>
            <div style="font-size:11px;color:var(--em);font-weight:700"> ${esc(v.location)}</div>
            <div style="font-size:10px;color:var(--text-muted)">GPS: ${c.lat.toFixed(4)}° N, ${c.lng.toFixed(4)}° E</div></div></div>
          <div style="display:flex;gap:4px;flex-shrink:0">
            <button class="btn-emerald-outline" style="height:31px;padding:0 9px;font-size:10.5px" data-act="map-focus" data-v="${v.id}" title="Zoom to stall"><i class="ph-bold ph-crosshair"></i></button>
            <a class="btn-emerald-outline" style="height:31px;padding:0 9px;font-size:10.5px;text-decoration:none" href="https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}" target="_blank" rel="noopener" title="Directions"><i class="ph-bold ph-navigation-arrow"></i></a>
            <button class="btn-amber" style="height:31px;padding:0 10px;font-size:10.5px" data-act="store" data-v="${v.id}"><span>Store</span></button></div></div>`; }).join("") || '<p style="font-size:12px;color:var(--text-muted);padding:10px">No matching stores in this zone.</p>'}
      </div>`;
  } else {
    bottom = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px">
        <button class="btn-emerald-outline" style="height:31px;padding:0 11px" data-act="map-sub" data-sub="boxes"><i class="ph-bold ph-arrow-left"></i><span>Back</span></button>
        <div style="font-size:12.5px;font-weight:800;color:#38BDF8">🏫 School Locations, Faculties &amp; Hostels (${lms.length})</div>
        <button class="btn-emerald-outline" style="height:29px;padding:0 10px;font-size:10.5px" data-act="map-sub" data-sub="stores">Stores →</button></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:6px;margin-bottom:12px">
        ${lms.map(l => `<div class="map-zone-card reveal" style="border-color:rgba(56,189,248,.5)">
          <div style="display:flex;align-items:center;gap:9px;min-width:0">
            <div style="width:40px;height:40px;border-radius:50%;background:rgba(56,189,248,.16);border:2px solid #38BDF8;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">${l.icon}</div>
            <div style="min-width:0"><div style="font-weight:800;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(l.name)}</div>
            <div style="font-size:10.5px;color:#38BDF8;font-weight:700">🏫 ${esc(l.category)}</div>
            <div style="font-size:10px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(l.desc)}</div></div></div>
          <div style="display:flex;gap:4px;flex-shrink:0">
            <button class="btn-emerald-outline" style="height:31px;padding:0 9px;font-size:10.5px" data-act="map-locate" data-l="${l.id}"><i class="ph-bold ph-crosshair"></i><span>Locate</span></button>
            <a class="btn-amber" style="height:31px;padding:0 10px;font-size:10.5px;text-decoration:none" href="https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}" target="_blank" rel="noopener"><i class="ph-bold ph-navigation-arrow"></i><span>Go</span></a></div></div>`).join("") || '<p style="font-size:12px;color:var(--text-muted);padding:10px">No matching school locations in this zone.</p>'}
      </div>`;
  }
  return `<div class="market-control-bar">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
      <div style="min-width:0"><strong style="font-size:14.5px;display:block"><i class=\'ph-duotone ph-map-trifold\'></i> UniAbuja HD Campus Navigator</strong>
      <span style="font-size:11px;color:var(--text-muted)">Satellite, street &amp; Google layers · tap any pin for directions.</span></div>
      <div style="display:flex;gap:4px;flex-wrap:wrap">
        <button class="filter-pill ${state.mapLayerStyle === "satellite" ? "active" : ""}" data-act="map-layer" data-l="satellite">🛰️ Satellite</button>
        <button class="filter-pill ${state.mapLayerStyle === "street" ? "active" : ""}" data-act="map-layer" data-l="street"><i class=\'ph-duotone ph-map-trifold\'></i> Simple</button>
        <button class="filter-pill ${state.mapLayerStyle === "google" ? "active" : ""}" data-act="map-layer" data-l="google"><i class=\'ph-fill ph-map-pin\'></i> Google Embed</button>
        <button class="btn-amber" style="height:29px;padding:0 10px;font-size:10.5px" data-act="pin-stall"><i class="ph-bold ph-map-pin"></i><span>${state.pinningStallMode ? "Tap Map Now…" : "Pin a Stall"}</span></button>
        <button class="btn-emerald-outline" style="height:29px;padding:0 10px;font-size:10.5px" data-act="gps-near"><i class=\'ph-fill ph-map-pin\'></i> My GPS</button>
        <button class="btn-emerald-outline" style="height:29px;padding:0 10px;font-size:10.5px" data-act="map-reset"><i class="ph-bold ph-arrows-counter-clockwise"></i><span>Reset</span></button></div></div>
    <div style="display:flex;gap:5px;align-items:center;margin-bottom:5px">
      <div class="search-wrap"><i class="ph-bold ph-magnifying-glass search-icon"></i>
        <input type="search" id="mapSearchInput" class="search-input" autocomplete="off" placeholder="Search any store, faculty, SLT, Senate, clinic or hostel…" value="${esc(state.mapSearchQuery)}"></div>
      ${state.mapSearchQuery ? '<button class="btn-emerald-outline" data-act="map-clear-q" style="flex-shrink:0">Clear</button>' : ""}</div>
    ${state.pinningStallMode ? '<div style="background:rgba(245,158,11,.16);border:1px solid var(--amber);padding:6px 9px;border-radius:7px;font-size:11px;font-weight:700;color:var(--amber);margin-bottom:6px"><i class=\'ph-fill ph-push-pin\'></i> Stall mapping mode: tap the exact roof/walkway below to pin real GPS coordinates to your store.</div>' : ""}
    ${state.mapSoloStoreId || state.mapSoloLandmarkId ? `<div style="background:rgba(52,211,153,.14);border:1.5px solid var(--em);padding:6px 9px;border-radius:7px;font-size:11px;font-weight:800;color:var(--em);margin:6px 0;display:flex;justify-content:space-between;align-items:center;gap:6px"><span><i class=\'ph-bold ph-target\'></i> Pinpointing a single location</span><button class="btn-amber" style="height:25px;padding:0 9px;font-size:10px" data-act="map-reset">✕ Show All Pins</button></div>` : ""}
    <div class="smart-row">${zonePills}</div></div>
  <div class="campus-map-wrap" style="margin-bottom:10px">${stage}</div>${bottom}`;
}

let leafletMap = null;

export function initLeaflet() {
  const el = $("uniabujaRealMap");
  if (!el || !window.L) {
    if (el) el.innerHTML = '<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--text-muted);font-size:12px;padding:20px;text-align:center"><i class="ph-duotone ph-wifi-slash" style="font-size:36px;color:var(--amber)"></i><b>Interactive map needs internet the first time.</b><span>The full store &amp; landmark directory with Google Maps direction links still works below · tap any "Go" button.</span></div>';
    return;
  }
  if (leafletMap) { try { leafletMap.remove(); } catch (e) {} leafletMap = null; }
  const zm = ZONES_META[state.mapZoneFilter] || ZONES_META.all;
  const map = window.L.map(el, { center: [zm.lat, zm.lng], zoom: zm.zoom, zoomControl: true, preferCanvas: true });
  leafletMap = map;
  window.L.tileLayer("https://mt1.google.com/vt/lyrs=" + (state.mapLayerStyle === "satellite" ? "y" : "m") + "&x={x}&y={y}&z={z}", { maxZoom: 20, maxNativeZoom: 20, detectRetina: true, attribution: "UniAbuja · Google Maps" }).addTo(map);
  const { stores, lms } = mapVisible();
  lms.forEach(l => {
    const icon = window.L.divIcon({ className: "", html: `<div class="de-ade-landmark-dot ${state.mapSoloLandmarkId === l.id ? "solo-pin" : ""}" title="${esc(l.name)}">${l.icon}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] });
    window.L.marker([l.lat, l.lng], { icon }).addTo(map).bindPopup(
      `<div style="min-width:195px;padding:2px">
        <div style="font-weight:800;font-size:12.5px;color:#38BDF8;margin-bottom:2px">${l.icon} ${esc(l.name)}</div>
        <div style="font-size:10.5px;font-weight:700;margin-bottom:4px">${esc(l.category)}</div>
        <div style="font-size:11px;margin-bottom:8px">${esc(l.desc)}</div>
        <a href="https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}" target="_blank" rel="noopener" class="btn-amber" style="width:100%;height:29px;font-size:10.5px;text-decoration:none">Walk / Drive Directions</a>
        <button class="btn-emerald-outline" style="width:100%;height:29px;font-size:10.5px;margin-top:5px" data-act="map-locate" data-l="${l.id}"><i class=\'ph-bold ph-target\'></i> Pinpoint Only This Building</button></div>`);
  });
  stores.forEach((v, i) => {
    const c = vendorCoords(v, i), solo = state.mapSoloStoreId === v.id;
    const icon = window.L.divIcon({ className: "", html: `<div class="de-ade-pin-marker ${solo ? "solo-pin" : ""}" title="${esc(v.name)}"><img src="${esc(v.avatarUrl || DEFAULT_AVATAR)}" alt=""><span class="de-ade-pin-status-dot"></span></div>`, iconSize: [38, 38], iconAnchor: [19, 19] });
    window.L.marker([c.lat, c.lng], { icon }).addTo(map).bindPopup(
      `<div style="min-width:200px;padding:2px">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
          <img src="${esc(v.avatarUrl || DEFAULT_AVATAR)}" style="width:40px;height:40px;border-radius:50%;border:2px solid #F59E0B;flex-shrink:0;object-fit:cover" alt="">
          <div><div style="font-weight:800;font-size:13px">${esc(v.name)}</div>
          <div style="font-size:10.5px;color:#34D399;font-weight:700">${v.isExample === true ? "Example store · " + (v.catalog || []).length + " products · " + esc(v.category) : "★ " + esc(v.rating) + " · " + (v.catalog || []).length + " products · " + esc(v.category)}</div></div></div>
        <div style="font-size:11px;margin-bottom:5px;line-height:1.35">${esc(v.desc)}</div>
        <div style="font-size:10.5px;color:#FBBF24;font-weight:700;margin-bottom:8px"> ${esc(v.location)}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">
          <button class="btn-amber" style="height:29px;font-size:10.5px" data-act="store" data-v="${v.id}">Open Store</button>
          <a href="https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}" target="_blank" rel="noopener" class="btn-emerald-outline" style="height:29px;font-size:10.5px;text-decoration:none">Directions</a>
          <button class="btn-emerald-outline" style="height:28px;font-size:10.5px;grid-column:1/-1" data-act="map-focus" data-v="${v.id}"><i class=\'ph-bold ph-target\'></i> Pinpoint Only This Person</button></div></div>`);
  });
  map.on("click", e => {
    if (!state.pinningStallMode) return;
    const target = myStore() || state.vendors[0];
    if (!target) { toast("Create a store first, then pin its location"); return; }
    target.lat = Number(e.latlng.lat.toFixed(5)); target.lng = Number(e.latlng.lng.toFixed(5));
    state.pinningStallMode = false; persist(); Sound.chime();
    toast(` Pinned ${target.name} at (${target.lat}, ${target.lng})`); renderStage();
  });
}

export function focusStoreOnMap(vid) {
  const v = state.vendors.find(x => x.id === vid); if (!v) return;
  Sound.tone(540, .04); closeModal();
  state.activeTab = "map"; state.roleMode = "student"; state.mapSubTab = "stores";
  state.mapSoloStoreId = vid; state.mapSoloLandmarkId = null; state.mapPinTypeFilter = "stores";
  if (state.mapLayerStyle === "google") state.mapLayerStyle = "satellite";
  renderStage();
  setTimeout(() => { const c = vendorCoords(v, 0); if (leafletMap) leafletMap.setView([c.lat, c.lng], 18, { animate: true }); }, 280);
  toast(" Pinpointing " + v.name);
}

const LIVE_LOC_MIN_INTERVAL_MS = 8000;

const LIVE_LOC_STALE_MS = 120000;

let lastLivePushAt = 0;

const LIVE_GEO_OPTS = { enableHighAccuracy: true, timeout: 12000, maximumAge: 4000 };

export function hasLiveLocation(v) {
  return !!(v && v.liveLocationSharing && typeof v.liveLat === "number" && typeof v.liveLng === "number" && isFinite(v.liveLat) && isFinite(v.liveLng));
}

function liveLocAgeMs(v) { return hasLiveLocation(v) ? Math.max(0, Date.now() - (Number(v.liveAt) || 0)) : Infinity; }

function liveLocFresh(v) { return hasLiveLocation(v) && liveLocAgeMs(v) < LIVE_LOC_STALE_MS; }

export function parseLocParam(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]), lng = Number(m[2]);
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat: lat, lng: lng };
}

function applyLivePosition(vid, pos) {
  if (!pos || !pos.coords || !state.vendors) return;
  const v = state.vendors.find(x => x.id === vid); if (!v) return;
  const lat = Number(pos.coords.latitude), lng = Number(pos.coords.longitude);
  if (!isFinite(lat) || !isFinite(lng)) return;
  v.liveLocationSharing = true;
  v.liveLat = lat; v.liveLng = lng; v.liveAt = Date.now();
  if (pos.coords.accuracy != null) { const acc = Number(pos.coords.accuracy); if (isFinite(acc)) v.liveAccuracy = Math.round(acc); }
  state.liveSharingVid = vid;
  persist();
  const now = Date.now();
  if (now - lastLivePushAt >= LIVE_LOC_MIN_INTERVAL_MS) { lastLivePushAt = now; try { pushCloud(); } catch (e) {} }
  if (state.activeTab === "map") {
    try { if (leafletMap) leafletMap.setView([lat, lng], 18, { animate: true }); } catch (e) {}
    renderStage();
  }
}

export function startLiveLocationShare(vid) {
  const v = state.vendors.find(x => x.id === vid); if (!v) return;
  if (!canManageStore(v)) { Sound.err(); toast("You can only share live location for your own store"); return; }
  if (!navigator.geolocation) { Sound.err(); toast("GPS / location is not supported on this device"); return; }
  if (!IS_SECURE_CTX) { Sound.err(); toast("Live location needs a secure (HTTPS) connection"); return; }
  Sound.chime();
  toast("Getting your precise campus location…");
  if (state.liveWatchId != null && navigator.geolocation.clearWatch) { try { navigator.geolocation.clearWatch(state.liveWatchId); } catch (e) {} state.liveWatchId = null; }
  const onErr = function () { Sound.err(); toast("Please allow Location permission to share live location"); };
  try {
    state.liveWatchId = navigator.geolocation.watchPosition(function (pos) { applyLivePosition(vid, pos); }, onErr, LIVE_GEO_OPTS);
  } catch (e) { state.liveWatchId = null; onErr(); return; }
  try { Analytics.trackAction("share_live_location"); } catch (e) {}
  renderStage();
}

export function stopLiveLocationShare(vid) {
  if (state.liveWatchId != null && navigator.geolocation && navigator.geolocation.clearWatch) { try { navigator.geolocation.clearWatch(state.liveWatchId); } catch (e) {} }
  state.liveWatchId = null;
  if (state.liveSharingVid === vid) state.liveSharingVid = null;
  const v = state.vendors.find(x => x.id === vid);
  if (v) { v.liveLocationSharing = false; v.liveAt = Date.now(); persist(); try { pushCloud(); } catch (e) {} }
  Sound.tone(420, .05); toast("Live location sharing stopped");
  renderStage();
}

export function focusLiveLocation(lat, lng, name, vid) {
  lat = Number(lat); lng = Number(lng);
  if (!isFinite(lat) || !isFinite(lng)) return;
  Sound.tone(540, .04); closeModal();
  state.activeTab = "map"; state.roleMode = "student"; state.mapSubTab = "stores";
  if (vid) { state.mapSoloStoreId = vid; state.mapSoloLandmarkId = null; state.mapPinTypeFilter = "stores"; }
  if (state.mapLayerStyle === "google") state.mapLayerStyle = "satellite";
  renderStage();
  setTimeout(function () { try { if (leafletMap) leafletMap.setView([lat, lng], 18, { animate: true }); } catch (e) {} }, 300);
  toast(" Pinpointing live location" + (name ? " · " + name : ""));
}

export function shareLiveLocationLink(vid) {
  const v = state.vendors.find(x => x.id === vid); if (!v) return;
  let link = baseUrl() + "/?store=" + encodeURIComponent(v.id);
  if (hasLiveLocation(v)) link += "&loc=" + v.liveLat.toFixed(6) + "," + v.liveLng.toFixed(6);
  if (navigator.clipboard) { try { navigator.clipboard.writeText(link).catch(function () {}); } catch (e) {} }
  Sound.chime();
  if (navigator.share) { try { navigator.share({ title: v.name + " · Live location on De-Ade", text: "Find " + v.name + " on the UniAbuja campus map. Live location shared by the vendor:", url: link }).catch(function () {}); } catch (e) {} }
  else { toast("Live location link copied"); }
  try { Analytics.trackAction("share_live_location_link"); } catch (e) {}
}

export function openLiveLocation(vid) {
  const v = state.vendors.find(x => x.id === vid); if (!v) return;
  if (IS_SECURE_CTX && SUPABASE_CONFIG.publishableKey) { try { pullCloud(true); } catch (e) {} }
  const live = hasLiveLocation(v);
  const lat = live ? v.liveLat : null, lng = live ? v.liveLng : null;
  const fresh = liveLocFresh(v);
  const ageSec = live ? Math.round(liveLocAgeMs(v) / 1000) : 0;
  const mapsUrl = live ? ("https://www.google.com/maps/dir/?api=1&destination=" + lat + "," + lng) : null;
  const acc = (live && typeof v.liveAccuracy === "number") ? v.liveAccuracy : null;
  openModal(`${modalHead(esc(v.name) + " · Live Location", "ph-duotone ph-map-pin")}
    <div style="padding:12px;border-radius:11px;background:var(--bg-solid);border:1.5px solid ${fresh ? "var(--em)" : "var(--amber)"};margin-bottom:12px">
      <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:${fresh ? "var(--em)" : "var(--amber)"}">${fresh ? "● LIVE NOW" : (live ? "LAST SHARED" : "NOT SHARING")}</div>
      <div style="font-size:15px;font-weight:800;margin-top:3px">${esc(v.name)}</div>
      <div style="font-size:12px;color:var(--text-sub);margin-top:2px"><i class="ph-fill ph-map-pin"></i> ${esc(v.location || "UniAbuja campus")}</div>
      ${live ? `<div style="font-size:11px;color:var(--text-muted);margin-top:5px">Coordinates: ${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E${acc != null ? " · ±" + acc + "m" : ""}</div>
        <div style="font-size:11px;color:var(--text-muted);margin-top:2px">Shared ${fmtDuration(ageSec)} ago</div>` : `<div style="font-size:12px;color:var(--text-muted);margin-top:6px">This vendor isn't sharing a live pin right now. Their saved campus address above still works.</div>`}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
      <button class="btn-amber" data-act="map-focus" data-v="${esc(v.id)}"><i class="ph-bold ph-crosshair"></i><span>Find on Campus Map</span></button>
      ${mapsUrl ? `<a class="btn-emerald-outline" style="height:38px;text-decoration:none" href="${mapsUrl}" target="_blank" rel="noopener"><i class="ph-bold ph-navigation-arrow"></i><span>Open in Google Maps</span></a>` : `<button class="btn-emerald-outline" disabled><i class="ph-bold ph-navigation-arrow"></i><span>Open in Google Maps</span></button>`}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button class="btn-emerald-outline" data-act="share-live-link" data-v="${esc(v.id)}"><i class="ph-bold ph-share-network"></i><span>Share Live Location Link</span></button>
      <button class="btn-emerald-outline" data-act="open-live-location" data-v="${esc(v.id)}"><i class="ph-bold ph-arrows-clockwise"></i><span>Refresh</span></button>
    </div>
    <button class="btn-emerald-outline wide-btn" style="margin-top:10px" data-act="close-modal"><span>Close</span></button>`, false);
  try { Analytics.trackAction("open_live_location"); } catch (e) {}
}

export function focusLandmark(lid) {
  const l = LANDMARKS.find(x => x.id === lid); if (!l || l.verified === false) return;
  Sound.tone(540, .04);
  state.mapSoloLandmarkId = lid; state.mapSoloStoreId = null; state.mapPinTypeFilter = "landmarks"; state.mapSubTab = "landmarks";
  if (state.mapLayerStyle === "google") state.mapLayerStyle = "satellite";
  renderStage();
  setTimeout(() => { if (leafletMap) leafletMap.setView([l.lat, l.lng], 18, { animate: true }); }, 280);
  toast(" Pinpointing " + l.name);
}

export function resetMap() {
  Sound.tone(520, .04);
  state.mapSoloStoreId = null; state.mapSoloLandmarkId = null; state.mapZoneFilter = "all";
  state.mapPinTypeFilter = "all"; state.mapSearchQuery = ""; state.mapLayerStyle = "satellite"; state.mapSubTab = "boxes";
  renderStage();
  setTimeout(() => { if (leafletMap) leafletMap.setView([8.9807, 7.1805], 15, { animate: true }); }, 140);
  toast("Map reset to full campus satellite view");
}

export function detectGPS() {
  Sound.chime();
  Analytics.trackAction("gps_use");
  if (!navigator.geolocation) { toast("GPS not supported on this browser"); return; }
  toast("Detecting your campus location via GPS…");
  navigator.geolocation.getCurrentPosition(pos => {
    const lat = pos.coords.latitude, lon = pos.coords.longitude;
    const zone = lon < 7.12 ? "Gwagwalada / Mini Campus Zone" : "UniAbuja Main Campus / Adelabu Zone";
    Sound.chime();
    openModal(`${modalHead("Live Campus GPS Location", "ph-map-pin-line")}
      <div style="padding:12px;border-radius:10px;background:var(--bg-solid);border:1px solid var(--em);margin-bottom:12px">
        <div style="font-size:11px;color:var(--text-muted);font-weight:700">DETECTED CAMPUS ZONE</div>
        <div style="font-size:16px;font-weight:800;color:var(--em);margin-top:2px"> ${esc(zone)}</div>
        <div style="font-size:11px;color:var(--text-sub);margin-top:4px">Coordinates: ${lat.toFixed(4)}° N, ${lon.toFixed(4)}° E</div></div>
      <p style="font-size:12px;color:var(--text-sub);margin-bottom:12px">Showing stores and Keke dispatch closest to your current campus location.</p>
      <button class="btn-amber wide-btn" data-act="close-modal">Browse Nearby Stores</button>`, false);
  }, () => toast("Please allow Location permission to detect your hostel/faculty"), { enableHighAccuracy: true, timeout: 8000 });
}

export function renderKeke() {
  return `<div style="max-width:600px;margin:8px auto;background:var(--bg-surface);border:var(--card-border);border-radius:14px;padding:20px;text-align:center" class="reveal">
    <div style="width:74px;height:74px;border-radius:50%;background:rgba(245,158,11,.16);border:2.5px solid var(--amber);display:flex;align-items:center;justify-content:center;font-size:34px;color:var(--amber);margin:0 auto 10px"><i class="ph-duotone ph-moped"></i></div>
    <span class="soon-tag" style="font-size:11px;padding:3px 10px;display:inline-block;margin-bottom:8px">PHASE 1.5 · COMING SOON</span>
    <h1 style="font-size:19.5px;margin-bottom:6px">De-Ade Keke Ride &amp; Delivery Network</h1>
    <p class="store-center-desc" style="margin:0 auto 14px">We are registering Union-approved campus Keke riders so students never get stranded at faculties or hostels, and vendors can dispatch Keke deliveries with a 4-digit PIN.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
      <button class="btn-amber" data-act="keke-waitlist"><i class="ph-bold ph-bell-ringing"></i><span>Get Alerted When Keke Goes Live</span></button>
      <button class="btn-emerald-outline" data-act="tab" data-tab="market"><span>Back to Market</span></button></div></div>`;
}

export function openKekeSoon(ctx) {
  Sound.tone(540, .05);
  Analytics.trackAction("keke_click");
  openModal(`${modalHead("De-Ade Keke · Coming Soon", "ph-moped")}
    <div style="text-align:center;padding:12px">
      <div style="width:66px;height:66px;border-radius:50%;background:rgba(245,158,11,.16);border:2px solid var(--amber);display:flex;align-items:center;justify-content:center;font-size:32px;color:var(--amber);margin:0 auto 10px"><i class="ph-duotone ph-moped"></i></div>
      <div class="store-center-name">Send Keke &amp; Campus Ride Board</div>
      <span class="soon-tag" style="font-size:10.5px;padding:3px 9px;display:inline-block;margin:6px 0 8px">PHASE 1.5 · UNION ONBOARDING</span>
      <p class="store-center-desc" style="margin:0 auto">We are completing physical verification with the UniAbuja Keke Union so you can dispatch riders for <strong>${esc(ctx || "Adelabu orders")}</strong> and request hostel pickups at fixed zone fares.</p>
      <div id="kekeNotifFeedback" style="display:none;margin-top:10px;padding:10px;border-radius:9px;background:rgba(239,68,68,.12);border:1.5px solid var(--danger);font-size:11.5px;color:var(--text-main);text-align:left"></div>
    </div>
    <button class="btn-amber wide-btn" id="kekeNotifyBtn" data-act="keke-waitlist"><i class="ph-bold ph-bell-ringing"></i><span>Notify Me When Keke Launches</span></button>`, false);
}

export async function handleKekeWaitlist() {
  const fb = $("kekeNotifFeedback"), btn = $("kekeNotifyBtn");
  if (!("Notification" in window) || !IS_SECURE_CTX) {
    Sound.err();
    if (fb) {
      fb.style.display = "block";
      fb.innerHTML = `<strong style="color:var(--amber);display:block;margin-bottom:3px"><i class=\'ph-fill ph-warning\'></i> System Notifications Unavailable</strong>Seems your browser doesn't support system push alerts on this connection. Open <b>https://de-ade.vercel.app</b> in Chrome/Safari and tap below to try again.`;
    }
    toast("System notifications unavailable here · try again on HTTPS");
    return;
  }
  let perm = Notification.permission;
  if (perm === "default") {
    try { perm = await Notification.requestPermission(); } catch (e) { perm = Notification.permission; }
  }
  if (perm !== "granted") {
    Sound.err();
    if (fb) {
      fb.style.display = "block";
      fb.innerHTML = `<strong style="color:var(--danger);display:block;margin-bottom:3px"><i class=\'ph-fill ph-warning\'></i> Seems you didn't allow notifications!</strong>You clicked "Don't Allow" or dismissed the permission prompt, so we can't alert your phone yet. ${perm === "denied" ? "Tap the lock/tune icon next to the URL bar to set Notifications to <b>Allow</b>, then click below to try again:" : "Click the button below and tap <b>Allow</b> on the system prompt:"}`;
    }
    if (btn) btn.innerHTML = `<i class="ph-bold ph-arrows-clockwise"></i><span>Didn't Allow Notifications? Click Here to Try Again</span>`;
    toast("Seems you didn't allow notifications · click to try again", 3400);
    return;
  }
  Sound.chime();
  closeModal();
  addNotification("De-Ade Keke", "You allowed notifications and joined the Keke launch waitlist! We will alert your phone the moment Union-approved riders go live.", "🛺 Keke Waitlist Confirmed!");
  Analytics.trackAction("keke_waitlist");
  toast(" Notifications allowed! You're on the Keke waitlist.");
}

export function setLeafletMap(v) {
  leafletMap = v;
}
