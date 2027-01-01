import { DEFAULT_AVATAR, DEFAULT_COVER, EXTRA_PRODUCT_FEE, EXTRA_SLOT_FEE, FREE_IMAGE_SLOTS, FREE_PRODUCT_LIMIT, PRODUCT_PACK_SIZE, STORE_BASE_CATEGORIES, STORE_CATEGORIES_LIST, VIDEO_PASS_FEE } from "../config.js";
import { $, Sound, addNotification, cleanInput, cleanMultiline, esc, naira, requireSafeText, sSet, toast, waPhone, zoneOptions } from "../utils.js";
import { likeCountFor, persist, state } from "../state.js";
import { deleteSupabaseStorageObjects } from "../cloud.js";
import { canManageStore, isAdmin, isTutorOnly, openAuthModal, requireAuth } from "../auth.js";
import { Analytics } from "../analytics.js";
import { closeModal, modalHead, openModal, renderStage } from "../ui.js";
import { buildProductVariantsAndPrices, formatVariantInputForEdit } from "./market.js";
import { openPay } from "./payments.js";

function userOwnedStores() {
  if (!state.currentUser) return [];
  const uid = state.currentUser.id;
  const uem = (state.currentUser.email || "").toLowerCase();
  return state.vendors.filter(v => v && (v.ownerId === uid || (v.ownerEmail && uem && v.ownerEmail.toLowerCase() === uem) || state.ownedStoreIds.indexOf(v.id) >= 0) && !/^v[1-6]$/.test(v.id));
}

export function myStore() {
  if (state.forceCreateNewStore) return null;
  if (state.myVendorId) { const f = state.vendors.find(v => v.id === state.myVendorId); if (f) return f; }
  const mine = userOwnedStores();
  if (mine.length) { state.myVendorId = mine[0].id; return mine[0]; }
  return null;
}

export function maxAllowedImageSlots() {
  return FREE_IMAGE_SLOTS + Number(state.extraImageSlots || 0);
}

export function hasActiveVideoPass() {
  return isAdmin() || (Number(state.videoUploadPassUntil || 0) > Date.now());
}

function clearTempProductDraftMedia() {
  state.tempUploadedProductPics = [];
  state.tempUploadedProductVideo = "";
  state.tempUploadedMediaItems = [];
  state.tempNewStoreAvatar = null;
  state.tempNewStoreCover = null;
}

