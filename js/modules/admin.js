import { DEFAULT_AVATAR, EMAILJS_DEFAULTS, STORE_BASE_CATEGORIES, STORE_CATEGORIES_LIST, SUPPORT_EMAIL } from "../config.js";
import { $, Sound, cleanInput, cleanMultiline, cleanReviewerName, esc, naira, sSet, safeUrl, toast, waPhone } from "../utils.js";
import { likeCountFor, persist, state } from "../state.js";
import { canManageProduct, hashPw, isAdmin, openAuthModal, polyDigest, signSessionRole } from "../auth.js";
import { renderDiagnosticsTab } from "../analytics.js";
import { closeModal, modalHead, openDrawer, openModal, renderStage } from "../ui.js";
import { buildProductVariantsAndPrices, findProduct, formatVariantInputForEdit, renderMarket } from "./market.js";

export function openAdmin() {
  if (!isAdmin()) {
    Sound.err();
    toast("Admin access required");
    openAuthModal("signin");
    return;
  }
  closeModal();
  openDrawer(false);
  state.roleMode = "student";
  state.activeTab = "admin";
  renderStage();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function openAdminEditProdModal(vid, pid) {
  const f = findProduct(vid, pid); if (!f.p) return;
  if (!canManageProduct(f.v, f.p)) { Sound.err(); toast("You can only edit products in your own store"); return; }
  const v = f.v, p = f.p;
  const prodIdx = (v.catalog || []).findIndex(x => String(x.id) === String(p.id));
  state.tempAdminProdImg = null;
  openModal(`${modalHead("Edit Product & Color Prices · " + p.name, "ph-pencil-simple")}
    <div style="display:flex;gap:10px;align-items:center;margin-bottom:9px;padding:9px;border:1.5px solid rgba(245,158,11,.4);border-radius:12px;background:rgba(245,158,11,.07);flex-wrap:wrap">
      <img id="admProdImgPreview" src="${esc(p.img || v.photoUrl || DEFAULT_AVATAR)}" onerror="this.onerror=null;this.src='${esc(DEFAULT_AVATAR)}'" style="width:74px;height:74px;border-radius:10px;object-fit:cover;border:1.5px solid var(--amber);background:#07140C;flex-shrink:0" alt="Current product photo">
      <div style="flex:1;min-width:180px;display:flex;flex-direction:column;gap:5px">
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <label class="btn-emerald-outline" style="cursor:pointer;flex:1;height:34px"><i class="ph-bold ph-camera"></i><span>Replace Cover Photo</span><input type="file" accept="image/*" style="display:none" id="admProdImgFile"></label>
          ${prodIdx >= 0 ? `<button type="button" class="btn-amber" style="flex:1;height:34px" data-act="arrange-existing-prod" data-v="${v.id}" data-i="${prodIdx}"><i class="ph-bold ph-images"></i><span>Photos &amp; Color Prices</span></button>` : ""}
        </div>
        <p style="font-size:10px;color:var(--text-muted)">Tip: Tap <b>Photos &amp; Color Prices</b> to add more color pictures and set a different ₦ price for each photo.</p>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:8px">
      <div class="form-group"><label>Product Name</label><input id="admProdName" class="form-control" value="${esc(p.name)}"></div>
      <div class="form-group"><label>Base Price (₦)</label><input id="admProdPrice" type="number" class="form-control" value="${Number(p.price)}"></div>
    </div>
    <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:8px">
      <div class="form-group"><label>Colors / Options &amp; Prices (e.g. White: 22000, Black: 18000)</label><input id="admProdVars" class="form-control" placeholder="White: 22000, Black: 18000" value="${esc(formatVariantInputForEdit(p))}"></div>
      <div class="form-group"><label>Primary Image URL</label><input id="admProdImg" class="form-control" value="${esc(p.img || "")}"></div>
    </div>
    <div class="form-group"><label>Product Description</label><textarea id="admProdDesc" class="form-control" rows="3">${esc(p.prodDesc || "")}</textarea></div>
    <div style="display:grid;grid-template-columns:${isAdmin() ? "1fr 1fr" : "1fr"};gap:8px">
      <button type="button" class="btn-amber" style="height:40px" data-act="admin-save-prod" data-v="${v.id}" data-p="${p.id}"><i class="ph-bold ph-check-circle"></i><span>Save Product Changes</span></button>
      ${isAdmin() ? `<button type="button" class="btn-emerald-outline" style="height:40px" data-act="admin-hide-prod" data-v="${v.id}" data-p="${p.id}"><i class="ph-bold ${p.hiddenByAdmin ? "ph-eye" : "ph-eye-slash"}"></i><span>${p.hiddenByAdmin ? "Unhide from Public" : "Shadow-Hide from Public"}</span></button>` : ""}
    </div>`, false);
}

export function saveAdminEditProd(vid, pid) {
  const f = findProduct(vid, pid); if (!f.p) return;
  if (!canManageProduct(f.v, f.p)) { Sound.err(); toast("You can only edit products in your own store"); return; }
  const g = id => ((($(id) || {}).value) || "").trim();
  if (g("admProdName")) f.p.name = cleanInput(g("admProdName"), 90);
  if (g("admProdPrice")) f.p.price = Math.max(1, Number(g("admProdPrice")) || f.p.price);
  const pickedUpload = state.tempAdminProdImg;
  const pickedUrl = (!pickedUpload && g("admProdImg") && safeUrl(g("admProdImg"))) ? safeUrl(g("admProdImg")) : null;
  const finalImg = pickedUpload || pickedUrl;
  if (finalImg) {
    f.p.img = finalImg;
    if (Array.isArray(f.p.gallery) && f.p.gallery.length) f.p.gallery[0] = finalImg; else f.p.gallery = [finalImg];
    if (Array.isArray(f.p.mediaItems) && f.p.mediaItems.length && f.p.mediaItems[0] && f.p.mediaItems[0].type !== "video") { f.p.mediaItems[0].url = finalImg; f.p.mediaItems[0].poster = finalImg; }
  }
  const built = buildProductVariantsAndPrices(g("admProdVars") || "Standard Option", f.p.mediaItems || [], f.p.price);
  f.p.variants = built.variants;
  f.p.variantPrices = built.variantPrices;
  state.tempAdminProdImg = null;
  if ($("admProdDesc")) f.p.prodDesc = cleanMultiline(g("admProdDesc"), 600);
  f.p.updatedAt = Date.now();
  f.v.updatedAt = Date.now();
  persist(); closeModal(); Sound.chime();
  toast("✓ Product & color prices updated"); renderStage();
}

export function openAdminEditStoreModal(vid) {
  if (!isAdmin()) return;
  const v = state.vendors.find(x => x.id === vid); if (!v) return;
  openModal(`${modalHead("<i class=\'ph-fill ph-crown\'></i> Admin Edit Store · " + v.name, "ph-storefront")}
    <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:8px">
      <div class="form-group"><label>Store Name</label><input id="admStName" class="form-control" value="${esc(v.name)}"></div>
      <div class="form-group"><label>Category</label><select id="admStCat" class="form-control">${STORE_CATEGORIES_LIST.map(c => `<option value="${esc(c)}" ${v.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Primary Location</label><input id="admStLoc" class="form-control" value="${esc(v.location)}"></div>
      <div class="form-group"><label>WhatsApp Phone</label><input id="admStPhone" class="form-control" value="${esc(v.phone)}"></div>
    </div>
    <div class="form-group"><label>Second Address</label><input id="admStLoc2" class="form-control" value="${esc(v.address2 || "")}"></div>
    <div class="form-group"><label>Store Description</label><textarea id="admStDesc" class="form-control" rows="3">${esc(v.desc || "")}</textarea></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Rating (0–5)</label><input id="admStRating" class="form-control" inputmode="decimal" value="${esc(v.rating || "5.0")}"></div>
      <div class="form-group"><label>Followers / Subscribers</label><input id="admStFollowers" type="number" class="form-control" min="0" value="${Number(v.followers) || 1}"></div>
    </div>
    <label style="display:flex;align-items:center;gap:8px;padding:9px 10px;border:1.5px solid var(--line-border);border-radius:9px;margin-bottom:8px;cursor:pointer">
      <input type="checkbox" id="admStVerified" ${v.verified ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--em)">
      <span style="font-size:12px;font-weight:700"><i class=\'ph-fill ph-seal-check\' style="color:var(--em)"></i> Verified Store (blue seal everywhere)</span>
    </label>
    <button type="button" class="btn-emerald-outline wide-btn" style="height:38px;margin-bottom:8px" data-act="store" data-v="${v.id}"><i class=\'ph-bold ph-eye\'></i><span>View Store as Customers See It</span></button>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button type="button" class="btn-amber" style="height:40px" data-act="admin-save-store" data-v="${v.id}"><i class="ph-bold ph-check-circle"></i><span>Save Store</span></button>
      <button type="button" class="btn-emerald-outline" style="height:40px" data-act="admin-hide-store" data-v="${v.id}"><i class="ph-bold ${v.hiddenByAdmin ? "ph-eye" : "ph-eye-slash"}"></i><span>${v.hiddenByAdmin ? "Unhide Store" : "Shadow-Hide Store"}</span></button>
    </div>`, false);
}

export function saveAdminEditStore(vid) {
  if (!isAdmin()) return;
  const v = state.vendors.find(x => x.id === vid); if (!v) return;
  const g = id => ((($(id) || {}).value) || "").trim();
  if (g("admStName")) v.name = cleanInput(g("admStName"), 80);
  if (g("admStCat")) v.category = cleanInput(g("admStCat"), 40);
  if (g("admStLoc")) v.location = cleanInput(g("admStLoc"), 120);
  if (g("admStPhone")) v.phone = waPhone(g("admStPhone"));
  if ($("admStLoc2")) v.address2 = cleanInput(g("admStLoc2"), 120);
  if ($("admStDesc")) v.desc = cleanMultiline(g("admStDesc"), 500);
  if ($("admStRating")) { const r = parseFloat(g("admStRating")); if (!isNaN(r)) v.rating = String(Math.max(0, Math.min(5, r)).toFixed(1)); }
  if ($("admStFollowers")) { const f = parseInt(g("admStFollowers"), 10); if (!isNaN(f)) v.followers = Math.max(0, f); }
  if ($("admStVerified")) v.verified = !!$("admStVerified").checked;
  v.updatedAt = Date.now();
  persist(); closeModal(); Sound.chime();
  toast("✓ Store updated by Admin"); renderStage();
}

export function openAdminEditUserModal(uid) {
  if (!isAdmin()) return;
  const u = state.users.find(x => x && x.id === uid); if (!u) return;
  openModal(`${modalHead("<i class=\'ph-fill ph-crown\'></i> Admin Edit User · " + u.name, "ph-user-gear")}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Full Name</label><input id="admUsrName" class="form-control" value="${esc(u.name)}"></div>
      <div class="form-group"><label>Email Address</label><input id="admUsrEmail" class="form-control" value="${esc(u.email || "")}"></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Department / Niche</label><input id="admUsrDept" class="form-control" value="${esc(u.dept || "")}"></div>
      <div class="form-group"><label>WhatsApp Phone</label><input id="admUsrPhone" class="form-control" value="${esc(u.phone || "")}"></div>
    </div>
    <div class="form-group"><label>Set New Password for User (leave blank to keep current)</label><input id="admUsrNewPw" type="password" minlength="8" class="form-control" placeholder="Optional new password (min 8 characters)"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Level / Rank</label><input id="admUsrLevel" class="form-control" value="${esc(u.level || "Student")}"></div>
      <div class="form-group"><label>Role</label><select id="admUsrRole" class="form-control">${["student","vendor","staff_pending","staff","sug","academics","tutor","admin"].map(r => `<option value="${r}" ${u.role === r ? "selected" : ""}>${r === "staff_pending" ? "staff_pending (awaiting approval)" : r}</option>`).join("")}</select></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <label style="display:flex;align-items:center;gap:8px;padding:9px 10px;border:1.5px solid var(--line-border);border-radius:9px;margin-bottom:8px;cursor:pointer">
        <input type="checkbox" id="admUsrVerified" ${u.verified ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--em)">
        <span style="font-size:12px;font-weight:700"><i class=\'ph-fill ph-seal-check\' style="color:var(--em)"></i> Verified User</span>
      </label>
      <label style="display:flex;align-items:center;gap:8px;padding:9px 10px;border:1.5px solid var(--danger);border-radius:9px;margin-bottom:8px;cursor:pointer">
        <input type="checkbox" id="admUsrBanned" ${u.banned ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--danger)">
        <span style="font-size:12px;font-weight:700"><i class=\'ph-fill ph-prohibit\' style="color:var(--danger)"></i> Ban this User</span>
      </label>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button type="button" class="btn-amber" style="height:40px" data-act="admin-save-user" data-u="${u.id}"><i class="ph-bold ph-check-circle"></i><span>Save User Info</span></button>
      <button type="button" class="btn-danger-outline" style="height:40px" data-act="admin-ban-user" data-u="${u.id}"><i class="ph-bold ph-prohibit"></i><span>${u.banned ? "Unban User" : "Ban User"}</span></button>
    </div>`, false);
}

export function saveAdminEditUser(uid) {
  if (!isAdmin()) return;
  const u = state.users.find(x => x && x.id === uid); if (!u) return;
  const g = id => ((($(id) || {}).value) || "").trim();
  if (g("admUsrName")) u.name = cleanInput(g("admUsrName"), 80);
  if (g("admUsrEmail")) u.email = cleanInput(g("admUsrEmail"), 100).toLowerCase();
  if (g("admUsrDept")) u.dept = cleanInput(g("admUsrDept"), 80);
  if (g("admUsrPhone")) u.phone = waPhone(g("admUsrPhone"));
  if (g("admUsrNewPw") && g("admUsrNewPw").length >= 8) u.pw = hashPw(g("admUsrNewPw"));
  if (g("admUsrLevel")) u.level = cleanInput(g("admUsrLevel"), 60);
  if (g("admUsrRole")) {
    const newRole = g("admUsrRole");
    if (["student","vendor","staff_pending","staff","sug","academics","tutor","admin"].indexOf(newRole) >= 0) {
      u.role = newRole;
      if (newRole === "staff") u.staffApproved = true;
      if (newRole === "staff_pending") u.staffApproved = false;
      if (newRole === "admin") u.adminPromotedSig = polyDigest(u.id + "::admin-grant", "de-ade-master-v26");
    }
  }
  if ($("admUsrVerified")) u.verified = !!$("admUsrVerified").checked;
  if ($("admUsrBanned")) u.banned = !!$("admUsrBanned").checked;
  u.roleSig = signSessionRole(u.id, u.email, u.role, u.pw);
  persist(); closeModal(); Sound.chime();
  toast("✓ User account updated"); renderStage();
}

export function renderAdminPage() {
  if (!isAdmin()) return renderMarket();
  const sub = state.adminSubTab || "stores";
  let totalProducts = 0, totalReviews = 0;
  state.vendors.forEach(v => {
    totalProducts += (v.catalog || []).length;
    totalReviews += (v.reviews || []).length;
    (v.catalog || []).forEach(p => { totalReviews += (p.prodReviews || []).length; });
  });
  let body = "";
  if (sub === "stores") {
    body = state.vendors.map(v => `<div style="background:var(--bg-surface);border:${v.hiddenByAdmin ? "1.5px dashed var(--danger)" : "var(--card-border)"};border-radius:11px;padding:11px;margin-bottom:9px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <div style="display:flex;align-items:center;gap:9px;min-width:0">
          <img src="${esc(v.avatarUrl || DEFAULT_AVATAR)}" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid var(--amber)" onerror="this.src='icon.jpg'">
          <div style="min-width:0">
            <div style="font-weight:800;font-size:14px">${esc(v.name)} ${v.verified ? '<i class="ph-fill ph-seal-check" style="color:var(--em)"></i>' : ""} ${v.hiddenByAdmin ? '<span class="role-badge" style="background:rgba(239,68,68,.2);color:var(--danger);border:1px solid var(--danger)"> Shadow-Hidden</span>' : ""}</div>
            <div style="font-size:11px;color:var(--text-muted)">${esc(v.category)} ·  ${esc(v.location)} · ${(v.catalog || []).length} products ${v.ownerEmail ? "·  " + esc(v.ownerEmail) : ""}</div>
          </div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button class="btn-amber" style="height:29px;padding:0 9px;font-size:10.5px" data-act="admin-edit-store-modal" data-v="${v.id}"><i class="ph-bold ph-pencil-simple"></i><span>Edit Info</span></button>
          <button class="btn-emerald-outline" style="height:29px;padding:0 9px;font-size:10.5px" data-act="admin-hide-store" data-v="${v.id}"><i class="ph-bold ${v.hiddenByAdmin ? "ph-eye" : "ph-eye-slash"}"></i><span>${v.hiddenByAdmin ? "Unhide" : "Shadow-Hide"}</span></button>
          <button class="btn-emerald-outline" style="height:29px;padding:0 9px;font-size:10.5px" data-act="admin-verify-store" data-v="${v.id}">${v.verified ? "Unverify" : "✓ Verify"}</button>
          <button class="btn-emerald-outline" style="height:29px;padding:0 9px;font-size:10.5px" data-act="manage-store-id" data-v="${v.id}">Open Studio</button>
          <button class="btn-danger-outline" style="height:29px;padding:0 9px;font-size:10.5px" data-act="confirm-delete-store" data-v="${v.id}">Delete Store</button>
        </div>
      </div>
      ${(v.catalog || []).map((p, pi) => `<div class="store-product-row" style="margin-bottom:4px;${p.hiddenByAdmin ? "border:1px dashed var(--danger)" : ""}">
        <div style="display:flex;align-items:center;gap:8px;min-width:0">
          <img src="${esc(p.img || v.photoUrl)}" class="catalog-thumb" alt="">
          <div style="min-width:0"><div style="font-weight:800;font-size:12px">${esc(p.name)} ${p.hiddenByAdmin ? '<span style="color:var(--danger);font-size:10px">( Hidden from public)</span>' : ""}</div><div style="font-size:10.5px;color:var(--amber)">${naira(p.price)} · ${p.outOfStock ? "Out of Stock" : "In Stock"}</div></div>
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0;flex-wrap:wrap">
          <button class="btn-amber" style="height:26px;padding:0 8px;font-size:10px" data-act="admin-edit-prod" data-v="${v.id}" data-p="${p.id}"><i class=\'ph-bold ph-pencil-simple\'></i> Edit</button>
          <button class="btn-emerald-outline" style="height:26px;padding:0 8px;font-size:10px" data-act="admin-hide-prod" data-v="${v.id}" data-p="${p.id}">${p.hiddenByAdmin ? "<i class=\'ph-bold ph-eye\'></i> Unhide" : "<i class=\'ph-fill ph-eye-slash\'></i> Hide"}</button>
          <button class="btn-emerald-outline" style="height:26px;padding:0 8px;font-size:10px" data-act="toggle-stock" data-v="${v.id}" data-i="${pi}">${p.outOfStock ? "Restock" : "Out"}</button>
          <button class="btn-danger-outline" style="height:26px;padding:0 8px;font-size:10px" data-act="withdraw" data-v="${v.id}" data-i="${pi}">Delete</button>
        </div>
      </div>`).join("")}
    </div>`).join("") || '<p style="padding:12px;color:var(--text-muted)">No stores on platform.</p>';
  } else if (sub === "reviews") {
    const revRows = [];
    state.vendors.forEach(v => {
      (v.reviews || []).forEach((r, ri) => {
        revRows.push(`<div class="store-product-row" style="${r.hiddenByAdmin ? "border:1px dashed var(--danger)" : ""}">
          <div style="min-width:0"><div style="font-size:10.5px;color:var(--em);font-weight:800">STORE REVIEW · ${esc(v.name)} ${r.hiddenByAdmin ? "·  SHADOW-HIDDEN" : ""}</div>
          <div style="font-weight:800;font-size:12px">${esc(cleanReviewerName(r.user))} · ${"★".repeat(r.stars || 5)}</div>
          <div style="font-size:11.5px;color:var(--text-sub)">${esc(r.text)}</div></div>
          <div style="display:flex;gap:4px;flex-shrink:0">
            <button class="btn-emerald-outline" style="height:28px;padding:0 8px;font-size:10px" data-act="admin-hide-store-rev" data-v="${v.id}" data-i="${ri}">${r.hiddenByAdmin ? "<i class=\'ph-bold ph-eye\'></i> Unhide" : "<i class=\'ph-fill ph-eye-slash\'></i> Hide"}</button>
            <button class="btn-danger-outline" style="height:28px;padding:0 9px;font-size:10px" data-act="admin-del-store-rev" data-v="${v.id}" data-i="${ri}">Delete</button>
          </div></div>`);
      });
      (v.catalog || []).forEach(p => {
        (p.prodReviews || []).forEach((r, ri) => {
          revRows.push(`<div class="store-product-row" style="${r.hiddenByAdmin ? "border:1px dashed var(--danger)" : ""}">
            <div style="min-width:0"><div style="font-size:10.5px;color:var(--amber);font-weight:800">PRODUCT REVIEW · ${esc(p.name)} (${esc(v.name)}) ${r.hiddenByAdmin ? "·  SHADOW-HIDDEN" : ""}</div>
            <div style="font-weight:800;font-size:12px">${esc(cleanReviewerName(r.user))} · ${"★".repeat(r.stars || 5)}</div>
            <div style="font-size:11.5px;color:var(--text-sub)">${esc(r.text)}</div></div>
            <div style="display:flex;gap:4px;flex-shrink:0">
              <button class="btn-emerald-outline" style="height:28px;padding:0 8px;font-size:10px" data-act="admin-hide-prod-rev" data-v="${v.id}" data-p="${p.id}" data-i="${ri}">${r.hiddenByAdmin ? "<i class=\'ph-bold ph-eye\'></i> Unhide" : "<i class=\'ph-fill ph-eye-slash\'></i> Hide"}</button>
              <button class="btn-danger-outline" style="height:28px;padding:0 9px;font-size:10px" data-act="admin-del-prod-rev" data-v="${v.id}" data-p="${p.id}" data-i="${ri}">Delete</button>
            </div></div>`);
        });
      });
    });
    body = revRows.join("") || '<p style="padding:12px;color:var(--text-muted)">No reviews posted yet.</p>';
  } else if (sub === "events") {
    body = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><h4 style="font-size:13px;font-weight:800">Pulse Events (${state.events.length})</h4><button class="btn-amber" style="height:28px;padding:0 10px;font-size:10.5px" data-act="create-event">+ New Event</button></div>` +
      state.events.map(ev => `<div class="store-product-row" style="${ev.hiddenByAdmin ? "border:1px dashed var(--danger)" : ""}">
        <div style="display:flex;align-items:center;gap:8px;min-width:0">
          <img src="${esc(ev.photoUrl)}" class="catalog-thumb" alt="">
          <div style="min-width:0"><div style="font-weight:800;font-size:12.5px">${esc(ev.title)} ${ev.hiddenByAdmin ? '<span style="color:var(--danger);font-size:10px">( Hidden)</span>' : ""}</div><div style="font-size:10.5px;color:var(--text-muted)">${esc(ev.date)} · ${esc(ev.venue)}</div></div>
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0;flex-wrap:wrap">
          <button class="btn-amber" style="height:28px;padding:0 8px;font-size:10px" data-act="edit-event" data-e="${ev.id}"><i class=\'ph-bold ph-pencil-simple\'></i> Edit</button>
          <button class="btn-emerald-outline" style="height:28px;padding:0 8px;font-size:10px" data-act="admin-hide-event" data-e="${ev.id}">${ev.hiddenByAdmin ? "<i class=\'ph-bold ph-eye\'></i> Unhide" : "<i class=\'ph-fill ph-eye-slash\'></i> Hide"}</button>
          <button class="btn-danger-outline" style="height:28px;padding:0 8px;font-size:10px" data-act="delete-event" data-e="${ev.id}">Delete</button>
        </div>
      </div>`).join("") +
      `<div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 6px"><h4 style="font-size:13px;font-weight:800">Homepage Rolling Ads (${state.sponsoredAds.length})</h4><button class="btn-amber" style="height:28px;padding:0 10px;font-size:10.5px" data-act="run-ad">+ New Ad</button></div>` +
      state.sponsoredAds.map((ad, ai) => `<div class="store-product-row" style="${ad.hiddenByAdmin ? "border:1px dashed var(--danger)" : ""}">
        <div style="display:flex;align-items:center;gap:8px;min-width:0">
          <img src="${esc(ad.img)}" class="catalog-thumb" alt="">
          <div style="min-width:0"><div style="font-weight:800;font-size:12.5px">${esc(ad.title)} ${ad.hiddenByAdmin ? '<span style="color:var(--danger);font-size:10px">( Hidden)</span>' : ""}</div><div style="font-size:10.5px;color:var(--amber)">${esc(ad.badge)} · ${esc(ad.priceText)}</div></div>
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0">
          <button class="btn-emerald-outline" style="height:28px;padding:0 8px;font-size:10px" data-act="admin-hide-ad" data-i="${ai}">${ad.hiddenByAdmin ? "<i class=\'ph-bold ph-eye\'></i> Unhide" : "<i class=\'ph-fill ph-eye-slash\'></i> Hide"}</button>
          <button class="btn-danger-outline" style="height:28px;padding:0 9px;font-size:10px" data-act="admin-del-ad" data-i="${ai}">Delete</button>
        </div>
      </div>`).join("");
  } else if (sub === "study") {
    body = `<h4 style="font-size:13px;font-weight:800;margin-bottom:6px">Donated PDFs (${state.pastQuestions.length})</h4>` +
      state.pastQuestions.map((pq, pi) => `<div class="store-product-row" style="${pq.hiddenByAdmin ? "border:1px dashed var(--danger)" : ""}">
        <div style="min-width:0"><div style="font-weight:800;font-size:12px">${esc(pq.code)} · ${esc(pq.title)} ${pq.hiddenByAdmin ? '<span style="color:var(--danger);font-size:10px">( Hidden)</span>' : ""}</div><div style="font-size:10.5px;color:var(--text-muted)">${esc(pq.department)} · ${esc(pq.donor)}</div></div>
        <div style="display:flex;gap:4px;flex-shrink:0">
          <button class="btn-emerald-outline" style="height:28px;padding:0 8px;font-size:10px" data-act="admin-hide-pdf" data-i="${pi}">${pq.hiddenByAdmin ? "<i class=\'ph-bold ph-eye\'></i> Unhide" : "<i class=\'ph-fill ph-eye-slash\'></i> Hide"}</button>
          <button class="btn-danger-outline" style="height:28px;padding:0 9px;font-size:10px" data-act="admin-del-pdf" data-i="${pi}">Delete</button>
        </div>
      </div>`).join("") +
      `<h4 style="font-size:13px;font-weight:800;margin:12px 0 6px">CBT Quizzes (${state.cbtQuizzes.length})</h4>` +
      state.cbtQuizzes.map((q, qi) => `<div class="store-product-row">
        <div style="min-width:0"><div style="font-weight:800;font-size:12px">${esc(q.courseCode)} · ${esc(q.title)}</div><div style="font-size:10.5px;color:var(--text-muted)">${(q.questions || []).length} Questions · ${esc(q.author)}</div></div>
        <button class="btn-danger-outline" style="height:28px;padding:0 9px;font-size:10px;flex-shrink:0" data-act="admin-del-cbt" data-i="${qi}">Delete</button>
      </div>`).join("");
  } else if (sub === "customcats") {
    const custom = state.vendors.filter(v => v && v.category && STORE_BASE_CATEGORIES.indexOf(v.category) < 0);
    body = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap"><h4 style="font-size:13px;font-weight:800">Custom Vendor Categories (${custom.length}) · review &amp; clean up</h4></div>` +
      custom.map(v => `<div class="store-product-row" style="${v.hiddenByAdmin ? "border:1px dashed var(--danger)" : ""}">
        <div style="min-width:0">
          <div style="font-weight:800;font-size:12px">${esc(v.name)}</div>
          <div style="font-size:10.5px;color:var(--amber);font-weight:800;margin-top:2px"> ${esc(v.category)}</div>
          <div style="font-size:10px;color:var(--text-muted)">${esc(v.ownerName || v.ownerEmail || "Unknown owner")} · ${esc(v.location || "")}</div>
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0;flex-wrap:wrap">
          <button class="btn-amber" style="height:26px;padding:0 8px;font-size:9.5px" data-act="admin-edit-store-modal" data-v="${v.id}"><i class=\'ph-bold ph-pencil-simple\'></i> Edit</button>
          <button class="btn-emerald-outline" style="height:26px;padding:0 8px;font-size:9.5px" data-act="admin-reset-cat" data-v="${v.id}">Reset to Other</button>
          <button class="btn-danger-outline" style="height:26px;padding:0 8px;font-size:9.5px" data-act="admin-hide-store" data-v="${v.id}">${v.hiddenByAdmin ? "Unhide" : "Hide"}</button>
        </div>
      </div>`).join("") || '<p style="color:var(--text-muted);font-size:12px;padding:8px">No custom categories yet · vendors who pick “Other” and type their own will show up here for review.</p>';
  } else if (sub === "diagnostics") {
    body = renderDiagnosticsTab();
  } else {
    const emails = state.users.map(u => u && u.email).filter(Boolean);
    body = `<div style="padding:10px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--amber);margin-bottom:10px">
      <strong style="font-size:12px;color:var(--amber);display:block;margin-bottom:5px"><i class=\'ph-duotone ph-envelope-simple\'></i> Registered Email List (${emails.length})</strong>
      <div style="font-family:ui-monospace,monospace;font-size:11px;background:var(--bg-solid);padding:7px;border-radius:6px;border:1px solid var(--line-border);max-height:74px;overflow-y:auto;margin-bottom:8px;word-break:break-all">${esc(emails.join(", ")) || "No public accounts registered yet."}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        <button class="btn-emerald-outline" style="height:33px;font-size:11px" data-act="copy-emails"><i class="ph-bold ph-copy"></i><span>Copy All Emails</span></button>
        <button class="btn-amber" style="height:33px;font-size:11px" data-act="broadcast"><i class="ph-bold ph-envelope-simple"></i><span>Email Broadcast Studio</span></button></div></div>
    <div style="padding:10px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--line-border);margin-bottom:10px">
      <strong style="font-size:12px;color:var(--em);display:block;margin-bottom:5px"><i class=\'ph-duotone ph-users\'></i> Registered Users, Editing, Roles &amp; Banning (${state.users.length})</strong>
      ${state.users.map(u => `<div class="store-product-row" style="margin-bottom:5px;${u.banned ? "border:1.5px solid var(--danger);background:rgba(239,68,68,.08)" : ""}">
        <div style="min-width:0">
          <div style="font-weight:800;font-size:12px">${esc(u.name)} ${u.verified ? '<i class=\'ph-fill ph-seal-check\' style="color:var(--em)"></i>' : ""} ${u.banned ? '<span class="role-badge" style="background:var(--danger);color:#fff"> BANNED</span>' : ""}</div>
          <div style="font-size:10.5px;color:var(--text-muted)">${esc(u.email)} · ${esc(u.phone || "")} · ${esc(u.dept || "")}</div>
        </div>
        <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;justify-content:flex-end">
          <span class="role-badge ${u.role}">${u.role === "staff_pending" ? "Pending Staff" : u.role}</span>
          ${u.role === "staff_pending" ? `<button class="btn-amber" style="height:24px;padding:0 7px;font-size:9px" data-act="approve-staff" data-u="${u.id}"><i class="ph-bold ph-check-circle"></i> Approve Staff</button>` : ""}
          <button class="btn-amber" style="height:24px;padding:0 7px;font-size:9.5px" data-act="admin-edit-user" data-u="${u.id}"><i class=\'ph-bold ph-pencil-simple\'></i> Edit</button>
          <button class="btn-danger-outline" style="height:24px;padding:0 7px;font-size:9.5px" data-act="admin-ban-user" data-u="${u.id}">${u.banned ? "✓ Unban" : "<i class=\'ph-fill ph-prohibit\'></i> Ban"}</button>
          <button class="btn-emerald-outline" style="height:24px;padding:0 6px;font-size:9px" data-act="promote" data-u="${u.id}" data-role="student">→ Student</button>
          <button class="btn-emerald-outline" style="height:24px;padding:0 6px;font-size:9px" data-act="promote" data-u="${u.id}" data-role="vendor">→ Vendor</button>
          <button class="btn-emerald-outline" style="height:24px;padding:0 6px;font-size:9px" data-act="promote" data-u="${u.id}" data-role="staff">→ Staff</button>
          <button class="btn-emerald-outline" style="height:24px;padding:0 6px;font-size:9px" data-act="promote" data-u="${u.id}" data-role="sug">→ SUG</button>
          <button class="btn-emerald-outline" style="height:24px;padding:0 6px;font-size:9px" data-act="promote" data-u="${u.id}" data-role="tutor">→ Tutor</button>
          <button class="btn-amber" style="height:24px;padding:0 6px;font-size:9px" data-act="promote" data-u="${u.id}" data-role="admin">→ Admin</button>
          <button class="btn-danger-outline" style="height:24px;padding:0 6px;font-size:9px" data-act="admin-del-user" data-u="${u.id}"><i class=\'ph-bold ph-trash\'></i></button>
        </div></div>`).join("") || '<p style="font-size:11.5px;color:var(--text-muted)">No registered users yet.</p>'}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
      <button class="btn-emerald-outline" style="height:38px" data-act="payments"><i class="ph-bold ph-wallet"></i><span>Payments, Bank &amp; EmailJS Setup</span></button>
      <button class="btn-amber" style="height:38px" data-act="change-pw"><i class="ph-bold ph-key"></i><span>Change Admin Password</span></button>
    </div>
    <div style="padding:10px;border-radius:10px;background:rgba(239,68,68,.1);border:1px solid var(--danger)">
      <strong style="font-size:12px;color:var(--danger);display:block;margin-bottom:4px"><i class=\'ph-fill ph-rocket-launch\'></i> Production Launch Reset</strong>
      <p style="font-size:11px;color:var(--text-sub);margin-bottom:8px">Keep showcase placeholders for your demo! When 50 real vendors have onboarded, tap below to clear demo placeholders.</p>
      <button class="btn-danger-outline wide-btn" data-act="confirm-wipe"><i class="ph-bold ph-trash"></i><span>Clear All Demo Data (Go 100% Live)</span></button></div>`;
  }
  return `<div class="market-control-bar">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div><strong style="font-size:16px;color:var(--amber);display:block"><i class=\'ph-fill ph-crown\'></i> De-Ade Super Admin Moderation Center</strong>
      <span style="font-size:11.5px;color:var(--text-muted)">Full control over stores, products, reviews, events, ads, and roles</span></div>
      <div style="display:flex;gap:6px">
        <button class="btn-emerald-outline" style="height:32px;padding:0 10px" data-act="sync-cloud"><i class="ph-bold ph-cloud-arrow-up"></i><span>Sync Cloud</span></button>
        <button class="btn-amber" style="height:32px;padding:0 10px" data-act="tab" data-tab="market"><span>View Market</span></button>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:6px;margin-bottom:8px">
      ${[["Stores", state.vendors.length, "stores"], ["Products", totalProducts, "products"], ["Reviews", totalReviews, "reviews"], ["Events", state.events.length, "events"], ["Ads", state.sponsoredAds.length, "ads"], ["Users", state.users.length, "users"]]
        .map(s => `<button type="button" class="admin-stat-chip" data-act="admin-insight" data-kind="${s[2]}" title="Tap for full ${s[0]} details &amp; admin actions"><div style="font-size:17px;font-weight:800;color:var(--amber)">${s[1]}</div><div style="font-size:10px;color:var(--text-muted);font-weight:700">${s[0]} ▾</div></button>`).join("")}
    </div>
    <div class="smart-row">
      <button class="filter-pill ${sub === "stores" ? "active" : ""}" data-act="admin-sub" data-sub="stores"><i class=\'ph-duotone ph-storefront\'></i> Stores &amp; Products</button>
      <button class="filter-pill ${sub === "reviews" ? "active" : ""}" data-act="admin-sub" data-sub="reviews"><i class=\'ph-duotone ph-chat-circle\'></i> Reviews (${totalReviews})</button>
      <button class="filter-pill ${sub === "events" ? "active" : ""}" data-act="admin-sub" data-sub="events"><i class=\'ph-duotone ph-confetti\'></i> Events &amp; Ads</button>
      <button class="filter-pill ${sub === "study" ? "active" : ""}" data-act="admin-sub" data-sub="study"><i class=\'ph-duotone ph-graduation-cap\'></i> PDFs &amp; CBTs</button>
      <button class="filter-pill ${sub === "users" ? "active" : ""}" data-act="admin-sub" data-sub="users"><i class=\'ph-duotone ph-users\'></i> Users &amp; Launch</button>
      <button class="filter-pill ${sub === "diagnostics" ? "active" : ""}" data-act="admin-sub" data-sub="diagnostics"><i class="ph-duotone ph-chart-line-up"></i> Diagnostics</button>
      <button class="filter-pill ${sub === "customcats" ? "active" : ""}" data-act="admin-sub" data-sub="customcats"><i class=\'ph-bold ph-tag\'></i> Custom (${state.vendors.filter(v => v && v.category && STORE_BASE_CATEGORIES.indexOf(v.category) < 0).length})</button>
    </div>
  </div>
  <div>${body}</div>`;
}

function userByIdOrEmail(id, email) {
  const em = String(email || "").toLowerCase();
  return state.users.find(u => u && ((id && u.id === id) || (em && (u.email || "").toLowerCase() === em))) || null;
}

export function openAdminInsight(kind) {
  if (!isAdmin()) { Sound.err(); toast("Admins only"); return; }
  Sound.tone(560, .04);
  let title = "", body = "";
  const rowOpen = '<div class="store-product-row" style="margin-bottom:6px">';
  if (kind === "stores") {
    title = "<i class=\'ph-duotone ph-storefront\'></i> Stores (" + state.vendors.length + ") · Admin Insight";
    body = state.vendors.map(v => {
      const owner = userByIdOrEmail(v.ownerId, v.ownerEmail);
      const hidden = !!v.hiddenByAdmin;
      return rowOpen + '<div style="display:flex;align-items:center;gap:8px;min-width:0">'
        + '<img src="' + esc(v.avatarUrl || DEFAULT_AVATAR) + '" class="catalog-thumb" loading="lazy" onerror="this.style.visibility=\'hidden\'" alt="">'
        + '<div style="min-width:0">'
        + '<div style="font-weight:800;font-size:12px">' + esc(v.name) + (v.verified ? ' <span style="color:var(--em);font-size:10px">✓ VERIFIED</span>' : "") + (hidden ? ' <span style="color:var(--danger);font-size:10px"> HIDDEN</span>' : "") + '</div>'
        + '<div style="font-size:10px;color:var(--text-muted)">' + esc(v.location) + ' · ' + esc(v.category || "Store") + ' · ' + (v.catalog || []).length + ' products' + (v.isExample === true ? ' · Example listing' : ' · ★ ' + esc(v.rating)) + '</div>'
        + '<div style="font-size:10px;color:var(--text-muted)">Owner: ' + esc((owner && owner.name) || v.ownerName || "Demo / Seed Store") + (owner ? ' · ' + esc(owner.email) : (v.ownerEmail ? ' · ' + esc(v.ownerEmail) : "")) + '</div>'
        + '</div></div>'
        + '<div style="display:flex;gap:4px;flex-shrink:0;flex-wrap:wrap">'
        + '<button class="btn-emerald-outline" style="height:26px;padding:0 7px;font-size:9.5px" data-act="store" data-v="' + v.id + '">Open</button>'
        + '<button class="btn-amber" style="height:26px;padding:0 7px;font-size:9.5px" data-act="admin-verify-store" data-v="' + v.id + '">' + (v.verified ? "Unverify" : "Verify") + '</button>'
        + '<button class="btn-danger-outline" style="height:26px;padding:0 7px;font-size:9.5px" data-act="admin-hide-store" data-v="' + v.id + '">' + (hidden ? "Unhide" : "Hide") + '</button>'
        + '</div></div>';
    }).join("") || '<p style="color:var(--text-muted);font-size:12px">No stores yet.</p>';
  } else if (kind === "products") {
    const rows = [];
    state.vendors.forEach(v => (v.catalog || []).forEach(p => rows.push({ v, p })));
    title = "<i class=\'ph-duotone ph-package\'></i> Products (" + rows.length + ") · Admin Insight";
    body = rows.map(({ v, p }) => rowOpen + '<div style="display:flex;align-items:center;gap:8px;min-width:0">'
      + '<img src="' + esc(p.img || v.photoUrl || DEFAULT_AVATAR) + '" class="catalog-thumb" loading="lazy" onerror="this.style.visibility=\'hidden\'" alt="">'
      + '<div style="min-width:0;max-width:210px">'
      + '<div style="font-weight:800;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(p.name) + '</div>'
      + '<div style="font-size:10px;color:var(--text-muted)">' + esc(v.name) + ' · ' + naira(p.price) + (p.oldPrice ? ' <s>' + naira(p.oldPrice) + '</s>' : "") + '</div>'
      + '<div style="font-size:10px;color:var(--text-muted)">' + (p.outOfStock ? '⛔ OOS · ' : '') + (Number(p.discountPct) > 0 ? p.discountPct + '% off · ' : '') + (p.hiddenByAdmin ? '<i class=\'ph-fill ph-eye-slash\'></i> hidden · ' : '') + likeCountFor(p.id) + ' <i class=\'ph-fill ph-heart\'></i></div>'
      + '</div></div>'
      + '<div style="display:flex;gap:4px;flex-shrink:0">'
      + '<button class="btn-emerald-outline" style="height:26px;padding:0 7px;font-size:9.5px" data-act="product" data-v="' + v.id + '" data-p="' + p.id + '">View</button>'
      + '<button class="btn-amber" style="height:26px;padding:0 7px;font-size:9.5px" data-act="admin-quick-prod" data-v="' + v.id + '" data-p="' + p.id + '">Manage</button>'
      + '</div></div>').join("") || '<p style="color:var(--text-muted);font-size:12px">No products yet.</p>';
  } else if (kind === "reviews") {
    const rows = [];
    state.vendors.forEach(v => {
      (v.reviews || []).forEach((r, ri) => rows.push({ tag: "STORE", where: v.name, r, act: "admin-hide-store-rev", v: v.id, p: "", i: ri }));
      (v.catalog || []).forEach(p => (p.prodReviews || []).forEach((r, ri) => rows.push({ tag: "PRODUCT", where: (p.name || "?") + " (" + v.name + ")", r, act: "admin-hide-prod-rev", v: v.id, p: p.id, i: ri })));
    });
    title = "<i class=\'ph-duotone ph-chat-circle\'></i> Reviews (" + rows.length + ") · Moderation Insight";
    body = rows.map(x => rowOpen + '<div style="min-width:0">'
      + '<div style="font-size:9px;color:var(--amber);font-weight:800">' + x.tag + ' REVIEW · ' + esc(x.where) + (x.r.hiddenByAdmin ? ' ·  HIDDEN' : '') + '</div>'
      + '<div style="font-weight:800;font-size:11px">' + esc(cleanReviewerName(x.r.user)) + ' · ' + "★".repeat(x.r.stars || 5) + '</div>'
      + '<div style="font-size:11px;color:var(--text-sub);word-break:break-word">' + esc(x.r.text) + '</div></div>'
      + '<div style="display:flex;gap:4px;flex-shrink:0">'
      + '<button class="btn-emerald-outline" style="height:26px;padding:0 7px;font-size:9px" data-act="' + x.act + '" data-v="' + x.v + '"' + (x.p ? ' data-p="' + x.p + '"' : '') + ' data-i="' + x.i + '">' + (x.r.hiddenByAdmin ? 'Unhide' : 'Hide') + '</button>'
      + '</div></div>').join("") || '<p style="color:var(--text-muted);font-size:12px">No reviews yet.</p>';
  } else if (kind === "events") {
    title = "<i class=\'ph-duotone ph-confetti\'></i> Pulse Events (" + state.events.length + ") · Admin Insight";
    body = state.events.map(ev => rowOpen + '<div style="min-width:0">'
      + '<div style="font-weight:800;font-size:12px">' + esc(ev.title) + (ev.hiddenByAdmin ? ' <span style="color:var(--danger);font-size:10px"> HIDDEN</span>' : '') + '</div>'
      + '<div style="font-size:10.5px;color:var(--text-muted)">' + esc(ev.date) + ' · ' + esc(ev.venue) + '</div></div>'
      + '<div style="display:flex;gap:4px;flex-shrink:0">'
      + '<button class="btn-amber" style="height:26px;padding:0 7px;font-size:9.5px" data-act="edit-event" data-e="' + ev.id + '"><i class=\'ph-bold ph-pencil-simple\'></i> Edit</button>'
      + '<button class="btn-emerald-outline" style="height:26px;padding:0 7px;font-size:9.5px" data-act="admin-hide-event" data-e="' + ev.id + '">' + (ev.hiddenByAdmin ? 'Unhide' : 'Hide') + '</button>'
      + '</div></div>').join("") || '<p style="color:var(--text-muted);font-size:12px">No events yet.</p>';
  } else if (kind === "ads") {
    title = "<i class=\'ph-duotone ph-megaphone\'></i> Rolling Ads (" + state.sponsoredAds.length + ") · Admin Insight";
    body = state.sponsoredAds.map((ad, ai) => rowOpen + '<div style="display:flex;align-items:center;gap:8px;min-width:0">'
      + '<img src="' + esc(ad.img) + '" class="catalog-thumb" onerror="this.style.visibility=\'hidden\'" alt="">'
      + '<div style="min-width:0">'
      + '<div style="font-weight:800;font-size:12px">' + esc(ad.title) + (ad.hiddenByAdmin ? ' <span style="color:var(--danger);font-size:10px"> HIDDEN</span>' : '') + '</div>'
      + '<div style="font-size:10px;color:var(--amber)">' + esc(ad.badge) + ' · ' + esc(ad.priceText) + '</div>'
      + '<div style="font-size:10px;color:var(--text-muted)">' + esc(ad.sub || "") + '</div>'
      + '</div></div>'
      + '<button class="btn-emerald-outline" style="height:26px;padding:0 7px;font-size:9.5px;flex-shrink:0" data-act="admin-hide-ad" data-i="' + ai + '">' + (ad.hiddenByAdmin ? 'Unhide' : 'Hide') + '</button>'
      + '</div>').join("") || '<p style="color:var(--text-muted);font-size:12px">No ads running.</p>';
  } else if (kind === "users") {
    const roleCounts = {};
    state.users.forEach(u => { if (!u) return; const r = u.role || "student"; roleCounts[r] = (roleCounts[r] || 0) + 1; });
    const summary = Object.keys(roleCounts).map(r => '<span class="role-badge ' + r + '">' + r + ': ' + roleCounts[r] + '</span>').join(" ");
    title = "<i class=\'ph-duotone ph-users\'></i> Registered Users (" + state.users.length + ") · Usage Insight";
    body = '<div style="margin-bottom:8px;display:flex;gap:5px;flex-wrap:wrap">' + (summary || '<span style="font-size:11px;color:var(--text-muted)">No role data</span>') + '</div>'
      + state.users.map(u => {
        const joined = u.joinedAt ? new Date(u.joinedAt).toLocaleDateString() : "—";
        const stores = (u.ownedStoreIds || []).length;
        const saved = u.savedProducts ? Object.keys(u.savedProducts).length : 0;
        const follows = u.followedVendors ? Object.keys(u.followedVendors).length : 0;
        return rowOpen + '<div style="min-width:0">'
          + '<div style="font-weight:800;font-size:12px">' + esc(u.name) + (u.verified ? ' <i class=\'ph-fill ph-seal-check\' style="color:var(--em)"></i>' : '') + (u.banned ? ' <span style="color:var(--danger);font-size:10px"> BANNED</span>' : '') + '</div>'
          + '<div style="font-size:10px;color:var(--text-muted)">' + esc(u.email) + ' · ' + esc(u.phone || "") + '</div>'
          + '<div style="font-size:10px;color:var(--text-muted)">' + esc(u.dept || "") + ' · ' + esc(u.level || "") + ' · Joined ' + esc(joined) + ' · ' + stores + ' store(s) · ' + saved + ' saved · ' + follows + ' follows</div>'
          + '</div>'
          + '<div style="display:flex;gap:4px;flex-shrink:0;align-items:center;flex-wrap:wrap;justify-content:flex-end">'
          + '<span class="role-badge ' + esc(u.role || "student") + '">' + esc(u.role === "staff_pending" ? "Pending Staff" : (u.role || "student")) + '</span>'
          + (u.role === "staff_pending" ? '<button class="btn-amber" style="height:24px;padding:0 7px;font-size:10px" data-act="approve-staff" data-u="' + u.id + '">Approve Staff</button>' : '')
          + '<button class="btn-amber" style="height:24px;padding:0 7px;font-size:10px" data-act="admin-edit-user" data-u="' + u.id + '"><i class=\'ph-bold ph-pencil-simple\'></i> Edit</button>'
          + '<button class="btn-danger-outline" style="height:24px;padding:0 7px;font-size:10px" data-act="admin-ban-user" data-u="' + u.id + '">' + (u.banned ? "Unban" : "Ban") + '</button>'
          + '</div></div>';
      }).join("") || '<p style="color:var(--text-muted);font-size:12px">No registered users yet.</p>';
  } else { return; }
  openModal(`${modalHead(title, "ph-chart-bar")}
    <p style="font-size:11px;color:var(--text-muted);margin-bottom:10px">Live snapshot from the current De-Ade database · tap any action to manage it right here.</p>
    <div style="max-height:62vh;overflow-y:auto;margin-bottom:10px">${body}</div>
    <button class="btn-amber wide-btn" data-act="tab" data-tab="admin"><i class="ph-bold ph-arrow-left"></i><span>Back to Admin Center</span></button>`, false);
}

export function openBroadcast() {
  if (!isAdmin()) { Sound.err(); toast("Admins only"); return; }
  const emails = state.users.map(u => u && u.email).filter(Boolean).join(",");
  const emailsList = emails ? emails.split(",") : [];
  const accts = (state.payConfig.broadcastAccounts || []).filter(a => a && a.email && a.serviceId && a.publicKey);
  const monthKey = new Date().toISOString().slice(0, 7);
  const thisMonthSent = accts.reduce((n, a) => n + ((a.sentKey === monthKey) ? Number(a.sentCount || 0) : 0), 0);
  const massCapacity = accts.length * 200;
  const accountsText = accts.map(a => [a.email, a.serviceId, a.publicKey, a.templateId || ""].join(" | ")).join("\n");
  openModal(`${modalHead("Email Broadcast Studio", "ph-envelope-simple")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Compose once, then send to every registered email address through your mail client (BCC).</p>
    <div class="form-group"><label>Quick Template</label><select id="bcTemplate" class="form-control">
      <option value="update"><i class=\'ph-duotone ph-megaphone\'></i> App Update / New Feature</option><option value="event"><i class=\'ph-duotone ph-confetti\'></i> Upcoming Campus Event</option>
      <option value="promo"><i class=\'ph-fill ph-fire\'></i> Vendor Discount Blast</option><option value="study"><i class=\'ph-duotone ph-graduation-cap\'></i> Exam / CBT Reminder</option>
      <option value="blank">📝 Blank</option></select></div>
    <div class="form-group"><label>Subject</label><input id="bcSubject" class="form-control" value="De-Ade (Digital Adelabu) · Campus Update"></div>
    <div class="form-group"><label>Message Body</label><textarea id="bcBody" class="form-control" rows="7">Hi UniAbuja family 👋

Welcome to De-Ade (Digital Adelabu) · Your Campus Market in Your Pocket!
• Browse verified student stores, watch product videos & order directly on WhatsApp
• Onboard your campus store for FREE

Open the app: https://de-ade.vercel.app
Reply Desk: ${SUPPORT_EMAIL}</textarea></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button class="btn-amber" style="height:42px" data-act="send-broadcast"><i class="ph-bold ph-paper-plane-tilt"></i><span>Open in Mail App</span></button>
      <button class="btn-emerald-outline" style="height:42px" data-act="copy-emails"><i class="ph-bold ph-copy"></i><span>Copy Address List</span></button></div>
    <hr style="margin:14px 0;border:0;border-top:1px dashed var(--line-border)">
    <strong style="font-size:12.5px;color:var(--em);display:block;margin-bottom:4px"><i class=\'ph-duotone ph-globe\'></i> EmailJS Mass Broadcast · ${massCapacity}/month (200 × ${accts.length} account${accts.length === 1 ? "" : "s"} connected)</strong>
    <p style="font-size:11px;color:var(--text-sub);margin-bottom:8px">EmailJS free tier sends <b>200 emails/month per Gmail account</b>. Create sender Gmail accounts (e.g. <b>de.ade.reply1@gmail.com</b> … <b>de.ade.reply5@gmail.com</b>), connect each to EmailJS (free), then paste their credentials below — this hub rotates accounts automatically so you can reach 1,000+ users per month.</p>
    <div style="padding:8px 10px;border-radius:8px;background:var(--bg-elevated);border:1px solid var(--line-border);font-size:10.5px;color:var(--text-muted);margin-bottom:8px"><i class=\'ph-duotone ph-envelope-simple\'></i> Registered recipients: <b>${emailsList.length}</b> · Sender accounts: <b>${accts.length}</b> · Sent this month: <b>${thisMonthSent}</b> / ${massCapacity}</div>
    <div class="form-group"><label>Sender Accounts — one per line: <b>email | service_id | public_key | template_id (optional)</b></label><textarea id="emaAccounts" rows="4" class="form-control" style="font-family:ui-monospace,monospace;font-size:11px;white-space:pre" placeholder="de.ade.reply1@gmail.com | service_abc123 | AbCdEfGhIjKlMnOp | template_xyz   (template optional)">${esc(accountsText)}</textarea></div>
    <button class="btn-emerald-outline wide-btn" style="margin-bottom:8px" data-act="save-broadcast-accounts"><i class="ph-bold ph-floppy-disk"></i><span>Save Sender Accounts</span></button>
    <button class="btn-amber wide-btn" id="emaSendBtn" data-act="send-mass-broadcast"><i class="ph-bold ph-paper-plane-tilt"></i><span><i class=\'ph-fill ph-rocket-launch\'></i> Send to ${emailsList.length} registered users</span></button>
    <div id="emaProgress" style="font-size:11px;color:var(--em);font-weight:700;margin-top:6px;display:none"></div>`, false);
}

export function saveBroadcastAccounts() {
  if (!isAdmin()) { Sound.err(); toast("Admins only"); return; }
  const raw = ((($("emaAccounts") || {}).value) || "").trim();
  const prev = state.payConfig.broadcastAccounts || [];
  const prevByEmail = {};
  prev.forEach(a => { if (a && a.email) prevByEmail[String(a.email).toLowerCase()] = a; });
  const out = [];
  raw.split("\n").forEach(line => {
    const parts = line.split("|").map(s => s.trim()).filter(Boolean);
    if (parts.length < 3) return;
    const email = parts[0].toLowerCase();
    const serviceId = parts[1], publicKey = parts[2], templateId = parts[3] || "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    const old = prevByEmail[email];
    out.push({ email, serviceId, publicKey, templateId, sentKey: old && old.sentKey ? old.sentKey : "", sentCount: old && old.sentCount ? old.sentCount : 0 });
  });
  state.payConfig.broadcastAccounts = out;
  state._siteConfigDirty = true;
  persist();
  Sound.chime();
  toast("💾 Saved " + out.length + " sender account" + (out.length === 1 ? "" : "s") + " · capacity " + (out.length * 200) + " email/month");
  closeModal(); openBroadcast();
}

export async function sendMassBroadcast() {
  if (!isAdmin()) { Sound.err(); toast("Admins only"); return; }
  const accts = (state.payConfig.broadcastAccounts || []).filter(a => a && a.email && a.serviceId && a.publicKey);
  if (!accts.length) { Sound.err(); toast("Save at least one sender account first"); return; }
  const g = id => ((($(id) || {}).value) || "").trim();
  const subject = g("bcSubject") || "De-Ade · Announcement";
  const body = g("bcBody");
  if (!body) { Sound.err(); toast("Write a message body first"); return; }
  const recipients = state.users.map(u => u && u.email).filter(Boolean);
  if (!recipients.length) { toast("No registered users to email yet"); return; }
  const monthKey = new Date().toISOString().slice(0, 7);
  accts.forEach(a => { if (a.sentKey !== monthKey) { a.sentKey = monthKey; a.sentCount = 0; } });
  const LIMIT = 200;
  const prog = $("emaProgress"); const btn = $("emaSendBtn");
  if (prog) { prog.style.display = "block"; prog.textContent = "Preparing broadcast for " + recipients.length + " recipients…"; }
  if (btn) { btn.disabled = true; btn.style.opacity = ".6"; }
  let qi = 0, sent = 0, failed = 0;
  for (let ai = 0; ai < accts.length && qi < recipients.length; ai++) {
    const a = accts[ai];
    const remaining = LIMIT - Number(a.sentCount || 0);
    for (let k = 0; k < remaining && qi < recipients.length; k++, qi++) {
      const email = recipients[qi];
      const tpl = (a.templateId || state.payConfig.emailjsTemplateId || EMAILJS_DEFAULTS.templateId).trim();
      try {
        const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            service_id: a.serviceId,
            template_id: tpl,
            user_id: a.publicKey,
            template_params: {
              to_email: email,
              email: email,
              to_name: "De-Ade Family",
              message: body,
              subject: subject,
              reply_to: SUPPORT_EMAIL,
              link: "https://de-ade.vercel.app/"
            }
          })
        });
        if (res.ok) { sent++; a.sentCount = (Number(a.sentCount) || 0) + 1; } else { failed++; }
      } catch (e) { failed++; }
      if (prog) prog.textContent = "Sending… " + sent + " sent · " + failed + " failed · " + (recipients.length - qi - 1) + " left · via " + a.email;
      await new Promise(r => setTimeout(r, 120));
    }
  }
  state._siteConfigDirty = true;
  persist();
  state.payConfig.broadcastAccounts = accts;
  sSet("de_ade_pay_config_v26", JSON.stringify(state.payConfig));
  if (prog) prog.textContent = "<i class=\'ph-fill ph-check-circle\'></i> Done: " + sent + " sent · " + failed + " failed · " + (recipients.length - qi) + " unsent (monthly limits). Capacity renews next month.";
  if (btn) { btn.disabled = false; btn.style.opacity = "1"; }
  Sound.chime();
  toast(" Broadcast: " + sent + " sent · " + failed + " failed");
}

