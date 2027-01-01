import { APP_VERSION, DEFAULT_ORDER_WA, EMAILJS_DEFAULTS, UI_TAB_STICKY_MS } from "./config.js";
import { DEFAULT_ABOUT, DEFAULT_PULSE_NOTICES, DEFAULT_PULSE_POLLS, DEFAULT_SUG_SLIDES, DEFAULT_TUTOR_PROFILE, seedAds, seedEvents, seedPdfs, seedQuizzes, seedUsers, seedVendors } from "./seeds.js";
import { sGet, sJSON, sSet } from "./utils.js";
import { pushCloud } from "./cloud.js";
import { signSessionRole, verifySessionIntegrity } from "./auth.js";

export const state = {
  appVersion: APP_VERSION,
  theme: sGet("de_ade_theme_mode") || "light",
  soundEnabled: sGet("de_ade_sound_enabled") !== "false",
  wallpaper3d: sGet("de_ade_3d_wallpaper") === "true",
  mobilePreview: false,
  cloudSyncEnabled: sGet("de_ade_cloud_sync_v26") !== "false",
  diagEnabled: sGet("de_ade_diag_optout") !== "true",
  diagRange: "7d",
  diagExcludeAdmin: true,
  diagLoading: false,
  diagError: "",
  diagRows: [],
  diagLastFetched: 0,

  activeTab: "market", prevTab: "market", roleMode: "student", forceCreateNewStore: false,
  adminSubTab: "stores", tourStep: 0,

  users: sJSON("de_ade_registered_users_master", null) || seedUsers(),
  currentUser: verifySessionIntegrity(sJSON("de_ade_session_v26", null)),
  authModalMode: "signin",
  authPortalGroup: "student",
  nonStudentOpen: false,
  loginFailCount: 0,
  loginLockUntil: 0,

  forgotPwStep: 0,
  forgotPwEmail: "",
  forgotPwCodeHash: "",
  forgotPwResendAt: 0,

  vendors: sJSON("de_ade_vendors_v26", null) || seedVendors(),
  events: sJSON("de_ade_events_v26", null) || seedEvents(),
  sponsoredAds: sJSON("de_ade_sponsored_ads_v26", null) || seedAds(),
  pastQuestions: sJSON("de_ade_pdf_bank_v26", null) || seedPdfs(),
  cbtQuizzes: sJSON("de_ade_cbt_quizzes_v26", null) || seedQuizzes(),
  studyReminders: sJSON("de_ade_study_reminders_v26", null) || [],
  tutorProfile: sJSON("de_ade_tutor_profile_v26", null) || JSON.parse(JSON.stringify(DEFAULT_TUTOR_PROFILE)),
  pulseNotices: sJSON("de_ade_pulse_notices", null) || JSON.parse(JSON.stringify(DEFAULT_PULSE_NOTICES)),
  sugSlides: sJSON("de_ade_sug_slides_v1", null) || JSON.parse(JSON.stringify(DEFAULT_SUG_SLIDES)),
  pulsePolls: sJSON("de_ade_pulse_polls", null) || JSON.parse(JSON.stringify(DEFAULT_PULSE_POLLS)),
  aboutStory: sGet("de_ade_about_story") || DEFAULT_ABOUT,
  notifications: sJSON("de_ade_notifications_v26", null) || [],

  myVendorId: sGet("de_ade_my_vendor_id") || null,
  ownedStoreIds: sJSON("de_ade_owned_store_ids", []),
  ownedEventIds: sJSON("de_ade_owned_event_ids", []),
  deletedEventIds: sJSON("de_ade_deleted_event_ids", []),
  eventCreateCredits: Number(sGet("de_ade_event_create_credits") || 0),
  productCreateCredits: Number(sGet("de_ade_product_credits") || 0),
  adCampaignCredits: Number(sGet("de_ade_ad_campaign_credits") || 0),
  extraStoreCredits: Number(sGet("de_ade_extra_store_credits") || 0),
  extraImageSlots: Number(sGet("de_ade_extra_img_slots") || 0),
  videoUploadPassUntil: Number(sGet("de_ade_video_pass_until") || 0),
  unlockedSecondAddress: sJSON("de_ade_unlocked_addr2", {}),
  pendingPayments: sJSON("de_ade_pending_payments_v26", []),
  selectedDonateAmt: 2000,
  payConfig: normalizePayConfig(Object.assign({
    paystackPublic: "", flutterwavePublic: "",
    opayAccount: "9017639070", opayName: "Digital Adelabu Ventures",
    kudaAccount: "", kudaName: "",
    hostedPayLink: "", supportPhone: DEFAULT_ORDER_WA,
    emailjsServiceId: EMAILJS_DEFAULTS.serviceId,
    emailjsTemplateId: EMAILJS_DEFAULTS.templateId,
    emailjsPublicKey: EMAILJS_DEFAULTS.publicKey,
    welcomeTemplateId: "iu67ykj"
  }, sJSON("de_ade_pay_config_v26", null) || {})),

  followedVendors: sJSON("de_ade_follows", {}),
  followedTutor: sGet("de_ade_follow_tutor_v26") === "true",
  savedProducts: sJSON("de_ade_saved_v26", {}),
  productLikesCount: sJSON("de_ade_prod_likes_count_v26", null) || {},
  offlineVault: sJSON("de_ade_offline_vault", {}),
  cartItems: sJSON("de_ade_cart_v26", []),

  searchQuery: "", searchFocused: false, marketCategory: "All", priceSort: "none", minPrice: "", maxPrice: "", locFilter: "all",
  eventCategoryFilter: "All",
  studySubTab: "hub", pdfDeptFilter: "All Departments",
  mapSubTab: "boxes", mapZoneFilter: "all", mapPinTypeFilter: "all", mapSearchQuery: "", mapLayerStyle: "satellite",
  pinningStallMode: false, mapSoloStoreId: null, mapSoloLandmarkId: null,

  activeProductMediaMode: "0", prodCarouselIndex: 0, prodCarouselPaused: false, adCarouselIndex: 0, selectedProductVariant: "", tempProdStars: 0, tempStoreStars: 0, editingProdReview: false, editingStoreReview: false, savedDraftComment: "",
  pendingAuthAction: null, pendingAuthMessage: "", pendingFollowId: null,
  activeCbtQuizId: null, cbtAnswers: {}, cbtSubmitted: false, cbtTimeRemaining: 0,
  editingEventId: null, tempEventPhoto: null, tempAdminProdImg: null, tempEventVolunteerRoles: ["Protocol", "Media / Photography", "Ushering"],
  tempNewStoreAvatar: null, tempNewStoreCover: null, tempUploadedProductPics: [], tempUploadedProductVideo: "", tempUploadedMediaItems: [],
  tempAdPhoto: null, tempTutorResultImg: null, tempDonatedPdfDataUrl: "", tempDonatedPdfFileName: "", tempBankProof: "",

  aiPrompts: [
    { id: "aip1", niche: "Food & Snacks (Jollof, Shawarma, Chin-Chin)", prompt: "Keep my exact food dish from the attached photo intact, place it in a 1:1 square frame on a warm dark wooden table with golden side-lighting, subtle steam, and 4K commercial food photography." },
    { id: "aip2", niche: "Wigs, Fashion & Shoes", prompt: "Remove the hostel background from the attached photo and place this exact item in a 1:1 square frame inside a luxury boutique with warm champagne spotlights and studio depth of field." },
    { id: "aip3", niche: "Gadgets & Accessories", prompt: "Place the exact gadget from the attached photo in a 1:1 square frame onto a dark matte podium with emerald and warm amber rim lighting and crisp commercial studio shadows." }
  ]
};