export function goVendorStudio(forceNew) {
  clearTempProductDraftMedia();
  if (!requireAuth(() => goVendorStudio(forceNew), "create your campus store", "vendor")) return;
  if (isTutorOnly()) { Sound.err(); toast("Tutor accounts are restricted to the Study Hub."); return; }
  Sound.chime();
  closeModal();
  if (state.activeTab === "auth") state.activeTab = "market";
  state.forceCreateNewStore = !!forceNew;
  state.roleMode = "vendor";
  Analytics.trackTab("vendor_studio");
  renderStage();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function manageStoreById(vid) {
  if (!requireAuth(() => manageStoreById(vid), "manage a store", "vendor")) return;
  const v = state.vendors.find(x => x.id === vid); if (!v) return;
  if (!canManageStore(v)) { Sound.err(); toast("You do not own this store"); return; }
  clearTempProductDraftMedia();
  state.myVendorId = vid;
  if (state.ownedStoreIds.indexOf(vid) < 0) state.ownedStoreIds.push(vid);
  state.forceCreateNewStore = false; state.roleMode = "vendor"; persist(); renderStage();
}

export function renderVendorStudio() {
  const s = myStore();
  if (!s) return renderCreateStore();
  const maxSlots = maxAllowedImageSlots();
  const vidActive = hasActiveVideoPass();
  const cards = (s.catalog || []).map((p, idx) => {
    const out = !!p.outOfStock, disc = Number(p.discountPct) > 0, vid = !!(p.videoUrl || p.hasVideo);
    return `<article class="temu-card reveal ${out ? "out-of-stock-card" : ""}">
      <div class="square-pic-wrap" data-act="product" data-v="${s.id}" data-p="${p.id}">
        <img src="${esc(p.img || s.photoUrl)}" class="square-pic-img" loading="lazy" alt="${esc(p.name)}">
        ${disc ? `<span class="discount-ribbon">-${p.discountPct}% OFF</span>` : (vid ? '<span class="video-badge-pill"><i class="ph-fill ph-play-circle"></i> Video</span>' : "")}
        ${out ? '<div class="stock-overlay-pill"><span>OUT OF STOCK</span></div>' : ""}
        <span class="square-bottom-price"><span>${naira(p.price)}</span>${p.oldPrice ? `<span class="old-price-strike">${naira(p.oldPrice)}</span>` : ""}</span></div>
      <div class="temu-body">
        <div class="temu-prod-title" title="${esc(p.name)}">${esc(p.name)}</div>
        <div class="temu-vendor-row"><span>${(p.gallery || []).length || 1} photos ${vid ? "+ 1 video" : ""} · ${(p.variants || []).length} options · <span data-like-count-only="${p.id}">${likeCountFor(p.id)}</span> likes</span></div>
        <div class="inv-control-grid">
          <button class="inv-btn active-amber" data-act="admin-edit-prod" data-v="${s.id}" data-p="${p.id}"><i class="ph-bold ph-pencil-simple"></i><span>Edit Product</span></button>
          <button class="inv-btn" data-act="arrange-existing-prod" data-v="${s.id}" data-i="${idx}"><i class="ph-bold ph-images"></i><span>Photos &amp; Prices</span></button>
          <button class="inv-btn ${out ? "active-amber" : ""}" data-act="toggle-stock" data-v="${s.id}" data-i="${idx}"><i class="ph-bold ${out ? "ph-arrow-counter-clockwise" : "ph-prohibit"}"></i><span>${out ? "Restock" : "Out of Stock"}</span></button>
          <button class="inv-btn ${disc ? "active-amber" : ""}" data-act="discount" data-v="${s.id}" data-i="${idx}"><i class="ph-bold ph-tag"></i><span>${disc ? p.discountPct + "% Off" : "Discount"}</span></button>
          <button class="inv-btn" style="grid-column:span 2" data-act="product" data-v="${s.id}" data-p="${p.id}"><i class="ph-bold ph-eye"></i><span>View Product Page</span></button>
          <button class="inv-btn danger" data-act="withdraw" data-v="${s.id}" data-i="${idx}"><i class="ph-bold ph-trash"></i><span>Withdraw Product</span></button></div></div></article>`;
  }).join("");
  return `<div class="store-profile-card">
    <div class="store-cover-banner" style="background-image:url('${esc(s.coverUrl || DEFAULT_COVER)}')">
      <div class="store-cover-topbar">
        <button class="store-float-btn" data-act="exit-studio"><i class="ph-bold ph-arrow-left"></i><span>Market</span></button>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button class="store-float-btn" data-act="pick-template" data-target="studio-cover"><i class="ph-bold ph-images"></i><span>Template Cover</span></button>
          <button class="store-float-btn amber" data-act="new-store"><i class="ph-bold ph-plus-circle"></i><span>Create Store</span></button>
          <button class="store-float-btn" data-act="drawer-open"><i class="ph-bold ph-list"></i><span>Menu</span></button></div></div>
      <label class="store-cover-overlay-btn"><i class="ph-bold ph-image"></i><span>Change Cover Photo</span><input type="file" accept="image/*" style="display:none" id="studioCoverFile"></label></div>
    <div class="store-hero-center">
      <img src="${esc(s.avatarUrl || DEFAULT_AVATAR)}" class="store-big-avatar" alt="${esc(s.name)}" onerror="this.src='icon.jpg'">
      <div class="store-center-name"><span>${esc(s.name)}</span>${s.verified ? '<i class="ph-fill ph-seal-check" style="color:var(--em);font-size:18px"></i>' : ""}</div>
      <div class="store-center-meta">★ ${esc(s.rating)} · ${Number(s.followers) + (state.followedVendors[s.id] ? 1 : 0)} Alert Subscribers · ${(s.catalog || []).length} Products</div>
      <div class="store-address-pills">
        <span class="address-badge"><i class="ph-fill ph-map-pin" style="color:var(--amber)"></i> ${esc(s.location)}</span>
        ${s.address2 ? `<span class="address-badge"><i class="ph-fill ph-map-pin" style="color:var(--em)"></i> ${esc(s.address2)}</span>` : ""}</div>
      <p class="store-center-desc">${esc(s.desc)}</p>
      <div class="store-action-bar">
        <button class="btn-amber" data-act="share-store" data-v="${s.id}"><i class="ph-bold ph-share-network"></i><span>Copy Store Link</span></button>
        <label class="btn-emerald-outline" style="cursor:pointer"><i class="ph-bold ph-camera"></i><span>Crop Profile Pic</span><input type="file" accept="image/*" style="display:none" id="studioAvatarFile"></label>
        <button class="btn-emerald-outline" data-act="pick-template" data-target="studio-avatar"><i class="ph-bold ph-images"></i><span>Template Avatar</span></button>
        <button class="btn-amber" data-act="edit-store"><i class="ph-bold ph-pencil-simple"></i><span>Edit Store (Name, Photo, Bio &amp; Address)</span></button>
        <button class="btn-emerald-outline" data-act="vendor-alert"><i class="ph-bold ph-bell-ringing"></i><span>Send Alert</span></button>
        <button class="btn-emerald-outline" data-act="run-ad"><i class="ph-bold ph-megaphone"></i><span>Run Ad (₦1k)</span></button>
        <button class="btn-emerald-outline" data-act="map-focus" data-v="${s.id}"><i class="ph-bold ph-map-pin"></i><span>Pin / View on Map</span></button>
        <button class="btn-amber" data-act="share-live-location" data-v="${s.id}"><i class="ph-fill ph-broadcast"></i><span>${s.liveLocationSharing ? "Sharing Live Location" : "Share Live Location"}</span></button>
        ${s.liveLocationSharing ? `<button class="btn-danger-outline" data-act="stop-live-location" data-v="${s.id}"><i class="ph-bold ph-stop-circle"></i><span>Stop Sharing</span></button>` : ""}
        <button class="btn-danger-outline" data-act="confirm-delete-store" data-v="${s.id}"><i class="ph-bold ph-trash"></i><span>Delete Store</span></button></div></div></div>
  <div style="padding:10px;margin-bottom:10px;background:var(--bg-surface);border:var(--card-border);border-radius:11px">
    <h3 style="margin-bottom:7px;font-size:14px"><i class=&quot;ph-duotone ph-plus-circle&quot;></i> Add a 1:1 Product (${userProductCount()}/${FREE_PRODUCT_LIMIT} free · ₦${EXTRA_PRODUCT_FEE} per extra ${PRODUCT_PACK_SIZE}) to ${esc(s.name)}</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin-bottom:6px">
      <div><label style="font-size:11px;color:var(--text-sub);font-weight:700;display:block;margin-bottom:2px">Product Name</label><input id="spName" class="form-control" placeholder="Nike Air Force 1 / Party Jollof"></div>
      <div><label style="font-size:11px;color:var(--text-sub);font-weight:700;display:block;margin-bottom:2px">Price (₦)</label><input id="spPrice" type="number" class="form-control" placeholder="18000"></div>
      <div><label style="font-size:11px;color:var(--text-sub);font-weight:700;display:block;margin-bottom:2px">Colors / Options &amp; Prices (e.g. White: 22000, Black: 18000)</label><input id="spVariants" class="form-control" placeholder="White: 22000, Black: 18000, Size 42"></div></div>
    <div class="form-group"><label style="font-size:11px">Product Description</label><textarea id="spDesc" class="form-control" rows="2" placeholder="Quality, sizes, ingredients, delivery details…"></textarea></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:6px;margin-bottom:6px">
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;gap:4px">
          <label style="font-size:11px;color:var(--text-sub);font-weight:700">1:1 Product Photos (${state.tempUploadedMediaItems.filter(m => m.type !== "video").length}/${maxSlots} slots)</label>
          <div style="display:flex;gap:4px">
            <button type="button" class="btn-emerald-outline" style="height:22px;padding:0 7px;font-size:9.5px" data-act="pick-template" data-target="product-pic"><i class=&quot;ph-duotone ph-image&quot;></i> Template</button>
            <button type="button" class="btn-amber" style="height:22px;padding:0 7px;font-size:9.5px" data-act="pay" data-amount="${EXTRA_SLOT_FEE}" data-purpose="extra-img-slot">+1 Slot (₦200)</button>
          </div>
        </div>
        <input type="file" accept="image/*" multiple class="form-control" id="spPics">
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;gap:4px">
          <label style="font-size:11px;color:var(--em);font-weight:700">Product Video ${vidActive ? "(Pass Active ✓)" : "(₦500/mo Pass)"}</label>
          ${vidActive ? "" : `<button type="button" class="btn-amber" style="height:22px;padding:0 7px;font-size:9.5px" data-act="pay" data-amount="${VIDEO_PASS_FEE}" data-purpose="unlock-video-pass">Unlock Video (₦500/mo)</button>`}
        </div>
        <input type="file" accept="video/*" class="form-control" id="spVideo">
      </div>
    </div>
    <div id="spMediaArrangerSlot">${renderDraftMediaArranger()}</div>
    <div id="aiHelper" class="upload-ai-helper">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
        <strong style="color:var(--amber);font-size:11.5px"><i class="ph-fill ph-magic-wand"></i> AI Product Photo Enhancer</strong>
        <button class="btn-emerald-outline" style="height:25px;padding:0 9px;font-size:10.5px" data-act="open-gemini">Open Gemini</button></div>
      <p style="font-size:11px;color:var(--text-sub);margin:4px 0">Copy a prompt below and attach your raw product photo in Gemini before uploading:</p>
      ${state.aiPrompts.map(ap => `<div class="prompt-mini-box"><div style="font-weight:800;color:var(--amber);margin-bottom:2px">${esc(ap.niche)}</div><div>${esc(ap.prompt)}</div>
        <button class="btn-amber" style="height:27px;padding:0 10px;font-size:10.5px;margin-top:4px" data-act="copy-prompt" data-id="${ap.id}"><i class="ph-bold ph-copy"></i><span>Copy Prompt</span></button></div>`).join("")}</div>
    <button class="btn-amber wide-btn" style="margin-top:6px" data-act="publish-product"><i class="ph-bold ph-check-circle"></i><span>Publish Product &amp; Alert Followers</span></button></div>
  <h3 style="margin-bottom:6px;font-size:13.5px">Store Inventory (${(s.catalog || []).length} products)</h3>
  <div class="temu-grid">${cards || '<p style="color:var(--text-muted);padding:12px">No products yet · add your first 1:1 product above.</p>'}</div>`;
}

function renderDraftMediaArranger() {
  const items = state.tempUploadedMediaItems || [];
  if (!items.length) return "";
  return `<div class="media-arranger-box">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:6px;flex-wrap:wrap">
      <strong style="font-size:11.5px;color:var(--amber)"><i class="ph-bold ph-arrows-left-right"></i> Arrange Photos, Colors &amp; Custom Prices (${items.length})</strong>
      <span style="font-size:10.5px;color:var(--text-muted)">Set color name &amp; ₦ price per photo · #1 is cover</span>
    </div>
    <div class="media-arranger-grid">
      ${items.map((m, i) => `<div class="media-arranger-item ${i === 0 ? "first-cover" : ""}" style="width:128px;flex:0 0 128px">
        <span class="media-arranger-badge">${i === 0 ? "#1 Cover" : (m.type === "video" ? "<i class=&quot;ph-duotone ph-film-strip&quot;></i> #" + (i + 1) : "#" + (i + 1))}</span>
        <button type="button" class="media-arranger-del" data-act="draft-media-del" data-idx="${i}" title="Remove">✕</button>
        ${m.type === "video"
          ? `<video src="${esc(m.url)}" class="media-arranger-thumb" muted playsinline></video>`
          : `<img src="${esc(m.url)}" class="media-arranger-thumb" alt="Slide ${i + 1}">`}
        <input type="text" maxlength="80" class="media-arranger-cap" data-draft-cap="${i}" placeholder="Color / name (e.g. White)…" value="${esc(m.caption || "")}">
        ${m.type !== "video" ? `<input type="number" min="0" class="media-arranger-cap" data-draft-price="${i}" placeholder="₦ Price for this color" value="${m.price ? Number(m.price) : ""}">` : ""}
        <div class="media-arranger-controls">
          <button type="button" class="media-arranger-btn" data-act="draft-media-move" data-idx="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""} title="Move left">◀</button>
          <button type="button" class="media-arranger-btn" data-act="draft-media-move" data-idx="${i}" data-dir="1" ${i === items.length - 1 ? "disabled" : ""} title="Move right">▶</button>
        </div>
      </div>`).join("")}
    </div>
  </div>`;
}

export function refreshDraftMediaArranger() {
  const slot = $("spMediaArrangerSlot");
  if (slot) slot.innerHTML = renderDraftMediaArranger();
}

export function openArrangeExistingProduct(vid, prodIdx) {
  const v = state.vendors.find(x => x.id === vid);
  if (!v || !v.catalog[prodIdx]) return;
  const p = v.catalog[prodIdx];
  if (!Array.isArray(p.mediaItems) || !p.mediaItems.length) {
    const gal = (p.gallery && p.gallery.length) ? p.gallery : [p.img || v.photoUrl];
    p.mediaItems = gal.map(u => ({ type: "img", url: u, caption: "", price: 0 }));
    if (p.videoUrl) p.mediaItems.push({ type: "video", url: p.videoUrl, caption: "", price: 0 });
  }
  window._arrangeProdCtx = { vid, prodIdx };
  renderArrangeProductModal();
}

export function renderArrangeProductModal() {
  const ctx = window._arrangeProdCtx;
  if (!ctx) return;
  const v = state.vendors.find(x => x.id === ctx.vid);
  if (!v || !v.catalog[ctx.prodIdx]) return;
  const p = v.catalog[ctx.prodIdx];
  const items = p.mediaItems || [];
  openModal(`${modalHead("Photos, Colors & Prices · " + p.name, "ph-arrows-left-right")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Reorder photos with <b>◀ ▶</b>, add a color/caption (e.g. <b>White</b> or <b>Black</b>), and set a custom <b>₦ Price</b> for any photo if that color has a different price.</p>
    <div style="margin-bottom:10px">
      <label class="btn-emerald-outline wide-btn" style="cursor:pointer"><i class="ph-bold ph-plus-circle"></i><span>+ Upload Another Color / Product Photo</span><input type="file" accept="image/*" style="display:none" id="arrangeAddPicFile"></label>
    </div>
    <div class="media-arranger-grid" style="margin-bottom:12px">
      ${items.map((m, i) => `<div class="media-arranger-item ${i === 0 ? "first-cover" : ""}" style="width:132px;flex:0 0 132px">
        <span class="media-arranger-badge">${i === 0 ? "#1 Cover" : (m.type === "video" ? "<i class=&quot;ph-duotone ph-film-strip&quot;></i> #" + (i + 1) : "#" + (i + 1))}</span>
        ${items.length > 1 ? `<button type="button" class="media-arranger-del" data-act="prod-media-del" data-idx="${i}" title="Remove">✕</button>` : ""}
        ${m.type === "video"
          ? `<video src="${esc(m.url)}" class="media-arranger-thumb" style="height:82px" muted playsinline></video>`
          : `<img src="${esc(m.url)}" class="media-arranger-thumb" style="height:82px" alt="Slide ${i + 1}">`}
        <input type="text" maxlength="80" class="media-arranger-cap" data-prod-cap="${i}" placeholder="Color / caption (e.g. White)…" value="${esc(m.caption || "")}">
        ${m.type !== "video" ? `<input type="number" min="0" class="media-arranger-cap" data-prod-price="${i}" placeholder="₦ Price for this color" value="${m.price ? Number(m.price) : ""}">` : ""}
        <div class="media-arranger-controls">
          <button type="button" class="media-arranger-btn" data-act="prod-media-move" data-idx="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""}>◀</button>
          <button type="button" class="media-arranger-btn" data-act="prod-media-move" data-idx="${i}" data-dir="1" ${i === items.length - 1 ? "disabled" : ""}>▶</button>
        </div>
      </div>`).join("")}
    </div>
    <button type="button" class="btn-amber wide-btn" data-act="close-modal"><i class="ph-bold ph-check-circle"></i><span>Save Photos &amp; Color Prices</span></button>`, false, true);
}

export function syncProductMediaFields(p, fallbackImg) {
  const items = Array.isArray(p.mediaItems) ? p.mediaItems : [];
  const imgs = items.filter(m => m.type !== "video").map(m => m.url);
  const vid = items.find(m => m.type === "video");
  p.gallery = imgs.length ? imgs : [fallbackImg || DEFAULT_AVATAR];
  p.img = p.gallery[0];
  p.videoUrl = vid ? vid.url : "";
  p.hasVideo = !!vid;
  const built = buildProductVariantsAndPrices(formatVariantInputForEdit(p), items, p.price);
  p.variants = built.variants;
  p.variantPrices = built.variantPrices;
  p.updatedAt = Date.now();
}

function renderCreateStore() {
  const myExisting = userOwnedStores();
  const needPay = myExisting.length >= 1 && state.extraStoreCredits <= 0 && !isAdmin();
  const hasAddr2 = !!state.unlockedSecondAddress["new_draft"];
  const manageable = state.vendors.filter(canManageStore);
  const opts = manageable.map(v => `<option value="${v.id}">Manage Store: ${esc(v.name)}</option>`).join("");
  return `<div class="store-profile-card">
    <div class="store-cover-banner" id="nsCoverPreview" style="background-image:url('${esc(state.tempNewStoreCover || DEFAULT_COVER)}')">
      <div class="store-cover-topbar">
        <button class="store-float-btn" data-act="exit-studio"><i class="ph-bold ph-arrow-left"></i><span>Back</span></button>
        <div style="display:flex;gap:5px">
          <button type="button" class="store-float-btn" data-act="pick-template" data-target="store-cover"><i class="ph-bold ph-images"></i><span>Template Cover</span></button>
          <button class="store-float-btn amber" data-act="drawer-open"><i class="ph-bold ph-list"></i><span>Menu</span></button>
        </div>
      </div>
      <label class="store-cover-overlay-btn"><i class="ph-bold ph-image"></i><span>Upload Cover Photo</span><input type="file" accept="image/*" style="display:none" id="nsCoverFile"></label></div>
    <div style="padding:0 10px 14px">
      <div style="text-align:center;margin-bottom:10px">
        <img src="${esc(state.tempNewStoreAvatar || DEFAULT_AVATAR)}" id="nsAvatarPreview" class="store-big-avatar" alt="Store profile preview">
        <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">
          <label class="btn-amber" style="cursor:pointer;display:inline-flex"><i class="ph-bold ph-camera"></i><span>Crop 1:1 Profile Picture</span><input type="file" accept="image/*" style="display:none" id="nsAvatarFile"></label>
          <button type="button" class="btn-emerald-outline" data-act="pick-template" data-target="store-avatar"><i class="ph-bold ph-images"></i><span>Use Template Picture</span></button>
        </div>
      </div>
      <h2 style="font-size:18.5px;text-align:center;margin-bottom:4px">Create Your Campus Store</h2>
      <p style="font-size:11.5px;color:var(--text-muted);text-align:center;margin-bottom:10px">Your first store is 100% free · permanently linked to your account</p>
      ${!state.currentUser ? `<div style="background:rgba(239,68,68,.1);border:1.5px solid var(--danger);border-radius:10px;padding:10px;margin-bottom:10px">
        <strong style="font-size:12px;color:var(--danger);display:block;margin-bottom:4px"><i class="ph-fill ph-warning-octagon"></i> Sign In Required</strong>
        <p style="font-size:11.5px;color:var(--text-sub);margin-bottom:6px">Stores launch from your registered account so your shop, products, followers &amp; payouts all stay linked to you forever.</p>
        <button class="btn-amber wide-btn" style="height:34px" data-act="auth" data-tab="signin"><i class="ph-bold ph-sign-in"></i><span>Sign In / Create Account</span></button>
      </div>` : ""}
      ${needPay ? `<div style="background:rgba(245,158,11,.14);border:1.5px solid var(--amber);padding:10px;border-radius:9px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="font-size:11.5px"><strong style="color:var(--amber);display:block">Additional Store Slot (₦1,000)</strong><span>Your first store is free. Unlock an extra store slot.</span></div>
        <button class="btn-amber" data-act="pay" data-amount="1000" data-purpose="store">Pay ₦1,000</button></div>` : ""}
      <div class="form-group"><label>Store / Business Name *</label><input id="csName" class="form-control" placeholder="e.g. Henny Gadget & Tech Store"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group"><label>Category</label><select id="csCat" class="form-control">${STORE_CATEGORIES_LIST.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select></div>
        <div class="form-group" id="csCatOtherWrap" style="display:none"><label>Type Your Custom Category</label><input id="csCatOther" class="form-control" maxlength="40" placeholder="e.g. Billiards, Tailoring, Phone Accessories…"></div>
        <div class="form-group"><label>WhatsApp Number *</label><input id="csPhone" class="form-control" placeholder="09017639070" value="${esc(state.currentUser && state.currentUser.phone ? "0" + String(state.currentUser.phone).replace(/^234/, "") : "09017639070")}"></div>
        <div id="waOrderPreview" style="font-size:10.5px;color:var(--em);font-weight:800;margin-top:-4px;margin-bottom:10px;word-break:break-all"></div></div></div>
      <div class="form-group"><label>Main Location (Campus Zone) *</label><select id="csZone" class="form-control">${zoneOptions("")}</select></div>
      <div class="form-group">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;flex-wrap:wrap;gap:4px">
          <label style="margin-bottom:0">Primary Store Address (free) *</label>
          <div style="display:flex;gap:4px;flex-wrap:wrap">
            <button type="button" class="btn-emerald-outline" style="height:25px;padding:0 8px;font-size:10px" data-act="online-store">No Physical Stall (Online / Hostel)</button>
            <button type="button" class="btn-amber" style="height:25px;padding:0 8px;font-size:10px" data-act="gps-confirm"><i class=&quot;ph-fill ph-map-pin&quot;></i> Confirm via GPS</button></div></div>
        <input id="csLoc" class="form-control" placeholder="Adelabu Stall 8 OR Online / Hostel Delivery Only">
        <div id="gpsStatus" style="font-size:10.5px;color:var(--em);font-weight:700;margin-top:3px;display:none"></div></div>
      <div class="form-group">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;gap:6px;flex-wrap:wrap">
          <label style="margin-bottom:0">Second Address ${hasAddr2 ? "(Unlocked ✓)" : "(optional · ₦1,000)"}</label>
          ${hasAddr2 ? "" : '<button class="btn-amber" style="height:25px;padding:0 9px;font-size:10.5px" data-act="pay" data-amount="1000" data-purpose="addr2">+ Unlock 2nd Address</button>'}</div>
        <input id="csLoc2" class="form-control" placeholder="${hasAddr2 ? "Enter second campus pickup / hostel address…" : "Locked · unlock above"}" ${hasAddr2 ? "" : "readonly"}></div>
      <div class="form-group"><label>Store Description *</label><textarea id="csDesc" class="form-control" rows="2" placeholder="Tell UniAbuja students what your store sells…"></textarea></div>
      <div style="background:var(--bg-elevated);border:1.5px dashed var(--amber);border-radius:10px;padding:10px;margin:10px 0">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px">
          <strong style="font-size:12px;color:var(--amber)"><i class="ph-fill ph-sparkle"></i> Add Your First Product (Makes Your Store Live on Market Immediately)</strong>
          <button type="button" class="btn-emerald-outline" style="height:24px;padding:0 8px;font-size:10px" data-act="pick-template" data-target="product-pic"><i class=&quot;ph-duotone ph-image&quot;></i> Pick Template Product Photo</button>
        </div>
        <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:8px">
          <div class="form-group"><label>First Product Name *</label><input id="csFirstProdName" class="form-control" placeholder="e.g. Special Shawarma / Bone Straight Wig"></div>
          <div class="form-group"><label>Price (₦) *</label><input id="csFirstProdPrice" type="number" min="100" class="form-control" placeholder="3500"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div class="form-group" style="margin-bottom:0"><label>Colors / Options (comma separated)</label><input id="csFirstProdVars" class="form-control" placeholder="Regular, Jumbo, Spicy"></div>
          <div class="form-group" style="margin-bottom:0"><label>Product Photo (Crop or Template)</label><input type="file" accept="image/*" multiple class="form-control" id="spPics"></div>
        </div>
        <div id="spMediaArrangerSlot">${renderDraftMediaArranger()}</div>
      </div>
      <button class="btn-amber wide-btn" style="font-size:13px;margin-top:4px" data-act="submit-store"><i class="ph-bold ph-storefront"></i><span>${needPay ? "Unlock Additional Store (₦1,000) & Launch" : "Launch My Campus Store Now"}</span></button>
      ${manageable.length ? `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line-border);display:flex;gap:6px;align-items:center">
        <select id="csExisting" class="form-control" style="flex:1">${opts}</select>
        <button class="btn-emerald-outline" data-act="open-existing" style="flex-shrink:0">Open Store</button></div>` : ""}
    </div></div>`;
}

