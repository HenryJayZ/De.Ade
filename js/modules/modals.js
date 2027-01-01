import { APP_TOUR_STEPS, EXTRA_SLOT_FEE, IS_SECURE_CTX, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, SUPPORT_EMAIL, TEMPLATE_GALLERY, TERMS_VERSION } from "../config.js";
import { $, Sound, addNotification, cleanMultiline, esc, toast, visibleNotifs } from "../utils.js";
import { persist, state } from "../state.js";
import { uploadBlobToSupabaseBucket } from "../cloud.js";
import { canEditAbout, isAdmin } from "../auth.js";
import { closeModal, modalHead, openModal, renderStage, updateChrome } from "../ui.js";
import { maxAllowedImageSlots, myStore, openRunAd, refreshDraftMediaArranger } from "./vendor.js";
import { openEventEditor } from "./pulse.js";
import { openPay } from "./payments.js";

export function openNotifications() {
  Sound.tone(580, .05);
  visibleNotifs().forEach(n => n.unread = false); persist(); updateChrome();
  const perm = ("Notification" in window && IS_SECURE_CTX) ? Notification.permission : "unsupported";
  const label = perm === "granted" ? "✓ Phone push notifications active" : (perm === "denied" ? "<i class=&quot;ph-fill ph-warning&quot;></i> Browser push blocked · using in-app banner" : (perm === "unsupported" ? "ℹ️ Deploy over HTTPS to enable real phone push" : "Tap below to test & enable phone alerts"));
  openModal(`${modalHead("Product, Discount & Event Alerts", "ph-bell-ringing")}
    <div style="background:rgba(52,211,153,.12);border:1.5px solid var(--em);padding:10px;border-radius:10px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px">
        <strong style="font-size:12px;color:var(--em)"><i class=&quot;ph-duotone ph-bell-ringing&quot;></i> Live Notification Tester</strong><span style="font-size:10.5px;color:var(--text-muted)">${label}</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        <button class="btn-amber" style="height:33px;font-size:11px" data-act="test-push" data-delay="0"><i class="ph-bold ph-bell-ringing"></i><span>Test Alert Now</span></button>
        <button class="btn-emerald-outline" style="height:33px;font-size:11px" data-act="test-push" data-delay="5"><i class="ph-bold ph-timer"></i><span>Test in 5 Secs</span></button></div></div>
    ${visibleNotifs().map(n => `<div style="padding:9px;border-radius:9px;background:var(--bg-solid);border:1px solid var(--amber);margin-bottom:7px;font-size:12px">
      <strong style="color:var(--amber)">${esc(n.vendor)}</strong><div style="color:var(--text-sub);margin-top:2px">${esc(n.text)}</div>
      <div style="font-size:10px;color:var(--text-muted);margin-top:3px">${esc(n.time)}</div></div>`).join("") || '<p style="font-size:12px;color:var(--text-muted)">No alerts yet.</p>'}`, false);
}

export function testPush(delay) {
  const title = "<i class=&quot;ph-duotone ph-bell-ringing&quot;></i> De-Ade Live Test Notification";
  const body = "Your phone is now receiving instant New Product, Discount & Pulse Event alerts on De-Ade!";
  Sound.chime();
  if (Number(delay) > 0) {
    toast("Lock your screen or wait " + delay + "s · test alert incoming…");
    setTimeout(() => addNotification("De-Ade System Test", body, title), Number(delay) * 1000);
    return;
  }
  addNotification("De-Ade System Test", body, title); openNotifications();
}

export function openAppTour(stepIdx) {
  Sound.tone(560, .05);
  if (typeof stepIdx === "number") state.tourStep = Math.max(0, Math.min(APP_TOUR_STEPS.length - 1, stepIdx));
  const st = APP_TOUR_STEPS[state.tourStep] || APP_TOUR_STEPS[0];
  openModal(`${modalHead("Help · Interactive App Tour & Support", "ph-compass")}
    <div class="tour-step-card">
      <span class="tour-step-num">${esc(st.badge)}</span>
      <h3 style="font-size:17.5px;font-weight:800;margin-bottom:6px;color:#FFFFFF">${esc(st.title)}</h3>
      <p style="font-size:12.5px;color:#E8F0E8;line-height:1.55;margin-bottom:12px">${esc(st.desc)}</p>
      <div style="display:flex;gap:6px;justify-content:center;margin-bottom:4px">
        ${APP_TOUR_STEPS.map((_, i) => `<button type="button" data-act="tour-step" data-step="${i}" style="width:${i === state.tourStep ? "24px" : "8px"};height:8px;border-radius:99px;background:${i === state.tourStep ? "var(--amber)" : "rgba(255,255,255,.3)"};transition:all .2s"></button>`).join("")}
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
      <button class="btn-emerald-outline" style="height:38px" data-act="tour-step" data-step="${state.tourStep > 0 ? state.tourStep - 1 : APP_TOUR_STEPS.length - 1}"><i class="ph-bold ph-arrow-left"></i><span>Previous</span></button>
      <button class="btn-amber" style="height:38px" data-act="tour-step" data-step="${(state.tourStep + 1) % APP_TOUR_STEPS.length}"><span>${state.tourStep === APP_TOUR_STEPS.length - 1 ? "Restart Tour" : "Next Step"}</span><i class="ph-bold ph-arrow-right"></i></button>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
      <button class="btn-emerald-outline" style="height:38px" data-act="tour-jump" data-target="${st.tab}"><i class="ph-bold ph-navigation-arrow"></i><span>${esc(st.cta)}</span></button>
      <button class="btn-emerald-outline" style="height:38px" data-act="vendor-onboard"><i class="ph-bold ph-storefront"></i><span>Vendor Guide</span></button>
    </div>
    <div style="padding:10px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--line-border);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div style="font-size:11.5px"><strong style="color:var(--amber);display:block"><i class=&quot;ph-duotone ph-envelope-simple&quot;></i> Official Help &amp; Reply Desk</strong><span>${SUPPORT_EMAIL}</span></div>
      <a class="btn-amber" style="height:32px;padding:0 11px;font-size:11px;text-decoration:none" href="mailto:${SUPPORT_EMAIL}?subject=De-Ade%20Support%20Inquiry"><i class="ph-bold ph-envelope-simple"></i><span>Email Us</span></a>
    </div>
    <button class="btn-emerald-outline wide-btn" data-act="trust-safety"><i class="ph-bold ph-shield-check"></i><span>Payment Safety &amp; Campus Verification Info</span></button>`, false);
}