export function syncAccountStateToUser() {
  if (!state.currentUser) return;
  const uid = state.currentUser.id;
  const uem = (state.currentUser.email || "").toLowerCase();
  const snap = {
    myVendorId: state.myVendorId || null,
    ownedStoreIds: Array.isArray(state.ownedStoreIds) ? state.ownedStoreIds.slice() : [],
    ownedEventIds: Array.isArray(state.ownedEventIds) ? state.ownedEventIds.slice() : [],
    savedProducts: Object.assign({}, state.savedProducts || {}),
    followedVendors: Object.assign({}, state.followedVendors || {}),
    followedTutor: !!state.followedTutor,
    offlineVault: Object.assign({}, state.offlineVault || {}),
    cartItems: Array.isArray(state.cartItems) ? state.cartItems.slice() : [],
    studyReminders: Array.isArray(state.studyReminders) ? state.studyReminders.slice() : [],
    eventCreateCredits: Number(state.eventCreateCredits || 0),
    productCreateCredits: Number(state.productCreateCredits || 0),
    adCampaignCredits: Number(state.adCampaignCredits || 0),
    extraStoreCredits: Number(state.extraStoreCredits || 0),
    extraImageSlots: Number(state.extraImageSlots || 0),
    videoUploadPassUntil: Number(state.videoUploadPassUntil || 0),
    unlockedSecondAddress: Object.assign({}, state.unlockedSecondAddress || {})
  };
  Object.assign(state.currentUser, snap);
  state.currentUser.roleSig = signSessionRole(state.currentUser.id, state.currentUser.email, state.currentUser.role, state.currentUser.pw);
  if (state.currentUser.id !== "usr_web_admin") {
    const idx = state.users.findIndex(x => x && (x.id === uid || (uem && (x.email || "").toLowerCase() === uem)));
    if (idx >= 0) Object.assign(state.users[idx], state.currentUser);
    else state.users.push(state.currentUser);
  }
}