let submitBusyLock = false;

export async function submitNewStore() {
  if (submitBusyLock) return;
  const g = id => ((($(id) || {}).value) || "").trim();
  const storeName = requireSafeText(g("csName"), "Store / Business Name", 2, 80);
  if (!storeName) { const e = $("csName"); if (e) e.focus(); return; }
  const dupStore = state.vendors.find(v => v && (v.name || "").trim().toLowerCase() === storeName.toLowerCase());
  if (dupStore) {
    Sound.err();
    toast("A campus store named \"" + storeName + "\" already exists · please pick a unique store name.");
    const e = $("csName"); if (e) e.focus();
    return;
  }
  const rawPhone = g("csPhone");
  if (!rawPhone || rawPhone.replace(/[^0-9]/g, "").length < 7) { Sound.err(); toast("Enter a valid WhatsApp number for orders"); const e = $("csPhone"); if (e) e.focus(); return; }
  if (!state.currentUser) {
    Sound.err();
    toast("Sign in or create an account first — stores launch from your signed-in profile");
    openAuthModal("vendor");
    return;
  }
  const myExisting = userOwnedStores();
  if (myExisting.length >= 1 && state.extraStoreCredits <= 0 && !isAdmin()) { openPay(1000, "store"); return; }
  const storeLoc = requireSafeText(g("csLoc") || "UniAbuja Main Campus", "Primary Store Address", 3, 120);
  if (!storeLoc) return;
  const csZone = g("csZone") || "Gwagwalada Main Campus";
  const fullLoc = csZone.indexOf("Other") === 0 ? storeLoc : (csZone + " · " + storeLoc);
  const storeDesc = requireSafeText(g("csDesc") || ("Official student store on De-Ade Digital Adelabu · " + storeName), "Store Description", 3, 400);
  if (!storeDesc) return;
  const firstProdName = requireSafeText(g("csFirstProdName") || (storeName + " Featured Item"), "First Product Name", 2, 90);
  if (!firstProdName) { const e = $("csFirstProdName"); if (e) e.focus(); return; }
  const firstProdPrice = Number(g("csFirstProdPrice")) || 2500;
  if (firstProdPrice <= 0) { Sound.err(); toast("Enter a valid product price (₦)"); return; }
  submitBusyLock = true;
  setTimeout(() => { submitBusyLock = false; }, 1200);
  const rawVars = cleanInput(g("csFirstProdVars") || "Standard Option", 180);
  const id = "v_" + Date.now();
  const avatar = state.tempNewStoreAvatar || DEFAULT_AVATAR, cover = state.tempNewStoreCover || DEFAULT_COVER;
  const mediaItems = state.tempUploadedMediaItems.length
    ? state.tempUploadedMediaItems.slice()
    : [{ type: "img", url: avatar !== DEFAULT_AVATAR ? avatar : cover, caption: firstProdName, price: 0 }];
  const builtVars = buildProductVariantsAndPrices(rawVars, mediaItems, firstProdPrice);
  const gallery = mediaItems.filter(m => m.type !== "video").map(m => m.url);
  const firstPid = "p_" + Date.now();
  const starterProduct = {
    id: firstPid, name: firstProdName, price: firstProdPrice, oldPrice: null, discountPct: 0, outOfStock: false, likes: 1,
    ownerId: state.currentUser ? state.currentUser.id : null,
    ownerEmail: state.currentUser ? (state.currentUser.email || "").toLowerCase() : "",
    tags: (firstProdName + " " + storeName + " " + (g("csCat") || "Food")).toLowerCase(),
    img: gallery[0] || cover, gallery: gallery.length ? gallery : [cover], mediaItems,
    videoUrl: "", hasVideo: false, variants: builtVars.variants, variantPrices: builtVars.variantPrices,
    prodDesc: storeDesc, prodReviews: [], updatedAt: Date.now()
  };
  state.productLikesCount[firstPid] = 1;
  const v = { id, name: storeName, category: (g("csCat") === "Other" ? (cleanInput(g("csCatOther") || "Other", 40) || "Other") : cleanInput(g("csCat") || "Food", 40)), verified: false,
    location: fullLoc, address2: (state.unlockedSecondAddress["new_draft"] && g("csLoc2")) ? cleanInput(g("csLoc2"), 120) : "",
    lat: 8.9793 + (Math.random() - .5) * .0025, lng: 7.1786 + (Math.random() - .5) * .0025,
    rating: "5.0", followers: 1,
    ownerId: state.currentUser ? state.currentUser.id : null,
    ownerEmail: state.currentUser ? (state.currentUser.email || "").toLowerCase() : "",
    ownerName: state.currentUser ? state.currentUser.name : "",
    coverUrl: cover, avatarUrl: avatar, photoUrl: gallery[0] || avatar,
    desc: storeDesc,
    phone: waPhone(rawPhone), reviews: [], catalog: [starterProduct], updatedAt: Date.now() };
  if (state.extraStoreCredits > 0 && !isAdmin()) state.extraStoreCredits -= 1;
  if (state.ownedStoreIds.indexOf(id) < 0) state.ownedStoreIds.push(id);
  if (v.address2) state.unlockedSecondAddress[id] = true;
  state.vendors.unshift(v);
  state.myVendorId = id; state.forceCreateNewStore = false;
  state.tempNewStoreAvatar = null; state.tempNewStoreCover = null;
  state.tempUploadedProductPics = []; state.tempUploadedProductVideo = ""; state.tempUploadedMediaItems = [];
  persist(); Sound.chime();
  Analytics.trackAction("store_create");
  addNotification(v.name, `New Campus Store Live: ${v.name} just launched with "${firstProdName}" (${naira(firstProdPrice)})!`, "<i class=&quot;ph-duotone ph-confetti&quot;></i> Store Launched: " + v.name);
  toast(" " + v.name + " is live on Market!");
  renderStage();
}