export function openVendorOnboarding() {
  Sound.chime();
  const ms = myStore();
  openModal(`${modalHead("Vendor Onboarding Guide · Open Your Free Store", "ph-storefront")}
    <div style="background:linear-gradient(135deg,rgba(245,158,11,.18),rgba(52,211,153,.14));border:1.5px solid var(--amber);border-radius:12px;padding:12px;margin-bottom:12px">
      <div style="font-size:10.5px;font-weight:800;color:var(--amber);text-transform:uppercase"><i class=&quot;ph-fill ph-rocket-launch&quot;></i> First 50 UniAbuja Vendors Onboarding</div>
      <div style="font-size:14px;font-weight:800;margin-top:2px">Your 1st Campus Store on De-Ade is 100% FREE</div>
      <p style="font-size:11.5px;color:var(--text-sub);margin-top:4px;line-height:1.45">Every store, product, cropped 88% JPEG photo, and video is permanently tied to your account.</p>
    </div>
    <div class="onboard-check-row"><strong style="color:var(--amber)">1.</strong><div><strong>Tap "+ Create Store"</strong> beside the category bar (or the big <b>+</b> button at the bottom on mobile).</div></div>
    <div class="onboard-check-row"><strong style="color:var(--amber)">2.</strong><div><strong>Crop or Pick a Template Image:</strong> Drag &amp; zoom your profile face or product photo, or pick a ready-made template if you don't have a photo yet.</div></div>
    <div class="onboard-check-row"><strong style="color:var(--amber)">3.</strong><div><strong>Add Up to 10 Photos Free:</strong> Add floating captions to your photos and share your store link on WhatsApp!</div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
      <button type="button" class="btn-amber" style="height:40px" data-act="${ms ? "manage-store" : "new-store"}"><i class="ph-bold ph-storefront"></i><span>${ms ? "Open My Store" : "+ Create My Free Store"}</span></button>
      <button type="button" class="btn-emerald-outline" style="height:40px" data-act="copy-vendor-invite"><i class="ph-bold ph-copy"></i><span>Copy Vendor Invite</span></button>
    </div>`, false);
}

export function copyVendorInviteWriteup() {
  const txt = "<i class=&quot;ph-fill ph-rocket-launch&quot;></i> *De-Ade (Digital Adelabu) · Official UniAbuja Vendor Onboarding*\n\nAre you a student business owner or vendor in UniAbuja? Put your campus store in every student's pocket for FREE!\n\n<i class=&quot;ph-fill ph-check-circle&quot;></i> 100% Free first campus store\n<i class=&quot;ph-fill ph-check-circle&quot;></i> Upload 1:1 product photos & videos\n<i class=&quot;ph-fill ph-check-circle&quot;></i> Receive direct orders on your WhatsApp\n<i class=&quot;ph-fill ph-check-circle&quot;></i> Get pinned on the UniAbuja Campus Map\n\n👉 Open your store now: https://de-ade.vercel.app/?onboard=1";
  if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
  Sound.chime();
  toast("✓ Vendor onboarding writeup & link copied!");
}

export function openTrustSafety() {
  Sound.chime();
  openModal(`${modalHead("Payment Safety & Campus Verification", "ph-shield-check")}
    <div style="background:rgba(52,211,153,.12);border:1.5px solid var(--em);border-radius:12px;padding:12px;margin-bottom:12px">
      <div style="font-size:11px;font-weight:800;color:var(--em);text-transform:uppercase"><i class=&quot;ph-duotone ph-shield-check&quot;></i> How De-Ade Protects Students &amp; Vendors</div>
      <div style="font-size:13.5px;font-weight:800;margin-top:3px">Built with Verified Campus Accountability</div>
    </div>
    <div class="onboard-check-row"><i class="ph-fill ph-seal-check" style="color:var(--em);font-size:18px;flex-shrink:0"></i><div><strong>Physical Stall &amp; GPS Hostel Verification:</strong> Verified vendors have confirmed UniAbuja stall locations or registered hostel/departmental identities.</div></div>
    <div class="onboard-check-row"><i class="ph-fill ph-whatsapp-logo" style="color:var(--amber);font-size:18px;flex-shrink:0"></i><div><strong>Direct Buyer-to-Seller WhatsApp Orders:</strong> Product orders connect you directly with the vendor on WhatsApp so you can inspect or confirm delivery on campus.</div></div>
    <div class="onboard-check-row"><i class="ph-fill ph-lock-key" style="color:#38BDF8;font-size:18px;flex-shrink:0"></i><div><strong>Licensed Gateway Checkout:</strong> Platform passes are processed via CBN-licensed Paystack or verified bank transfer receipts. Support: <b>${SUPPORT_EMAIL}</b></div></div>
    <button type="button" class="btn-amber wide-btn" style="margin-top:8px" data-act="close-modal"><span>Got It</span></button>`, false);
}

