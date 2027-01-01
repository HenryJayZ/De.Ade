import { DEFAULT_AVATAR, DEFAULT_COVER, DEFAULT_ORDER_WA, MAX_REVIEW_CHARS, SMART_SYNONYMS, STORE_CATEGORIES_LIST } from "../config.js";
import { $, $$, Sound, addNotification, baseUrl, cleanInput, cleanReviewerName, debounce, esc, hasRealText, marketShuffleKey, naira, openUrl, requireSafeText, toast, waLink } from "../utils.js";
import { likeCountFor, persist, state } from "../state.js";
import { normalizeVendorsList } from "../cloud.js";
import { canManageProduct, canManageStore, isAdmin, isProductVisible, isReviewVisible, isStoreVisible, requireAuth } from "../auth.js";
import { Analytics } from "../analytics.js";
import { closeModal, modalHead, observeReveals, openModal, renderStage, switchTab, updateChrome } from "../ui.js";
import { myStore } from "./vendor.js";
import { openEventDetail } from "./pulse.js";
import { hasLiveLocation } from "./map.js";

export function toggleLike(pid, vid) {
  pid = String(pid || "");
  if (!pid && vid) {
    const v = state.vendors.find(x => x.id === vid);
    if (v && v.catalog && v.catalog[0]) {
      normalizeVendorsList(state.vendors);
      pid = String(v.catalog[0].id || "");
    }
  }
  if (!pid) return;
  const exOwner = state.vendors.find(v => v && (v.id === vid || (v.catalog || []).some(p => String(p.id) === pid)));
  if (exOwner && (exOwner.isExample === true || (exOwner.catalog || []).some(p => String(p.id) === pid && p.isExample === true))) { toast("Example listings are read-only previews"); return; }
  const wasInProdModal = !!(window._productCtx && $("modalBackdrop") && $("modalBackdrop").classList.contains("open") && $("prodCarouselBox"));
  const reopenCtx = wasInProdModal ? { vId: window._productCtx.v.id, pId: window._productCtx.p.id } : null;
  if (!state.currentUser) {
    requireAuth(() => {
      toggleLike(pid, vid);
      if (reopenCtx) openProduct(reopenCtx.vId, reopenCtx.pId);
    }, "like products");
    return;
  }
  const now = !state.savedProducts[pid];
  state.savedProducts[pid] = now;
  if (now) Analytics.trackAction("like");
  state.productLikesCount[pid] = Math.max(0, likeCountFor(pid) + (now ? 1 : -1));
  state.vendors.forEach(v => (v.catalog || []).forEach(p => { if (String(p.id) === pid) p.likes = state.productLikesCount[pid]; }));
  try {
    const likerName = (state.currentUser && state.currentUser.name) || "A student";
    const ownerV = state.vendors.find(v => (v.catalog || []).some(p => String(p.id) === pid));
    if (ownerV && ownerV.ownerId && (!state.currentUser || String(ownerV.ownerId) !== String(state.currentUser.id)) && now) {
      const pName = ((ownerV.catalog || []).find(p => String(p.id) === pid) || {}).name || "one of your products";
      addNotification(ownerV.name, likerName + ' liked your product "' + pName + '"', null, ownerV.ownerId);
    }
  } catch (e) {}
  persist();
  Sound.tone(now ? 700 : 440, .05);
  $$('[data-like="' + pid + '"]').forEach(btn => {
    const cnt = btn.querySelector("[data-like-count]"), ico = btn.querySelector("i"), lbl = btn.querySelector("[data-like-label]");
    btn.classList.toggle("liked", now);
    if (ico) ico.className = (now ? "ph-fill" : "ph-bold") + " ph-heart";
    if (cnt) cnt.textContent = state.productLikesCount[pid];
    if (lbl) lbl.textContent = now ? "Liked" : "Like Product";
  });
  $$('[data-like-count-only="' + pid + '"]').forEach(el => { el.textContent = state.productLikesCount[pid]; });
  toast(now ? " Liked · " + state.productLikesCount[pid] + " likes" : "Like removed · " + state.productLikesCount[pid] + " likes", 1500);
}

function firstRowCount() {
  if (state.mobilePreview) return 2;
  const w = window.innerWidth || 1280;
  if (w >= 1024) return 5;
  if (w <= 640) return 2;
  const g = $("marketGridContainer");
  if (g) {
    const cols = getComputedStyle(g).gridTemplateColumns.split(" ").filter(Boolean).length;
    if (cols >= 2) return cols;
  }
  return 5;
}

function productTiles() {
  normalizeVendorsList(state.vendors);
  const rawQ = state.searchQuery.toLowerCase().trim();
  const terms = [rawQ]; let intent = null;
  if (rawQ) Object.keys(SMART_SYNONYMS).forEach(k => { if (rawQ.indexOf(k) >= 0) { intent = k; SMART_SYNONYMS[k].forEach(s => terms.push(s)); } });
  let tiles = [];
  state.vendors.forEach(v => {
    if (!isStoreVisible(v)) return;
    if (state.marketCategory !== "All" && v.category !== state.marketCategory) return;
    (v.catalog || []).forEach(p => {
      if (!isProductVisible(v, p)) return;
      const hay = (p.name + " " + (p.tags || "") + " " + (p.prodDesc || "") + " " + (p.variants || []).join(" ") + " " + v.name + " " + v.category + " " + v.desc + " " + v.location + " " + (v.address2 || "")).toLowerCase();
      if (rawQ === "" || terms.some(t => t && hay.indexOf(t) >= 0)) tiles.push({ v, p, hay: (v.location + " " + (v.address2 || "") + " " + v.category).toLowerCase() });
    });
  });
  if (!rawQ && tiles.length > 1) {
    tiles.sort((a, b) => marketShuffleKey(a.p.id + ":" + a.v.id) - marketShuffleKey(b.p.id + ":" + b.v.id));
  }
  if (rawQ) {
    tiles = tiles.filter(t => {
      const okLoc = state.locFilter === "all" || t.hay.indexOf(state.locFilter.toLowerCase()) >= 0;
      const okMin = state.minPrice === "" || Number(t.p.price) >= Number(state.minPrice);
      const okMax = state.maxPrice === "" || Number(t.p.price) <= Number(state.maxPrice);
      return okLoc && okMin && okMax;
    });
    if (state.priceSort === "low") tiles.sort((a, b) => a.p.price - b.p.price);
    if (state.priceSort === "high") tiles.sort((a, b) => b.p.price - a.p.price);
  }
  return { tiles, intent, rawQ };
}