function userProductCount() {
  const u = state.currentUser;
  if (!u) return 0;
  const myEmail = (u.email || "").toLowerCase();
  let n = 0;
  state.vendors.forEach(v => {
    if (!v) return;
    const mine = (v.ownerId && v.ownerId === u.id)
      || (v.ownerEmail && myEmail && String(v.ownerEmail).toLowerCase() === myEmail)
      || (state.ownedStoreIds || []).indexOf(v.id) >= 0;
    if (mine) n += (v.catalog || []).length;
  });
  return n;
}

export function publishProduct() {
  const s = myStore(); if (!s) return;
  const g = id => ((($(id) || {}).value) || "").trim();
  const name = requireSafeText(g("spName"), "Product Name", 2, 90);
  if (!name) { const e = $("spName"); if (e) e.focus(); return; }
  const dupProd = (s.catalog || []).find(p => p && (p.name || "").trim().toLowerCase() === name.toLowerCase());
  if (dupProd) {
    Sound.err();
    toast("You already have a product named \"" + name + "\" in " + s.name + ".");
    return;
  }
  const price = Number(g("spPrice"));
  if (!price || price <= 0) { Sound.err(); toast("Enter a valid Product Price (₦)"); const e = $("spPrice"); if (e) e.focus(); return; }
  const rawV = cleanInput(g("spVariants") || "Standard Option", 220);
  const descClean = cleanMultiline(g("spDesc"), 600) || ("Verified campus product available inside " + s.name + ".");
  const pickedMedia = Array.isArray(state.tempUploadedMediaItems) ? state.tempUploadedMediaItems.slice() : [];
  const hasProductImage = pickedMedia.some(m => m && m.type !== "video" && m.url);
  if (!hasProductImage) {
    Sound.err();
    toast("Please upload or pick a photo for this product first");
    return;
  }
  const mediaItems = pickedMedia;
  const builtVars = buildProductVariantsAndPrices(rawV, mediaItems, price);
  const imgs = mediaItems.filter(m => m.type !== "video").map(m => m.url);
  const vidObj = mediaItems.find(m => m.type === "video");
  const gallery = imgs.length ? imgs : [s.photoUrl || DEFAULT_AVATAR];
  const prodCount = userProductCount();
  if (!isAdmin() && prodCount >= FREE_PRODUCT_LIMIT) {
    if (state.productCreateCredits > 0) {
      state.productCreateCredits -= 1;
      sSet("de_ade_product_credits", String(state.productCreateCredits));
      toast("Extra product used from your 10-product pack (" + state.productCreateCredits + " left)");
    } else {
      Sound.err();
      toast("You've used all " + FREE_PRODUCT_LIMIT + " free products · ₦" + EXTRA_PRODUCT_FEE + " for your next " + PRODUCT_PACK_SIZE);
      openPay(EXTRA_PRODUCT_FEE, "product");
      return;
    }
  }
  const pid = "p_" + Date.now();
  s.catalog.unshift({ id: pid, name, price, oldPrice: null, discountPct: 0, outOfStock: false, likes: 1,
    ownerId: state.currentUser ? state.currentUser.id : null,
    ownerEmail: state.currentUser ? (state.currentUser.email || "").toLowerCase() : "",
    tags: (name + " " + rawV + " " + s.category).toLowerCase(), img: gallery[0], gallery,
    mediaItems,
    videoUrl: vidObj ? vidObj.url : "", hasVideo: !!vidObj,
    variants: builtVars.variants, variantPrices: builtVars.variantPrices, prodDesc: descClean, prodReviews: [], updatedAt: Date.now() });
  s.updatedAt = Date.now();
  state.productLikesCount[pid] = 1;
  state.tempUploadedProductPics = []; state.tempUploadedProductVideo = ""; state.tempUploadedMediaItems = [];
  persist();
  Analytics.trackAction("product_publish");
  addNotification(s.name, `New Product Alert: ${name} (${naira(price)}) just dropped in ${s.name}.`, "<i class=&quot;ph-duotone ph-storefront&quot;></i> New Product in " + s.name);
  Sound.chime(); toast(name + " published with arranged media"); renderStage();
}

