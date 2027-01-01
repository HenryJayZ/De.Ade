import { DEFAULT_AVATAR, DEFAULT_COVER, DEFAULT_FLYER, DEFAULT_ORDER_WA, DEFAULT_PDF_IMG, IS_SECURE_CTX, SUPABASE_CONFIG } from "./config.js";
import { $, cleanReviewerName, sSet } from "./utils.js";
import { ensureExampleMarketData, likeCountFor, normalizePayConfig, restoreAccountStateFromUser, state, stripLegacySeedData } from "./state.js";
import { renderStage } from "./ui.js";

let cloudPushBusy = false;

export async function pushCloud() {
  if (!SUPABASE_CONFIG.publishableKey || !IS_SECURE_CTX || cloudPushBusy) return;
  cloudPushBusy = true;
  try {
    await pullCloud(true);
    const safeUsers = state.users.filter(u => u && u.id !== "usr_web_admin").map(u => {
      const copy = Object.assign({}, u);
      delete copy.roleSig;
      return copy;
    });
    const rows = [
      { id: "uniabuja_master_v140", payload: state.vendors },
      { id: "uniabuja_events_master", payload: state.events },
      { id: "uniabuja_ads_master", payload: state.sponsoredAds },
      { id: "uniabuja_notifs_master", payload: state.notifications.slice(0, 25) },
      { id: "uniabuja_users_master", payload: safeUsers },
      { id: "uniabuja_study_master_v18", payload: { tutorProfile: state.tutorProfile, cbtQuizzes: state.cbtQuizzes, pastQuestions: state.pastQuestions, productLikesCount: state.productLikesCount, pulseNotices: state.pulseNotices, pulsePolls: state.pulsePolls, sugSlides: state.sugSlides } },
      { id: "uniabuja_site_config_v1", payload: { aboutStory: state.aboutStory, payConfig: state.payConfig } }
    ];
    const pushRes = await fetch(SUPABASE_CONFIG.url + "/rest/v1/" + SUPABASE_CONFIG.table, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_CONFIG.publishableKey, Authorization: "Bearer " + SUPABASE_CONFIG.publishableKey, Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(rows)
    });
    if (pushRes && pushRes.ok) state._siteConfigDirty = false;
  } catch (e) {}
  cloudPushBusy = false;
}

export async function uploadBlobToSupabaseBucket(blob, ext, folder) {
  if (!SUPABASE_CONFIG.publishableKey || !IS_SECURE_CTX || !blob) return null;
  try {
    const cleanExt = String(ext || "jpg").replace(/[^a-z0-9]/gi, "").toLowerCase() || "jpg";
    const cleanFolder = String(folder || "uploads").replace(/[^a-z0-9_-]/gi, "");
    const filePath = cleanFolder + "/" + Date.now() + "_" + Math.floor(Math.random() * 100000) + "." + cleanExt;
    const endpoint = SUPABASE_CONFIG.url + "/storage/v1/object/" + SUPABASE_CONFIG.bucket + "/" + filePath;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: SUPABASE_CONFIG.publishableKey,
        Authorization: "Bearer " + SUPABASE_CONFIG.publishableKey,
        "Content-Type": blob.type || (cleanExt === "mp4" ? "video/mp4" : "image/jpeg"),
        "x-upsert": "true"
      },
      body: blob
    });
    if (!res.ok) return null;
    const pubUrl = SUPABASE_CONFIG.url + "/storage/v1/object/public/" + SUPABASE_CONFIG.bucket + "/" + filePath;
    try {
      const check = await fetch(pubUrl, { method: "HEAD" });
      if (!check.ok) return null;
    } catch (headErr) {
      return null;
    }
    return pubUrl;
  } catch (e) {
    return null;
  }
}

export function deleteSupabaseStorageObjects(urls) {
  const prefix = SUPABASE_CONFIG.url + "/storage/v1/object/public/" + SUPABASE_CONFIG.bucket + "/";
  try {
    (Array.isArray(urls) ? urls : [urls]).forEach(u => {
      if (!u) return;
      const s = String(u);
      if (s.indexOf(prefix) !== 0) return;
      const path = s.substring(prefix.length);
      if (!path) return;
      fetch(SUPABASE_CONFIG.url + "/storage/v1/object/" + SUPABASE_CONFIG.bucket + "/" + path, {
        method: "DELETE",
        headers: { apikey: SUPABASE_CONFIG.publishableKey, Authorization: "Bearer " + SUPABASE_CONFIG.publishableKey }
      }).catch(() => {});
    });
  } catch (e) {}
}