export function restoreAccountStateFromUser(u) {
  if (!u) return;
  verifySessionIntegrity(u);
  const uid = u.id, uem = (u.email || "").toLowerCase();
  if (Array.isArray(u.ownedStoreIds)) {
    u.ownedStoreIds.forEach(id => { if (id && state.ownedStoreIds.indexOf(id) < 0) state.ownedStoreIds.push(id); });
  }
  if (Array.isArray(u.ownedEventIds)) {
    u.ownedEventIds.forEach(id => { if (id && state.ownedEventIds.indexOf(id) < 0) state.ownedEventIds.push(id); });
  }
  state.vendors.forEach(v => {
    if (!v || /^v[1-6]$/.test(v.id)) return;
    if ((v.ownerId && v.ownerId === uid) || (v.ownerEmail && uem && v.ownerEmail.toLowerCase() === uem)) {
      v.ownerId = uid;
      v.ownerEmail = uem;
      if (state.ownedStoreIds.indexOf(v.id) < 0) state.ownedStoreIds.push(v.id);
    }
  });
  state.events.forEach(ev => {
    if (!ev) return;
    if ((ev.creatorId && ev.creatorId === uid) || (ev.creatorEmail && uem && ev.creatorEmail.toLowerCase() === uem)) {
      ev.creatorId = uid;
      ev.creatorEmail = uem;
      if (state.ownedEventIds.indexOf(ev.id) < 0) state.ownedEventIds.push(ev.id);
    }
  });
  if (u.myVendorId && state.vendors.some(v => v && v.id === u.myVendorId)) {
    state.myVendorId = u.myVendorId;
  } else if (state.ownedStoreIds.length) {
    const firstOwned = state.vendors.find(v => v && state.ownedStoreIds.indexOf(v.id) >= 0 && !/^v[1-6]$/.test(v.id));
    if (firstOwned) state.myVendorId = firstOwned.id;
  }
  if (u.savedProducts && typeof u.savedProducts === "object") Object.assign(state.savedProducts, u.savedProducts);
  if (u.followedVendors && typeof u.followedVendors === "object") Object.assign(state.followedVendors, u.followedVendors);
  if (typeof u.followedTutor === "boolean") state.followedTutor = u.followedTutor;
  if (u.offlineVault && typeof u.offlineVault === "object") Object.assign(state.offlineVault, u.offlineVault);
  if (Array.isArray(u.cartItems) && u.cartItems.length && !state.cartItems.length) state.cartItems = u.cartItems.slice();
  if (Array.isArray(u.studyReminders) && u.studyReminders.length) state.studyReminders = u.studyReminders.slice();
  if (typeof u.eventCreateCredits === "number") state.eventCreateCredits = Math.max(state.eventCreateCredits, u.eventCreateCredits);
  if (typeof u.productCreateCredits === "number") state.productCreateCredits = Math.max(state.productCreateCredits, u.productCreateCredits);
  if (typeof u.adCampaignCredits === "number") state.adCampaignCredits = Math.max(state.adCampaignCredits, u.adCampaignCredits);
  if (typeof u.extraStoreCredits === "number") state.extraStoreCredits = Math.max(state.extraStoreCredits, u.extraStoreCredits);
  if (typeof u.extraImageSlots === "number") state.extraImageSlots = Math.max(state.extraImageSlots, u.extraImageSlots);
  if (typeof u.videoUploadPassUntil === "number") state.videoUploadPassUntil = Math.max(state.videoUploadPassUntil, u.videoUploadPassUntil);
  if (u.unlockedSecondAddress && typeof u.unlockedSecondAddress === "object") Object.assign(state.unlockedSecondAddress, u.unlockedSecondAddress);
}