export function toggleStock(vid, idx) {
  const v = state.vendors.find(x => x.id === vid); if (!v || !v.catalog[idx]) return;
  const p = v.catalog[idx]; p.outOfStock = !p.outOfStock; p.updatedAt = Date.now(); v.updatedAt = Date.now(); persist(); Sound.chime();
  toast(p.outOfStock ? p.name + " marked Out of Stock" : p.name + " back In Stock"); renderStage();
}

export function withdrawProduct(vid, idx) {
  const v = state.vendors.find(x => x.id === vid); if (!v || !v.catalog[idx]) return;
  const p = v.catalog[idx];
  deleteSupabaseStorageObjects([p.img, p.videoUrl].concat(p.gallery || [], (p.mediaItems || []).map(m => m && m.url)));
  const removed = v.catalog.splice(idx, 1)[0]; persist(); Sound.tone(420, .07);
  toast(removed.name + " withdrawn from store"); renderStage();
}

export function openDiscount(vid, idx) {
  const v = state.vendors.find(x => x.id === vid); if (!v || !v.catalog[idx]) return;
  const p = v.catalog[idx], base = p.oldPrice || p.price;
  openModal(`${modalHead("Discount · " + p.name, "ph-tag")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Original price: <strong>${naira(base)}</strong>. Pick a discount to slash the price and alert your followers:</p>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px">
      ${[10, 20, 30, 50].map(x => `<button class="btn-emerald-outline" data-act="apply-disc" data-v="${vid}" data-i="${idx}" data-pct="${x}">${x}% Off</button>`).join("")}</div>
    <button class="btn-danger-outline wide-btn" data-act="apply-disc" data-v="${vid}" data-i="${idx}" data-pct="0">Remove Discount (restore ${naira(base)})</button>`, false);
}