export function openAbout() {
  Sound.chime();
  const canEdit = canEditAbout();
  openModal(`${modalHead("About De-Ade · Digital Adelabu", "ph-book-open-text")}
    <div style="background:rgba(245,158,11,.12);border:1px solid var(--amber);padding:11px;border-radius:11px;margin-bottom:11px">
      <div style="font-size:10.5px;font-weight:800;color:var(--amber);text-transform:uppercase">Official Tagline</div>
      <div style="font-size:14.5px;font-weight:800">De-Ade (Digital Adelabu) · Your Campus Market in Your Pocket</div></div>
    ${canEdit ? `<div class="form-group"><label>Our Story, Inspiration &amp; Vision (Admin Editable)</label>
      <textarea id="aboutStoryInput" class="form-control" rows="9" style="line-height:1.6;white-space:pre-wrap">${esc(state.aboutStory)}</textarea></div>`
      : `<div style="background:var(--bg-solid);border:var(--card-border);padding:13px;border-radius:11px;margin-bottom:12px;font-size:13px;color:var(--text-sub);line-height:1.65;white-space:pre-wrap">${esc(state.aboutStory)}</div>`}
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${canEdit
        ? `<button class="btn-amber" style="flex:1;min-width:150px" data-act="save-about"><i class="ph-bold ph-check"></i><span>Save Story Edits</span></button>`
        : `<button class="btn-amber" style="flex:1;min-width:150px" data-act="tour"><i class="ph-bold ph-compass"></i><span>Take App Tour</span></button>`}
      <button class="btn-emerald-outline" style="flex:1;min-width:120px" data-act="close-modal"><span>Close</span></button></div>
    <div style="margin-top:14px;padding-top:11px;border-top:1px solid var(--line-border);font-size:11px;color:var(--text-muted);line-height:1.6">
      Official Support &amp; Reply Desk: <a href="mailto:${SUPPORT_EMAIL}" style="color:var(--amber);font-weight:800">${SUPPORT_EMAIL}</a><br>
      <br><button type="button" style="color:var(--em);font-weight:800;text-decoration:underline;margin-top:4px" data-act="open-terms" data-sec="terms">Read Terms &amp; Conditions &amp; Privacy Policy</button><br>
      Built for the University of Abuja community. 🇳🇬</div>`, false);
}

export function saveAbout() {
  if (!isAdmin()) return;
  const el = $("aboutStoryInput");
  if (el && el.value.trim()) { state.aboutStory = cleanMultiline(el.value, 2500); state._siteConfigDirty = true; persist(); Sound.chime(); toast("✓ About De-Ade story updated — syncing to all devices…"); closeModal(); }
}

