import { DEFAULT_ORDER_WA, EXTRA_SLOT_FEE, MAX_IMAGE_BYTES, SUPPORT_EMAIL, VIDEO_PASS_FEE, VOLUNTEER_ROLE_PRESETS } from "./config.js";
import { $, $$, Sound, cleanInput, cleanMultiline, debounce, deviceNotify, hidePush, naira, openUrl, sSet, toast, waLink, waPhone } from "./utils.js";
import { persist, state } from "./state.js";
import { deleteSupabaseStorageObjects, pullCloud, pushCloud, uploadBlobToSupabaseBucket } from "./cloud.js";
import { canManageEvent, canManageStore, canPostPulse, deleteMyAccount, doLogout, doSignIn, doSignUp, isAdmin, isTutorOnly, isTutorOrAdmin, openAuthModal, openChangePasswordModal, openDeleteAccountModal, openEditProfile, openVerificationModal, requestForgotPasswordCode, requireAuth, saveChangedPassword, saveProfile, sendVerificationMail, startForgotPassword, verifyForgotPasswordCode } from "./auth.js";
import { Analytics, exportDiagnostics, fetchAdminDiagnostics, pruneOldDiagnostics } from "./analytics.js";
import { buildNav, closeModal, hardRefresh, hideHelpFab, openDrawer, openPageHelp, renderStage, switchTab, toggleHelpFab, togglePreview, toggleSound, toggleTheme, toggleWall, updateChrome } from "./ui.js";
import { addToCart, buildProdSlides, checkout, clickAd, debouncedMarketRefresh, directOrder, findProduct, followStore, getEffectiveProductPrice, goToProdSlide, isReviewOwnedByMe, openCart, openProduct, openReportProductModal, openStoreProfile, pauseAds, postProdReview, postStoreReview, refreshMarketResults, renderProductModal, scrollToAdIndex, setStars, shareProduct, shareStore, startAdsCarousel, stepAdSlide, stepProdSlide, stopAdsCarousel, stripInlineVariantPrice, submitProductReport, syncAdDots, toggleLike } from "./modules/market.js";
import { applyDiscount, confirmDeleteStore, deleteStore, goVendorStudio, gpsConfirmAddress, hasActiveVideoPass, manageStoreById, maxAllowedImageSlots, myStore, openArrangeExistingProduct, openDiscount, openEditStore, openRunAd, publishProduct, refreshDraftMediaArranger, renderArrangeProductModal, saveAd, saveStoreEdits, sendBlast, showAIHelper, submitNewStore, syncProductMediaFields, toggleStock, vendorAlert, withdrawProduct } from "./modules/vendor.js";
import { closeSugSlidePage, confirmDeleteEvent, createEventFlow, currentCenterIndex, deleteEvent, openEventDetail, openEventEditor, openPulseNotices, openPulsePolls, openSugSlideCreator, openSugSlidePage, pulseNoticeDelete, pulseNoticeNew, pulsePollClose, pulsePollNew, pulsePollVote, pulseVolunteers, saveEvent, savePulseNotice, savePulsePoll, scrollPulseTo, setReminder, sugTickerSlides, volunteer } from "./modules/pulse.js";
import { bookTutor, deletePdfById, findPdf, followTutor, openAddReminder, openCreateCbt, openEditPdfModal, openPQ, openPostResult, openTutorAlert, openTutorEdit, openTutorProfile, renderCbt, saveCbt, savePdfEdit, saveReminder, saveTutor, sendTutorAlert, startCbt, stopCbtTimer, submitCbt, submitPdf, submitResult, toggleOffline, togglePdfHiddenById } from "./modules/study.js";
import { detectGPS, focusLandmark, focusStoreOnMap, handleKekeWaitlist, openKekeSoon, openLiveLocation, resetMap, setLeafletMap, shareLiveLocationLink, startLiveLocationShare, stopLiveLocationShare } from "./modules/map.js";
import { approvePay, grantPurchase, openDonate, openPay, openPaymentsHub, openReceipt, payBank, payPaystack, savePayKeys, submitBankProof } from "./modules/payments.js";
import { applyBroadcastTemplate, approveStaffUser, confirmWipe, doWipe, openAdmin, openAdminEditProdModal, openAdminEditStoreModal, openAdminEditUserModal, openAdminInsight, openBroadcast, promoteUser, saveAdminEditProd, saveAdminEditStore, saveAdminEditUser, saveBroadcastAccounts, sendBroadcast, sendMassBroadcast } from "./modules/admin.js";
import { applyCroppedImage, copyVendorInviteWriteup, oneTapInstall, openAbout, openAppTour, openImageCropper, openInstall, openNotifications, openSettings, openTemplatePicker, openTermsModal, openTrustSafety, openVendorOnboarding, readKeepAspect, saveAbout, selectTemplateImage, testPush, validateImageSize, validateVideoSize } from "./modules/modals.js";

function actOf(el) { let n = el; while (n && n !== document) { if (n.dataset && n.dataset.act) return n; n = n.parentNode; } return null; }