export function sendBroadcast() {
  const g = id => ((($(id) || {}).value) || "").trim();
  const emails = state.users.map(u => u && u.email).filter(Boolean).join(",");
  location.href = "mailto:" + SUPPORT_EMAIL + "?bcc=" + encodeURIComponent(emails) + "&subject=" + encodeURIComponent(g("bcSubject")) + "&body=" + encodeURIComponent(g("bcBody"));
  Sound.chime(); toast("Opening your mail client…");
}

export function applyBroadcastTemplate(k) {
  const s = $("bcSubject"), b = $("bcBody"); if (!s || !b) return;
  const T = {
    update: ["De-Ade (Digital Adelabu) · Campus Update", "Hi UniAbuja family 👋\n\nWelcome to De-Ade (Digital Adelabu) · Your Campus Market in Your Pocket!\n• Browse verified student stores & order directly on WhatsApp\n• Onboard your campus store for FREE\n\nOpen the app: https://de-ade.vercel.app"],
    event: ["<i class=\'ph-duotone ph-confetti\'></i> Happening on Campus · De-Ade Pulse", "Hi UniAbuja family <i class=\'ph-duotone ph-confetti\'></i>\n\nA new event just landed on De-Ade Pulse.\n\nEVENT: \nDATE: \nTIME: \nVENUE: \n\nOpen De-Ade Pulse for full details."],
    promo: ["<i class=\'ph-fill ph-fire\'></i> Student Vendor Discounts Live Now on De-Ade", "Hi UniAbuja family <i class=\'ph-fill ph-fire\'></i>\n\nVerified student vendors are running discounts right now on De-Ade Market!"],
    study: ["<i class=\'ph-duotone ph-graduation-cap\'></i> Exam / CBT Reminder from De-Ade Study Hub", "Hi UniAbuja family <i class=\'ph-duotone ph-graduation-cap\'></i>\n\nPractise timed CBTs and download department past questions inside De-Ade Study Hub."],
    blank: ["De-Ade · UniAbuja Announcement", ""]
  };
  const t = T[k] || T.update; s.value = t[0]; b.value = t[1];
}