export function openTermsModal(section) {
  Sound.tone(520, .04);
  const tab = section === "privacy" ? "privacy" : "terms";
  const termsBody = `
    <div style="font-size:12px;color:var(--text-sub);line-height:1.6;display:flex;flex-direction:column;gap:10px">
      <div style="background:rgba(245,158,11,.12);border:1px solid var(--amber);padding:9px 11px;border-radius:9px;font-size:11.5px">
        <strong style="color:var(--amber)">Effective Date:</strong> ${TERMS_VERSION} · <strong>Platform:</strong> De-Ade (Digital Adelabu) · <strong>Contact:</strong> ${SUPPORT_EMAIL}
      </div>

      <div>
        <strong style="color:var(--text-main);display:block;margin-bottom:2px">1. Acceptance &amp; Platform Role (Intermediary Notice)</strong>
        By creating an account, browsing, listing products, or contacting vendors through De-Ade (Digital Adelabu), you agree to these Terms. De-Ade is strictly a digital campus marketplace directory and student utility platform for the University of Abuja community. <strong>De-Ade does not own, manufacture, inspect, store, or deliver products listed by independent student vendors.</strong> All purchases and deliveries arranged via WhatsApp or in person are direct contracts strictly between the buyer and the vendor.
      </div>

      <div>
        <strong style="color:var(--text-main);display:block;margin-bottom:2px">2. Buyer Safety &amp; Zero Warranty on Third-Party Goods</strong>
        Always inspect items and confirm vendor identity at safe, public campus locations before paying. While De-Ade offers optional stall verification badges and user reviews, De-Ade makes no warranty regarding product quality, food safety, legality, pricing accuracy, or delivery timeliness by any third-party vendor or Keke rider. To the fullest extent permitted by Nigerian law, De-Ade and its student founders are not liable for any indirect, incidental, financial, or personal loss arising from buyer-vendor transactions.
      </div>

      <div>
        <strong style="color:var(--text-main);display:block;margin-bottom:2px">3. Vendor Responsibility, Indemnity &amp; Prohibited Listings</strong>
        <strong>You (the vendor/uploader) are solely and entirely responsible</strong> for the accuracy, legality, safety, condition, sourcing, quality, and fulfilment of everything you list and everything you upload. You are solely responsible for every order you receive, every payment you collect, every delivery you make, and every dispute, refund, claim, loss, injury, or damage arising from your listings, your goods or services, your customers, or your own conduct. <strong>You agree to indemnify, defend, and hold De-Ade, its administrators, its student founders, and its partners completely harmless</strong> from and against any claims, costs, damages, fines, or legal fees arising from your breach, your content, your conduct, or your listings, and you confirm you are legally able to enter into this agreement. Listing illegal goods, weapons, controlled substances, counterfeit or stolen items, fraudulent schemes, adult content, hazardous materials, or impersonating another business is strictly prohibited and may result in immediate removal, permanent ban, reporting to authorities, and claims against you. Nothing in these Terms limits De-Ade's liability where Nigerian law does not permit it.
      </div>

      <div>
        <strong style="color:var(--text-main);display:block;margin-bottom:2px">4. User Content, Reviews &amp; Study Hub Copyright Takedown</strong>
        You retain ownership of content you upload (store photos, reviews, event flyers, and Study Hub notes/PDFs), and grant De-Ade a non-exclusive license to display it within the app. You warrant that any PDF or study material you donate does not infringe third-party copyright or university exam integrity rules. If you are a lecturer, author, or rights holder requesting removal of any file or listing, email <strong>${SUPPORT_EMAIL}</strong> with the item title for prompt takedown.
      </div>

      <div>
        <strong style="color:var(--text-main);display:block;margin-bottom:2px">5. Moderation &amp; Account Termination</strong>
        De-Ade administrators reserve the right, at their sole discretion and without prior notice or liability, to shadow-hide, edit, remove any listing, review, event, or PDF, or suspend/ban any account suspected of fraud, abuse, harassment, or violation of these Terms.
      </div>

      <div>
        <strong style="color:var(--text-main);display:block;margin-bottom:2px">6. Digital Platform Fees &amp; Voluntary Support</strong>
        Optional paid unlocks (such as additional store slots, second addresses, extra image slots, monthly video passes, or sponsored homepage ads) and voluntary donations are digital service fees. Once unlocked or published, digital credits and ad slots are non-refundable unless a verified duplicate billing error occurred—report payment issues within 7 days to <strong>${SUPPORT_EMAIL}</strong>. Paid promotions increase visibility only and do not guarantee sales.
      </div>

      <div>
        <strong style="color:var(--text-main);display:block;margin-bottom:2px">7. Service Availability &amp; Governing Law</strong>
        De-Ade is provided on an "as-is" and "as-available" basis without guarantee of uninterrupted uptime. These Terms are governed by the laws of the Federal Republic of Nigeria. Any dispute with the platform shall first be submitted in good faith to <strong>${SUPPORT_EMAIL}</strong> for amicable resolution before formal legal action.
      </div>
    </div>`;

  const privacyBody = `
    <div style="font-size:12px;color:var(--text-sub);line-height:1.6;display:flex;flex-direction:column;gap:10px">
      <div style="background:rgba(52,211,153,.12);border:1px solid var(--em);padding:9px 11px;border-radius:9px;font-size:11.5px">
        <strong style="color:var(--em)">NDPA Privacy Notice:</strong> De-Ade collects only what is needed to run the campus app. We do <strong>not</strong> use tracking cookies and we never sell student data.
      </div>

      <div>
        <strong style="color:var(--text-main);display:block;margin-bottom:2px">1. Information You Provide</strong>
        When you sign up, we store your name, email address, department/level, WhatsApp number, and hashed password so your stores, saved items, follows, and orders stay synced across sessions. Vendor store addresses and WhatsApp numbers are displayed publicly so buyers can reach you.
      </div>

      <div>
        <strong style="color:var(--text-main);display:block;margin-bottom:2px">2. Zero-Cookie Anonymous Diagnostics</strong>
        To improve speed and learn which campus features students use most, De-Ade records anonymous, aggregated usage counts (such as popular tabs, search trends, device type, theme preference, and crash logs) tied only to a random local device ID. <strong>No emails, names, phone numbers, or exact GPS coordinates are included in diagnostics.</strong> You can opt out anytime in <strong>Settings -&gt; Anonymous app diagnostics</strong>.
      </div>

      <div>
        <strong style="color:var(--text-main);display:block;margin-bottom:2px">3. Location (GPS) Permission</strong>
        GPS access is strictly optional and only runs when you tap <em>Near Me</em> or <em>Confirm Address via GPS</em>. We do not track your location in the background.
      </div>

      <div>
        <strong style="color:var(--text-main);display:block;margin-bottom:2px">4. Your Data Rights &amp; Instant Account Deletion</strong>
        In line with the Nigeria Data Protection Act (NDPA), you can edit your profile or permanently erase your account, stores, and uploaded media anytime from <strong>Account -&gt; Delete My Account</strong>, or by emailing <strong>${SUPPORT_EMAIL}</strong>.
      </div>
    </div>`;

  openModal(`${modalHead("Terms & Privacy Policy", "ph-file-text")}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:var(--bg-solid);padding:4px;border-radius:10px;border:1px solid var(--line-border);margin-bottom:11px">
      <button type="button" class="filter-pill ${tab === "terms" ? "active" : ""}" style="justify-content:center;padding:8px 10px;border-radius:7px" data-act="terms-tab" data-sec="terms"><i class="ph-bold ph-scales"></i><span>Terms &amp; Conditions</span></button>
      <button type="button" class="filter-pill ${tab === "privacy" ? "active" : ""}" style="justify-content:center;padding:8px 10px;border-radius:7px" data-act="terms-tab" data-sec="privacy"><i class="ph-bold ph-shield-check"></i><span>Privacy Policy</span></button>
    </div>
    <div style="max-height:60vh;overflow-y:auto;padding-right:4px;margin-bottom:12px">${tab === "privacy" ? privacyBody : termsBody}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <a class="btn-emerald-outline" style="height:38px;text-decoration:none" href="mailto:${SUPPORT_EMAIL}?subject=De-Ade%20Legal%20%26%20Takedown%20Request"><i class="ph-bold ph-envelope-simple"></i><span>Contact Legal Desk</span></a>
      <button type="button" class="btn-amber" style="height:38px" data-act="close-modal"><span>Close</span></button>
    </div>`, false);
}