function userCloudKey(u) {
  if (!u) return "";
  return String(u.id || (u.email || "").toLowerCase() || String(u.phone || "").replace(/[^0-9]/g, ""));
}

function mergeCloudUsers(remoteUsers) {
  if (!Array.isArray(remoteUsers)) return;
  const byKey = {};
  state.users.forEach(u => {
    if (!u) return;
    if (u.email) u.email = u.email.toLowerCase();
    const k = userCloudKey(u);
    if (k) byKey[k] = u;
  });
  remoteUsers.forEach(ru => {
    if (!ru || ru.id === "usr_web_admin") return;
    if (ru.email) ru.email = String(ru.email).toLowerCase();
    const k = userCloudKey(ru);
    if (!k) return;
    if (!byKey[k]) {
      state.users.push(ru);
      byKey[k] = ru;
    } else {
      Object.assign(byKey[k], ru);
    }
  });
  if (state.currentUser) {
    const ck = userCloudKey(state.currentUser);
    if (byKey[ck]) restoreAccountStateFromUser(byKey[ck]);
  }
}

function mergeById(localArr, remoteArr) {
  if (!Array.isArray(remoteArr) || !remoteArr.length) return localArr;
  if (!Array.isArray(localArr) || !localArr.length) return remoteArr;
  const map = {};
  const result = [];
  localArr.forEach(item => {
    if (item && item.id) { map[item.id] = item; result.push(item); }
  });
  remoteArr.forEach(rItem => {
    if (!rItem || !rItem.id) return;
    if (!map[rItem.id]) {
      map[rItem.id] = rItem;
      result.push(rItem);
    }
  });
  return result;
}

function mergeReviewsList(localRevs, remoteRevs) {
  const a = Array.isArray(localRevs) ? localRevs : [];
  const b = Array.isArray(remoteRevs) ? remoteRevs : [];
  if (!b.length) return a;
  if (!a.length) return b;
  const seen = {};
  const out = [];
  a.concat(b).forEach(r => {
    if (!r) return;
    const key = (r.userId || r.userEmail || cleanReviewerName(r.user)).toLowerCase();
    if (!seen[key]) {
      seen[key] = r;
      out.push(r);
    } else if (r.edited && !seen[key].edited) {
      Object.assign(seen[key], r);
    }
  });
  return out;
}

function isDemoUnsplashUrl(u) {
  const s = String(u || "").trim();
  if (!s) return true;
  if (s === DEFAULT_AVATAR || s === DEFAULT_COVER || s === DEFAULT_FLYER || s === DEFAULT_PDF_IMG) return true;
  return s.indexOf("images.unsplash.com") >= 0;
}

function pickBestMediaUrl(localUrl, remoteUrl, preferRemote) {
  const loc = String(localUrl || "").trim();
  const rem = String(remoteUrl || "").trim();
  if (!rem) return loc;
  if (!loc) return rem;
  const locIsDemo = isDemoUnsplashUrl(loc);
  const remIsDemo = isDemoUnsplashUrl(rem);
  if (locIsDemo && !remIsDemo) return rem;
  if (remIsDemo && !locIsDemo) return loc;
  return preferRemote ? rem : loc;
}