export function applyDiscount(vid, idx, pct) {
  const v = state.vendors.find(x => x.id === vid); if (!v || !v.catalog[idx]) return;
  const p = v.catalog[idx], base = p.oldPrice || p.price, n = Number(pct);
  if (n <= 0) { p.price = base; p.oldPrice = null; p.discountPct = 0; toast("Discount removed"); }
  else {
    p.oldPrice = base; p.discountPct = n; p.price = Math.round(base * (1 - n / 100));
    addNotification(v.name, `Discount Alert: ${p.name} is now ${n}% OFF (${naira(p.price)} instead of ${naira(base)}).`, `<i class=&quot;ph-fill ph-fire&quot;></i> ${n}% OFF at ${v.name}!`);
    toast(n + "% discount applied & followers alerted");
  }
  p.updatedAt = Date.now(); v.updatedAt = Date.now();
  persist(); closeModal(); Sound.chime(); renderStage();
}

export function openEditStore() {
  const s = myStore(); if (!s) return;
  const has2 = !!(state.unlockedSecondAddress[s.id] || s.address2);
  openModal(`${modalHead("Edit Store · Name, Photos, Bio & Address", "ph-pencil-simple")}
    <div style="display:flex;gap:10px;align-items:center;padding:10px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--line-border);margin-bottom:10px;flex-wrap:wrap">
      <img src="${esc(s.avatarUrl || DEFAULT_AVATAR)}" style="width:58px;height:58px;border-radius:50%;object-fit:cover;border:2px solid var(--amber);flex-shrink:0" onerror="this.src='icon.jpg'" alt="">
      <div style="flex:1;min-width:170px;display:flex;flex-direction:column;gap:5px">
        <div style="font-size:11.5px;font-weight:800;color:var(--amber)">Store Profile &amp; Cover Pictures</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <label class="btn-amber" style="cursor:pointer;height:30px;padding:0 10px;font-size:10.5px"><i class="ph-bold ph-camera"></i><span>Change Profile Pic</span><input type="file" accept="image/*" style="display:none" id="studioAvatarFile"></label>
          <label class="btn-emerald-outline" style="cursor:pointer;height:30px;padding:0 10px;font-size:10.5px"><i class="ph-bold ph-image"></i><span>Change Cover Banner</span><input type="file" accept="image/*" style="display:none" id="studioCoverFile"></label>
        </div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:8px">
      <div class="form-group"><label>Store Name</label><input id="esName" class="form-control" value="${esc(s.name)}"></div>
      <div class="form-group"><label>Main Location (Campus Zone)</label><select id="esZone" class="form-control">${zoneOptions(s.location)}</select></div>
      <div class="form-group"><label>Category</label><select id="esCat" class="form-control">${STORE_CATEGORIES_LIST.map(c => `<option value="${esc(c)}" ${s.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
      <div class="form-group" id="esCatOtherWrap" style="display:${s.category && STORE_BASE_CATEGORIES.indexOf(s.category) < 0 ? "block" : "none"}"><label>Type Your Custom Category</label><input id="esCatOther" class="form-control" maxlength="40" value="${esc(s.category && STORE_BASE_CATEGORIES.indexOf(s.category) < 0 ? s.category : "")}" placeholder="Custom category…"></div></div>
    <div class="form-group"><label>Primary Address (free)</label><input id="esLoc" class="form-control" value="${esc(s.location)}"></div>
    <div class="form-group">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;gap:6px;flex-wrap:wrap">
        <label style="margin-bottom:0">Second Address ${has2 ? "(Unlocked ✓)" : "(₦1,000 unlock)"}</label>
        ${has2 ? "" : `<button class="btn-amber" style="height:25px;padding:0 9px;font-size:10.5px" data-act="pay" data-amount="1000" data-purpose="addr2">+ Unlock 2nd Address</button>`}</div>
      <input id="esLoc2" class="form-control" value="${esc(s.address2 || "")}" placeholder="${has2 ? "Second campus pickup / hostel address…" : "Locked"}" ${has2 ? "" : "readonly"}></div>
    <div class="form-group"><label>Store Description</label><textarea id="esDesc" class="form-control" rows="3">${esc(s.desc)}</textarea></div>
    <div class="form-group"><label>WhatsApp Order Number</label><input id="esPhone" class="form-control" value="${esc(s.phone)}"></div>
    <button class="btn-amber wide-btn" data-act="save-store"><i class="ph-bold ph-check-circle"></i><span>Save Store Changes</span></button>
    <button class="btn-danger-outline wide-btn" style="margin-top:8px" data-act="confirm-delete-store" data-v="${s.id}"><i class="ph-bold ph-trash"></i><span>Delete This Store Permanently</span></button>`, false);
}

export function saveStoreEdits() {
  const s = myStore(); if (!s) return;
  const g = id => ((($(id) || {}).value) || "").trim();
  if (g("esName")) {
    const nm = requireSafeText(g("esName"), "Store Name", 2, 80); if (!nm) return;
    const dup = state.vendors.find(v => v && v.id !== s.id && (v.name || "").trim().toLowerCase() === nm.toLowerCase());
    if (dup) { Sound.err(); toast("Another store is already using that name."); return; }
    s.name = nm;
  }
  if (g("esCat")) s.category = g("esCat") === "Other" ? (cleanInput(g("esCatOther") || "Other", 40) || "Other") : cleanInput(g("esCat"), 40);
  const esZone = g("esZone");
  if (esZone && esZone.indexOf("Other") !== 0) {
    const stripped = String(s.location || "").replace(/^(Gwagwalada Main Campus|Ido Mini Campus|Giri Campus|Sabo Ido|Mini Campus)\s*·\s*/, "");
    s.location = stripped ? (esZone + " · " + stripped) : esZone;
  }
  if (g("esLoc")) { const lc = requireSafeText(g("esLoc"), "Primary Address", 2, 120); if (!lc) return; s.location = lc; }
  if (g("esPhone")) s.phone = waPhone(g("esPhone"));
  if (g("esDesc")) { const ds = requireSafeText(g("esDesc"), "Store Description", 3, 400); if (!ds) return; s.desc = ds; }
  if (state.unlockedSecondAddress[s.id] || s.address2) s.address2 = cleanInput(g("esLoc2"), 120);
  s.updatedAt = Date.now();
  persist(); closeModal(); Sound.chime(); toast("Store info updated"); renderStage();
}

export function confirmDeleteStore(vid) {
  const v = state.vendors.find(x => x.id === vid) || myStore();
  if (!v) { toast("No store linked to your account"); return; }
  if (!canManageStore(v)) { Sound.err(); toast("You can only delete a store you own"); return; }
  openModal(`${modalHead("Delete Store Confirmation", "ph-warning-octagon")}
    <div style="padding:12px;border-radius:10px;background:rgba(239,68,68,.1);border:1.5px solid var(--danger);margin-bottom:14px">
      <div style="font-weight:800;font-size:14px;margin-bottom:4px">Are you sure you want to delete "${esc(v.name)}"?</div>
      <p style="font-size:12px;color:var(--text-sub);line-height:1.5">This removes the store, its ${(v.catalog || []).length} product(s) and its map pin from De-Ade for everyone. It cannot be undone.</p></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button class="btn-emerald-outline" style="height:40px" data-act="close-modal"><span>No, Keep Store</span></button>
      <button class="btn-danger-outline" style="height:40px;background:var(--danger);color:#fff;font-weight:800" data-act="delete-store" data-v="${v.id}"><i class="ph-bold ph-trash"></i><span>Yes, Delete</span></button></div>`, false);
}

export function deleteStore(vid) {
  const i = state.vendors.findIndex(x => x.id === vid);
  const name = i >= 0 ? state.vendors[i].name : "Store";
  if (i >= 0) {
    const v = state.vendors[i];
    const urls = [v.coverUrl, v.avatarUrl, v.photoUrl];
    (v.catalog || []).forEach(p => {
      if (!p) return;
      urls.push(p.img, p.videoUrl);
      (p.gallery || []).forEach(u => urls.push(u));
      (p.mediaItems || []).forEach(m => { if (m && m.url) urls.push(m.url); });
    });
    deleteSupabaseStorageObjects(urls);
    state.vendors.splice(i, 1);
  }
  state.ownedStoreIds = state.ownedStoreIds.filter(x => x !== vid);
  state.sponsoredAds = state.sponsoredAds.filter(a => a.vendorId !== vid);
  if (state.myVendorId === vid) state.myVendorId = null;
  delete state.unlockedSecondAddress[vid];
  state.forceCreateNewStore = false; state.roleMode = "student";
  persist(); closeModal(); Sound.chime();
  toast(' "' + name + '" deleted'); renderStage();
}

export function vendorAlert() {
  const s = myStore() || state.vendors[0];
  openModal(`${modalHead("Send Alert from " + s.name, "ph-bell-ringing")}
    <div class="form-group"><label>Alert message to your followers</label><textarea id="blastText" class="form-control" rows="3">New batch just dropped in ${esc(s.name)} · 20% off for the next 2 hours!</textarea></div>
    <button class="btn-amber wide-btn" data-act="send-blast"><i class="ph-bold ph-broadcast"></i><span>Send Alert to Followers</span></button>`, false);
}

export function sendBlast() {
  const s = myStore() || state.vendors[0];
  const msg = requireSafeText((($("blastText") || {}).value) || "", "Alert Message", 3, 280);
  if (!msg) return;
  closeModal(); addNotification(s.name, msg, "<i class=&quot;ph-duotone ph-megaphone&quot;></i> " + s.name + " Alert");
  toast("Alert broadcast to your followers");
}

export function openRunAd() {
  if (!requireAuth(openRunAd, "run a homepage rolling ad", "vendor")) return;
  Sound.chime();
  if (state.adCampaignCredits <= 0 && !isAdmin()) {
    openModal(`${modalHead("Run Homepage Sponsored Ad (₦1,000)", "ph-megaphone")}
      <p style="font-size:12.5px;color:var(--text-sub);margin-bottom:12px">Promote a discounted product, store or campus event inside the <strong>Homepage 1:1 auto-scrolling ads section</strong> right after the first row of products.</p>
      <div style="background:var(--bg-solid);border:1.5px solid var(--amber);padding:11px;border-radius:10px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div><strong style="color:var(--amber);display:block">Homepage 1:1 Rolling Ad Slot</strong><span style="font-size:11px;color:var(--text-muted)">Auto-scrolls on the Market homepage</span></div>
        <strong style="color:var(--amber);font-size:15px">₦1,000</strong></div>
      <button class="btn-amber wide-btn" data-act="pay" data-amount="1000" data-purpose="ad"><i class="ph-bold ph-credit-card"></i><span>Pay ₦1,000 &amp; Create Ad</span></button>`, false);
    return;
  }
  openModal(`${modalHead("Publish Homepage 1:1 Rolling Ad", "ph-megaphone")}
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap">
      <img id="adPhotoPreview" src="${esc(state.tempAdPhoto || "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80")}" style="width:64px;height:64px;border-radius:9px;object-fit:cover;border:1.5px solid var(--amber)">
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <label class="btn-emerald-outline" style="cursor:pointer"><i class="ph-bold ph-camera"></i><span>Crop 1:1 Ad Photo</span><input type="file" accept="image/*" style="display:none" id="adFile"></label>
        <button type="button" class="btn-amber" data-act="pick-template" data-target="ad"><i class="ph-bold ph-images"></i><span>Use Template</span></button>
      </div>
    </div>
    <div class="form-group"><label>Ad Headline (product / discount / event)</label><input id="adTitle" class="form-control" placeholder="20% Off Party Jollof Bowl Today"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Promo Badge</label><input id="adBadge" class="form-control" value="20% OFF AD"></div>
      <div class="form-group"><label>Price / Offer Tag</label><input id="adPrice" class="form-control" placeholder="₦2,000 or FREE ENTRY"></div></div>
    <div class="form-group"><label>Link Ad to a Store, Product or Event</label><select id="adTarget" class="form-control">
      <optgroup label="Campus Stores & Products">${state.vendors.map(v => `<option value="store:${v.id}">Store: ${esc(v.name)}</option>`).join("")}</optgroup>
      <optgroup label="Campus Events (Pulse)">${state.events.map(e => `<option value="event:${e.id}">Event: ${esc(e.title)}</option>`).join("")}</optgroup></select></div>
    <button class="btn-amber wide-btn" data-act="save-ad"><i class="ph-bold ph-rocket-launch"></i><span>Launch Ad on Homepage Carousel</span></button>`, false);
}

export function saveAd() {
  const g = id => ((($(id) || {}).value) || "").trim();
  const titleClean = requireSafeText(g("adTitle"), "Ad Headline", 3, 90);
  if (!titleClean) return;
  const badgeClean = cleanInput(g("adBadge") || "SPONSORED AD", 24);
  const priceClean = cleanInput(g("adPrice") || "PROMO", 24);
  const target = g("adTarget") || ("store:" + (state.vendors[0] || {}).id);
  let ad;
  if (target.indexOf("event:") === 0) {
    const ev = state.events.find(x => x.id === target.slice(6)) || state.events[0]; if (!ev) return;
    ad = { id: "ad_" + Date.now(), type: "event", eventId: ev.id, badge: badgeClean, title: titleClean, sub: ev.date + " · " + ev.venue, priceText: priceClean, img: state.tempAdPhoto || ev.photoUrl };
  } else {
    const v = state.vendors.find(x => x.id === target.slice(6)) || state.vendors[0]; if (!v) return;
    const fp = (v.catalog && v.catalog[0]) ? v.catalog[0] : null;
    ad = { id: "ad_" + Date.now(), type: "product", vendorId: v.id, prodId: fp ? fp.id : "", badge: badgeClean, title: titleClean, sub: v.name + " · " + v.location, priceText: priceClean, img: state.tempAdPhoto || v.coverUrl || v.photoUrl };
  }
  state.sponsoredAds.unshift(ad);
  if (state.adCampaignCredits > 0 && !isAdmin()) state.adCampaignCredits -= 1;
  state.tempAdPhoto = null; persist(); closeModal(); Sound.chime();
  toast(" Ad is live in the Homepage Carousel"); renderStage();
}

export function showAIHelper() { const b = $("aiHelper"); if (b) b.classList.add("visible"); }

export function gpsConfirmAddress() {
  Sound.chime();
  if (!navigator.geolocation) { toast("GPS not supported on this device"); return; }
  toast("Confirming store coordinates via GPS…");
  navigator.geolocation.getCurrentPosition(pos => {
    const lat = pos.coords.latitude.toFixed(4), lon = pos.coords.longitude.toFixed(4);
    const i = $("csLoc"), st = $("gpsStatus");
    if (i) { const cur = i.value.trim() || "UniAbuja Campus Store"; i.value = cur + " (GPS Verified: " + lat + "N, " + lon + "E)"; }
    if (st) { st.style.display = "block"; st.textContent = "✓ GPS campus location confirmed (" + lat + "° N, " + lon + "° E)"; }
    Sound.chime(); toast("Store address confirmed via GPS");
  }, () => toast("Please allow Location permission to confirm your address"), { enableHighAccuracy: true, timeout: 8000 });
}