export function openSettings() {
  Sound.chime();
  const ms = myStore();
  openModal(`${modalHead("Settings", "ph-gear-six")}
    <div class="set-row"><i class="ph-duotone ${state.soundEnabled ? "ph-speaker-high" : "ph-speaker-slash"} set-ico"></i><span class="set-lbl">App click &amp; alert sounds</span>
      <label class="set-switch"><input type="checkbox" ${state.soundEnabled ? "checked" : ""} data-act="toggle-sound"><span></span></label></div>
    <div class="set-row"><i class="ph-duotone ph-image-square set-ico"></i><span class="set-lbl">3D topographic wallpaper</span>
      <label class="set-switch"><input type="checkbox" ${state.wallpaper3d ? "checked" : ""} data-act="toggle-wall"><span></span></label></div>
    <div class="set-row"><i class="ph-duotone ph-sun-dim set-ico"></i><span class="set-lbl">Dark Forest mode</span>
      <label class="set-switch"><input type="checkbox" ${state.theme === "dark" ? "checked" : ""} data-act="toggle-theme"><span></span></label></div>
    <div class="set-row"><i class="ph-duotone ph-device-mobile-camera set-ico"></i><span class="set-lbl">Phone frame preview (PC only)</span>
      <label class="set-switch"><input type="checkbox" ${state.mobilePreview ? "checked" : ""} data-act="toggle-preview"><span></span></label></div>
    <div class="set-row"><i class="ph-duotone ph-chart-line-up set-ico"></i><span class="set-lbl">Anonymous app diagnostics (no cookies, no PII)</span>
      <label class="set-switch"><input type="checkbox" ${state.diagEnabled ? "checked" : ""} data-act="toggle-diag"><span></span></label></div>
    ${state.currentUser ? `<button class="set-row" data-act="change-pw"><i class="ph-duotone ph-key set-ico"></i><span class="set-lbl">Change My Account Password</span><i class="ph-bold ph-caret-right"></i></button>` : ""}
    ${ms ? `<button class="set-row" style="border-color:var(--danger);background:rgba(239,68,68,.1)" data-act="confirm-delete-store" data-v="${ms.id}">
        <i class="ph-duotone ph-trash set-ico" style="color:var(--danger)"></i>
        <span class="set-lbl" style="color:var(--danger)">Delete My Store (${esc(ms.name)})</span><i class="ph-bold ph-caret-right" style="color:var(--danger)"></i></button>` : ""}
    <button class="set-row" data-act="tour"><i class="ph-duotone ph-compass set-ico"></i><span class="set-lbl">Help, App Tour &amp; Support (${SUPPORT_EMAIL})</span><i class="ph-bold ph-caret-right"></i></button>
    <button class="set-row" data-act="vendor-onboard"><i class="ph-duotone ph-rocket-launch set-ico"></i><span class="set-lbl">Vendor Onboarding Guide</span><i class="ph-bold ph-caret-right"></i></button>
    <button class="set-row" data-act="trust-safety"><i class="ph-duotone ph-shield-check set-ico"></i><span class="set-lbl">Safety, Verification &amp; Payment Protection</span><i class="ph-bold ph-caret-right"></i></button>
    <button class="set-row" data-act="gps-near"><i class="ph-duotone ph-map-pin-line set-ico"></i><span class="set-lbl">Detect my campus location (GPS)</span><i class="ph-bold ph-compass"></i></button>
    <button class="set-row" data-act="about"><i class="ph-duotone ph-book-open-text set-ico"></i><span class="set-lbl">About De-Ade · Our Story</span><i class="ph-bold ph-caret-right"></i></button>
    <button class="set-row" data-act="open-terms" data-sec="terms"><i class="ph-duotone ph-file-text set-ico"></i><span class="set-lbl">Terms &amp; Conditions and Privacy Policy</span><i class="ph-bold ph-caret-right"></i></button>
    ${isAdmin() ? `<button class="set-row" data-act="admin"><i class="ph-duotone ph-crown set-ico"></i><span class="set-lbl">Super Admin Moderation Page</span><i class="ph-bold ph-caret-right"></i></button>` : ""}
    <button class="set-row" data-act="hard-refresh"><i class="ph-duotone ph-arrows-clockwise set-ico"></i><span class="set-lbl">Force refresh &amp; clear old app cache</span><i class="ph-bold ph-caret-right"></i></button>`, false);
}