function productCard(t) {
  const v = t.v, p = t.p, liked = !!state.savedProducts[p.id], cnt = likeCountFor(p.id);
  const out = !!p.outOfStock, disc = Number(p.discountPct) > 0, hasVid = !!(p.videoUrl || p.hasVideo);
  const isHidden = !!(p.hiddenByAdmin || v.hiddenByAdmin);
  const ex = p.isExample === true || v.isExample === true;
  const firstCap = Array.isArray(p.mediaItems) && p.mediaItems[0] && p.mediaItems[0].caption ? p.mediaItems[0].caption : "";
  return `<article class="temu-card reveal ${out ? "out-of-stock-card" : ""}" style="${isHidden && isAdmin() ? "border:1.5px dashed var(--danger)" : ""}">
    <div class="square-pic-wrap" data-act="product" data-v="${v.id}" data-p="${p.id}" title="${esc(firstCap || p.name)}">
      <img src="${esc(p.img || (p.gallery && p.gallery[0]) || v.avatarUrl || 'icon.jpg')}" class="square-pic-img" loading="lazy" decoding="async" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='icon.jpg'">
      ${ex ? `<span class="example-pill" style="position:absolute;top:5px;left:5px;z-index:4">Example</span>` : (isHidden && isAdmin() ? `<span class="discount-ribbon" style="background:#111827;color:#FCA5A5;border:1px solid var(--danger)"><i class=\'ph-fill ph-eye-slash\'></i> HIDDEN (SHADOW)</span>` : (disc ? `<span class="discount-ribbon">-${p.discountPct}% OFF</span>` : (hasVid ? '<span class="video-badge-pill"><i class="ph-fill ph-play-circle"></i> Video</span>' : "")))}
      ${out ? '<div class="stock-overlay-pill"><span>OUT OF STOCK</span></div>' : ""}
      <div class="card-quick-tools">
        ${isAdmin() ? `<button class="quick-circle-btn" style="background:rgba(245,158,11,.94)!important;border-color:#FFF!important" data-act="admin-quick-prod" data-v="${v.id}" data-p="${p.id}" title="Admin Edit / Hide / Delete"><i class="ph-bold ph-shield-check" style="color:#241300!important"></i></button>` : ""}
        ${ex ? "" : `<button class="like-pill-btn ${liked ? "liked" : ""}" data-like="${p.id}" data-act="like" data-pid="${p.id}" data-v="${v.id}" title="Like">
          <i class="${liked ? "ph-fill" : "ph-bold"} ph-heart"></i><span data-like-count>${cnt}</span></button>
        <button class="quick-circle-btn" data-act="add-cart" data-v="${v.id}" data-p="${p.id}" title="Add to Cart"><i class="ph-bold ph-shopping-cart-simple"></i></button>`}
      </div>
      <span class="square-bottom-price"><span>${naira(p.price)}</span>${p.oldPrice ? `<span class="old-price-strike">${naira(p.oldPrice)}</span>` : ""}</span>
      <img src="${esc(v.avatarUrl || DEFAULT_AVATAR)}" class="vendor-avatar-badge" loading="lazy" data-act="store" data-v="${v.id}" title="${esc(v.name)}" alt="${esc(v.name)}" onerror="this.style.visibility='hidden'">
    </div>
    <div class="temu-body" data-act="product" data-v="${v.id}" data-p="${p.id}">
      <div class="temu-prod-title" title="${esc(p.name)}">${esc(p.name)}</div>
      <div class="temu-vendor-row">
        <div class="vendor-name-trunc"><span>${esc(v.name)}</span>${v.verified ? '<i class="ph-fill ph-seal-check" style="color:var(--em);font-size:11.5px;flex-shrink:0"></i>' : ""}</div>
        ${ex ? "" : `<span class="vendor-rating-pin">★ ${esc(v.rating)}</span>`}</div>
      <div class="temu-actions">
        ${ex ? `<span class="btn-card-order disabled-stock" style="cursor:default"><i class="ph-bold ph-info"></i><span>Example Listing</span></span>` : `<button class="btn-card-order ${out ? "disabled-stock" : ""}" data-act="${out ? "sold-out" : "order"}" data-v="${v.id}" data-p="${p.id}">
          <i class="ph-bold ${out ? "ph-prohibit" : "ph-whatsapp-logo"}"></i><span>${out ? "Sold Out" : "Order"}</span></button>`}
        <button class="btn-card-store" data-act="product" data-v="${v.id}" data-p="${p.id}">
          <i class="ph-bold ph-images"></i><span>Details (${(p.variants || []).length || 1})</span></button>
      </div></div></article>`;
}

function adsCarousel() {
  const ads = (state.sponsoredAds || []).filter(a => isAdmin() || !a.hiddenByAdmin); if (!ads.length) return "";
  const curIdx = Math.max(0, Math.min(ads.length - 1, state.adCarouselIndex || 0));
  return `<section class="temu-ads-section reveal" aria-label="Featured Campus Ads">
    <div class="temu-ads-header">
      <div style="display:flex;align-items:center;gap:6px;min-width:0">
        <span style="background:var(--amber);color:var(--amber-ink);font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:4px">ADS</span>
        <strong style="font-size:12px;color:#F9FAFB;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><i class=\'ph-fill ph-fire\'></i> Featured Campus Ads · Discounts, Products &amp; Events</strong></div>
      <button type="button" class="btn-amber" style="height:26px;padding:0 9px;font-size:10px" data-act="run-ad"><i class="ph-bold ph-megaphone"></i><span>+ Run Ad (₦1k)</span></button></div>
    <div class="temu-ads-stage">
      ${ads.length > 1 ? `
      <button type="button" class="ad-nav-arrow prev" data-act="ad-slide-prev" aria-label="Previous Ad" title="Previous Ad">
        <svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>
      </button>
      <button type="button" class="ad-nav-arrow next" data-act="ad-slide-next" aria-label="Next Ad" title="Next Ad">
        <svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>
      </button>` : ""}
      <div class="temu-ads-track" id="temuAdsTrack">
        ${ads.map((a, i) => `<div class="temu-ad-slide ${i === curIdx ? "active-ad-slide" : ""}" data-act="ad" data-id="${a.id}" data-idx="${i}">
          <img src="${esc(a.img)}" loading="lazy" decoding="async" alt="${esc(a.title)}" onerror="this.onerror=null;this.src='icon.jpg'">
          <span class="temu-ad-tag">${esc(a.badge || "SPONSORED")}</span>
          ${a.isExample === true ? `<span class="example-pill" style="position:absolute;top:26px;left:5px;z-index:3;background:rgba(6,25,15,.92)">Example</span>` : ""}
          <span class="temu-ad-price-badge">${esc(a.priceText || "PROMO")}</span>
          <div class="temu-ad-overlay"><div class="temu-ad-title">${esc(a.title)}</div><div class="temu-ad-sub">${esc(a.sub)}</div></div></div>`).join("")}
      </div>
    </div>
    <div class="ad-dots-row" id="temuAdsDots">${ads.map((_, i) => `<button type="button" class="ad-dot ${i === curIdx ? "active" : ""}" id="adDot_${i}" data-act="ad-slide-to" data-idx="${i}" aria-label="Ad ${i + 1}"></button>`).join("")}</div></section>`;
}

let adsTimer = null, adsUserPaused = false;

export function stopAdsCarousel() { if (adsTimer) { clearInterval(adsTimer); adsTimer = null; } }

export function scrollToAdIndex(idx, manual) {
  const ads = state.sponsoredAds || [];
  if (!ads.length) return;
  if (manual) pauseAds();
  const cleanIdx = ((idx % ads.length) + ads.length) % ads.length;
  state.adCarouselIndex = cleanIdx;
  const tr = $("temuAdsTrack");
  if (tr) {
    const slides = tr.querySelectorAll(".temu-ad-slide");
    const targetSlide = slides[cleanIdx];
    if (targetSlide) tr.scrollTo({ left: targetSlide.offsetLeft, behavior: "smooth" });
    slides.forEach((sl, i) => sl.classList.toggle("active-ad-slide", i === cleanIdx));
  }
  ads.forEach((_, i) => {
    const d = $("adDot_" + i);
    if (d) d.classList.toggle("active", i === cleanIdx);
  });
}

export function stepAdSlide(delta, manual) {
  const ads = state.sponsoredAds || [];
  if (!ads.length) return;
  Sound.tone(520, .03);
  scrollToAdIndex((state.adCarouselIndex || 0) + delta, manual);
}

export function startAdsCarousel() {
  stopAdsCarousel();
  if (adsUserPaused || document.hidden) return;
  adsTimer = setInterval(() => {
    if (adsUserPaused || document.hidden) return;
    const tr = $("temuAdsTrack"); if (!tr) { stopAdsCarousel(); return; }
    const ads = state.sponsoredAds || [];
    if (ads.length <= 1) return;
    scrollToAdIndex((state.adCarouselIndex || 0) + 1, false);
  }, 5000);
}

export function pauseAds() { adsUserPaused = true; stopAdsCarousel(); }

export function syncAdDots(tr) {
  if (!tr) return;
  const first = tr.querySelector(".temu-ad-slide"), step = first ? first.offsetWidth + 7 : 180;
  const idx = Math.max(0, Math.min((state.sponsoredAds || []).length - 1, Math.round(tr.scrollLeft / step)));
  state.adCarouselIndex = idx;
  const slides = tr.querySelectorAll(".temu-ad-slide");
  slides.forEach((sl, i) => sl.classList.toggle("active-ad-slide", i === idx));
  (state.sponsoredAds || []).forEach((_, i) => { const d = $("adDot_" + i); if (d) d.classList.toggle("active", i === idx); });
}

function locOptions() {
  const s = new Set();
  state.vendors.forEach(v => { if (v.location) s.add(v.location); if (v.address2) s.add(v.address2); });
  return Array.from(s).map(o => `<option value="${esc(o)}" ${state.locFilter === o ? "selected" : ""}> ${esc(o)}</option>`).join("");
}

function emptyMarketHtml() {
  return `<div style="grid-column:1/-1;text-align:center;padding:34px 16px;background:var(--bg-surface);border:var(--card-border);border-radius:14px">
    <div style="width:64px;height:64px;margin:0 auto 10px;border-radius:50%;background:var(--bg-elevated);border:1.5px solid var(--amber);display:flex;align-items:center;justify-content:center"><i class="ph-duotone ph-storefront" style="font-size:30px;color:var(--amber)"></i></div>
    <div style="font-weight:800;font-size:16px;margin-bottom:5px">Campus Market is fresh and ready</div>
    <p style="font-size:12px;color:var(--text-muted);margin:0 auto 12px;max-width:360px">No stores yet. Be the first UniAbuja student vendor to open a free store and start receiving orders on WhatsApp.</p>
    <button class="btn-amber" style="height:40px;padding:0 16px;font-size:12px" data-act="new-store"><i class="ph-bold ph-plus-circle"></i><span>+ Create Your Free Campus Store</span></button>
  </div>`;
}

export function renderMarket() {
  const { tiles, intent, rawQ } = productTiles();
  const cats = ["All"].concat(STORE_CATEGORIES_LIST);
  const ms = myStore();
  const isSearching = rawQ.length > 0, showIntents = isSearching || state.searchFocused;
  const splitAt = firstRowCount();
  let cards;
  if (tiles.length) {
    cards = (!isSearching && tiles.length > splitAt)
      ? tiles.slice(0, splitAt).map(productCard).join("") + adsCarousel() + tiles.slice(splitAt).map(productCard).join("")
      : tiles.map(productCard).join("") + (!isSearching ? adsCarousel() : "");
  } else if (!rawQ) {
    cards = emptyMarketHtml();
  } else {
    cards = `<div style="grid-column:1/-1;text-align:center;padding:28px 14px;background:var(--bg-surface);border:var(--card-border);border-radius:12px">
      <div style="font-weight:800;font-size:14px;margin-bottom:4px">No matching campus product found</div>
      <p style="font-size:12px;color:var(--text-muted);margin-bottom:10px">Try another keyword, or clear filters to browse everything.</p>
      <button class="btn-amber" data-act="clear-search">Show All Products</button></div>`;
  }
  return `<div class="market-control-bar">
    <div class="search-wrap" style="width:100%;margin-bottom:6px">
      <i class="ph-bold ph-magnifying-glass search-icon"></i>
      <input type="search" id="marketSearch" class="search-input" style="height:38px;border-radius:9px" autocomplete="off" placeholder="Search any product, store, food, wig, gadget…" value="${esc(state.searchQuery)}"></div>
    <div class="smart-row" id="searchIntentRow" style="margin-bottom:6px;display:${showIntents ? "flex" : "none"}">
      <button class="intent-chip" data-act="gps-near"><i class=\'ph-fill ph-map-pin\'></i> Near Me</button>
      <button class="intent-chip" data-act="q" data-q="hungry"><i class=\'ph-duotone ph-bowl-food\'></i> Hungry</button>
      <button class="intent-chip" data-act="q" data-q="hair">💇‍♀️ Hair &amp; Wigs</button>
      <button class="intent-chip" data-act="q" data-q="battery">🔋 Powerbank</button>
      <button class="intent-chip" data-act="q" data-q="party">🎨 Flyers &amp; Reels</button>
      <button class="intent-chip" data-act="q" data-q="study">📚 Study / CBT</button>
      <button class="intent-chip" data-act="q" data-q="snack">🥜 Snacks</button>
      <button class="intent-chip" style="background:var(--bg-elevated);color:var(--text-muted);border-color:var(--line-border)" data-act="hide-intents">✕ Hide</button></div>
    <div style="display:flex;align-items:center;gap:6px">
      <div class="smart-row" style="flex:1;min-width:0;padding-right:4px">${cats.map(c => `<button type="button" class="filter-pill ${state.marketCategory === c ? "active" : ""}" data-act="cat" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
      <div class="desktop-create-store-btn" style="gap:5px;flex-shrink:0">
        ${ms ? `<button type="button" class="btn-emerald-outline" style="height:32px;padding:0 10px;font-size:11px;font-weight:800" data-act="manage-store"><i class="ph-bold ph-storefront"></i><span>My Store</span></button>` : ""}
        <button type="button" class="btn-amber" style="height:32px;padding:0 12px;font-size:11.5px;box-shadow:0 2px 8px rgba(245,158,11,.3)" data-act="new-store">
          <i class="ph-bold ph-plus-circle"></i><span>+ Create Store</span>
        </button>
      </div>
    </div>
    <div class="smart-row" id="searchFilterRow" style="margin-top:6px;padding-top:6px;border-top:1px dashed var(--line-border);display:${isSearching ? "flex" : "none"}">
      <button class="filter-pill ${state.priceSort === "none" ? "active" : ""}" data-act="sort" data-sort="none">Default</button>
      <button class="filter-pill ${state.priceSort === "low" ? "active" : ""}" data-act="sort" data-sort="low">💸 Lowest First</button>
      <button class="filter-pill ${state.priceSort === "high" ? "active" : ""}" data-act="sort" data-sort="high">💎 Highest First</button>
      <input type="number" min="0" id="minPriceInput" class="search-input" style="width:82px;flex:0 0 auto;height:28px;font-size:11px;padding-left:8px" placeholder="₦ Min" value="${esc(state.minPrice)}">
      <input type="number" min="0" id="maxPriceInput" class="search-input" style="width:82px;flex:0 0 auto;height:28px;font-size:11px;padding-left:8px" placeholder="₦ Max" value="${esc(state.maxPrice)}">
      <select id="locSelect" class="search-input" style="width:auto;flex:0 0 auto;height:28px;font-size:11px;padding-left:6px">
        <option value="all" ${state.locFilter === "all" ? "selected" : ""}><i class=\'ph-fill ph-map-pin\'></i> All Locations</option>${locOptions()}</select></div>
    <div id="smartBannerSlot">${isSearching ? `<div class="smart-rec-banner"><span><i class="ph-fill ph-sparkle" style="color:var(--amber)"></i> Found <b>${tiles.length}</b> item${tiles.length === 1 ? "" : "s"} ${intent ? `for "${esc(intent)}"` : ""}</span><button class="btn-emerald-outline" style="height:23px;padding:0 8px;font-size:10px" data-act="clear-search">Clear Search</button></div>` : ""}</div>
  </div>
  <div class="temu-grid" id="marketGridContainer">${cards}</div>
  <button type="button" class="mobile-create-fab" data-act="${ms ? "manage-store" : "new-store"}" title="${ms ? "Manage My Store" : "Create Campus Store"}">
    <span class="plus-big">+</span>
    <span class="plus-sub">${ms ? "My Store" : "Create Store"}</span>
  </button>`;
}

export function refreshMarketResults() {
  const { tiles, intent, rawQ } = productTiles();
  if (rawQ && rawQ.length >= 2) Analytics.trackSearch(rawQ, tiles.length);
  const grid = $("marketGridContainer"), banner = $("smartBannerSlot");
  if (!grid || !banner) { renderStage(); return; }
  const splitAt = firstRowCount();
  banner.innerHTML = rawQ ? `<div class="smart-rec-banner"><span><i class="ph-fill ph-sparkle" style="color:var(--amber)"></i> Found <b>${tiles.length}</b> item${tiles.length === 1 ? "" : "s"} ${intent ? `for "${esc(intent)}"` : ""}</span><button class="btn-emerald-outline" style="height:23px;padding:0 8px;font-size:10px" data-act="clear-search">Clear Search</button></div>` : "";
  grid.innerHTML = tiles.length
    ? (rawQ ? tiles.map(productCard).join("") : (tiles.length > splitAt ? tiles.slice(0, splitAt).map(productCard).join("") + adsCarousel() + tiles.slice(splitAt).map(productCard).join("") : tiles.map(productCard).join("") + adsCarousel()))
    : (!rawQ ? emptyMarketHtml() : `<div style="grid-column:1/-1;text-align:center;padding:28px 14px;background:var(--bg-surface);border:var(--card-border);border-radius:12px">
        <div style="font-weight:800;font-size:14px;margin-bottom:4px">No matching campus product found</div>
        <p style="font-size:12px;color:var(--text-muted);margin-bottom:10px">Try another keyword, or clear filters to browse everything.</p>
        <button class="btn-amber" data-act="clear-search">Show All Products</button></div>`);
  if (!rawQ) startAdsCarousel();
  observeReveals();
}

export const debouncedMarketRefresh = debounce(refreshMarketResults, 170);

let prodCarouselTimer = null;

export function stopProdCarousel() {
  if (prodCarouselTimer) { clearInterval(prodCarouselTimer); prodCarouselTimer = null; }
}

function extractInlineVariantPrice(str) {
  const s = String(str || "").trim();
  if (!s) return null;
  const m = s.match(/(?:[:=]|·\s*₦|-\s*₦|\(\s*₦?|\b₦)\s*([0-9][0-9,]*)\s*\)?$/i) || s.match(/\s+([0-9]{3,})\s*$/);
  if (!m) return null;
  const num = Number(String(m[1]).replace(/,/g, ""));
  return num > 0 ? num : null;
}

export function stripInlineVariantPrice(str) {
  return String(str || "")
    .replace(/\s*(?:·\s*₦[0-9,]+|(?:[:=]|-\s*₦?|\(\s*₦?)\s*[0-9][0-9,]*\s*\)?)\s*$/i, "")
    .trim();
}

export function buildProductVariantsAndPrices(rawVariantsStr, mediaItems, basePrice) {
  const variantPrices = {};
  const variants = [];
  const seen = {};
  const addOpt = (rawLabel, explicitPrice) => {
    const baseName = cleanInput(stripInlineVariantPrice(rawLabel), 45);
    if (!hasRealText(baseName, 1)) return;
    const inlineP = explicitPrice > 0 ? Number(explicitPrice) : extractInlineVariantPrice(rawLabel);
    const finalP = inlineP && inlineP > 0 ? inlineP : (Number(basePrice) || 0);
    const displayLabel = (inlineP && inlineP > 0)
      ? (baseName + " · " + naira(inlineP))
      : baseName;
    const key = baseName.toLowerCase();
    if (seen[key]) {
      if (inlineP && inlineP > 0) {
        const idx = variants.indexOf(seen[key]);
        if (idx >= 0) variants[idx] = displayLabel;
        delete variantPrices[seen[key]];
        seen[key] = displayLabel;
        variantPrices[displayLabel] = finalP;
      }
      return;
    }
    seen[key] = displayLabel;
    variants.push(displayLabel);
    if (finalP > 0) variantPrices[displayLabel] = finalP;
  };
  String(rawVariantsStr || "").split(",").forEach(part => addOpt(part, 0));
  (Array.isArray(mediaItems) ? mediaItems : []).forEach((m, idx) => {
    if (!m || m.type === "video") return;
    const mp = Number(m.price) || 0;
    const cap = cleanInput(m.caption || "", 45);
    if (mp > 0) addOpt(cap || ("Option #" + (idx + 1)), mp);
    else if (cap && !variants.length) addOpt(cap, 0);
  });
  if (!variants.length) {
    variants.push("Standard Option");
    variantPrices["Standard Option"] = Number(basePrice) || 0;
  }
  return { variants, variantPrices };
}

export function getEffectiveProductPrice(p, variantLabel, slideIdx) {
  if (!p) return 0;
  const vp = (p.variantPrices && typeof p.variantPrices === "object") ? p.variantPrices : {};
  if (variantLabel && vp[variantLabel] && Number(vp[variantLabel]) > 0) return Number(vp[variantLabel]);
  const inP = extractInlineVariantPrice(variantLabel);
  if (inP && inP > 0) return inP;
  if (variantLabel && Array.isArray(p.mediaItems)) {
    const cleanVar = stripInlineVariantPrice(variantLabel).toLowerCase();
    const matchedSlide = p.mediaItems.find(m => m && m.caption && stripInlineVariantPrice(m.caption).toLowerCase() === cleanVar && Number(m.price) > 0);
    if (matchedSlide) return Number(matchedSlide.price);
  }
  if (typeof slideIdx === "number" && Array.isArray(p.mediaItems) && p.mediaItems[slideIdx]) {
    const sp = Number(p.mediaItems[slideIdx].price) || 0;
    if (sp > 0) return sp;
  }
  return Number(p.price) || 0;
}

export function formatVariantInputForEdit(p) {
  if (!p) return "";
  const vp = (p.variantPrices && typeof p.variantPrices === "object") ? p.variantPrices : {};
  return (p.variants || []).map(v => {
    const base = stripInlineVariantPrice(v);
    const pr = vp[v] || extractInlineVariantPrice(v);
    return (pr && Number(pr) > 0 && Number(pr) !== Number(p.price)) ? (base + ": " + Number(pr)) : base;
  }).join(", ");
}

export function buildProdSlides(v, p) {
  if (Array.isArray(p.mediaItems) && p.mediaItems.length) {
    return p.mediaItems.map(m => ({
      type: m.type === "video" ? "video" : "img",
      url: m.url,
      caption: m.caption || "",
      price: Number(m.price) || 0,
      poster: p.img || v.photoUrl
    }));
  }
  const gallery = (p.gallery && p.gallery.length) ? p.gallery : [p.img || v.photoUrl];
  const slides = gallery.map(u => ({ type: "img", url: u, caption: "", price: 0 }));
  if (p.videoUrl) slides.push({ type: "video", url: p.videoUrl, caption: "", price: 0, poster: gallery[0] });
  return slides;
}

function startProdCarousel() {
  stopProdCarousel();
  const ctx = window._productCtx;
  if (!ctx || state.prodCarouselPaused || !ctx.slides || ctx.slides.length <= 1) return;
  const curSlide = ctx.slides[state.prodCarouselIndex];
  if (curSlide && curSlide.type === "video") return;
  prodCarouselTimer = setInterval(() => {
    const c = window._productCtx;
    if (!c || state.prodCarouselPaused || !c.slides || c.slides.length <= 1 || !$("prodCarouselBox")) {
      stopProdCarousel();
      return;
    }
    state.prodCarouselIndex = (state.prodCarouselIndex + 1) % c.slides.length;
    updateProdCarouselDOM();
  }, 5000);
}

function updateProdCarouselDOM() {
  const c = window._productCtx;
  if (!c || !c.slides || !c.slides.length) return;
  const stage = $("prodSlideStage");
  if (!stage) return;
  const idx = ((state.prodCarouselIndex % c.slides.length) + c.slides.length) % c.slides.length;
  state.prodCarouselIndex = idx;
  const sl = c.slides[idx];
  const capLabel = [sl.caption, sl.price > 0 ? naira(sl.price) : ""].filter(Boolean).join(" · ");
  stage.innerHTML = (sl.type === "video"
    ? `<video src="${esc(sl.url)}" controls autoplay playsinline loop poster="${esc(sl.poster || c.slides[0].url)}"></video>`
    : `<img src="${esc(sl.url)}" alt="${esc(capLabel || c.p.name)}" title="${esc(capLabel || c.p.name)}">`)
    + (capLabel ? `<div class="prod-floating-caption">${esc(capLabel)}</div>` : "");
  $$("#prodCarouselDots .prod-dot-circle").forEach((dot, i) => {
    dot.classList.toggle("active", i === idx);
  });
  if (sl.caption && Array.isArray(c.variants)) {
    const matchIdx = c.variants.findIndex(vn => stripInlineVariantPrice(vn).toLowerCase() === stripInlineVariantPrice(sl.caption).toLowerCase());
    if (matchIdx >= 0) {
      state.selectedProductVariant = c.variants[matchIdx];
      const lbl = $("selectedVariantText"); if (lbl) lbl.textContent = state.selectedProductVariant;
      $$("#variantPillRow .variant-chip").forEach((btn, bi) => {
        const on = bi === matchIdx;
        btn.classList.toggle("active", on);
        const ico = btn.querySelector("i");
        if (ico) ico.style.color = on ? "var(--amber)" : "transparent";
      });
    }
  }
  if (Boolean(sl.caption) === false && Array.isArray(c.variants) && c.variants[idx]) {
    state.selectedProductVariant = c.variants[idx];
    const lbl = $("selectedVariantText"); if (lbl) lbl.textContent = state.selectedProductVariant; $$("#variantPillRow .variant-chip").forEach((btn, bi) => {
      const on = bi === idx;
      btn.classList.toggle("active", on);
      const ico = btn.querySelector("i");
      if (ico) ico.style.color = on ? "var(--amber)" : "transparent";
    });
  }
  const slideDirectPrice = Number(sl.price) || 0;
  if (slideDirectPrice > 0 && state.selectedProductVariant) {
    if (Boolean(c.p.variantPrices) === false || typeof c.p.variantPrices !== "object") c.p.variantPrices = {};
    c.p.variantPrices[state.selectedProductVariant] = slideDirectPrice;
  }
  const activePrice = slideDirectPrice > 0
    ? slideDirectPrice
    : getEffectiveProductPrice(c.p, state.selectedProductVariant, idx);
  const priceEl = $("prodModalLivePrice");
  if (priceEl && activePrice > 0) priceEl.textContent = naira(activePrice);
  const ordBtnSpan = document.querySelector('[data-act="order-variant"] span');
  if (ordBtnSpan && activePrice > 0 && Boolean(c.p.outOfStock) === false) {
    ordBtnSpan.textContent = "Order on WhatsApp · " + naira(activePrice);
  }
}

export function stepProdSlide(delta, manual) {
  const c = window._productCtx;
  if (!c || !c.slides || !c.slides.length) return;
  if (manual) { state.prodCarouselPaused = true; stopProdCarousel(); }
  state.prodCarouselIndex = ((state.prodCarouselIndex + delta) % c.slides.length + c.slides.length) % c.slides.length;
  Sound.tone(520, .03);
  updateProdCarouselDOM();
}

export function goToProdSlide(idx, manual) {
  const c = window._productCtx;
  if (!c || !c.slides || !c.slides.length) return;
  if (manual) { state.prodCarouselPaused = true; stopProdCarousel(); }
  state.prodCarouselIndex = Math.max(0, Math.min(c.slides.length - 1, Number(idx) || 0));
  Sound.tone(520, .03);
  updateProdCarouselDOM();
}

export function findProduct(vid, pid) {
  normalizeVendorsList(state.vendors);
  let v = state.vendors.find(x => x.id === vid) || null, p = null;
  if (v) p = (v.catalog || []).find(x => String(x.id) === String(pid)) || null;
  if (!p) { for (const vv of state.vendors) { const f = (vv.catalog || []).find(x => String(x.id) === String(pid)); if (f) { v = vv; p = f; break; } } }
  return { v, p };
}

export function openProduct(vid, pid) {
  Sound.tone(550, .05);
  const f = findProduct(vid, pid);
  if (!f.p) { if (f.v) openStoreProfile(f.v.id); else toast("Product not found"); return; }
  Analytics.trackProduct(f.v, f.p);
  const slides = buildProdSlides(f.v, f.p);
  const variants = (f.p.variants && f.p.variants.length) ? f.p.variants : ["Standard Option"];
  if (!state.selectedProductVariant || variants.indexOf(state.selectedProductVariant) < 0) state.selectedProductVariant = variants[0];
  state.prodCarouselIndex = 0;
  state.prodCarouselPaused = false;
  state.editingProdReview = false;
  state.tempProdStars = 0;
  renderProductModal(f.v, f.p, slides, variants, false);
}

export function isReviewOwnedByMe(r) {
  if (!r || !state.currentUser) return false;
  if (r.userId && r.userId === state.currentUser.id) return true;
  if (r.userEmail && state.currentUser.email && r.userEmail.toLowerCase() === state.currentUser.email.toLowerCase()) return true;
  return cleanReviewerName(r.user).toLowerCase() === cleanReviewerName(state.currentUser.name).toLowerCase();
}

export function renderProductModal(v, p, slides, variants, preserveScroll) {
  const out = !!p.outOfStock;
  const ex = p.isExample === true || v.isExample === true;
  const liked = !!state.savedProducts[p.id], cnt = likeCountFor(p.id);
  const isFollowing = !!state.followedVendors[v.id], fCount = Number(v.followers) + (isFollowing ? 1 : 0);
  const idx = Math.max(0, Math.min(slides.length - 1, state.prodCarouselIndex || 0));
  const curSlide = slides[idx] || { type: "img", url: p.img || v.photoUrl, caption: "", price: 0 };
  const initCapLabel = [curSlide.caption, curSlide.price > 0 ? naira(curSlide.price) : ""].filter(Boolean).join(" · ");
  const main = (curSlide.type === "video"
    ? `<video src="${esc(curSlide.url)}" controls autoplay playsinline loop poster="${esc(curSlide.poster || slides[0].url)}"></video>`
    : `<img src="${esc(curSlide.url)}" alt="${esc(initCapLabel || p.name)}" title="${esc(initCapLabel || p.name)}">`)
    + (initCapLabel ? `<div class="prod-floating-caption">${esc(initCapLabel)}</div>` : "");
  const hasMultiple = slides.length > 1;
  const arrowsHtml = hasMultiple ? `
    <button type="button" class="prod-nav-arrow prev" data-act="prod-slide-prev" aria-label="Previous image" title="Previous">
      <svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>
    </button>
    <button type="button" class="prod-nav-arrow next" data-act="prod-slide-next" aria-label="Next image" title="Next">
      <svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>
    </button>` : "";
  const dotsHtml = `<div class="prod-dots-bar" id="prodCarouselDots" title="${slides.length} media item(s)">
    ${slides.map((s, i) => `<button type="button" class="prod-dot-circle ${i === idx ? "active" : ""}" data-act="prod-slide-to" data-idx="${i}" aria-label="Slide ${i + 1}"></button>`).join("")}
  </div>`;
  const allRevs = p.prodReviews || [];
  const revs = allRevs.filter(isReviewVisible);
  const myRev = allRevs.find(isReviewOwnedByMe);
  const showReviewForm = !myRev || state.editingProdReview;
  const curRevVal = myRev && state.editingProdReview ? myRev.text : "";
  const prodIdxInStore = (v.catalog || []).findIndex(x => String(x.id) === String(p.id));
  const adminBar = canManageProduct(v, p) ? `<div style="background:rgba(245,158,11,.15);border-bottom:1.5px solid var(--amber);padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
    <span style="font-size:11px;font-weight:800;color:var(--amber)">${isAdmin() ? `<i class=\'ph-fill ph-crown\'></i> ADMIN CONTROLS ${p.hiddenByAdmin ? "· SHADOW-HIDDEN" : "· PUBLIC"}` : `<i class=\'ph-duotone ph-storefront\'></i> VENDOR PRODUCT CONTROLS`}</span>
    <div style="display:flex;gap:5px;flex-wrap:wrap">
      <button type="button" class="btn-amber" style="height:27px;padding:0 9px;font-size:10.5px" data-act="admin-edit-prod" data-v="${v.id}" data-p="${p.id}"><i class="ph-bold ph-pencil-simple"></i><span>Edit Product &amp; Prices</span></button>
      ${prodIdxInStore >= 0 ? `<button type="button" class="btn-emerald-outline" style="height:27px;padding:0 9px;font-size:10.5px" data-act="arrange-existing-prod" data-v="${v.id}" data-i="${prodIdxInStore}"><i class="ph-bold ph-images"></i><span>Color Photos &amp; Prices</span></button>` : ""}
      ${isAdmin() ? `<button type="button" class="btn-emerald-outline" style="height:27px;padding:0 9px;font-size:10.5px" data-act="admin-hide-prod" data-v="${v.id}" data-p="${p.id}"><i class="ph-bold ${p.hiddenByAdmin ? "ph-eye" : "ph-eye-slash"}"></i><span>${p.hiddenByAdmin ? "Unhide" : "Shadow-Hide"}</span></button>` : ""}
      ${isAdmin() ? `<button type="button" class="btn-danger-outline" style="height:27px;padding:0 9px;font-size:10.5px" data-act="admin-del-prod-direct" data-v="${v.id}" data-p="${p.id}"><i class="ph-bold ph-trash"></i><span>Delete</span></button>` : ""}
    </div>
  </div>` : "";
  const activeOptionPrice = getEffectiveProductPrice(p, state.selectedProductVariant, idx);
  openModal(`<div class="product-detail-stage">
    ${adminBar}
    <div class="prod-media-box" id="prodCarouselBox">
      <div class="store-cover-topbar">
        <button type="button" class="store-float-btn" data-act="close-modal"><i class="ph-bold ph-arrow-left"></i><span>Back</span></button>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button type="button" class="store-float-btn" data-act="share-product" data-v="${v.id}" data-p="${p.id}"><i class="ph-bold ph-link"></i><span>Share</span></button>
          ${ex ? "" : `<button type="button" class="store-float-btn" data-act="report-product" data-v="${v.id}" data-p="${p.id}" title="Report listing"><i class="ph-bold ph-flag"></i><span>Report</span></button>`}
          <button type="button" class="store-float-btn amber" data-act="drawer-open"><i class="ph-bold ph-list"></i><span>Menu</span></button></div></div>
      <div id="prodSlideStage" style="width:100%;height:100%">${main}</div>
      ${arrowsHtml}
      ${dotsHtml}
    </div>
    <div class="prod-vendor-strip" data-act="store" data-v="${v.id}">
      <img src="${esc(v.avatarUrl || DEFAULT_AVATAR)}" alt="${esc(v.name)}" onerror="this.style.visibility='hidden'">
      <div style="min-width:0">
        <div class="ig-name"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(v.name)}</span>${v.verified ? '<i class="ph-fill ph-seal-check" style="color:var(--em);font-size:13px"></i>' : ""}</div>
        <div class="ig-sub">${ex ? esc(v.location) + " · Tap for store profile" : "★ " + esc(v.rating) + " · " + fCount + " followers · Tap for store profile"}</div>
      </div>
      <span class="ig-go">View Store ›</span>
    </div>
    <div style="padding:12px">
      ${ex ? `<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:8px"><span class="example-pill">Example</span><span style="font-size:11px;color:var(--text-muted);font-weight:700">Sample listing to show how campus stores look on De-Ade</span></div>` : ""}
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px">
        <div style="min-width:0"><h2 style="font-size:18px;font-weight:800;line-height:1.2">${esc(p.name)}</h2>
          <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px">Sold by <b>${esc(v.name)}</b> ·  ${esc(v.location)}</div></div>
        <div style="text-align:right;flex-shrink:0"><div id="prodModalLivePrice" style="font-size:18px;font-weight:800;color:var(--amber)">${naira(activeOptionPrice)}</div>
          ${p.oldPrice ? `<div class="old-price-strike">${naira(p.oldPrice)}</div>` : ""}</div></div>
      ${ex ? "" : `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
        <button type="button" class="like-pill-btn ${liked ? "liked" : ""}" style="height:31px;padding:0 12px;font-size:11.5px" data-like="${p.id}" data-act="like" data-pid="${p.id}" data-v="${v.id}">
          <i class="${liked ? "ph-fill" : "ph-bold"} ph-heart"></i>
          <span><span data-like-label>${liked ? "Liked" : "Like Product"}</span> · <span data-like-count>${cnt}</span> likes</span></button>
        <span style="font-size:11px;color:var(--text-muted);font-weight:700"><i class=\'ph-duotone ph-chat-circle\'></i> ${revs.length} Reviews</span></div>`}
      <div style="margin-bottom:12px">
        <div style="font-size:11.5px;font-weight:800;color:var(--text-sub)">Select Color / Option: <span id="selectedVariantText" style="color:var(--amber)">${esc(state.selectedProductVariant)}</span></div>
        <div class="variant-pill-row" id="variantPillRow">${variants.map((vn, i) => `<button type="button" class="variant-chip ${state.selectedProductVariant === vn ? "active" : ""}" data-act="variant" data-idx="${i}"><i class="ph-fill ph-check-circle" style="color:${state.selectedProductVariant === vn ? "var(--amber)" : "transparent"}"></i><span>${esc(vn)}</span></button>`).join("")}</div></div>
      <div style="background:var(--bg-solid);border:var(--card-border);padding:10px;border-radius:9px;margin-bottom:10px">
        <div style="font-size:11px;font-weight:800;color:var(--em);text-transform:uppercase;margin-bottom:4px">Product Details &amp; Description</div>
        <p style="font-size:12.5px;color:var(--text-sub);line-height:1.5">${esc(p.prodDesc || v.desc)}</p></div>
      ${ex ? `<div class="example-note" style="margin-bottom:14px"><i class="ph-bold ph-info"></i><span>Example Listing · Sample listing to show how campus stores look on De-Ade</span></div>` : `<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:6px;margin-bottom:14px">
        <button type="button" class="btn-amber ${out ? "disabled-stock" : ""}" style="height:40px;font-size:12.5px;${out ? "background:#374151;color:#D1D5DB" : ""}" data-act="${out ? "sold-out" : "order-variant"}" data-v="${v.id}" data-p="${p.id}">
          <i class="ph-bold ${out ? "ph-prohibit" : "ph-whatsapp-logo"}"></i><span>${out ? "Out of Stock" : "Order on WhatsApp"}</span></button>
        <button type="button" class="btn-emerald-outline" style="height:40px;font-size:12px" data-act="add-cart" data-v="${v.id}" data-p="${p.id}"><i class="ph-bold ph-shopping-cart-simple"></i><span>Add to Cart</span></button></div>`}
      <div style="display:${ex ? "none" : "block"}">
      <h4 style="font-size:13.5px;font-weight:800;margin-bottom:6px">Product Reviews &amp; Comments (${revs.length})</h4>
      <div style="margin-bottom:8px">${revs.length ? revs.map(r => {
        const mine = isReviewOwnedByMe(r);
        const origIdx = allRevs.indexOf(r);
        return `<div class="review-card" style="${r.hiddenByAdmin && isAdmin() ? "border:1px dashed var(--danger)" : ""}">
          <div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;color:var(--amber);margin-bottom:3px;gap:6px;flex-wrap:wrap">
            <span>${esc(cleanReviewerName(r.user))}${r.edited ? ' <span style="font-size:10px;color:var(--em);font-weight:800">(Edited)</span>' : ""}${r.hiddenByAdmin && isAdmin() ? ' <span style="font-size:9.5px;color:var(--danger)">( Shadow-Hidden)</span>' : ""}</span>
            <span style="display:inline-flex;align-items:center;gap:5px">
              <span>${"★".repeat(r.stars || 5)}</span>
              ${mine ? `<button type="button" class="btn-emerald-outline" style="height:22px;padding:0 7px;font-size:9.5px" data-act="start-edit-prod-review" data-v="${v.id}" data-p="${p.id}"><i class="ph-bold ph-pencil-simple"></i><span>Edit</span></button>
              <button type="button" class="btn-danger-outline" style="height:22px;padding:0 6px;font-size:9px" data-act="delete-prod-review" data-v="${v.id}" data-p="${p.id}" data-i="${origIdx}" title="Delete my review">✕</button>` : ""}
              ${isAdmin() ? `<button type="button" class="btn-emerald-outline" style="height:22px;padding:0 6px;font-size:9px" data-act="admin-hide-prod-rev" data-v="${v.id}" data-p="${p.id}" data-i="${origIdx}">${r.hiddenByAdmin ? "Unhide" : "Hide"}</button>
              <button type="button" class="btn-danger-outline" style="height:22px;padding:0 6px;font-size:9px" data-act="admin-del-prod-rev" data-v="${v.id}" data-p="${p.id}" data-i="${origIdx}">✕</button>` : ""}
            </span>
          </div>
          <div style="color:var(--text-sub);word-break:break-word">${esc(r.text)}</div>
        </div>`;
      }).join("") : '<p style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px">No product reviews yet · be the first student to review this item.</p>'}</div>
      ${showReviewForm ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:6px"><span style="font-size:11.5px;font-weight:800;color:var(--text-sub)">${myRev ? "Edit Your Rating *" : "Pick Star Rating *"}:</span>${starPicker("prod", state.tempProdStars)}</div>
          <span style="font-size:10px;color:var(--text-muted);font-weight:700"><span id="prodRevCharCount">${curRevVal.length}</span> / ${MAX_REVIEW_CHARS} chars</span>
          ${myRev ? `<button type="button" class="btn-emerald-outline" style="height:24px;padding:0 8px;font-size:10px" data-act="cancel-edit-prod-review" data-v="${v.id}" data-p="${p.id}">Cancel Edit</button>` : ""}
        </div>
        <div style="display:flex;gap:6px;margin-bottom:14px">
          <input id="prodCommentInput" maxlength="${MAX_REVIEW_CHARS}" class="form-control" placeholder="${myRev ? "Update your review (max 1024 chars)…" : "Pick stars above & write your review (max 1024 chars)…"}" value="${esc(curRevVal)}">
          <button type="button" class="btn-amber" data-act="post-prod-review" data-v="${v.id}" data-p="${p.id}">${myRev ? "Save Edit" : "Post"}</button>
        </div>
      ` : `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:9px;background:var(--bg-elevated);border:1px solid var(--line-border);margin-bottom:14px;font-size:11.5px">
          <span style="color:var(--em);font-weight:700"><i class="ph-fill ph-check-circle"></i> You have reviewed this product.</span>
          <button type="button" class="btn-emerald-outline" style="height:27px;padding:0 10px;font-size:10.5px" data-act="start-edit-prod-review" data-v="${v.id}" data-p="${p.id}"><i class="ph-bold ph-pencil-simple"></i><span>Edit My Review</span></button>
        </div>
      `}
      </div>
      <div class="under-review-store-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            <img src="${esc(v.avatarUrl || DEFAULT_AVATAR)}" style="width:48px;height:48px;border-radius:50%;border:2px solid var(--amber);flex-shrink:0;object-fit:cover" alt="${esc(v.name)}" onerror="this.style.visibility='hidden'">
            <div style="min-width:0">
              <div style="font-weight:800;font-size:14px;display:flex;align-items:center;gap:4px"><span>${esc(v.name)}</span>${v.verified && !ex ? '<i class="ph-fill ph-seal-check" style="color:var(--em);font-size:15px"></i>' : ""}${ex ? '<span class="example-pill">Example</span>' : ""}</div>
              <div style="font-size:11px;color:var(--text-muted)">${ex ? "Example store · " + (v.catalog || []).length + " products" : "★ " + esc(v.rating) + " · " + fCount + " followers · " + (v.catalog || []).length + " products"}</div></div></div>
          <button type="button" class="btn-amber" data-act="store" data-v="${v.id}"><i class="ph-bold ph-storefront"></i><span>View Store (${(v.catalog || []).length})</span></button></div></div>
    </div></div>`, true, preserveScroll);
  window._productCtx = { v, p, slides, variants };
  startProdCarousel();
}

export function openReportProductModal(vid, pid) {
  const f = findProduct(vid, pid); if (!f.p) return;
  openModal(`${modalHead("Report Listing · " + f.p.name, "ph-flag")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Help keep De-Ade safe for UniAbuja students. Tell our moderation team what is wrong with this listing from <strong>${esc(f.v.name)}</strong>:</p>
    <div class="form-group"><label>Reason for Report</label><textarea id="repReasonInput" class="form-control" rows="3" maxlength="500" placeholder="e.g. Misleading price, prohibited item, or unresponsive vendor…"></textarea></div>
    <button type="button" class="btn-amber wide-btn" data-act="submit-report" data-v="${f.v.id}" data-p="${f.p.id}"><i class="ph-bold ph-paper-plane-tilt"></i><span>Submit Report to Moderators</span></button>`, false);
}

export function submitProductReport(vid, pid) {
  const f = findProduct(vid, pid); if (!f.p) return;
  if (f.v.isExample === true || f.p.isExample === true) { toast("Example listings are read-only previews"); return; }
  const reason = requireSafeText((($("repReasonInput") || {}).value) || "", "Report Reason", 3, 500);
  if (!reason) return;
  addNotification("Moderation Report", `Listing "${f.p.name}" in ${f.v.name} was flagged: ${reason}`, "");
  closeModal(); Sound.chime();
  toast("Report submitted to De-Ade moderators. Thank you!");
}

function starPicker(kind, cur) {
  let h = "";
  for (let i = 1; i <= 5; i++) h += `<button type="button" class="star-pick-btn ${i <= cur ? "on" : ""}" data-act="stars" data-kind="${kind}" data-star="${i}">★</button>`;
  return h;
}

export function setStars(kind, n) {
  Sound.tone(560, .04);
  if (kind === "prod") state.tempProdStars = n; else state.tempStoreStars = n;
  $$(`.star-pick-btn[data-kind="${kind}"]`).forEach(b => b.classList.toggle("on", Number(b.dataset.star) <= n));
}

export function shareProduct(vid, pid) {
  const f = findProduct(vid, pid); if (!f.p) return;
  const link = baseUrl() + "/?store=" + encodeURIComponent(f.v.id) + "&product=" + encodeURIComponent(f.p.id);
  if (navigator.clipboard) navigator.clipboard.writeText(link).catch(() => {});
  Sound.chime(); Analytics.trackAction("share_product"); toast("Product link copied");
  if (navigator.share) navigator.share({ title: f.p.name + " (" + naira(f.p.price) + ") · " + f.v.name, text: "Check out " + f.p.name + " from " + f.v.name + " on De-Ade:", url: link }).catch(() => {});
}

export function shareStore(vid) {
  const v = state.vendors.find(x => x.id === vid); if (!v) return;
  const link = baseUrl() + "/?store=" + encodeURIComponent(v.id);
  if (navigator.clipboard) navigator.clipboard.writeText(link).catch(() => {});
  Sound.chime(); Analytics.trackAction("share_store"); toast("Store link copied");
  if (navigator.share) navigator.share({ title: v.name + " on De-Ade", text: "Check out " + v.name + " on De-Ade (UniAbuja Campus Market):", url: link }).catch(() => {});
}

export function directOrder(vid, pid, withVariant) {
  const f = findProduct(vid, pid); if (!f.p) return;
  if (f.v.isExample === true || f.p.isExample === true) { toast("Example listing · sample only, not available to order"); return; }
  if (!requireAuth(() => directOrder(vid, pid, withVariant), "buy or order products")) return;
  if (f.p.outOfStock) { Sound.err(); toast("Currently out of stock"); return; }
  const chosenVar = withVariant ? state.selectedProductVariant : ((f.p.variants && f.p.variants[0]) || "");
  const effectivePrice = getEffectiveProductPrice(f.p, chosenVar, withVariant ? state.prodCarouselIndex : 0);
  const nm = withVariant && state.selectedProductVariant ? f.p.name + " (" + stripInlineVariantPrice(state.selectedProductVariant) + ")" : f.p.name;
  const buyer = state.currentUser ? ` (Buyer: ${state.currentUser.name})` : "";
  const targetPhone = f.v && f.v.phone ? f.v.phone : DEFAULT_ORDER_WA;
  Analytics.trackAction("order_wa");
  openUrl(waLink(targetPhone, `Hi ${f.v.name}, I saw "${nm}" (${naira(effectivePrice)}) on De-Ade (Digital Adelabu) and I want to order it.${buyer}`));
}

export function addToCart(vid, pid) {
  const f = findProduct(vid, pid); if (!f.p) return;
  if (f.v.isExample === true || f.p.isExample === true) { toast("Example listing · sample only, not available to order"); return; }
  if (!requireAuth(() => addToCart(vid, pid), "add products to your cart")) return;
  if (f.p.outOfStock) { Sound.err(); toast("This product is out of stock"); return; }
  const chosenVar = state.selectedProductVariant || ((f.p.variants && f.p.variants[0]) || "");
  const effectivePrice = getEffectiveProductPrice(f.p, chosenVar, state.prodCarouselIndex);
  state.cartItems.push({ id: "c_" + Date.now() + "_" + Math.floor(Math.random() * 999), vendorId: f.v.id, vendorName: f.v.name, phone: f.v.phone || DEFAULT_ORDER_WA, prodId: f.p.id,
    name: f.p.name + (chosenVar ? " (" + stripInlineVariantPrice(chosenVar) + ")" : ""), price: Number(effectivePrice), img: f.p.img || f.v.photoUrl });
  Analytics.trackAction("add_cart");
  persist(); Sound.chime(); updateChrome(); toast(f.p.name + " (" + naira(effectivePrice) + ") added to cart");
}

export function openStoreProfile(vid, preserveScroll) {
  Sound.tone(560, .05);
  normalizeVendorsList(state.vendors);
  const v = state.vendors.find(x => x.id === vid) || state.vendors[0]; if (!v) return;
  const vEx = v.isExample === true;
  if (!preserveScroll) Analytics.trackStore(v);
  if (!preserveScroll) { state.editingStoreReview = false; state.tempStoreStars = 0; }
  window._storeCtx = { v };
  const isFollowing = !!state.followedVendors[v.id], fCount = Number(v.followers) + (isFollowing ? 1 : 0), mine = canManageStore(v);
  const allStoreRevs = v.reviews || [];
  const storeRevs = allStoreRevs.filter(isReviewVisible);
  const myStoreRev = allStoreRevs.find(isReviewOwnedByMe);
  const showStoreReviewForm = !myStoreRev || state.editingStoreReview;
  const curStoreRevVal = myStoreRev && state.editingStoreReview ? myStoreRev.text : "";
  const visibleCatalog = (v.catalog || []).filter(item => isProductVisible(v, item));
  const grid = visibleCatalog.map(item => {
    const liked = !!state.savedProducts[item.id], cnt = likeCountFor(item.id), out = !!item.outOfStock, disc = Number(item.discountPct) > 0;
    const itemEx = vEx || item.isExample === true;
    return `<article class="temu-card ${out ? "out-of-stock-card" : ""}" style="${item.hiddenByAdmin && isAdmin() ? "border:1.5px dashed var(--danger)" : ""}">
      <div class="square-pic-wrap" data-act="product" data-v="${v.id}" data-p="${item.id}">
        <img src="${esc(item.img || v.photoUrl)}" class="square-pic-img" loading="lazy" alt="${esc(item.name)}">
        ${itemEx ? `<span class="example-pill" style="position:absolute;top:5px;left:5px;z-index:4">Example</span>` : (item.hiddenByAdmin && isAdmin() ? `<span class="discount-ribbon" style="background:#111827;color:#FCA5A5"><i class=\'ph-fill ph-eye-slash\'></i> HIDDEN</span>` : (disc ? `<span class="discount-ribbon">-${item.discountPct}% OFF</span>` : ""))}
        ${out ? '<div class="stock-overlay-pill"><span>OUT OF STOCK</span></div>' : ""}
        <div class="card-quick-tools">
          ${itemEx ? "" : `<button class="like-pill-btn ${liked ? "liked" : ""}" data-like="${item.id}" data-act="like" data-pid="${item.id}" data-v="${v.id}"><i class="${liked ? "ph-fill" : "ph-bold"} ph-heart"></i><span data-like-count>${cnt}</span></button>`}
          <button class="quick-circle-btn" data-act="share-product" data-v="${v.id}" data-p="${item.id}" title="Copy product link"><i class="ph-bold ph-link"></i></button></div>
        <span class="square-bottom-price"><span>${naira(item.price)}</span>${item.oldPrice ? `<span class="old-price-strike">${naira(item.oldPrice)}</span>` : ""}</span></div>
      <div class="temu-body" data-act="product" data-v="${v.id}" data-p="${item.id}">
        <div class="temu-prod-title">${esc(item.name)}</div>
        <div class="temu-actions">
          ${itemEx ? `<span class="btn-card-order disabled-stock" style="cursor:default"><i class="ph-bold ph-info"></i><span>Example Listing</span></span>` : `<button class="btn-card-order ${out ? "disabled-stock" : ""}" data-act="${out ? "sold-out" : "order"}" data-v="${v.id}" data-p="${item.id}"><i class="ph-bold ph-whatsapp-logo"></i><span>${out ? "Out" : "Order"}</span></button>`}
          <button class="btn-card-store" data-act="product" data-v="${v.id}" data-p="${item.id}"><i class="ph-bold ph-images"></i><span>Details</span></button></div></div></article>`;
  }).join("");
  const adminStoreBar = isAdmin() ? `<div style="background:rgba(245,158,11,.15);border-bottom:1.5px solid var(--amber);padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
    <span style="font-size:11px;font-weight:800;color:var(--amber)"><i class=\'ph-fill ph-crown\'></i> ADMIN STORE CONTROLS ${v.hiddenByAdmin ? "· <i class=\'ph-fill ph-eye-slash\'></i> SHADOW-HIDDEN" : "· <i class=\'ph-bold ph-eye\'></i> PUBLIC"}</span>
    <div style="display:flex;gap:5px;flex-wrap:wrap">
      <button type="button" class="btn-amber" style="height:27px;padding:0 9px;font-size:10.5px" data-act="admin-edit-store-modal" data-v="${v.id}"><i class="ph-bold ph-pencil-simple"></i><span>Edit Store</span></button>
      <button type="button" class="btn-emerald-outline" style="height:27px;padding:0 9px;font-size:10.5px" data-act="admin-verify-store" data-v="${v.id}">${v.verified ? "Unverify" : "✓ Verify"}</button>
      <button type="button" class="btn-emerald-outline" style="height:27px;padding:0 9px;font-size:10.5px" data-act="admin-hide-store" data-v="${v.id}">${v.hiddenByAdmin ? "<i class=\'ph-bold ph-eye\'></i> Unhide Store" : "<i class=\'ph-fill ph-eye-slash\'></i> Shadow-Hide"}</button>
      <button type="button" class="btn-danger-outline" style="height:27px;padding:0 9px;font-size:10.5px" data-act="confirm-delete-store" data-v="${v.id}"><i class="ph-bold ph-trash"></i><span>Delete</span></button>
    </div>
  </div>` : "";
  openModal(`<div class="store-profile-card">
    ${adminStoreBar}
    <div class="store-cover-banner" style="background-image:url('${esc(v.coverUrl || DEFAULT_COVER)}')">
      <div class="store-cover-topbar">
        <button class="store-float-btn" data-act="close-modal"><i class="ph-bold ph-arrow-left"></i><span>Back</span></button>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button class="store-float-btn" data-act="share-store" data-v="${v.id}"><i class="ph-bold ph-link"></i><span>Copy Store Link</span></button>
          ${mine ? `<button class="store-float-btn" data-act="edit-store-id" data-v="${v.id}"><i class="ph-bold ph-pencil-simple"></i><span>Edit Store</span></button><button class="store-float-btn amber" data-act="manage-store-id" data-v="${v.id}"><i class="ph-bold ph-gear-six"></i><span>Studio</span></button>` : ""}</div></div></div>
    <div class="store-hero-center">
      <img src="${esc(v.avatarUrl || DEFAULT_AVATAR)}" class="store-big-avatar" alt="${esc(v.name)}" onerror="this.src='icon.jpg'">
      ${vEx ? '<span class="example-pill" style="margin-bottom:5px">Example</span>' : ""}
      <div class="store-center-name"><span>${esc(v.name)}</span>${v.verified && !vEx ? '<i class="ph-fill ph-seal-check" style="color:var(--em);font-size:18px"></i>' : ""}</div>
      <div class="store-center-meta">${vEx ? `${(v.catalog || []).length} Products · Example store preview` : `★ ${esc(v.rating)} · ${fCount} Alert Subscribers · ${(v.catalog || []).length} Products`}</div>
      <div class="store-address-pills">
        <span class="address-badge"><i class="ph-fill ph-map-pin" style="color:var(--amber)"></i> ${esc(v.location)}</span>
        ${v.address2 ? `<span class="address-badge"><i class="ph-fill ph-map-pin" style="color:var(--em)"></i> ${esc(v.address2)}</span>` : ""}</div>
      <p class="store-center-desc">${esc(v.desc)}</p>
      ${vEx ? `<div class="example-note" style="margin-bottom:10px;width:100%;max-width:460px"><i class="ph-bold ph-info"></i><span>Sample store to show how campus stores look on De-Ade</span></div>` : `<button class="follow-alert-btn ${isFollowing ? "following" : ""}" data-act="follow-store" data-v="${v.id}">
        <i class="ph-bold ${isFollowing ? "ph-bell-ringing" : "ph-bell"}"></i>
        <span>${isFollowing ? "Subscribed to Store Alerts (" + fCount + ")" : "Follow for New Product & Discount Alerts (" + fCount + ")"}</span></button>
      <div class="follow-alert-sub">Be the first student notified whenever ${esc(v.name)} drops new stock or discounts.</div>`}
      <div class="store-action-bar">
        <button class="btn-emerald-outline" data-act="share-store" data-v="${v.id}"><i class="ph-bold ph-share-network"></i><span>Copy / Share Store Link</span></button>
        <button class="btn-emerald-outline" data-act="map-focus" data-v="${v.id}"><i class="ph-duotone ph-map-pin"></i><span>Find on Campus Map</span></button>
        ${hasLiveLocation(v) ? `<button class="btn-amber" data-act="open-live-location" data-v="${v.id}"><i class="ph-fill ph-broadcast"></i><span>Live Location</span></button>` : ""}
        ${vEx ? "" : `<button class="btn-emerald-outline" data-act="keke"><i class="ph-duotone ph-moped"></i><span>Send Keke</span><span class="soon-tag">SOON</span></button>`}
        ${mine ? `<button class="btn-danger-outline" data-act="confirm-delete-store" data-v="${v.id}"><i class="ph-bold ph-trash"></i><span>Delete Store</span></button>` : ""}</div>
    </div></div>
    <div style="padding:0 8px 14px">
      <h4 style="font-size:13px;font-weight:800;margin-bottom:6px">Products inside ${esc(v.name)} (${(v.catalog || []).length})</h4>
      <div class="temu-grid" style="margin-bottom:12px">${grid || '<p style="font-size:12px;color:var(--text-muted);padding:10px">This store has no products yet.</p>'}</div>
      <div style="display:${vEx ? "none" : "block"}">
      <h4 style="font-size:13px;font-weight:800;margin-bottom:6px">Store Reviews (${storeRevs.length})</h4>
      <div style="margin-bottom:8px">${storeRevs.map(r => {
        const isMine = isReviewOwnedByMe(r);
        const origIdx = allStoreRevs.indexOf(r);
        return `<div class="review-card" style="${r.hiddenByAdmin && isAdmin() ? "border:1px dashed var(--danger)" : ""}">
          <div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;color:var(--amber);margin-bottom:3px;gap:6px;flex-wrap:wrap">
            <span>${esc(cleanReviewerName(r.user))}${r.edited ? ' <span style="font-size:10px;color:var(--em);font-weight:800">(Edited)</span>' : ""}${r.hiddenByAdmin && isAdmin() ? ' <span style="font-size:9.5px;color:var(--danger)">( Shadow-Hidden)</span>' : ""}</span>
            <span style="display:inline-flex;align-items:center;gap:5px">
              <span>${"★".repeat(r.stars || 5)}</span>
              ${isMine ? `<button type="button" class="btn-emerald-outline" style="height:22px;padding:0 7px;font-size:9.5px" data-act="start-edit-store-review" data-v="${v.id}"><i class="ph-bold ph-pencil-simple"></i><span>Edit</span></button>
              <button type="button" class="btn-danger-outline" style="height:22px;padding:0 6px;font-size:9px" data-act="delete-store-review" data-v="${v.id}" data-i="${origIdx}" title="Delete my review">✕</button>` : ""}
              ${isAdmin() ? `<button type="button" class="btn-emerald-outline" style="height:22px;padding:0 6px;font-size:9px" data-act="admin-hide-store-rev" data-v="${v.id}" data-i="${origIdx}">${r.hiddenByAdmin ? "Unhide" : "Hide"}</button>
              <button type="button" class="btn-danger-outline" style="height:22px;padding:0 6px;font-size:9px" data-act="admin-del-store-rev" data-v="${v.id}" data-i="${origIdx}">✕</button>` : ""}
            </span>
          </div>
          <div style="color:var(--text-sub);word-break:break-word">${esc(r.text)}</div>
        </div>`;
      }).join("") || '<p style="font-size:11.5px;color:var(--text-muted)">No store reviews yet.</p>'}</div>
      ${showStoreReviewForm ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:6px"><span style="font-size:11.5px;font-weight:800;color:var(--text-sub)">${myStoreRev ? "Edit Your Rating *" : "Pick Star Rating *"}:</span>${starPicker("store", state.tempStoreStars)}</div>
          <span style="font-size:10px;color:var(--text-muted);font-weight:700"><span id="storeRevCharCount">${curStoreRevVal.length}</span> / ${MAX_REVIEW_CHARS} chars</span>
          ${myStoreRev ? `<button type="button" class="btn-emerald-outline" style="height:24px;padding:0 8px;font-size:10px" data-act="cancel-edit-store-review" data-v="${v.id}">Cancel Edit</button>` : ""}
        </div>
        <div style="display:flex;gap:6px">
          <input id="storeReviewInput" maxlength="${MAX_REVIEW_CHARS}" class="form-control" placeholder="${myStoreRev ? "Update your store review (max 1024 chars)…" : "Pick stars above & write a review for this store (max 1024 chars)…"}" value="${esc(curStoreRevVal)}">
          <button type="button" class="btn-amber" data-act="post-store-review" data-v="${v.id}">${myStoreRev ? "Save Edit" : "Post"}</button>
        </div>
      ` : `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:9px;background:var(--bg-elevated);border:1px solid var(--line-border);font-size:11.5px">
          <span style="color:var(--em);font-weight:700"><i class="ph-fill ph-check-circle"></i> You have reviewed this store.</span>
          <button type="button" class="btn-emerald-outline" style="height:27px;padding:0 10px;font-size:10.5px" data-act="start-edit-store-review" data-v="${v.id}"><i class="ph-bold ph-pencil-simple"></i><span>Edit My Review</span></button>
        </div>
      `}
      </div>
      ${vEx ? '<div class="example-note" style="margin-top:4px">Reviews and ratings are disabled on Example stores.</div>' : ""}
    </div>`, true, preserveScroll);
}

let lastFollowTapAt = 0;

export function followStore(vid) {
  if (Date.now() - lastFollowTapAt < 550) return;
  lastFollowTapAt = Date.now();
  const v = state.vendors.find(x => x.id === vid);
  if (v && v.isExample === true) { toast("Example stores are read-only previews"); return; }
  if (!requireAuth(() => followStore(vid), "follow stores for alerts")) return;
  state.followedVendors[vid] = !state.followedVendors[vid];
  if (state.followedVendors[vid]) {
    Analytics.trackAction("follow_store");
    try {
      if (v && v.ownerId && (!state.currentUser || String(v.ownerId) !== String(state.currentUser.id))) {
        addNotification(v.name, ((state.currentUser && state.currentUser.name) || "A student") + " started following your store", null, v.ownerId);
      }
    } catch (e) {}
  }
  persist(); Sound.chime();
  toast(state.followedVendors[vid] ? " Alert subscription active for " + (v ? v.name : "store") : "Unsubscribed from store alerts");
  openStoreProfile(vid, true);
}

export function openCart() {
  Sound.tone(550, .05);
  let total = 0;
  const rows = state.cartItems.length ? state.cartItems.map((it, i) => {
    total += Number(it.price);
    return `<div class="store-product-row">
      <div style="display:flex;align-items:center;gap:8px;min-width:0">
        <img src="${esc(it.img)}" class="catalog-thumb" loading="lazy" alt="">
        <div style="min-width:0"><div style="font-weight:800;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(it.name)}</div>
        <div style="font-size:11px;color:var(--text-muted)">${esc(it.vendorName)} · ${naira(it.price)}</div></div></div>
      <button class="close-btn" data-act="remove-cart" data-idx="${i}">✕</button></div>`;
  }).join("") : '<p style="font-size:12px;color:var(--text-muted);margin-bottom:10px">Your cart is empty. Tap the cart icon on any product to add items.</p>';
  openModal(`${modalHead("Your Shopping Cart (" + state.cartItems.length + ")", "ph-shopping-cart")}${rows}
    <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:9px;background:rgba(245,158,11,.14);border:1px solid var(--amber);margin:10px 0">
      <span style="font-weight:700;font-size:12.5px">Total Cart Value:</span><strong style="font-size:16px;color:var(--amber)">${naira(total)}</strong></div>
    <button class="btn-amber wide-btn" data-act="checkout"><i class="ph-bold ph-whatsapp-logo"></i><span>Checkout Cart on WhatsApp</span></button>`, false);
}

export function checkout() {
  if (!requireAuth(checkout, "checkout your cart")) return;
  if (!state.cartItems.length) { toast("Add a product to your cart first"); return; }
  let total = 0;
  const lines = state.cartItems.map(i => { total += Number(i.price); return "• " + i.name + " from " + i.vendorName + " (" + naira(i.price) + ")"; }).join("\n");
  const who = state.currentUser ? `\n\nBuyer: ${state.currentUser.name}` : "";
  const targetPhone = (state.cartItems[0] && state.cartItems[0].phone) ? state.cartItems[0].phone : DEFAULT_ORDER_WA;
  openUrl(waLink(targetPhone, "Hi, I am checking out my De-Ade Cart:\n" + lines + "\n\nTotal: " + naira(total) + who));
}

export function clickAd(id) {
  pauseAds();
  const ad = state.sponsoredAds.find(x => x.id === id); if (!ad) return;
  Analytics.trackAction("ad_click");
  Sound.tone(540, .05);
  if (ad.type === "event" && ad.eventId) {
    if (!state.events.some(ev => ev && ev.id === ad.eventId)) { toast("Example ad preview · this event is not included at launch"); return; }
    switchTab("events"); setTimeout(() => openEventDetail(ad.eventId), 90); return;
  }
  if (ad.vendorId && ad.prodId) { openProduct(ad.vendorId, ad.prodId); return; }
  if (ad.vendorId) openStoreProfile(ad.vendorId);
}

export function postProdReview(vid, pid) {
  const guard = findProduct(vid, pid);
  if (guard.v && (guard.v.isExample === true || (guard.p && guard.p.isExample === true))) { toast("Example listings are read-only previews"); return; }
  const inp = $("prodCommentInput");
  const rawTxt = ((inp && inp.value) || "").trim() || state.savedDraftComment;
  if (!state.currentUser) {
    state.savedDraftComment = cleanInput(rawTxt, MAX_REVIEW_CHARS);
    requireAuth(() => { openProduct(vid, pid); setTimeout(() => postProdReview(vid, pid), 220); }, "comment or rate this product");
    return;
  }
  const f = findProduct(vid, pid); if (!f.p) return;
  if (!Array.isArray(f.p.prodReviews)) f.p.prodReviews = [];
  const existingRev = f.p.prodReviews.find(isReviewOwnedByMe);
  if (existingRev && !state.editingProdReview) {
    Sound.err();
    toast("You already reviewed this product · tap 'Edit' on your review to update it!");
    return;
  }
  if (!state.tempProdStars || state.tempProdStars < 1) {
    Sound.err();
    toast("⭐ Please tap a star rating (1 to 5 stars) before posting your review!");
    return;
  }
  const txt = requireSafeText(rawTxt, "Your Review Comment", 2, MAX_REVIEW_CHARS);
  if (!txt) { if (inp) inp.focus(); return; }
  const stars = state.tempProdStars;
  if (existingRev) {
    existingRev.stars = stars;
    existingRev.text = txt;
    existingRev.user = cleanReviewerName(state.currentUser.name);
    existingRev.userId = state.currentUser.id;
    existingRev.userEmail = (state.currentUser.email || "").toLowerCase();
    existingRev.edited = true;
    existingRev.editedAt = new Date().toISOString();
    toast("✓ Your product review has been updated (Edited)!");
  } else {
    f.p.prodReviews.unshift({
      user: cleanReviewerName(state.currentUser.name),
      userId: state.currentUser.id,
      userEmail: (state.currentUser.email || "").toLowerCase(),
      stars,
      text: txt,
      edited: false
    });
    toast("✓ Your product comment & rating is live!");
  }
  state.tempProdStars = 0; state.editingProdReview = false; state.savedDraftComment = ""; Analytics.trackAction("review_post"); persist(); Sound.chime();
  renderProductModal(f.v, f.p, buildProdSlides(f.v, f.p), f.p.variants || ["Standard Option"], true);
}

export function postStoreReview(vid) {
  const guardV = state.vendors.find(x => x.id === vid);
  if (guardV && guardV.isExample === true) { toast("Example stores are read-only previews"); return; }
  const inp = $("storeReviewInput");
  const rawTxt = ((inp && inp.value) || "").trim() || state.savedDraftComment;
  if (!state.currentUser) {
    state.savedDraftComment = cleanInput(rawTxt, MAX_REVIEW_CHARS);
    requireAuth(() => { openStoreProfile(vid); setTimeout(() => postStoreReview(vid), 220); }, "review or rate this store");
    return;
  }
  const v = state.vendors.find(x => x.id === vid); if (!v) return;
  if (!Array.isArray(v.reviews)) v.reviews = [];
  const existingRev = v.reviews.find(isReviewOwnedByMe);
  if (existingRev && !state.editingStoreReview) {
    Sound.err();
    toast("You already reviewed this store · tap 'Edit' on your review to update it!");
    return;
  }
  if (!state.tempStoreStars || state.tempStoreStars < 1) {
    Sound.err();
    toast("⭐ Please tap a star rating (1 to 5 stars) before posting your review!");
    return;
  }
  const txt = requireSafeText(rawTxt, "Your Store Review", 2, MAX_REVIEW_CHARS);
  if (!txt) { if (inp) inp.focus(); return; }
  const stars = state.tempStoreStars;
  if (existingRev) {
    existingRev.stars = stars;
    existingRev.text = txt;
    existingRev.user = cleanReviewerName(state.currentUser.name);
    existingRev.userId = state.currentUser.id;
    existingRev.userEmail = (state.currentUser.email || "").toLowerCase();
    existingRev.edited = true;
    existingRev.editedAt = new Date().toISOString();
    toast("✓ Your store review has been updated (Edited)!");
  } else {
    v.reviews.unshift({
      user: cleanReviewerName(state.currentUser.name),
      userId: state.currentUser.id,
      userEmail: (state.currentUser.email || "").toLowerCase(),
      stars,
      text: txt,
      edited: false
    });
    toast("✓ Your store review & rating is live!");
  }
  state.tempStoreStars = 0; state.editingStoreReview = false; state.savedDraftComment = ""; Analytics.trackAction("review_post"); persist(); Sound.chime();
  openStoreProfile(vid, true);
}

export function setAdsUserPaused(v) {
  adsUserPaused = v;
}