document.addEventListener("click", function (e) {
  const el = actOf(e.target);
  if (!el) {
    if (e.target.id === "hamburgerBackdrop") openDrawer(false);
    else if (e.target.id === "modalBackdrop") closeModal();
    return;
  }
  const d = el.dataset, a = d.act;
  switch (a) {
    case "open-terms": openDrawer(false); openTermsModal(d.sec || "terms"); break;
    case "terms-tab": openTermsModal(d.sec || "terms"); break;
    case "tab": openDrawer(false); closeModal(); switchTab(d.tab); break;
    case "drawer-open": openDrawer(true); break;
    case "drawer-close": openDrawer(false); break;
    case "close-modal": closeModal(); break;
    case "close-cbt": stopCbtTimer(); closeModal(); break;
    case "theme": toggleTheme(); break;
    case "cart": openCart(); break;
    case "notifs": openNotifications(); break;
    case "open-notifs": hidePush(); openNotifications(); break;
    case "auth": openAuthModal(d.tab || null); break;
    case "auth-tab": state.authModalMode = d.tab || "signin"; state.forgotPwStep = 0; renderStage(); break;
    case "auth-portal": state.authPortalGroup = d.portal || "student"; state.nonStudentOpen = d.portal !== "student"; state.forgotPwStep = 0; Sound.tone(520, .04); renderStage(); break;
    case "toggle-non-student": state.nonStudentOpen = !state.nonStudentOpen; Sound.tone(520, .04); renderStage(); break;
    case "auth-back": state.activeTab = isTutorOnly() ? "study" : (state.prevTab && state.prevTab !== "auth" ? state.prevTab : "market"); renderStage(); break;
    case "do-signin": doSignIn(); break;
    case "do-signup": doSignUp(); break;
    case "logout": doLogout(); break;
    case "change-pw": openDrawer(false); openChangePasswordModal(); break;
    case "save-changed-pw": saveChangedPassword(); break;
    case "forgot-pw": startForgotPassword(); break;
    case "cancel-forgot-pw": state.forgotPwStep = 0; renderStage(); break;
    case "send-forgot-code": requestForgotPasswordCode(); break;
    case "verify-forgot-code": verifyForgotPasswordCode(); break;
    case "about": openAbout(); break;
    case "save-about": saveAbout(); break;
    case "settings": openDrawer(false); openSettings(); break;
    case "toggle-sound": toggleSound(); openSettings(); break;
    case "toggle-wall": toggleWall(); openSettings(); break;
    case "toggle-theme": toggleTheme(); openSettings(); break;
    case "toggle-preview": togglePreview(); openSettings(); break;
    case "install": openDrawer(false); openInstall(); break;
    case "install-tab": {
      const A = $("installAndroid"), I = $("installIOS"), P = $("installPC");
      if (A) A.style.display = d.t === "android" ? "block" : "none";
      if (I) I.style.display = d.t === "ios" ? "block" : "none";
      if (P) P.style.display = d.t === "pc" ? "block" : "none";
      $$('[data-act="install-tab"]').forEach(b => b.classList.toggle("active", b.dataset.t === d.t));
      break;
    }
    case "one-tap-install": oneTapInstall(); break;
    case "copy-install": { const u = (location.origin && location.origin.indexOf("http") === 0) ? location.origin : "https://de-ade.vercel.app"; if (navigator.clipboard) navigator.clipboard.writeText(u); Sound.chime(); toast("Web App link copied"); break; }
    case "copy-apk-link": { if (navigator.clipboard) navigator.clipboard.writeText("https://de-ade.vercel.app/De-Ade.apk"); Sound.chime(); toast("Direct APK download link copied!"); break; }
    case "sug-upload-slot": {
      if (canPostPulse()) { openEventEditor(null); }
      else {
        state.authPortalGroup = "staff";
        state.nonStudentOpen = true;
        state.pendingAuthMessage = "Sign in with the Director of Academics or Admin account to publish a pinned official update on Pulse.";
        state.pendingAuthAction = () => openEventEditor(null);
        openAuthModal("signin");
      }
      break;
    }
    case "pulse-notices-open": openPulseNotices(); break;
    case "pulse-notice-new": pulseNoticeNew(); break;
    case "pulse-notice-save": savePulseNotice(); break;
    case "pulse-notice-del": pulseNoticeDelete(d.n); break;
    case "pulse-polls-open": openPulsePolls(); break;
    case "pulse-poll-new": pulsePollNew(); break;
    case "pulse-poll-save": savePulsePoll(); break;
    case "pulse-poll-vote": pulsePollVote(d.poll, Number(d.idx)); break;
    case "pulse-poll-close": pulsePollClose(d.poll); break;
    case "pulse-volunteers": pulseVolunteers(); break;
    case "pulse-events-scroll": {
      state.eventCategoryFilter = "All";
      renderStage();
      const g = $("pulseGrid");
      if (g) setTimeout(() => g.scrollIntoView({ behavior: "smooth", block: "start" }), 180);
      break;
    }
    case "pulse-dot": {
      scrollPulseTo(Number(d.i) || 0);
      break;
    }
    case "pulse-arrow": {
      const strip = $("pulseStrip"); if (!strip) break;
      const idx = currentCenterIndex(strip);
      const target = Math.max(0, Math.min(strip.children.length - 1, idx + (Number(d.dir) || 1)));
      scrollPulseTo(target);
      break;
    }
    case "hard-refresh": openDrawer(false); hardRefresh(); break;
    case "gps-near": openDrawer(false); detectGPS(); break;
    case "keke": openDrawer(false); openKekeSoon("Campus Keke Dispatch"); break;
    case "keke-waitlist": handleKekeWaitlist(); break;
    case "donate": openDrawer(false); openDonate(); break;
    case "donate-amt": state.selectedDonateAmt = Number(d.a) || 2000; openDonate(); break;
    case "copy-donate-acct": {
      const bank = d.bank === "kuda" ? "kuda" : "opay";
      const acct = bank === "kuda" ? String((state.payConfig && state.payConfig.kudaAccount) || "") : String((state.payConfig && state.payConfig.opayAccount) || "");
      if (!acct) break;
      if (navigator.clipboard) navigator.clipboard.writeText(acct).catch(() => {});
      Sound.chime(); toast("✓ " + (bank === "kuda" ? "Kuda" : "Opay") + " account number copied: " + acct); break;
    }
    case "copy-pay-value": {
      const val = String(d.val || "").trim().slice(0, 80);
      if (!val) break;
      if (navigator.clipboard) navigator.clipboard.writeText(val).catch(() => {});
      Sound.chime(); toast("✓ Copied: " + val); break;
    }
    case "pay-proof-wa": {
      const amount = Number(d.amount) || 0, purpose = String(d.purpose || "payment"), ref = String(d.ref || "");
      const msg = "Hi De-Ade Team, I have sent a transfer of " + naira(amount) + " for " + purpose + " (Ref: " + ref + "). Here is my proof of payment.";
      openUrl(waLink((state.payConfig && state.payConfig.supportPhone) || DEFAULT_ORDER_WA, msg)); break;
    }
    case "pay-proof-mail": {
      const amount = Number(d.amount) || 0, purpose = String(d.purpose || "payment"), ref = String(d.ref || "");
      const subject = encodeURIComponent("De-Ade Payment Proof - " + ref);
      const body = encodeURIComponent("Hi De-Ade Team,\n\nI have sent a transfer of " + naira(amount) + " for " + purpose + ".\nReference: " + ref + "\nAccount name: " + ((state.currentUser && state.currentUser.name) || "") + "\n\nProof attached below.");
      openUrl("mailto:" + SUPPORT_EMAIL + "?subject=" + subject + "&body=" + body); break;
    }
    case "pay-hosted-link": {
      const link = String((state.payConfig && state.payConfig.hostedPayLink) || "").trim();
      if (!link) { Sound.err(); toast("No hosted payment link has been configured yet"); break; }
      openUrl(link); break;
    }
    case "donate-checkout": {
      const inp = $("donateCustomInput");
      const amt = Math.max(100, Number((inp && inp.value) || state.selectedDonateAmt || 2000));
      state.selectedDonateAmt = amt;
      openPay(amt, "donation");
      break;
    }
    case "donate-wa": {
      const inp = $("donateCustomInput");
      const amt = Math.max(100, Number((inp && inp.value) || state.selectedDonateAmt || 2000));
      openUrl(waLink(state.payConfig.supportPhone || DEFAULT_ORDER_WA, `Hi De-Ade Team <i class=\'ph-fill ph-heart\'></i>! I want to support/donate ${naira(amt)} to the Digital Adelabu campus project.`));
      break;
    }
    case "wa-support": openUrl(waLink(state.payConfig.supportPhone || DEFAULT_ORDER_WA, "Hi De-Ade Team, I need assistance with the Digital Adelabu campus app.")); break;
    case "receipt": openDrawer(false); openReceipt(); break;
    case "share-receipt": openUrl(waLink(state.payConfig.supportPhone || DEFAULT_ORDER_WA, "De-Ade receipt " + d.ref + " · PAID IN FULL. Thank you!")); break;

    case "admin-insight": if (!isAdmin()) break; openAdminInsight(d.kind); break;
    case "edit-profile": openEditProfile(); break;
    case "save-profile": saveProfile(); break;
    case "apply-verification": openDrawer(false); openVerificationModal(); break;
    case "send-verification-mail": sendVerificationMail(); break;
    case "copy-verification-email": { if (navigator.clipboard) navigator.clipboard.writeText(SUPPORT_EMAIL).catch(() => {}); Sound.chime(); toast("✓ Verification email copied: " + SUPPORT_EMAIL); break; }
    case "help-fab": e.stopPropagation(); openPageHelp(); break;
    case "help-fab-hide": e.stopPropagation(); hideHelpFab(); break;
    case "toggle-help-fab": toggleHelpFab(); break;
    case "help": openDrawer(false); openAppTour(0); break;
    case "tour": openDrawer(false); openAppTour(0); break;
    case "tour-step": openAppTour(Number(d.step)); break;
    case "tour-jump": closeModal(); if (d.target === "vendor") openVendorOnboarding(); else switchTab(d.target || "market"); break;
    case "vendor-onboard": openDrawer(false); openVendorOnboarding(); break;
    case "copy-vendor-invite": copyVendorInviteWriteup(); break;
    case "trust-safety": openDrawer(false); openTrustSafety(); break;

    case "apply-crop": applyCroppedImage(); break;
    case "pick-template": openTemplatePicker(d.target || "product-pic"); break;
    case "select-template": selectTemplateImage(d.idx); break;

    case "cat": state.marketCategory = d.cat; Analytics.trackCategory(d.cat); Sound.tone(520, .04); renderStage(); break;
    case "q": setSearch(d.q); break;
    case "clear-search": setSearch(""); break;
    case "hide-intents": state.searchFocused = false; { const r = $("searchIntentRow"); if (r) r.style.display = "none"; } break;
    case "sort": state.priceSort = d.sort; Sound.tone(520, .04); renderStage(); break;
    case "sold-out": Sound.err(); toast("This product is currently out of stock"); break;
    case "like": e.stopPropagation(); toggleLike(d.pid, d.v); break;
    case "add-cart": e.stopPropagation(); addToCart(d.v, d.p); break;
    case "order": e.stopPropagation(); directOrder(d.v, d.p, false); break;
    case "order-variant": directOrder(d.v, d.p, true); break;
    case "product": openProduct(d.v, d.p); break;
    case "report-product": e.stopPropagation(); openReportProductModal(d.v, d.p); break;
    case "submit-report": submitProductReport(d.v, d.p); break;
    case "store": openStoreProfile(d.v); break;
    case "share-product": e.stopPropagation(); shareProduct(d.v, d.p); break;
    case "share-store": shareStore(d.v); break;
    case "prod-slide-prev": e.stopPropagation(); stepProdSlide(-1, true); break;
    case "prod-slide-next": e.stopPropagation(); stepProdSlide(1, true); break;
    case "prod-slide-to": e.stopPropagation(); goToProdSlide(Number(d.idx), true); break;
    case "variant": {
      const c = window._productCtx; if (!c) return;
      const idx = Number(d.idx) || 0;
      const vn = c.variants[idx];
      state.selectedProductVariant = vn;
      const lbl = $("selectedVariantText"); if (lbl) lbl.textContent = vn;
      $$("#variantPillRow .variant-chip").forEach((btn, i) => {
        const on = i === idx;
        btn.classList.toggle("active", on);
        const ico = btn.querySelector("i");
        if (ico) ico.style.color = on ? "var(--amber)" : "transparent";
      });
      if (c.slides && c.slides.length > 1) {
        const cleanV = stripInlineVariantPrice(vn).toLowerCase();
        const capMatchIdx = c.slides.findIndex(sl => sl && sl.caption && stripInlineVariantPrice(sl.caption).toLowerCase() === cleanV);
        goToProdSlide(capMatchIdx >= 0 ? capMatchIdx : (idx % c.slides.length), false);
      }
      const newPrice = getEffectiveProductPrice(c.p, vn, state.prodCarouselIndex);
      const priceEl = $("prodModalLivePrice");
      if (priceEl && newPrice > 0) priceEl.textContent = naira(newPrice);
      Sound.tone(540, .04);
      break;
    }
    case "stars": setStars(d.kind, Number(d.star)); break;
    case "start-edit-prod-review": {
      const f = findProduct(d.v, d.p); if (!f.p) break;
      const myRev = (f.p.prodReviews || []).find(isReviewOwnedByMe);
      if (!myRev) break;
      state.editingProdReview = true;
      state.tempProdStars = Number(myRev.stars) || 5;
      Sound.tone(540, .04);
      renderProductModal(f.v, f.p, buildProdSlides(f.v, f.p), f.p.variants || ["Standard Option"], true);
      setTimeout(() => { const inp = $("prodCommentInput"); if (inp) inp.focus(); }, 50);
      break;
    }
    case "cancel-edit-prod-review": {
      const f = findProduct(d.v, d.p); if (!f.p) break;
      state.editingProdReview = false;
      state.tempProdStars = 0;
      renderProductModal(f.v, f.p, buildProdSlides(f.v, f.p), f.p.variants || ["Standard Option"], true);
      break;
    }
    case "start-edit-store-review": {
      const v = state.vendors.find(x => x.id === d.v); if (!v) break;
      const myRev = (v.reviews || []).find(isReviewOwnedByMe);
      if (!myRev) break;
      state.editingStoreReview = true;
      state.tempStoreStars = Number(myRev.stars) || 5;
      Sound.tone(540, .04);
      openStoreProfile(v.id, true);
      setTimeout(() => { const inp = $("storeReviewInput"); if (inp) inp.focus(); }, 50);
      break;
    }
    case "cancel-edit-store-review": {
      state.editingStoreReview = false;
      state.tempStoreStars = 0;
      openStoreProfile(d.v, true);
      break;
    }
    case "post-prod-review": postProdReview(d.v, d.p); break;
    case "post-store-review": postStoreReview(d.v); break;
    case "follow-store": followStore(d.v); break;
    case "remove-cart": state.cartItems.splice(Number(d.idx), 1); persist(); updateChrome(); openCart(); break;
    case "checkout": checkout(); break;
    case "ad": clickAd(d.id); break;
    case "ad-slide-prev": e.stopPropagation(); stepAdSlide(-1, true); break;
    case "ad-slide-next": e.stopPropagation(); stepAdSlide(1, true); break;
    case "ad-slide-to": e.stopPropagation(); scrollToAdIndex(Number(d.idx), true); break;
    case "run-ad": openDrawer(false); openRunAd(); break;
    case "save-ad": saveAd(); break;

    case "new-store": openDrawer(false); closeModal(); goVendorStudio(true); break;
    case "manage-store": openDrawer(false); closeModal(); goVendorStudio(false); break;
    case "manage-store-id": closeModal(); manageStoreById(d.v); break;
    case "edit-store-id": closeModal(); manageStoreById(d.v); setTimeout(openEditStore, 80); break;
    case "exit-studio": state.roleMode = "student"; state.forceCreateNewStore = false; switchTab("market"); break;
    case "submit-store": submitNewStore(); break;
    case "open-existing": { const s = $("csExisting"); if (s && s.value) manageStoreById(s.value); break; }
    case "online-store": { const i = $("csLoc"); if (i) i.value = "Online Store · Campus & Hostel Delivery Only"; const st = $("gpsStatus"); if (st) { st.style.display = "block"; st.textContent = "✓ Set to Online / Hostel Delivery mode"; } Sound.tone(540, .04); toast("Set to Online / Hostel Delivery mode"); break; }
    case "gps-confirm": gpsConfirmAddress(); break;
    case "publish-product": publishProduct(); break;
    case "draft-media-move": {
      const i = Number(d.idx), dir = Number(d.dir), arr = state.tempUploadedMediaItems;
      const target = i + dir;
      if (arr && target >= 0 && target < arr.length) {
        const tmp = arr[i]; arr[i] = arr[target]; arr[target] = tmp;
        Sound.tone(540, .03); refreshDraftMediaArranger();
      }
      break;
    }
    case "draft-media-del": {
      const i = Number(d.idx);
      if (state.tempUploadedMediaItems && state.tempUploadedMediaItems[i]) {
        state.tempUploadedMediaItems.splice(i, 1);
        Sound.tone(420, .04); refreshDraftMediaArranger();
      }
      break;
    }
    case "arrange-existing-prod": openArrangeExistingProduct(d.v, Number(d.i)); break;
    case "prod-media-move": {
      const ctx = window._arrangeProdCtx; if (!ctx) break;
      const v = state.vendors.find(x => x.id === ctx.vid); if (!v || !v.catalog[ctx.prodIdx]) break;
      const p = v.catalog[ctx.prodIdx], arr = p.mediaItems || [];
      const i = Number(d.idx), target = i + Number(d.dir);
      if (target >= 0 && target < arr.length) {
        const tmp = arr[i]; arr[i] = arr[target]; arr[target] = tmp;
        syncProductMediaFields(p, v.photoUrl);
        persist(); Sound.tone(540, .03); renderArrangeProductModal(); renderStage();
      }
      break;
    }
    case "prod-media-del": {
      const ctx = window._arrangeProdCtx; if (!ctx) break;
      const v = state.vendors.find(x => x.id === ctx.vid); if (!v || !v.catalog[ctx.prodIdx]) break;
      const p = v.catalog[ctx.prodIdx], arr = p.mediaItems || [];
      const i = Number(d.idx);
      if (arr.length > 1 && arr[i]) {
        arr.splice(i, 1);
        syncProductMediaFields(p, v.photoUrl);
        persist(); Sound.tone(420, .04); renderArrangeProductModal(); renderStage();
      }
      break;
    }
    case "copy-prompt": { const p = state.aiPrompts.find(x => x.id === d.id); if (p && navigator.clipboard) navigator.clipboard.writeText(p.prompt); Sound.chime(); toast("AI prompt copied"); break; }
    case "open-gemini": openUrl("https://gemini.google.com"); break;
    case "toggle-stock": toggleStock(d.v, Number(d.i)); break;
    case "withdraw": withdrawProduct(d.v, Number(d.i)); break;
    case "discount": openDiscount(d.v, Number(d.i)); break;
    case "apply-disc": applyDiscount(d.v, Number(d.i), Number(d.pct)); break;
    case "edit-store": openEditStore(); break;
    case "save-store": saveStoreEdits(); break;
    case "vendor-alert": vendorAlert(); break;
    case "send-blast": sendBlast(); break;
    case "confirm-delete-store": confirmDeleteStore(d.v); break;
    case "delete-store": deleteStore(d.v); break;

    case "ev-cat": state.eventCategoryFilter = d.cat; Sound.tone(520, .04); renderStage(); break;
    case "create-event": openDrawer(false); createEventFlow(); break;
    case "sug-slide-add": if (!canPostPulse()) { Sound.err(); toast("SUG or Admin sign-in required"); return; } e.preventDefault(); openSugSlideCreator(); break;
    case "sug-slide-detail": { e.preventDefault(); e.stopPropagation(); openSugSlidePage(d.s); break; }
    case "sug-slide-jump": { e.preventDefault(); e.stopPropagation(); if (d.s) { state.spotlightSlideId = d.s; renderStage(); try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (err) {} } break; }
    case "sug-slide-back": { e.preventDefault(); closeSugSlidePage(); break; }
    case "sug-slide-contact": { e.preventDefault(); const slide = (sugTickerSlides() || []).find(x => x && x.id === d.s); if (slide && slide.phone) { openUrl(waLink(slide.phone, `Hi! I saw the spotlight "${slide.title || "SUG Spotlight"}" on De-Ade and would love more details.`)); } break; }
    case "sug-slide-del": {
      if (!canPostPulse()) { Sound.err(); return; }
      e.preventDefault(); e.stopPropagation();
      const list = (state.sugSlides || []).filter(s => s && s.id !== d.s);
      state.sugSlides = list;
      try { localStorage.setItem("de_ade_sug_slides_v1", JSON.stringify(list)); } catch (err) {}
      persist(); toast("Spotlight slide removed"); renderStage();
      break;
    }
    case "open-sug-page": {
      if (isTutorOnly()) { Sound.err(); toast("Tutor accounts only have access to the Study Hub."); return; }
      Sound.tone(520, .05);
      if (state.activeTab !== "auth") state.prevTab = state.activeTab;
      state.roleMode = "student"; state.activeTab = "sug";
      Analytics.trackTab("sug");
      buildNav(); renderStage(); window.scrollTo({ top: 0, behavior: "smooth" }); break;
    }
    case "ev-accent": { const v = d.accent || ""; const hidden = $("evAccent"); if (hidden) hidden.value = v; const row = hidden && hidden.parentNode ? hidden.parentNode : null; if (row) row.querySelectorAll(".ev-accent-swatch").forEach(b => b.classList.toggle("sel", (b.getAttribute("data-accent") || "") === v)); Sound.tone(560, .04); break; }
    case "event": openEventDetail(d.e); break;
    case "edit-event": { const ev = state.events.find(x => x.id === d.e); if (!canManageEvent(ev)) { Sound.err(); toast("Only the Director of Academics or an Admin can edit this event"); return; } openEventEditor(ev); break; }
    case "confirm-delete-event": confirmDeleteEvent(d.e); break;
    case "delete-event": deleteEvent(d.e); break;
    case "save-event": saveEvent(); break;
    case "vol-chip": { const r = VOLUNTEER_ROLE_PRESETS[Number(d.role)]; const i = state.tempEventVolunteerRoles.indexOf(r);
      if (i >= 0) { state.tempEventVolunteerRoles.splice(i, 1); el.classList.remove("selected"); } else { state.tempEventVolunteerRoles.push(r); el.classList.add("selected"); }
      Sound.tone(540, .04); break; }
    case "volunteer": volunteer(d.e, d.role); break;
    case "remind": setReminder(d.e); break;
    case "map-event": { const ev = state.events.find(x => x.id === d.e); if (!ev) return; closeModal(); switchTab("map");
      toast("Venue on campus map: " + ev.venue);
      setTimeout(() => { const i = $("mapSearchInput"); if (i) { i.value = ev.venue.split(",")[0]; state.mapSearchQuery = i.value; renderStage(); } }, 220); break; }

    case "study-sub": { const sub = d.sub;
      if (sub === "donate" && !state.currentUser) { requireAuth(() => { state.studySubTab = "donate"; renderStage(); }, "donate a PDF to the community bank"); return; }
      state.studySubTab = sub; Analytics.trackTab("study:" + sub); Sound.tone(520, .04); renderStage(); window.scrollTo({ top: 0, behavior: "smooth" }); break; }
    case "pdf-dept": state.pdfDeptFilter = d.dept; Sound.tone(520, .04); renderStage(); break;
    case "open-pq": openPQ(d.code); break;
    case "toggle-offline": toggleOffline(d.code); break;
    case "submit-pdf": submitPdf(); break;
    case "tutor-profile": openTutorProfile(); break;
    case "tutor-edit": openTutorEdit(); break;
    case "tutor-alert": openTutorAlert(); break;
    case "send-tutor-alert": sendTutorAlert(); break;
    case "save-tutor": saveTutor(); break;
    case "book-tutor": bookTutor(d.pkg); break;
    case "follow-tutor": followTutor(); break;
    case "post-result": openPostResult(); break;
    case "submit-result": submitResult(); break;
    case "start-cbt": startCbt(d.q); break;
    case "submit-cbt": submitCbt(); break;
    case "cbt-pick": if (!state.cbtSubmitted) { Sound.tone(540, .04); state.cbtAnswers[Number(d.q)] = Number(d.o); renderCbt(); } break;
    case "create-cbt": openCreateCbt(); break;
    case "save-cbt": saveCbt(); break;
    case "add-reminder": openAddReminder(); break;
    case "save-reminder": saveReminder(); break;
    case "fire-reminder": { const r = state.studyReminders.find(x => x.id === d.r); if (r) deviceNotify("📚 De-Ade Study & Class Reminder", "Time for: " + r.course + " (" + r.dayTime + " at " + r.location + ")"); break; }
    case "del-reminder": state.studyReminders = state.studyReminders.filter(x => x.id !== d.r); persist(); Sound.tone(440, .05); renderStage(); break;
    case "tutor-studio": openDrawer(false);
      if (isTutorOrAdmin()) { state.activeTab = "study"; state.roleMode = "student"; renderStage(); setTimeout(openTutorEdit, 140); }
      else { Sound.err(); toast("Sign in as Tutor or Admin to open the Private Tutor Setup Studio"); openAuthModal("signin"); } break;

    case "map-zone": state.mapZoneFilter = d.z; state.mapSoloStoreId = null; state.mapSoloLandmarkId = null; Sound.tone(520, .04); renderStage(); break;
    case "map-layer": state.mapLayerStyle = d.l; setLeafletMap(null); Sound.tone(540, .04); renderStage(); break;
    case "map-sub": state.mapSubTab = d.sub; state.mapPinTypeFilter = d.sub === "stores" ? "stores" : (d.sub === "landmarks" ? "landmarks" : "all"); Sound.tone(540, .04); renderStage(); window.scrollTo({ top: 0, behavior: "smooth" }); break;
    case "map-focus": focusStoreOnMap(d.v); break;
    case "share-live-location": e.stopPropagation(); startLiveLocationShare(d.v); break;
    case "stop-live-location": e.stopPropagation(); stopLiveLocationShare(d.v); break;
    case "open-live-location": openLiveLocation(d.v); break;
    case "share-live-link": shareLiveLocationLink(d.v); break;
    case "map-locate": focusLandmark(d.l); break;
    case "map-reset": resetMap(); break;
    case "map-clear-q": state.mapSearchQuery = ""; renderStage(); break;
    case "pin-stall": Sound.chime();
      if (!myStore() && !state.ownedStoreIds.length) { toast("Create a store first, then pin its exact location"); goVendorStudio(true); return; }
      if (state.mapLayerStyle === "google") state.mapLayerStyle = "satellite";
      state.pinningStallMode = !state.pinningStallMode;
      toast(state.pinningStallMode ? "Tap anywhere on the UniAbuja map to pin your stall coordinates" : "Exited stall pinning mode");
      renderStage(); break;

    case "payments": openDrawer(false); openPaymentsHub(); break;
    case "pay": openDrawer(false); openPay(d.amount, d.purpose); break;
    case "pay-paystack": payPaystack(d.amount, d.purpose); break;
    case "pay-bank": payBank(d.amount, d.purpose, d.ref); break;
    case "pay-grant": grantPurchase(d.purpose, d.amount, "admin-grant", "admin grant"); break;
    case "submit-bank": submitBankProof(d.amount, d.purpose, d.ref); break;
    case "approve-pay": approvePay(d.id); break;
    case "save-pay-keys": savePayKeys(); break;
    case "admin": openAdmin(); if (state.adminSubTab === "diagnostics") fetchAdminDiagnostics(false); break;
    case "admin-sub":
      if (!isAdmin()) break;
      state.adminSubTab = d.sub || "stores";
      Sound.tone(520, .04);
      if (state.adminSubTab === "diagnostics") fetchAdminDiagnostics(false);
      renderStage();
      break;
    case "toggle-diag":
      state.diagEnabled = !state.diagEnabled;
      sSet("de_ade_diag_optout", state.diagEnabled ? "false" : "true");
      Sound.tone(520, .04);
      toast(state.diagEnabled ? "Anonymous diagnostics enabled" : "Diagnostics opted out on this device");
      openSettings();
      break;
    case "diag-range":
      if (!isAdmin()) break;
      state.diagRange = d.range || "7d";
      Sound.tone(520, .04);
      fetchAdminDiagnostics(true);
      break;
    case "diag-toggle-admin":
      if (!isAdmin()) break;
      state.diagExcludeAdmin = !state.diagExcludeAdmin;
      Sound.tone(520, .04);
      renderStage();
      break;
    case "diag-refresh":
      if (!isAdmin()) break;
      Sound.tone(540, .04);
      fetchAdminDiagnostics(true);
      break;
    case "diag-export-csv":
      exportDiagnostics("csv");
      break;
    case "diag-export-json":
      exportDiagnostics("json");
      break;
    case "diag-prune":
      if (!isAdmin()) break;
      pruneOldDiagnostics(30);
      break;
    case "admin-quick-prod": e.stopPropagation(); openAdminEditProdModal(d.v, d.p); break;
    case "admin-edit-prod": e.stopPropagation(); openAdminEditProdModal(d.v, d.p); break;
    case "admin-save-prod": saveAdminEditProd(d.v, d.p); break;
    case "admin-hide-prod": {
      if (!isAdmin()) break;
      const f = findProduct(d.v, d.p);
      if (f.p) {
        f.p.hiddenByAdmin = !f.p.hiddenByAdmin;
        persist(); Sound.chime();
        toast(f.p.hiddenByAdmin ? " Product shadow-hidden from public (owner can still see it)" : " Product visible to everyone");
        closeModal(); renderStage();
      }
      break;
    }
    case "admin-del-prod-direct": {
      if (!isAdmin()) break;
      const v = state.vendors.find(x => x.id === d.v);
      if (v && Array.isArray(v.catalog)) {
        const idx = v.catalog.findIndex(x => String(x.id) === String(d.p));
        if (idx >= 0) { const p = v.catalog[idx]; deleteSupabaseStorageObjects([p.img, p.videoUrl].concat(p.gallery || [], (p.mediaItems || []).map(m => m && m.url))); v.catalog.splice(idx, 1); persist(); closeModal(); Sound.tone(420, .06); toast(" Product deleted by Admin (storage cleaned)"); renderStage(); }
      }
      break;
    }
    case "admin-edit-store-modal": if (!isAdmin()) break; openAdminEditStoreModal(d.v); break;
    case "admin-save-store": if (!isAdmin()) break; saveAdminEditStore(d.v); break;
    case "admin-hide-store": {
      if (!isAdmin()) break;
      const v = state.vendors.find(x => x.id === d.v);
      if (v) {
        v.hiddenByAdmin = !v.hiddenByAdmin;
        persist(); Sound.chime();
        toast(v.hiddenByAdmin ? " Store shadow-hidden from public (owner can still see it)" : " Store visible to everyone");
        closeModal(); renderStage();
      }
      break;
    }
    case "admin-reset-cat": {
      if (!isAdmin()) break;
      const v = state.vendors.find(x => x.id === d.v);
      if (v) { v.category = "Other"; persist(); Sound.chime(); toast("Category reset to “Other” for " + v.name); closeModal(); renderStage(); }
      break;
    }
    case "admin-verify-store": { const v = state.vendors.find(x => x.id === d.v); if (v && isAdmin()) { v.verified = !v.verified; persist(); Sound.chime(); renderStage(); } break; }
    case "admin-hide-store-rev": {
      if (!isAdmin()) break;
      const v = state.vendors.find(x => x.id === d.v);
      if (v && v.reviews && v.reviews[Number(d.i)]) {
        const r = v.reviews[Number(d.i)];
        r.hiddenByAdmin = !r.hiddenByAdmin;
        persist(); Sound.chime();
        toast(r.hiddenByAdmin ? " Review shadow-hidden (author still sees it)" : " Review unhidden");
        renderStage();
      }
      break;
    }
    case "admin-del-store-rev": { const v = state.vendors.find(x => x.id === d.v); if (v && isAdmin() && v.reviews) { v.reviews.splice(Number(d.i), 1); persist(); Sound.tone(420, .05); renderStage(); } break; }
    case "delete-prod-review": {
      const v = state.vendors.find(x => x.id === d.v);
      const p = v && (v.catalog || []).find(x => String(x.id) === String(d.p));
      const arr = p && p.prodReviews;
      const r = arr && arr[Number(d.i)];
      if (!r || !isReviewOwnedByMe(r)) { Sound.err(); toast("You can only delete your own review"); break; }
      arr.splice(Number(d.i), 1);
      persist(); Sound.tone(420, .06); toast("Your product review has been deleted");
      openProduct(d.v, d.p, true);
      break;
    }
    case "delete-store-review": {
      const v = state.vendors.find(x => x.id === d.v);
      const arr = v && v.reviews;
      const r = arr && arr[Number(d.i)];
      if (!r || !isReviewOwnedByMe(r)) { Sound.err(); toast("You can only delete your own review"); break; }
      arr.splice(Number(d.i), 1);
      persist(); Sound.tone(420, .06); toast("Your store review has been deleted");
      openStoreProfile(d.v, true);
      break;
    }
    case "admin-hide-prod-rev": {
      if (!isAdmin()) break;
      const f = findProduct(d.v, d.p);
      if (f.p && f.p.prodReviews && f.p.prodReviews[Number(d.i)]) {
        const r = f.p.prodReviews[Number(d.i)];
        r.hiddenByAdmin = !r.hiddenByAdmin;
        persist(); Sound.chime();
        toast(r.hiddenByAdmin ? " Review shadow-hidden (author still sees it)" : " Review unhidden");
        renderStage();
      }
      break;
    }
    case "admin-del-prod-rev": { const f = findProduct(d.v, d.p); if (f.p && isAdmin() && f.p.prodReviews) { f.p.prodReviews.splice(Number(d.i), 1); persist(); Sound.tone(420, .05); renderStage(); } break; }
    case "admin-hide-event": {
      if (!isAdmin()) break;
      const ev = state.events.find(x => x.id === d.e);
      if (ev) {
        ev.hiddenByAdmin = !ev.hiddenByAdmin;
        persist(); Sound.chime();
        toast(ev.hiddenByAdmin ? " Event shadow-hidden from public" : " Event visible to everyone");
        renderStage();
      }
      break;
    }
    case "admin-hide-ad": {
      if (!isAdmin()) break;
      const ad = state.sponsoredAds[Number(d.i)];
      if (ad) { ad.hiddenByAdmin = !ad.hiddenByAdmin; persist(); Sound.chime(); renderStage(); }
      break;
    }
    case "admin-del-ad": if (isAdmin()) { state.sponsoredAds.splice(Number(d.i), 1); persist(); Sound.tone(420, .05); renderStage(); } break;
    case "admin-hide-pdf": {
      if (!isAdmin()) break;
      const pq = state.pastQuestions[Number(d.i)];
      if (pq) { pq.hiddenByAdmin = !pq.hiddenByAdmin; persist(); Sound.chime(); renderStage(); }
      break;
    }
    case "admin-del-pdf": if (isAdmin()) { state.pastQuestions.splice(Number(d.i), 1); persist(); Sound.tone(420, .05); renderStage(); } break;
    case "admin-del-cbt": if (isAdmin()) { state.cbtQuizzes.splice(Number(d.i), 1); persist(); Sound.tone(420, .05); renderStage(); } break;
    case "admin-del-cbt-view": if (isAdmin()) { state.cbtQuizzes = state.cbtQuizzes.filter(q => q && String(q.id) !== String(d.q)); persist(); Sound.tone(420, .05); renderStage(); } break;
    case "withdraw-my-ad": {
      const idx = Number(d.i);
      const ad = state.sponsoredAds[idx];
      const v = ad && ad.vendorId ? state.vendors.find(x => x.id === ad.vendorId) : null;
      const ev = ad && ad.eventId ? state.events.find(x => x.id === ad.eventId && canManageEvent(x)) : null;
      if (!((v && canManageStore(v)) || ev)) { Sound.err(); toast("That ad isn't yours to withdraw"); break; }
      state.sponsoredAds.splice(idx, 1);
      persist(); Sound.tone(420, .06); toast("Ad withdrawn from homepage");
      renderStage();
      break;
    }
    case "delete-account": openDeleteAccountModal(); break;
    case "delete-account-confirm": deleteMyAccount(); break;
    case "admin-edit-pdf": openEditPdfModal(findPdf(d.pq), "admin"); break;
    case "owner-edit-pdf": openEditPdfModal(findPdf(d.pq), "owner"); break;
    case "save-pdf-edit": savePdfEdit(d.pq, d.mode); break;
    case "admin-del-pdf-view": deletePdfById(d.pq, true); break;
    case "owner-del-pdf": deletePdfById(d.pq, false); break;
    case "admin-hide-pdf-view": togglePdfHiddenById(d.pq); break;
    case "admin-edit-user": if (!isAdmin()) break; openAdminEditUserModal(d.u); break;
    case "admin-save-user": if (!isAdmin()) break; saveAdminEditUser(d.u); break;
    case "admin-ban-user": {
      if (!isAdmin()) break;
      const u = state.users.find(x => x && x.id === d.u);
      if (u) {
        u.banned = !u.banned;
        persist(); closeModal(); Sound.chime();
        toast(u.banned ? " " + u.name + " has been banned (stores & login blocked)" : "✓ " + u.name + " unbanned");
        renderStage();
      }
      break;
    }
    case "admin-del-user": {
      if (!isAdmin()) break;
      const idx = state.users.findIndex(x => x && x.id === d.u);
      if (idx >= 0) {
        const rm = state.users.splice(idx, 1)[0];
        persist(); Sound.tone(420, .05);
        toast(" Deleted user: " + rm.name);
        renderStage();
      }
      break;
    }
    case "sync-cloud": state.cloudSyncEnabled = true; persist(); pushCloud(); Sound.chime(); toast("☁️ Syncing with Supabase cloud…"); break;
    case "copy-emails": { const em = state.users.map(u => u && u.email).filter(Boolean).join(", "); if (navigator.clipboard) navigator.clipboard.writeText(em); Sound.chime(); toast("Copied " + state.users.length + " email addresses"); break; }
    case "broadcast": openBroadcast(); break;
    case "send-broadcast": sendBroadcast(); break;
    case "save-broadcast-accounts": saveBroadcastAccounts(); break;
    case "send-mass-broadcast": sendMassBroadcast(); break;
    case "promote": promoteUser(d.u, d.role); break;
    case "approve-staff": approveStaffUser(d.u); break;
    case "confirm-wipe": confirmWipe(); break;
    case "do-wipe": doWipe(); break;
    case "test-push": testPush(Number(d.delay || 0)); break;
  }
}, { passive: true });