export function openInstall() {
  Sound.chime();
  const ua = navigator.userAgent || "";
  const plat = (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) ? "ios" : (/android/i.test(ua) ? "android" : "pc");
  const liveUrl = (location.origin && location.origin.indexOf("http") === 0) ? location.origin : "https://de-ade.vercel.app";
  const apkUrl = "https://de-ade.vercel.app/De-Ade.apk";
  openModal(`${modalHead("Get the De-Ade App (APK or Instant Web App)", "ph-device-mobile")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Choose how you want to install De-Ade on your phone or laptop below:</p>

    <div style="padding:13px;border-radius:12px;background:linear-gradient(135deg,rgba(245,158,11,.16),rgba(52,211,153,.1));border:2px solid var(--amber);margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
        <span style="background:var(--amber);color:var(--amber-ink);font-size:9.5px;font-weight:800;padding:2px 8px;border-radius:99px">OPTION 1 · ANDROID APK FILE</span>
        <span style="font-size:10.5px;color:var(--em);font-weight:800"><i class=&quot;ph-duotone ph-package&quot;></i> De-Ade.apk</span>
      </div>
      <div style="font-weight:800;font-size:14.5px;margin-bottom:4px"><i class=&quot;ph-duotone ph-robot&quot;></i> Download Native Android APK Installer</div>
      <p style="font-size:11.5px;color:var(--text-sub);line-height:1.45;margin-bottom:8px">Best if you want the actual <b>De-Ade.apk</b> file downloaded to your Android phone (you can also share the file on WhatsApp or Xender).</p>
      <ol style="padding-left:18px;font-size:11.5px;color:var(--text-sub);line-height:1.6;margin-bottom:10px">
        <li>Tap <b>"Download De-Ade.apk File"</b> below.</li>
        <li>Open the downloaded <b>De-Ade.apk</b> file in your browser Downloads.</li>
        <li>Tap <b>Install</b> (if Android asks, tap <i>"Install anyway"</i>).</li>
      </ol>
      <a href="${apkUrl}" download="De-Ade.apk" target="_blank" rel="noopener" class="btn-amber wide-btn" style="text-decoration:none;color:inherit">
        <i class="ph-bold ph-android-logo" style="font-size:18px"></i>
        <span>Download De-Ade.apk File (Android Only)</span>
      </a>
    </div>

    <div style="padding:13px;border-radius:12px;background:var(--bg-solid);border:1.5px solid var(--em);margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
        <span style="background:var(--em);color:var(--em-ink);font-size:9.5px;font-weight:800;padding:2px 8px;border-radius:99px">OPTION 2 · INSTANT WEB APP (ALL DEVICES)</span>
        <span style="font-size:10.5px;color:var(--amber);font-weight:800"><i class=&quot;ph-fill ph-lightning&quot;></i> Zero Heavy Download</span>
      </div>
      <div style="font-weight:800;font-size:14.5px;margin-bottom:4px"><i class=&quot;ph-duotone ph-globe&quot;></i> Install Direct Web App (Android, iPhone &amp; PC)</div>
      <p style="font-size:11.5px;color:var(--text-sub);line-height:1.45;margin-bottom:8px">Installs straight from your browser in 2 seconds, updates automatically, and works on <b>iPhone, Android, and PC (Microsoft Edge / Chrome)</b>.</p>
      <div class="smart-row" style="margin-bottom:8px">
        <button class="filter-pill ${plat === "android" ? "active" : ""}" data-act="install-tab" data-t="android"><i class=&quot;ph-duotone ph-robot&quot;></i> Android Chrome</button>
        <button class="filter-pill ${plat === "ios" ? "active" : ""}" data-act="install-tab" data-t="ios">🍎 iPhone (Safari)</button>
        <button class="filter-pill ${plat === "pc" ? "active" : ""}" data-act="install-tab" data-t="pc">💻 PC (Edge / Chrome)</button>
      </div>
      <div id="installAndroid" style="display:${plat === "android" ? "block" : "none"};font-size:11.5px;line-height:1.6;margin-bottom:8px;color:var(--text-sub)">
        • Tap <b>"Install Instant Web App Now"</b> below (or tap your Chrome menu <b>⋮</b> → <b>"Install app / Add to Home screen"</b>).
      </div>
      <div id="installIOS" style="display:${plat === "ios" ? "block" : "none"};font-size:11.5px;line-height:1.6;margin-bottom:8px;color:var(--text-sub)">
        1. Open <b>${esc(liveUrl)}</b> in <b>Safari</b> on your iPhone.<br>
        2. Tap the <b>Share</b> icon <i class="ph-bold ph-export"></i> at the bottom.<br>
        3. Scroll down and tap <b>"Add to Home Screen"</b> → <b>Add</b>.
      </div>
      <div id="installPC" style="display:${plat === "pc" ? "block" : "none"};font-size:11.5px;line-height:1.6;margin-bottom:8px;color:var(--text-sub)">
        • Look at the right side of your <b>Microsoft Edge or Chrome address bar</b> at the top of your screen and click the <b>App Install icon (⊞ / 📥)</b>, OR click the button below:
      </div>
      <button type="button" class="btn-emerald-outline wide-btn" style="border-width:1.5px;font-weight:800" data-act="one-tap-install">
        <i class="ph-bold ph-cursor-click"></i>
        <span>Install Instant Web App Now</span>
      </button>
    </div>

    <div style="background:#fff;padding:12px;border-radius:12px;text-align:center;margin-bottom:8px">
      <div id="qrSlot" style="min-height:160px;display:flex;align-items:center;justify-content:center;color:#06251A;font-size:11px;font-weight:700">Generating scannable QR…</div>
      <div style="font-size:10.5px;color:#374151;font-weight:700;margin-top:6px">Scan with any phone camera to open De-Ade</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button class="btn-emerald-outline" style="height:38px" data-act="copy-install"><i class="ph-bold ph-link"></i><span>Copy Web App Link</span></button>
      <button class="btn-emerald-outline" style="height:38px" data-act="copy-apk-link"><i class="ph-bold ph-android-logo"></i><span>Copy Direct APK Link</span></button>
    </div>`, false);
  setTimeout(() => drawQR(liveUrl), 80);
}

function drawQR(url) {
  const slot = $("qrSlot"); if (!slot) return;
  if (window.QRCode) { try { slot.innerHTML = ""; new window.QRCode(slot, { text: url, width: 170, height: 170, correctLevel: window.QRCode.CorrectLevel.M }); return; } catch (e) {} }
  const img = new Image(); img.style.cssText = "width:170px;height:170px";
  img.onload = () => { slot.appendChild(img); slot.innerHTML = ""; slot.appendChild(img); };
  img.onerror = () => { slot.innerHTML = '<div style="color:#6B7280;font-size:11px;padding:18px">Use "Copy Web App Link" below.</div>'; };
  img.src = "https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data=" + encodeURIComponent(url);
}

let deferredPrompt = null;

window.addEventListener("beforeinstallprompt", e => { deferredPrompt = e; });

export function oneTapInstall() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.finally(() => { deferredPrompt = null; });
  } else {
    Sound.chime();
    toast("Click the Install icon (⊞) in your browser address bar, or tap Menu (⋮) → Install App!", 4500);
  }
}

export function validateImageSize(f) {
  if (!f) return false;
  if (f.size > MAX_IMAGE_BYTES) { Sound.err(); toast(" Image is over 15MB (" + (f.size / (1024 * 1024)).toFixed(1) + "MB). Pick a photo under 15MB."); return false; }
  return true;
}

export function validateVideoSize(f) {
  if (!f) return false;
  if (f.size > MAX_VIDEO_BYTES) { Sound.err(); toast(" Video is over 20MB (" + (f.size / (1024 * 1024)).toFixed(1) + "MB). Max is 20MB."); return false; }
  return true;
}

let cropCtx = null;