let saveQueued = false;

function flushPersist() {
  saveQueued = false;
  syncAccountStateToUser();
  const publicUsers = state.users.filter(u => u && u.id !== "usr_web_admin");
  sSet("de_ade_registered_users_master", JSON.stringify(publicUsers));
  sSet("de_ade_session_v26", JSON.stringify(state.currentUser));
  sSet("de_ade_vendors_v26", JSON.stringify(state.vendors));
  sSet("de_ade_events_v26", JSON.stringify(state.events));
  sSet("de_ade_sponsored_ads_v26", JSON.stringify(state.sponsoredAds));
  sSet("de_ade_pdf_bank_v26", JSON.stringify(state.pastQuestions));
  sSet("de_ade_cbt_quizzes_v26", JSON.stringify(state.cbtQuizzes));
  sSet("de_ade_study_reminders_v26", JSON.stringify(state.studyReminders));
  sSet("de_ade_tutor_profile_v26", JSON.stringify(state.tutorProfile));
  sSet("de_ade_notifications_v26", JSON.stringify(state.notifications.slice(0, 40)));
  sSet("de_ade_cart_v26", JSON.stringify(state.cartItems));
  sSet("de_ade_saved_v26", JSON.stringify(state.savedProducts));
  sSet("de_ade_prod_likes_count_v26", JSON.stringify(state.productLikesCount));
  sSet("de_ade_follows", JSON.stringify(state.followedVendors));
  sSet("de_ade_offline_vault", JSON.stringify(state.offlineVault));
  sSet("de_ade_owned_store_ids", JSON.stringify(state.ownedStoreIds));
  sSet("de_ade_owned_event_ids", JSON.stringify(state.ownedEventIds));
  sSet("de_ade_deleted_event_ids", JSON.stringify(state.deletedEventIds || []));
  sSet("de_ade_unlocked_addr2", JSON.stringify(state.unlockedSecondAddress));
  sSet("de_ade_pending_payments_v26", JSON.stringify(state.pendingPayments));
  sSet("de_ade_pay_config_v26", JSON.stringify(state.payConfig));
  sSet("de_ade_cloud_sync_v26", state.cloudSyncEnabled ? "true" : "false");
  sSet("de_ade_my_vendor_id", state.myVendorId || "");
  sSet("de_ade_event_create_credits", String(state.eventCreateCredits));
  sSet("de_ade_product_credits", String(state.productCreateCredits));
  sSet("de_ade_ad_campaign_credits", String(state.adCampaignCredits));
  sSet("de_ade_extra_store_credits", String(state.extraStoreCredits));
  sSet("de_ade_extra_img_slots", String(state.extraImageSlots));
  sSet("de_ade_video_pass_until", String(state.videoUploadPassUntil));
  sSet("de_ade_about_story", state.aboutStory);
  sSet("de_ade_follow_tutor_v26", state.followedTutor ? "true" : "false");
  sSet("de_ade_pulse_notices", JSON.stringify(state.pulseNotices));
  sSet("de_ade_sug_slides_v1", JSON.stringify(state.sugSlides));
  sSet("de_ade_pulse_polls", JSON.stringify(state.pulsePolls));
  if (state.cloudSyncEnabled) pushCloud();
}