function setSearch(v) {
  state.searchQuery = v || "";
  if (!v) { state.priceSort = "none"; state.minPrice = ""; state.maxPrice = ""; state.locFilter = "all"; state.searchFocused = false; }
  else state.searchFocused = true;
  renderStage();
  setTimeout(() => { const i = $("marketSearch"); if (i && v) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } }, 40);
}

document.addEventListener("input", function (e) {
  const t = e.target;
  if (t.id === "marketSearch") {
    state.searchQuery = t.value;
    const hasQ = t.value.trim().length > 0;
    const fr = $("searchFilterRow"), ir = $("searchIntentRow");
    if (fr) fr.style.display = hasQ ? "flex" : "none";
    if (ir) ir.style.display = (hasQ || state.searchFocused) ? "flex" : "none";
    debouncedMarketRefresh();
  } else if (t.id === "mapSearchInput") { state.mapSearchQuery = t.value; debouncedMapRefresh(); }
  else if (t.id === "minPriceInput") { state.minPrice = t.value; debouncedMarketRefresh(); }
  else if (t.id === "maxPriceInput") { state.maxPrice = t.value; debouncedMarketRefresh(); }
  else if (t.id === "prodCommentInput") { const c = $("prodRevCharCount"); if (c) c.textContent = String(t.value.length); }
  else if (t.id === "storeReviewInput") { const c = $("storeRevCharCount"); if (c) c.textContent = String(t.value.length); }
  else if (t.dataset && t.dataset.draftCap !== undefined) {
    const idx = Number(t.dataset.draftCap);
    if (state.tempUploadedMediaItems[idx]) state.tempUploadedMediaItems[idx].caption = cleanInput(t.value, 80);
  } else if (t.dataset && t.dataset.draftPrice !== undefined) {
    const idx = Number(t.dataset.draftPrice);
    if (state.tempUploadedMediaItems[idx]) state.tempUploadedMediaItems[idx].price = Math.max(0, Number(t.value) || 0);
  } else if (t.dataset && t.dataset.prodCap !== undefined) {
    const ctx = window._arrangeProdCtx;
    if (ctx) {
      const v = state.vendors.find(x => x.id === ctx.vid);
      if (v && v.catalog[ctx.prodIdx] && v.catalog[ctx.prodIdx].mediaItems[Number(t.dataset.prodCap)]) {
        const p = v.catalog[ctx.prodIdx];
        p.mediaItems[Number(t.dataset.prodCap)].caption = cleanInput(t.value, 80);
        syncProductMediaFields(p, v.photoUrl);
        persist();
      }
    }
  } else if (t.dataset && t.dataset.prodPrice !== undefined) {
    const ctx = window._arrangeProdCtx;
    if (ctx) {
      const v = state.vendors.find(x => x.id === ctx.vid);
      if (v && v.catalog[ctx.prodIdx] && v.catalog[ctx.prodIdx].mediaItems[Number(t.dataset.prodPrice)]) {
        const p = v.catalog[ctx.prodIdx];
        p.mediaItems[Number(t.dataset.prodPrice)].price = Math.max(0, Number(t.value) || 0);
        syncProductMediaFields(p, v.photoUrl);
        persist();
      }
    }
  }
}, { passive: true });