export function openImageCropper(file, mode, cb) {
  if (!validateImageSize(file)) return;
  const r = new FileReader();
  r.onload = e => {
    const img = new Image();
    img.onload = () => {
      const isCover = mode === "cover", is169 = mode === "wide169";
      const outW = isCover ? 850 : (is169 ? 1280 : 480);
      const outH = isCover ? 300 : (is169 ? 720 : 480);
      const baseScale = Math.max(outW / img.width, outH / img.height);
      cropCtx = { img, mode, outW, outH, baseScale, zoom: 1, panX: 0, panY: 0, dragging: false, lastX: 0, lastY: 0, cb };
      openModal(`${modalHead(mode === "circle" ? "Drag & Crop Profile Picture (88% JPEG)" : (isCover ? "Drag & Crop Store Cover Banner" : (is169 ? "Drag & Crop 16:9 SUG Spotlight Flyer" : "Drag & Crop 1:1 Product Photo")), "ph-crop")}
        <p style="font-size:11.5px;color:var(--text-sub);text-align:center;margin-bottom:8px">Drag the image to position it inside the frame and use the slider to zoom. When you tap <b>Done</b>, it compresses to an 88% JPEG and uploads to cloud storage.</p>
        <div class="cropper-stage-wrap ${isCover || is169 ? "cover-ratio" : ""}" id="cropStageWrap">
          <canvas id="cropCanvas" width="${outW}" height="${outH}" style="width:100%;height:100%;display:block"></canvas>
          ${mode === "circle" ? '<div class="cropper-guide-ring"></div>' : '<div class="cropper-guide-square"></div>'}
        </div>
        <div style="display:flex;align-items:center;gap:8px;max-width:340px;margin:0 auto 12px">
          <i class="ph-bold ph-magnifying-glass-minus" style="color:var(--text-muted)"></i>
          <input type="range" id="cropZoomSlider" min="1" max="3" step="0.03" value="1" style="flex:1;accent-color:var(--amber)">
          <i class="ph-bold ph-magnifying-glass-plus" style="color:var(--amber)"></i>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px">
          <button type="button" class="btn-emerald-outline" style="height:40px" data-act="close-modal">Cancel</button>
          <button type="button" class="btn-amber" style="height:40px" data-act="apply-crop"><i class="ph-bold ph-check-circle"></i><span>Done · Crop &amp; Upload</span></button>
        </div>`, false);
      setTimeout(bindCropperEvents, 40);
    };
    img.src = e.target.result;
  };
  r.readAsDataURL(file);
}

function drawCropCanvas() {
  if (!cropCtx) return;
  const cv = $("cropCanvas"); if (!cv) return;
  const cx = cv.getContext("2d");
  const { img, outW, outH, baseScale, zoom, panX, panY } = cropCtx;
  const scale = baseScale * zoom;
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const minX = outW - drawW, minY = outH - drawH;
  cropCtx.panX = Math.min(0, Math.max(minX, panX));
  cropCtx.panY = Math.min(0, Math.max(minY, panY));
  cx.fillStyle = "#06190F";
  cx.fillRect(0, 0, outW, outH);
  cx.drawImage(img, cropCtx.panX, cropCtx.panY, drawW, drawH);
}

function bindCropperEvents() {
  if (!cropCtx) return;
  const { img, outW, outH, baseScale } = cropCtx;
  cropCtx.panX = (outW - img.width * baseScale) / 2;
  cropCtx.panY = (outH - img.height * baseScale) / 2;
  drawCropCanvas();
  const stage = $("cropStageWrap"), slider = $("cropZoomSlider");
  if (!stage) return;
  const startDrag = (x, y) => { cropCtx.dragging = true; cropCtx.lastX = x; cropCtx.lastY = y; };
  const moveDrag = (x, y) => {
    if (!cropCtx || !cropCtx.dragging) return;
    const rect = stage.getBoundingClientRect();
    const factorX = cropCtx.outW / (rect.width || cropCtx.outW);
    const factorY = cropCtx.outH / (rect.height || cropCtx.outH);
    cropCtx.panX += (x - cropCtx.lastX) * factorX;
    cropCtx.panY += (y - cropCtx.lastY) * factorY;
    cropCtx.lastX = x; cropCtx.lastY = y;
    drawCropCanvas();
  };
  const endDrag = () => { if (cropCtx) cropCtx.dragging = false; };
  stage.onmousedown = e => startDrag(e.clientX, e.clientY);
  window.onmousemove = e => moveDrag(e.clientX, e.clientY);
  window.onmouseup = endDrag;
  stage.ontouchstart = e => { if (e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY); };
  stage.ontouchmove = e => { if (e.touches[0]) { e.preventDefault(); moveDrag(e.touches[0].clientX, e.touches[0].clientY); } };
  stage.ontouchend = endDrag;
  if (slider) {
    slider.oninput = () => {
      if (!cropCtx) return;
      const oldScale = cropCtx.baseScale * cropCtx.zoom;
      cropCtx.zoom = Number(slider.value) || 1;
      const newScale = cropCtx.baseScale * cropCtx.zoom;
      const cxCenter = cropCtx.outW / 2, cyCenter = cropCtx.outH / 2;
      cropCtx.panX = cxCenter - ((cxCenter - cropCtx.panX) / oldScale) * newScale;
      cropCtx.panY = cyCenter - ((cyCenter - cropCtx.panY) / oldScale) * newScale;
      drawCropCanvas();
    };
  }
}

function upgradeTempAndSavedMediaUrl(oldDataUrl, newRemoteUrl) {
  if (!oldDataUrl || !newRemoteUrl || oldDataUrl === newRemoteUrl) return;
  let changed = false;
  if (state.tempNewStoreAvatar === oldDataUrl) { state.tempNewStoreAvatar = newRemoteUrl; const p = $("nsAvatarPreview"); if (p) p.src = newRemoteUrl; changed = true; }
  if (state.tempNewStoreCover === oldDataUrl) { state.tempNewStoreCover = newRemoteUrl; const p = $("nsCoverPreview"); if (p) p.style.backgroundImage = "url('" + newRemoteUrl + "')"; changed = true; }
  if (state.tempAdminProdImg === oldDataUrl) { state.tempAdminProdImg = newRemoteUrl; const pv = $("admProdImgPreview"); if (pv) pv.src = newRemoteUrl; const ui = $("admProdImg"); if (ui) ui.value = newRemoteUrl; changed = true; }
  if (state.tempAdPhoto === oldDataUrl) { state.tempAdPhoto = newRemoteUrl; changed = true; }
  if (Array.isArray(state.tempUploadedProductPics)) {
    state.tempUploadedProductPics = state.tempUploadedProductPics.map(u => u === oldDataUrl ? newRemoteUrl : u);
  }
  if (Array.isArray(state.tempUploadedMediaItems)) {
    state.tempUploadedMediaItems.forEach(m => { if (m && m.url === oldDataUrl) { m.url = newRemoteUrl; changed = true; } });
  }
  (state.vendors || []).forEach(v => {
    if (!v) return;
    if (v.avatarUrl === oldDataUrl) { v.avatarUrl = newRemoteUrl; v.updatedAt = Date.now(); changed = true; }
    if (v.coverUrl === oldDataUrl) { v.coverUrl = newRemoteUrl; v.updatedAt = Date.now(); changed = true; }
    if (v.photoUrl === oldDataUrl) { v.photoUrl = newRemoteUrl; v.updatedAt = Date.now(); changed = true; }
    (v.catalog || []).forEach(p => {
      if (!p) return;
      if (p.img === oldDataUrl) { p.img = newRemoteUrl; p.updatedAt = Date.now(); v.updatedAt = Date.now(); changed = true; }
      if (Array.isArray(p.gallery)) {
        p.gallery = p.gallery.map(u => { if (u === oldDataUrl) { p.updatedAt = Date.now(); changed = true; return newRemoteUrl; } return u; });
      }
      if (Array.isArray(p.mediaItems)) {
        p.mediaItems.forEach(m => { if (m && m.url === oldDataUrl) { m.url = newRemoteUrl; p.updatedAt = Date.now(); changed = true; } });
      }
    });
  });
  if (changed) persist();
}