window.addEventListener("pagehide", function () { try { flushPersist(); } catch (e) {} });

document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { try { flushPersist(); } catch (e) {} } });

export function persist() {
  syncAccountStateToUser();
  if (saveQueued) return; saveQueued = true;
  setTimeout(function () {
    try { flushPersist(); } catch (e) { /* storage unavailable */ }
  }, 30);
}

export function likeCountFor(pid) {
  pid = String(pid || "");
  if (typeof state.productLikesCount[pid] === "number") return state.productLikesCount[pid];
  let h = 18;
  for (let i = 0; i < pid.length; i++) h += pid.charCodeAt(i) % 7;
  state.productLikesCount[pid] = h; return h;
}

let bootPersistBlocked = false;

export function persistUiState() {
  try {
    sSet("de_ade_ui_tab_v1", JSON.stringify({
      savedAt: Date.now(),
      activeTab: state.activeTab,
      roleMode: state.roleMode,
      studySubTab: state.studySubTab,
      adminSubTab: state.adminSubTab,
      mapSubTab: state.mapSubTab,
      mapZoneFilter: state.mapZoneFilter,
      mapLayerStyle: state.mapLayerStyle,
      eventCategoryFilter: state.eventCategoryFilter,
      pdfDeptFilter: state.pdfDeptFilter,
      priceSort: state.priceSort,
      marketCategory: state.marketCategory,
      scrollY: bootPersistBlocked ? undefined : (window.scrollY || 0)
    }));
  } catch (e) {}
}

export function restoreUiState() {
  try {
    const raw = sGet("de_ade_ui_tab_v1");
    if (!raw) return;
    const ui = JSON.parse(raw);
    const savedAt = Number(ui.savedAt) || 0;
    if (!savedAt || (Date.now() - savedAt) > UI_TAB_STICKY_MS) {
      state.activeTab = "market";
      state.roleMode = "student";
      state.forceCreateNewStore = false;
      state.studySubTab = "hub";
      state._restoreScrollY = 0;
      return;
    }
    if (ui.activeTab && ui.activeTab !== "auth") state.activeTab = ui.activeTab;
    if (typeof ui.roleMode === "string") state.roleMode = ui.roleMode;
    if (typeof ui.studySubTab === "string") state.studySubTab = ui.studySubTab;
    if (typeof ui.adminSubTab === "string") state.adminSubTab = ui.adminSubTab;
    if (typeof ui.mapSubTab === "string") state.mapSubTab = ui.mapSubTab;
    if (typeof ui.mapZoneFilter === "string") state.mapZoneFilter = ui.mapZoneFilter;
    if (typeof ui.mapLayerStyle === "string") state.mapLayerStyle = ui.mapLayerStyle;
    if (typeof ui.eventCategoryFilter === "string") state.eventCategoryFilter = ui.eventCategoryFilter === "SUG Official" ? "Official" : ui.eventCategoryFilter;
    if (typeof ui.pdfDeptFilter === "string") state.pdfDeptFilter = ui.pdfDeptFilter;
    if (typeof ui.priceSort === "string") state.priceSort = ui.priceSort;
    if (typeof ui.marketCategory === "string") state.marketCategory = ui.marketCategory;
    state._restoreScrollY = Number(ui.scrollY) || 0;
  } catch (e) {}
}

let scrollSaveTimer = null;

window.addEventListener("scroll", function () { clearTimeout(scrollSaveTimer); scrollSaveTimer = setTimeout(persistUiState, 400); }, { passive: true });

document.addEventListener("visibilitychange", function () { if (document.hidden) persistUiState(); });

window.addEventListener("pagehide", persistUiState);

setInterval(function () { if (!document.hidden) persistUiState(); }, 60000);