const debouncedMapRefresh = debounce(() => { state.mapSubTab = "boxes"; renderStage(); }, 260);

document.addEventListener("input", function (e) {
  const t = e.target;
  if (t && (t.id === "suPhone" || t.id === "csPhone")) {
    const p = waPhone(t.value || "");
    const prev = $(t.id === "suPhone" ? "suWaPreview" : "waOrderPreview");
    if (prev) prev.textContent = /^234\d{10}$/.test(p) ? "🔗 Orders link to: wa.me/" + p : "";
  }
});

document.addEventListener("change", function (e) {
  const t = e.target;
  if (t.id === "locSelect") { state.locFilter = t.value; Sound.tone(520, .04); refreshMarketResults(); }
  else if (t.id === "bcTemplate") applyBroadcastTemplate(t.value);
  else if (t.id === "csCat" || t.id === "esCat") {
    const w = $(t.id === "csCat" ? "csCatOtherWrap" : "esCatOtherWrap");
    if (w) w.style.display = t.value === "Other" ? "block" : "none";
  }
  else if (t.id === "acctAvatarFile") {
    const u = state.currentUser;
    if (u && t.files && t.files[0]) {
      const oldUrl = u.avatarUrl || "";
      openImageCropper(t.files[0], "circle", nu => {
        deleteSupabaseStorageObjects([oldUrl]);
        u.avatarUrl = nu;
        const idx = state.users.findIndex(x => x && (x.id === u.id || (x.email || "").toLowerCase() === (u.email || "").toLowerCase()));
        if (idx >= 0) state.users[idx].avatarUrl = nu;
        persist(); Sound.chime(); toast("✓ Profile picture updated · old one removed from storage"); renderStage();
      });
    }
    t.value = "";
  }
  else if (t.files && t.files.length) {
    if (t.id === "nsAvatarFile") {
      openImageCropper(t.files[0], "circle", u => { state.tempNewStoreAvatar = u; const p = $("nsAvatarPreview"); if (p) p.src = u; Sound.chime(); toast("1:1 store profile picture cropped & ready"); });
      t.value = "";
    } else if (t.id === "nsCoverFile") {
      openImageCropper(t.files[0], "cover", u => { state.tempNewStoreCover = u; const p = $("nsCoverPreview"); if (p) p.style.backgroundImage = "url('" + u + "')"; Sound.chime(); toast("Store cover banner cropped & ready"); });
      t.value = "";
    } else if (t.id === "studioAvatarFile") {
      const s = myStore();
      if (s) openImageCropper(t.files[0], "circle", u => { s.avatarUrl = u; persist(); Sound.chime(); toast("Store profile picture updated"); renderStage(); });
      t.value = "";
    } else if (t.id === "studioCoverFile") {
      const s = myStore();
      if (s) openImageCropper(t.files[0], "cover", u => { s.coverUrl = u; persist(); Sound.chime(); toast("Store cover photo updated"); renderStage(); });
      t.value = "";
    } else if (t.id === "spPics") {
      showAIHelper();
      const maxSlots = maxAllowedImageSlots();
      const curCount = state.tempUploadedMediaItems.filter(m => m.type !== "video").length;
      if (curCount >= maxSlots) {
        Sound.err();
        toast("You reached your " + maxSlots + " image limit · unlock +1 slot for ₦200!");
        t.value = "";
        openPay(EXTRA_SLOT_FEE, "extra-img-slot");
        return;
      }
      const files = Array.prototype.slice.call(t.files);
      t.value = "";
      if (files.length === 1) {
        openImageCropper(files[0], "square", u => {
          state.tempUploadedProductPics.push(u);
          state.tempUploadedMediaItems.push({ type: "img", url: u, caption: "" });
          Sound.chime();
          toast("1:1 photo cropped & added (" + state.tempUploadedMediaItems.filter(m => m.type !== "video").length + "/" + maxSlots + ")");
          refreshDraftMediaArranger();
        });
      } else {
        const avail = Math.max(0, maxSlots - curCount);
        const batch = files.slice(0, avail).filter(validateImageSize);
        let done = 0;
        batch.forEach(f => {
          const r = new FileReader();
          r.onload = ev => {
            const im = new Image();
            im.onload = () => {
              const cv = document.createElement("canvas"), S = 480; cv.width = cv.height = S;
              const cx = cv.getContext("2d"), m = Math.min(im.width, im.height);
              cx.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, S, S);
              const dUrl = cv.toDataURL("image/jpeg", 0.88);
              cv.toBlob(async blob => {
                let finalU = dUrl;
                if (blob) { const rem = await uploadBlobToSupabaseBucket(blob, "jpg", "products"); if (rem) finalU = rem; }
                state.tempUploadedProductPics.push(finalU);
                state.tempUploadedMediaItems.push({ type: "img", url: finalU, caption: "" });
                if (++done === batch.length) {
                  Sound.chime();
                  toast(batch.length + " photos compressed (88% JPEG) & added");
                  refreshDraftMediaArranger();
                }
              }, "image/jpeg", 0.88);
            };
            im.src = ev.target.result;
          };
          r.readAsDataURL(f);
        });
      }
    } else if (t.id === "spVideo") {
      if (!hasActiveVideoPass()) {
        Sound.err();
        t.value = "";
        toast("Unlock the ₦500 Monthly Video Upload Pass to attach product videos!");
        openPay(VIDEO_PASS_FEE, "unlock-video-pass");
        return;
      }
      const f = t.files[0];
      t.value = "";
      if (!validateVideoSize(f)) return;
      toast("Uploading video to media storage…", 2000);
      uploadBlobToSupabaseBucket(f, "mp4", "videos").then(remoteUrl => {
        if (remoteUrl) {
          state.tempUploadedProductVideo = remoteUrl;
          state.tempUploadedMediaItems = state.tempUploadedMediaItems.filter(m => m.type !== "video");
          state.tempUploadedMediaItems.push({ type: "video", url: remoteUrl, caption: "" });
          Sound.chime(); toast("Video uploaded to cloud bucket & attached!");
          refreshDraftMediaArranger();
        } else if (f.size <= 4 * 1024 * 1024) {
          const r = new FileReader();
          r.onload = ev => {
            state.tempUploadedProductVideo = ev.target.result;
            state.tempUploadedMediaItems = state.tempUploadedMediaItems.filter(m => m.type !== "video");
            state.tempUploadedMediaItems.push({ type: "video", url: ev.target.result, caption: "" });
            Sound.chime(); toast("Product video attached!");
            refreshDraftMediaArranger();
          };
          r.readAsDataURL(f);
        } else {
          const objUrl = URL.createObjectURL(f);
          state.tempUploadedProductVideo = objUrl;
          state.tempUploadedMediaItems = state.tempUploadedMediaItems.filter(m => m.type !== "video");
          state.tempUploadedMediaItems.push({ type: "video", url: objUrl, caption: "" });
          Sound.chime(); toast("Video attached for preview");
          refreshDraftMediaArranger();
        }
      });
    } else if (t.id === "sugSlideFile") {
      const f = t.files[0];
      t.value = "";
      if (f) openImageCropper(f, "wide169", u => {
        const title = (($("sugSlideTitle") || {}).value || "").trim();
        const kicker = (($("sugSlideKicker") || {}).value || "").trim();
        const body = (($("sugSlideBody") || {}).value || "").trim();
        const date = (($("sugSlideDate") || {}).value || "").trim();
        const time = (($("sugSlideTime") || {}).value || "").trim();
        const venue = (($("sugSlideVenue") || {}).value || "").trim();
        const price = (($("sugSlidePrice") || {}).value || "").trim();
        const phone = (($("sugSlidePhone") || {}).value || "").trim();
        const slide = { id: "sugslide_" + Date.now(), img: u, kicker: cleanInput(kicker, 26), title: cleanInput(title, 90) || "Untitled SUG Spotlight", body: cleanMultiline(body, 2000), date: cleanInput(date, 60), time: cleanInput(time, 40), venue: cleanInput(venue, 100), price: cleanInput(price, 40), phone: waPhone(phone || DEFAULT_ORDER_WA), at: Date.now() };
        const list = (Array.isArray(state.sugSlides) ? state.sugSlides.slice() : []).concat([slide]);
        state.sugSlides = list;
        try { localStorage.setItem("de_ade_sug_slides_v1", JSON.stringify(list)); } catch (e) {}
        persist(); Sound.chime(); toast("SUG slide added to the spotlight"); closeModal(); renderStage();
      });
    } else if (t.id === "arrangeAddPicFile") {
      const ctx = window._arrangeProdCtx;
      const f = t.files[0];
      t.value = "";
      if (ctx && f) {
        openImageCropper(f, "square", u => {
          const v = state.vendors.find(x => x.id === ctx.vid);
          if (v && v.catalog[ctx.prodIdx]) {
            const p = v.catalog[ctx.prodIdx];
            if (!Array.isArray(p.mediaItems)) p.mediaItems = [];
            p.mediaItems.push({ type: "img", url: u, caption: "", price: 0 });
            syncProductMediaFields(p, v.photoUrl);
            persist(); Sound.chime();
            toast("New color photo added · set its color name & ₦ price below");
            renderArrangeProductModal(); renderStage();
          }
        });
      }
    } else if (t.id === "admProdImgFile") {
      readKeepAspect(t.files[0], u => { state.tempAdminProdImg = u; const pv = $("admProdImgPreview"); if (pv) pv.src = u; const urlIn = $("admProdImg"); if (urlIn) urlIn.value = u; Sound.chime(); toast("Image ready — tap Save Changes to apply it"); }, "products");
      t.value = "";
    } else if (t.id === "adFile") {
      openImageCropper(t.files[0], "square", u => { state.tempAdPhoto = u; openRunAd(); Sound.chime(); toast("1:1 ad photo cropped & ready"); });
      t.value = "";
    } else if (t.id === "tmFile") {
      readKeepAspect(t.files[0], u => { state.tempTutorResultImg = u; const p = $("tmPreview"); if (p) { p.src = u; p.style.display = "block"; } Sound.chime(); toast("Result screenshot attached"); });
      t.value = "";
    } else if (t.id === "pdfFile") {
      const f = t.files[0]; state.tempDonatedPdfFileName = f.name; const s = $("pdfFileSlot"); if (s) s.textContent = "✓ Attached: " + f.name;
      if (f.size <= MAX_IMAGE_BYTES) {
        uploadBlobToSupabaseBucket(f, f.name.split(".").pop() || "pdf", "pdfs").then(rem => {
          if (rem) { state.tempDonatedPdfDataUrl = rem; Sound.chime(); toast("PDF uploaded to cloud vault"); }
          else {
            const r = new FileReader(); r.onload = ev => { state.tempDonatedPdfDataUrl = ev.target.result; Sound.chime(); toast("Attached: " + f.name); }; r.readAsDataURL(f);
          }
        });
      }
      t.value = "";
    } else if (t.id === "bpFile") {
      const f = t.files[0]; if (validateImageSize(f)) readKeepAspect(f, u => { state.tempBankProof = u; Sound.chime(); toast("Payment proof attached"); });
      t.value = "";
    }
  }
}, { passive: true });