export async function applyCroppedImage() {
  if (!cropCtx) return;
  const cv = $("cropCanvas"); if (!cv) return;
  const cb = cropCtx.cb;
  const mode = cropCtx.mode;
  try { drawCropCanvas(); } catch (e) {}
  const dataUrl = cv.toDataURL("image/jpeg", 0.88);
  cropCtx = null;
  closeModal();
  if (typeof cb === "function") cb(dataUrl);
  cv.toBlob(async blob => {
    if (!blob) return;
    const folder = mode === "circle" ? "avatars" : (mode === "cover" ? "covers" : (mode === "wide169" ? "slides" : "products"));
    const remoteUrl = await uploadBlobToSupabaseBucket(blob, "jpg", folder);
    if (remoteUrl) upgradeTempAndSavedMediaUrl(dataUrl, remoteUrl);
  }, "image/jpeg", 0.88);
}

export function readKeepAspect(file, cb, folder) {
  if (!validateImageSize(file)) return;
  const r = new FileReader();
  r.onload = e => {
    const im = new Image();
    im.onload = () => {
      const max = 780; let w = im.width, h = im.height;
      if (w > max || h > max) { if (w > h) { h = Math.round(h * max / w); w = max; } else { w = Math.round(w * max / h); h = max; } }
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(im, 0, 0, w, h);
      const dataUrl = c.toDataURL("image/jpeg", 0.88);
      c.toBlob(async blob => {
        let finalUrl = dataUrl;
        if (blob) {
          const remoteUrl = await uploadBlobToSupabaseBucket(blob, "jpg", folder || "flyers");
          if (remoteUrl) finalUrl = remoteUrl;
        }
        cb(finalUrl);
      }, "image/jpeg", 0.88);
    };
    im.src = e.target.result;
  };
  r.readAsDataURL(file);
}

let activeTemplateTarget = null;

export function openTemplatePicker(target) {
  activeTemplateTarget = target;
  Sound.tone(540, .04);
  openModal(`${modalHead("Pick a Ready-Made Campus Template Image", "ph-images")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:8px">Don't have a photo on your device yet? Tap any high-resolution campus template below to use it immediately:</p>
    <div class="template-grid">
      ${TEMPLATE_GALLERY.map((t, i) => `<div class="template-item" data-act="select-template" data-idx="${i}">
        <img src="${esc(t.url)}" alt="${esc(t.label)}" loading="lazy">
        <span>${esc(t.label)}</span>
      </div>`).join("")}
    </div>`, false);
}

export function selectTemplateImage(idx) {
  const item = TEMPLATE_GALLERY[Number(idx)];
  if (!item) return;
  const u = item.url;
  const target = activeTemplateTarget;
  activeTemplateTarget = null;
  Sound.chime();
  if (target === "store-avatar") {
    state.tempNewStoreAvatar = u;
    closeModal();
    renderStage();
    toast("Template profile picture selected!");
  } else if (target === "store-cover") {
    state.tempNewStoreCover = u;
    closeModal();
    renderStage();
    toast("Template cover banner selected!");
  } else if (target === "studio-avatar") {
    const s = myStore();
    if (s) { s.avatarUrl = u; persist(); }
    closeModal();
    renderStage();
    toast("Store profile picture updated from template!");
  } else if (target === "studio-cover") {
    const s = myStore();
    if (s) { s.coverUrl = u; persist(); }
    closeModal();
    renderStage();
    toast("Store cover banner updated from template!");
  } else if (target === "product-pic") {
    const maxSlots = maxAllowedImageSlots();
    const curImgs = state.tempUploadedMediaItems.filter(m => m.type !== "video").length;
    if (curImgs >= maxSlots) {
      closeModal();
      Sound.err();
      toast("You have used all " + maxSlots + " image slots · unlock +1 slot for ₦200");
      openPay(EXTRA_SLOT_FEE, "extra-img-slot");
      return;
    }
    state.tempUploadedProductPics.push(u);
    state.tempUploadedMediaItems.push({ type: "img", url: u, caption: item.label });
    closeModal();
    refreshDraftMediaArranger();
    toast("Template product photo added (" + (curImgs + 1) + "/" + maxSlots + ")");
  } else if (target === "event") {
    state.tempEventPhoto = u;
    openEventEditor(state.editingEventId ? state.events.find(x => x.id === state.editingEventId) : null);
    toast("Template event flyer selected!");
  } else if (target === "ad") {
    state.tempAdPhoto = u;
    openRunAd();
    toast("Template ad image selected!");
  } else {
    closeModal();
  }
}

export function flushPendingCrop() {
  if (cropCtx && typeof cropCtx.cb === "function") {
    const cv = $("cropCanvas");
    if (cv) {
      try { drawCropCanvas(); } catch (eDraw) {}
      const fn = cropCtx.cb;
      cropCtx = null;
      try { fn(cv.toDataURL("image/jpeg", 0.88)); } catch (eCb) {} } else { cropCtx = null; } }
}