export function normalizePayConfig(cfg) {
  const c = cfg && typeof cfg === "object" ? cfg : {};
  if (!c.opayAccount && !c.kudaAccount && c.bankAccount) {
    c.opayAccount = String(c.bankAccount || "");
    if (c.bankHolder) c.opayName = String(c.bankHolder);
  }
  c.opayAccount = String(c.opayAccount || "").replace(/[^0-9]/g, "");
  c.kudaAccount = String(c.kudaAccount || "").replace(/[^0-9]/g, "");
  if (typeof c.opayName !== "string") c.opayName = "";
  if (typeof c.kudaName !== "string") c.kudaName = "";
  if (typeof c.hostedPayLink !== "string") c.hostedPayLink = "";
  if (c.kudaAccount && c.kudaAccount === c.opayAccount) c.kudaAccount = "";
  delete c.bankName; delete c.bankAccount; delete c.bankHolder;
  return c;
}

export function ensureExampleMarketData() {
  if (sGet("de_ade_examples_hidden") === "true") return;
  if (!Array.isArray(state.vendors)) state.vendors = [];
  if (!Array.isArray(state.sponsoredAds)) state.sponsoredAds = [];
  seedVendors().forEach(sv => {
    const idx = state.vendors.findIndex(v => v && v.id === sv.id);
    if (idx < 0) {
      state.vendors.push(JSON.parse(JSON.stringify(sv)));
    } else if (state.vendors[idx].isExample !== true && !state.vendors[idx].ownerId && !state.vendors[idx].ownerEmail) {
      state.vendors[idx] = JSON.parse(JSON.stringify(sv));
    }
  });
  state.vendors.forEach(v => {
    if (!v || v.isExample !== true) return;
    v.isExample = true;
    v.reviews = [];
    (v.catalog || []).forEach(p => {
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
  });
  seedAds().forEach(sa => {
    const idx = state.sponsoredAds.findIndex(a => a && a.id === sa.id);
    if (idx < 0) {
      state.sponsoredAds.push(JSON.parse(JSON.stringify(sa)));
    } else if (state.sponsoredAds[idx].isExample !== true && !state.sponsoredAds[idx].ownerId && !state.sponsoredAds[idx].ownerEmail) {
      state.sponsoredAds[idx] = JSON.parse(JSON.stringify(sa));
    }
  });
  state.sponsoredAds.forEach(a => {
    if (!a) return;
    if (a.isExample === true) a.isExample = true;
  });
}

export function stripLegacySeedData() {
  state.vendors = (state.vendors || []).filter(v => !(v && v.isExample !== true && /^v[1-6]$/.test(v.id) && !v.ownerId && !v.ownerEmail));
  state.events = (state.events || []).filter(ev => !(ev && /^e[1-6]$/.test(ev.id)));
  state.sponsoredAds = (state.sponsoredAds || []).filter(ad => !(ad && ad.isExample !== true && /^ad[1-5]$/.test(ad.id) && !ad.ownerId && !ad.ownerEmail));
  state.notifications = (state.notifications || []).filter(n => !(n && (n.id === "n1" || n.id === "n2")));
  state.pulseNotices = (state.pulseNotices || []).filter(n => !(n && /^notice_seed_/.test(n.id || "")));
  state.pulsePolls = (state.pulsePolls || []).filter(p => !(p && /^poll_seed_/.test(p.id || "")));
  state.sugSlides = (state.sugSlides || []).filter(s => !(s && /^sugslide_seed_/.test(s.id || "")));
  if (state.productLikesCount && typeof state.productLikesCount === "object") {
    for (const k of Object.keys(state.productLikesCount)) if (/^p\d+$/.test(k)) delete state.productLikesCount[k];
  }
  if (state.followedVendors && typeof state.followedVendors === "object") {
    for (const k of Object.keys(state.followedVendors)) if (/^v[1-6]$/.test(k)) delete state.followedVendors[k];
  }
  if (state.offlineVault && typeof state.offlineVault === "object") delete state.offlineVault["PHY 202 / 301"];
  if (!state.tutorProfile || state.tutorProfile.profileVersion !== 2) {
    state.tutorProfile = JSON.parse(JSON.stringify(DEFAULT_TUTOR_PROFILE));
  }
  if (state.myVendorId && /^v[1-6]$/.test(state.myVendorId) && !state.ownedStoreIds.length && !state.currentUser) state.myVendorId = null;
  normalizePayConfig(state.payConfig);
  ensureExampleMarketData();
}

export function setBootPersistBlocked(v) {
  bootPersistBlocked = v;
}