let prodTouchStartX = 0;

let prodTouchStartY = 0;

document.addEventListener("touchstart", function (e) {
  if (e.target.closest && e.target.closest("#temuAdsTrack")) pauseAds();
  if (e.target.closest && e.target.closest("#prodCarouselBox") && e.touches && e.touches[0]) {
    prodTouchStartX = e.touches[0].clientX;
    prodTouchStartY = e.touches[0].clientY;
  } else {
    prodTouchStartX = 0;
    prodTouchStartY = 0;
  }
}, { passive: true });

document.addEventListener("touchend", function (e) {
  if (prodTouchStartX === 0 || Boolean(e.changedTouches) === false || Boolean(e.changedTouches[0]) === false) return;
  if (Boolean(e.target.closest) === false || Boolean(e.target.closest("#prodCarouselBox")) === false) return;
  const dx = e.changedTouches[0].clientX - prodTouchStartX;
  const dy = e.changedTouches[0].clientY - prodTouchStartY;
  prodTouchStartX = 0;
  prodTouchStartY = 0;
  if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
    stepProdSlide(dx < 0 ? 1 : -1, true);
  }
}, { passive: true });

document.addEventListener("wheel", function (e) { if (e.target.closest && e.target.closest("#temuAdsTrack")) pauseAds(); }, { passive: true });