export function promoteUser(uid, role) {
  if (!isAdmin()) return;
  const u = state.users.find(x => x.id === uid); if (!u) return;
  u.role = role;
  if (role === "staff") u.staffApproved = true;
  if (role === "staff_pending") u.staffApproved = false;
  if (role === "admin") u.adminPromotedSig = polyDigest(u.id + "::admin-grant", "de-ade-master-v26");
  u.roleSig = signSessionRole(u.id, u.email, role, u.pw);
  persist(); Sound.chime(); toast(u.name + " role updated to " + role); renderStage();
}

export function approveStaffUser(uid) {
  if (!isAdmin()) return;
  const u = state.users.find(x => x && x.id === uid);
  if (!u) return;
  if (u.role !== "staff_pending" && u.role !== "staff") { toast("That account is not a pending staff registration"); return; }
  u.role = "staff";
  u.staffApproved = true;
  u.roleSig = signSessionRole(u.id, u.email, "staff", u.pw);
  persist(); Sound.chime();
  toast("✓ " + u.name + " approved as Staff / Lecturer");
  closeModal(); renderStage();
}

export function confirmWipe() {
  if (!isAdmin()) return;
  openModal(`${modalHead("<i class=\'ph-fill ph-warning\'></i> Wipe All Demo Data?", "ph-warning-octagon")}
    <div style="padding:12px;border-radius:10px;background:rgba(239,68,68,.12);border:1.5px solid var(--danger);margin-bottom:14px">
      <div style="font-weight:800;font-size:14px;margin-bottom:4px">This clears demo stores, events, ads and notifications.</div>
      <p style="font-size:12px;color:var(--text-sub);line-height:1.5">Accounts and payment config are kept.</p></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button class="btn-emerald-outline" style="height:40px" data-act="close-modal"><span>Cancel</span></button>
      <button class="btn-danger-outline" style="height:40px;background:var(--danger);color:#fff;font-weight:800" data-act="do-wipe"><i class="ph-bold ph-trash"></i><span>Yes, Go Live</span></button></div>`, false);
}

export function doWipe() {
  sSet("de_ade_examples_hidden", "true");
  state.vendors = []; state.events = []; state.sponsoredAds = []; state.notifications = [];
  state.myVendorId = null; state.ownedStoreIds = []; state.ownedEventIds = []; state.cartItems = [];
  persist(); closeModal(); Sound.chime();
  toast(" Demo data cleared");
  state.roleMode = "student"; state.activeTab = "market"; renderStage();
}