function mergeProductRecord(lp, rp, preferRemote) {
  if (!lp) return rp;
  if (!rp) return lp;
  const lTime = Number(lp.updatedAt) || 0;
  const rTime = Number(rp.updatedAt) || 0;
  const remoteNewer = rTime > lTime || (preferRemote && rTime >= lTime);
  const win = remoteNewer ? rp : lp;
  const lose = remoteNewer ? lp : rp;

  const bestImg = pickBestMediaUrl(lp.img, rp.img, remoteNewer);
  let bestGallery = Array.isArray(win.gallery) && win.gallery.length ? win.gallery.slice() : [];
  const loseGallery = Array.isArray(lose.gallery) && lose.gallery.length ? lose.gallery.slice() : [];
  if (bestGallery.every(isDemoUnsplashUrl) && loseGallery.some(u => !isDemoUnsplashUrl(u))) {
    bestGallery = loseGallery;
  }
  if (bestImg && (bestGallery.length === 0 || (isDemoUnsplashUrl(bestGallery[0]) && !isDemoUnsplashUrl(bestImg)))) {
    bestGallery[0] = bestImg;
  }

  let bestMediaItems = Array.isArray(win.mediaItems) && win.mediaItems.length ? win.mediaItems.slice() : [];
  const loseMediaItems = Array.isArray(lose.mediaItems) && lose.mediaItems.length ? lose.mediaItems.slice() : [];
  if (bestMediaItems.every(m => isDemoUnsplashUrl(m && m.url)) && loseMediaItems.some(m => !isDemoUnsplashUrl(m && m.url))) {
    bestMediaItems = loseMediaItems;
  }

  return Object.assign({}, lose, win, {
    id: String(lp.id || rp.id),
    img: bestImg || bestGallery[0] || DEFAULT_AVATAR,
    gallery: bestGallery.length ? bestGallery : [bestImg || DEFAULT_AVATAR],
    mediaItems: bestMediaItems,
    prodReviews: mergeReviewsList(lp.prodReviews, rp.prodReviews),
    updatedAt: Math.max(lTime, rTime)
  });
}

function mergeVendors(localVendors, remoteVendors, preferRemote) {
  if (!Array.isArray(remoteVendors) || !remoteVendors.length) return localVendors;
  if (!Array.isArray(localVendors) || !localVendors.length) return remoteVendors;
  const byId = {};
  const out = [];
  localVendors.forEach(v => {
    if (v && v.id) { byId[v.id] = v; out.push(v); }
  });
  remoteVendors.forEach(rv => {
    if (!rv || !rv.id) return;
    const lv = byId[rv.id];
    if (!lv) {
      byId[rv.id] = rv;
      out.push(rv);
    } else {
      const lTime = Number(lv.updatedAt) || 0;
      const rTime = Number(rv.updatedAt) || 0;
      const remoteNewer = rTime > lTime || (preferRemote && rTime >= lTime);
      const mergedReviews = mergeReviewsList(lv.reviews, rv.reviews);
      const catById = {};
      const catOut = [];
      (lv.catalog || []).forEach(p => { if (p && p.id) { catById[p.id] = p; catOut.push(p); } });
      (rv.catalog || []).forEach(rp => {
        if (!rp || !rp.id) return;
        const lp = catById[rp.id];
        if (!lp) {
          catById[rp.id] = rp;
          catOut.push(rp);
        } else {
          const mergedProd = mergeProductRecord(lp, rp, remoteNewer);
          Object.assign(lp, mergedProd);
        }
      });
      const bestAvatar = pickBestMediaUrl(lv.avatarUrl, rv.avatarUrl, remoteNewer);
      const bestCover = pickBestMediaUrl(lv.coverUrl, rv.coverUrl, remoteNewer);
      const bestPhoto = pickBestMediaUrl(lv.photoUrl, rv.photoUrl, remoteNewer);
      if (remoteNewer) Object.assign(lv, rv);
      lv.avatarUrl = bestAvatar || DEFAULT_AVATAR;
      lv.coverUrl = bestCover || DEFAULT_COVER;
      lv.photoUrl = bestPhoto || (catOut[0] && catOut[0].img) || lv.avatarUrl;
      lv.reviews = mergedReviews;
      lv.catalog = catOut;
      lv.updatedAt = Math.max(lTime, rTime);
    }
  });
  return out;
}