document.addEventListener("scroll", function () { const tr = $("temuAdsTrack"); if (tr) syncAdDots(tr); }, { passive: true });

document.addEventListener("keydown", e => {
  if (e.key === "Escape") { closeModal(); openDrawer(false); }
  if (e.key === "Enter" && e.target && e.target.id === "loginPassInput") doSignIn();
  if (e.key === "Enter" && e.target && e.target.id === "prodCommentInput") { const c = window._productCtx; if (c) postProdReview(c.v.id, c.p.id); }
  if (e.key === "Enter" && e.target && e.target.id === "storeReviewInput") { const c = window._storeCtx; if (c) postStoreReview(c.v.id); }
});

window.addEventListener("popstate", () => {
  const dr = $("hamburgerBackdrop"), md = $("modalBackdrop");
  if (dr && dr.classList.contains("open")) { dr.classList.remove("open"); return; }
  if (md && md.classList.contains("open")) { closeModal(); return; }
  if (state.activeTab === "auth") { state.activeTab = state.prevTab || "market"; renderStage(); return; }
  if (state.roleMode === "vendor") { state.roleMode = "student"; state.forceCreateNewStore = false; renderStage(); }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopAdsCarousel();
  else {
    if (state.activeTab === "market" && state.roleMode === "student") startAdsCarousel();
    if (state.cloudSyncEnabled) pullCloud(true);
  }
});

window.addEventListener("online", () => { if (state.cloudSyncEnabled) pullCloud(false); });