export function normalizeVendorsList(list) {
  if (!Array.isArray(list)) return;
  list.forEach((v, vIdx) => {
    if (!v) return;
    if (!v.id) v.id = "v_" + (vIdx + 1);
    if (!v.phone || v.phone === "2349024726564" || v.phone === "09024726564") v.phone = DEFAULT_ORDER_WA;
    if (!Array.isArray(v.reviews)) v.reviews = [];
    v.reviews.forEach(r => { if (r && r.user) r.user = cleanReviewerName(r.user); });
    if (!Array.isArray(v.catalog)) v.catalog = [];
    v.catalog.forEach((p, pIdx) => {
      if (!p) return;
      if (!p.id) {
        const slug = String(p.name || "item").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
        p.id = "p_" + v.id + "_" + pIdx + "_" + (slug || pIdx);
      } else {
        p.id = String(p.id);
      }
      if (Array.isArray(p.mediaItems) && p.mediaItems.length) {
        const mediaImgs = p.mediaItems.filter(m => m && m.type !== "video" && m.url).map(m => m.url);
        if (mediaImgs.length && isDemoUnsplashUrl(p.img) && mediaImgs.some(u => !isDemoUnsplashUrl(u))) {
          p.img = mediaImgs.find(u => !isDemoUnsplashUrl(u)) || mediaImgs[0];
          p.gallery = mediaImgs;
        }
      }
      if (Array.isArray(p.gallery) && p.gallery.length) {
        const nonDemo = p.gallery.find(u => !isDemoUnsplashUrl(u));
        if (nonDemo && isDemoUnsplashUrl(p.img)) p.img = nonDemo;
      } else {
        p.gallery = [p.img || v.photoUrl || DEFAULT_AVATAR];
      }
      if (!p.img && p.gallery[0]) p.img = p.gallery[0];
      if (!Array.isArray(p.variants) || !p.variants.length) p.variants = ["Standard Option"];
      if (!Array.isArray(p.prodReviews)) p.prodReviews = [];
      p.prodReviews.forEach(r => { if (r && r.user) r.user = cleanReviewerName(r.user); });
      if (typeof p.likes === "number" && typeof state.productLikesCount[p.id] !== "number") {
        state.productLikesCount[p.id] = p.likes;
      }
      p.likes = likeCountFor(p.id);
    });
    if (v.isExample === true) {
      v.isExample = true;
      v.reviews = [];
      v.catalog.forEach(p => {
        if (!p) return;
        p.isExample = true;
        p.prodReviews = [];
        p.likes = 0;
        p.videoUrl = "";
        p.hasVideo = false;
        if (Array.isArray(p.mediaItems)) p.mediaItems = p.mediaItems.filter(m => m && m.type !== "video");
        if (Array.isArray(p.gallery)) p.gallery = p.gallery.filter(u => u && !String(u).includes("mixkit"));
        if (Array.isArray(p.gallery) && p.gallery.length) { if (!p.img || String(p.img).includes("mixkit")) p.img = p.gallery[0]; }
        else if (p.img) p.gallery = [p.img];
        if (state.productLikesCount) state.productLikesCount[p.id] = 0;
      });
    }
  });
}

export async function pullCloud(silent) {
  if (!SUPABASE_CONFIG.publishableKey || !IS_SECURE_CTX) return;
  try {
    const res = await fetch(SUPABASE_CONFIG.url + "/rest/v1/" + SUPABASE_CONFIG.table + "?id=in.(uniabuja_master_v140,uniabuja_events_master,uniabuja_ads_master,uniabuja_study_master_v18,uniabuja_users_master,uniabuja_site_config_v1,uniabuja_notifs_master)&select=id,payload", {
      headers: { apikey: SUPABASE_CONFIG.publishableKey, Authorization: "Bearer " + SUPABASE_CONFIG.publishableKey }
    });
    if (!res.ok) return;
    const rows = await res.json();
    if (!Array.isArray(rows) || !rows.length) return;
    const preferRemote = !silent;
    rows.forEach(r => {
      if (r.id === "uniabuja_master_v140" && Array.isArray(r.payload) && r.payload.length) {
        normalizeVendorsList(r.payload);
        state.vendors = mergeVendors(state.vendors, r.payload, preferRemote);
        normalizeVendorsList(state.vendors);
      }
      if (r.id === "uniabuja_events_master" && Array.isArray(r.payload) && r.payload.length) state.events = mergeById(state.events, r.payload);
      if (state.deletedEventIds && state.deletedEventIds.length) state.events = state.events.filter(ev => ev && state.deletedEventIds.indexOf(ev.id) < 0);
      if (r.id === "uniabuja_ads_master" && Array.isArray(r.payload) && r.payload.length) state.sponsoredAds = mergeById(state.sponsoredAds, r.payload);
      if (r.id === "uniabuja_users_master" && Array.isArray(r.payload) && r.payload.length) mergeCloudUsers(r.payload);
      if (r.id === "uniabuja_site_config_v1" && r.payload && typeof r.payload === "object") {
        if (!state._siteConfigDirty) {
          if (typeof r.payload.aboutStory === "string" && r.payload.aboutStory.trim()) {
            state.aboutStory = r.payload.aboutStory;
            sSet("de_ade_about_story", state.aboutStory);
          }
          if (r.payload.payConfig && typeof r.payload.payConfig === "object") {
            const remotePay = normalizePayConfig(Object.assign({}, r.payload.payConfig));
            state.payConfig = normalizePayConfig(Object.assign({}, state.payConfig, remotePay));
            sSet("de_ade_pay_config_v26", JSON.stringify(state.payConfig));
          }
        }
      }
      if (r.id === "uniabuja_notifs_master" && Array.isArray(r.payload) && r.payload.length) {
        const seen = {};
        state.notifications.forEach(n => { if (n && n.id) seen[n.id] = true; });
        r.payload.forEach(n => { if (n && n.id && !seen[n.id]) { seen[n.id] = true; state.notifications.push(n); } });
        state.notifications.sort((a, b) => (b.ts || 0) - (a.ts || 0));
        state.notifications = state.notifications.slice(0, 40);
        sSet("de_ade_notifications_v26", JSON.stringify(state.notifications));
      }
      if (r.id === "uniabuja_study_master_v18" && r.payload) {
        if (r.payload.tutorProfile && typeof r.payload.tutorProfile === "object") {
          const rtp = r.payload.tutorProfile;
          if (typeof rtp.publishLive === "boolean") {
            const fields = ["title", "alias", "specialty", "currentVenueStatus", "desc", "youtubeChannelUrl"];
            fields.forEach(f => { if (typeof rtp[f] === "string") state.tutorProfile[f] = rtp[f]; });
            if (typeof rtp.phone === "string") state.tutorProfile.phone = rtp.phone;
            if (Array.isArray(rtp.courses)) state.tutorProfile.courses = rtp.courses.slice(0, 30).filter(x => typeof x === "string");
            if (Array.isArray(rtp.youtubeVideos)) state.tutorProfile.youtubeVideos = rtp.youtubeVideos.filter(v => v && v.title && v.url).map((v, i) => ({ id: String(v.id || ("yt_" + i)), title: String(v.title), url: String(v.url) }));
            if (Array.isArray(rtp.packages)) state.tutorProfile.packages = rtp.packages.filter(p => p && p.name && Number(p.price) > 0).map(p => ({ name: String(p.name), price: Number(p.price) }));
            state.tutorProfile.publishLive = !!rtp.publishLive;
            state.tutorProfile.profileVersion = 2;
          }
        }
        if (Array.isArray(r.payload.cbtQuizzes) && r.payload.cbtQuizzes.length) state.cbtQuizzes = mergeById(state.cbtQuizzes, r.payload.cbtQuizzes);
        if (Array.isArray(r.payload.pastQuestions) && r.payload.pastQuestions.length) state.pastQuestions = mergeById(state.pastQuestions, r.payload.pastQuestions);
        if (r.payload.productLikesCount) Object.assign(state.productLikesCount, r.payload.productLikesCount);
        if (Array.isArray(r.payload.pulseNotices)) state.pulseNotices = r.payload.pulseNotices.filter(n => n && n.id);
        if (Array.isArray(r.payload.pulsePolls)) state.pulsePolls = r.payload.pulsePolls.filter(p => p && p.id);
        if (Array.isArray(r.payload.sugSlides)) state.sugSlides = r.payload.sugSlides.filter(s => s && s.id);
      }
    });
    stripLegacySeedData();
    normalizeVendorsList(state.vendors);
    ensureExampleMarketData();
    if (state.currentUser) restoreAccountStateFromUser(state.currentUser);
    if (!silent) {
      const bd = $("modalBackdrop");
      if (!bd || !bd.classList.contains("open")) renderStage();
    }
  } catch (e) {}
}
