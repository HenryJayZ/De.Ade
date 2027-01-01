import { EMAILJS_DEFAULTS, PRODUCT_PACK_SIZE, SUPPORT_EMAIL } from "../config.js";
import { $, Sound, addNotification, cleanInput, esc, naira, toast, waPhone } from "../utils.js";
import { persist, state } from "../state.js";
import { canManageEvent, canManageStore, isAdmin } from "../auth.js";
import { closeModal, modalHead, openModal, renderStage } from "../ui.js";
import { myStore, openRunAd } from "./vendor.js";
import { openEventEditor } from "./pulse.js";
import { openTrustSafety } from "./modals.js";

export function myAdsList() {
  const mine = [];
  state.sponsoredAds.forEach((ad, i) => {
    if (!ad) return;
    const v = ad.vendorId ? state.vendors.find(x => x.id === ad.vendorId) : null;
    const ev = ad.eventId ? state.events.find(x => x.id === ad.eventId && canManageEvent(x)) : null;
    if ((v && canManageStore(v)) || ev) mine.push({ ad, i });
  });
  return mine;
}

function loadPaystack() {
  return new Promise(res => {
    if (window.PaystackPop) return res(true);
    const s = document.createElement("script");
    s.src = "https://js.paystack.co/v1/inline.js";
    s.onload = () => res(true); s.onerror = () => res(false);
    document.head.appendChild(s);
  });
}

export function openPay(amount, purpose) {
  const amt = Number(amount) || 1000;
  const labels = {
    event: "Event Organizer Pass (₦1,000)",
    ad: "Homepage Rolling Ad Slot (₦1,000)",
    store: "Additional Store Slot (₦1,000)",
    addr2: "Second Store Address Slot (₦1,000)",
    "extra-img-slot": "Extra Product Image Slot (+1 Photo · ₦200)",
    "unlock-video-pass": "Monthly Video Upload Pass (30 Days · ₦500)",
    product: "Extra 10 Product Slots (₦500)",
    verify: "Store GPS Verification (₦1,500)",
    donation: "Support De-Ade Campus Student Team <i class=&quot;ph-fill ph-heart&quot;></i>",
    custom: "De-Ade Campus Payment"
  };
  openModal(`${modalHead("Secure Payment · " + naira(amt), "ph-credit-card")}
    <div style="background:var(--bg-solid);border:1.5px solid var(--amber);padding:11px;border-radius:10px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:8px">
      <div><strong style="color:var(--amber);display:block">${esc(labels[purpose] || labels.custom)}</strong>
      <span style="font-size:11px;color:var(--text-muted)">Instant account unlock</span></div>
      <strong style="color:var(--amber);font-size:17px">${naira(amt)}</strong></div>
    <div style="display:grid;gap:8px">
      <button class="btn-amber wide-btn" data-act="pay-paystack" data-amount="${amt}" data-purpose="${purpose}"><i class="ph-bold ph-lightning"></i><span>Pay with Card / USSD / Transfer (Paystack)</span></button>
      <button class="btn-emerald-outline wide-btn" data-act="pay-bank" data-amount="${amt}" data-purpose="${purpose}"><i class="ph-bold ph-bank"></i><span>Bank Transfer → Submit Proof for Approval</span></button>
      ${isAdmin() ? `<button class="btn-danger-outline wide-btn" data-act="pay-grant" data-amount="${amt}" data-purpose="${purpose}"><i class="ph-bold ph-shield-check"></i><span><i class=&quot;ph-fill ph-crown&quot;></i> Admin: Grant Free (No Payment)</span></button>` : ""}</div>
    <div style="margin-top:12px;padding:10px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--line-border);font-size:11px;color:var(--text-muted);line-height:1.5">
      <b style="color:var(--em)"><i class=&quot;ph-duotone ph-shield-check&quot;></i> 100% Safe Campus Checkout:</b> All card/USSD payments are processed via CBN-licensed Paystack or verified bank transfer receipt. <button type="button" style="color:var(--amber);font-weight:800;text-decoration:underline" data-act="trust-safety">Learn how De-Ade protects your money</button>.</div>`, false);
}

export function payPaystack(amount, purpose) {
  const key = (state.payConfig.paystackPublic || "").trim();
  if (!key) {
    if (!isAdmin()) { payBank(amount, purpose); return; }
    Sound.err();
    openModal(`${modalHead("Connect Paystack First (Admin)", "ph-plug")}
      <p style="font-size:12.5px;color:var(--text-sub);line-height:1.55;margin-bottom:12px">No Paystack public key is configured yet, so non-admin users are automatically routed to Bank Transfer proof. Paste your Paystack Public Key below to enable instant card/USSD popup:</p>
      <div class="form-group"><label>Paystack Public Key</label><input id="pkInput" class="form-control" placeholder="pk_test_xxxxxxxxxxxxxxxxxxxx"></div>
      <div class="form-group"><label>Flutterwave Public Key (optional)</label><input id="fkInput" class="form-control" placeholder="FLWPUBK_test-xxxx-X"></div>
      <button class="btn-amber wide-btn" data-act="save-pay-keys"><i class="ph-bold ph-check-circle"></i><span>Save Payment Keys</span></button>`, false);
    return;
  }
  loadPaystack().then(ok => {
    if (!ok || !window.PaystackPop) { Sound.err(); toast("Could not load Paystack · check your internet connection"); return; }
    const email = (state.currentUser && state.currentUser.email) || "customer@de-ade.app";
    window.PaystackPop.setup({
      key: key, email: email, amount: Math.round(Number(amount) * 100), currency: "NGN",
      ref: "de_ade_" + purpose + "_" + Date.now(),
      metadata: { custom_fields: [{ display_name: "Purpose", variable_name: "purpose", value: purpose }] },
      callback: function (resp) { grantPurchase(purpose, Number(amount), resp.reference, "paystack"); },
      onClose: function () { toast("Payment window closed · nothing was charged"); }
    }).openIframe();
  });
}

export function payBank(amount, purpose) {
  const c = state.payConfig;
  openModal(`${modalHead("Bank Transfer Instructions", "ph-bank")}
    <div style="background:var(--bg-solid);border:1.5px solid var(--em);padding:12px;border-radius:10px;margin-bottom:12px">
      <div style="font-size:11px;color:var(--text-muted);font-weight:700">TRANSFER TO</div>
      <div style="font-size:15px;font-weight:800;margin-top:2px">${esc(c.bankName)}</div>
      <div style="font-size:13px;margin-top:3px">Account: <b style="color:var(--amber);letter-spacing:1px">${esc(c.bankAccount)}</b></div>
      <div style="font-size:12px;color:var(--text-sub);margin-top:2px">Name: ${esc(c.bankHolder)}</div>
      <div style="font-size:13px;font-weight:800;color:var(--em);margin-top:8px">Amount: ${naira(amount)}</div>
      <div style="font-size:11px;color:var(--text-muted);margin-top:4px">Narration: <b>DE-ADE ${String(purpose).toUpperCase()}</b></div></div>
    <div class="form-group"><label>Your Name / Email (so we credit the right account)</label><input id="bpWho" class="form-control" value="${esc(state.currentUser ? state.currentUser.name + " · " + state.currentUser.email : "")}"></div>
    <div class="form-group"><label>Screenshot / Receipt of Transfer (optional)</label><input type="file" accept="image/*" class="form-control" id="bpFile"></div>
    <button class="btn-amber wide-btn" data-act="submit-bank" data-amount="${amount}" data-purpose="${purpose}"><i class="ph-bold ph-paper-plane-tilt"></i><span>I Have Paid · Submit for Approval</span></button>
    <button class="btn-emerald-outline wide-btn" style="margin-top:8px" data-act="wa-support"><i class="ph-bold ph-whatsapp-logo"></i><span>WhatsApp the De-Ade Finance Desk</span></button>`, false);
}

export function submitBankProof(amount, purpose) {
  const who = cleanInput((($("bpWho") || {}).value) || "", 120) || (state.currentUser ? state.currentUser.email : "Campus User");
  state.pendingPayments.unshift({ id: "pay_" + Date.now(), who, amount: Number(amount), purpose, status: "pending", proof: state.tempBankProof || "", at: new Date().toLocaleString() });
  state.tempBankProof = ""; persist(); closeModal(); Sound.chime();
  toast("✓ Payment submitted · an admin will approve it shortly");
  addNotification("De-Ade Finance", `Bank transfer of ${naira(amount)} for "${purpose}" submitted by ${who}. Awaiting admin approval.`, "<i class=&quot;ph-duotone ph-coins&quot;></i> New Pending Payment");
}

export function grantPurchase(purpose, amount, ref, method) {
  if (purpose === "product") state.productCreateCredits += PRODUCT_PACK_SIZE;
  else if (purpose === "event") state.eventCreateCredits += 1;
  else if (purpose === "ad") state.adCampaignCredits += 1;
  else if (purpose === "store") state.extraStoreCredits += 1;
  else if (purpose === "extra-img-slot") state.extraImageSlots = Number(state.extraImageSlots || 0) + 1;
  else if (purpose === "unlock-video-pass") state.videoUploadPassUntil = Date.now() + 30 * 24 * 60 * 60 * 1000;
  else if (purpose === "addr2") { state.unlockedSecondAddress["new_draft"] = true; if (state.myVendorId) state.unlockedSecondAddress[state.myVendorId] = true; }
  const pp = state.pendingPayments.find(x => x.id === ref);
  if (pp) pp.status = "approved";
  persist(); closeModal(); Sound.chime();
  toast(" Unlocked (" + (method || "paid") + ") · " + naira(amount));
  addNotification("De-Ade Payments", `Payment of ${naira(amount)} for "${purpose}" confirmed via ${method || "gateway"}.`, "<i class=&quot;ph-fill ph-check-circle&quot;></i> Payment Confirmed");
  if (purpose === "event") openEventEditor(null);
  else if (purpose === "ad") openRunAd();
  else renderStage();
}

export function openPaymentsHub() {
  if (!isAdmin()) { openTrustSafety(); return; }
  Sound.chime();
  const c = state.payConfig, pend = state.pendingPayments;
  openModal(`${modalHead("Payments & EmailJS Hub (Admin)", "ph-wallet")}
    <div style="background:linear-gradient(135deg,rgba(245,158,11,.16),rgba(52,211,153,.14));border:1.5px solid var(--amber);border-radius:12px;padding:12px;margin-bottom:12px">
      <div style="font-size:11px;font-weight:800;color:var(--amber);text-transform:uppercase"><i class=&quot;ph-duotone ph-coins&quot;></i> Gateway, Bank &amp; EmailJS OTP Config</div>
      <div style="font-size:12px;color:var(--text-sub);margin-top:3px">EmailJS is pre-linked to <b>${esc(c.emailjsServiceId)}</b> / <b>${esc(c.emailjsTemplateId)}</b> (${SUPPORT_EMAIL}).</div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
      <div class="form-group"><label>EmailJS Service ID</label><input id="ejsSrv" class="form-control" value="${esc(c.emailjsServiceId || EMAILJS_DEFAULTS.serviceId)}"></div>
      <div class="form-group"><label>EmailJS Template ID</label><input id="ejsTpl" class="form-control" value="${esc(c.emailjsTemplateId || EMAILJS_DEFAULTS.templateId)}"></div>
      <div class="form-group"><label>EmailJS Public Key</label><input id="ejsPk" class="form-control" value="${esc(c.emailjsPublicKey || EMAILJS_DEFAULTS.publicKey)}"></div>
    </div>
    <div class="form-group"><label>Welcome Email Template ID <span style="font-weight:400;color:var(--text-muted)">(optional · sign-up welcome message)</span></label><input id="ejsWelcome" class="form-control" value="${esc(c.welcomeTemplateId || "")}" placeholder="template_xxxxxxxx · blank = in-app welcome only"></div>
    <div class="form-group"><label>Paystack Public Key</label><input id="pkCfg" class="form-control" value="${esc(c.paystackPublic)}" placeholder="pk_test_xxxxxxxxxxxx"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Bank Name</label><input id="bkName" class="form-control" value="${esc(c.bankName)}"></div>
      <div class="form-group"><label>Account Number</label><input id="bkAcct" class="form-control" value="${esc(c.bankAccount)}"></div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Account Name</label><input id="bkHolder" class="form-control" value="${esc(c.bankHolder)}"></div>
      <div class="form-group"><label>Finance WhatsApp</label><input id="bkPhone" class="form-control" value="${esc(c.supportPhone)}"></div></div>
    <button class="btn-amber wide-btn" data-act="save-pay-keys"><i class="ph-bold ph-check-circle"></i><span>Save Configuration</span></button>
    <h4 style="font-size:13px;font-weight:800;margin:14px 0 6px">Pending bank-transfer proofs (${pend.length})</h4>
    <div style="margin-bottom:12px">${pend.length ? pend.map(p => `<div class="store-product-row">
        <div style="min-width:0"><div style="font-weight:800;font-size:12px">${esc(p.who)}</div>
        <div style="font-size:11px;color:var(--amber);font-weight:700">${naira(p.amount)} · ${esc(p.purpose)}</div>
        <div style="font-size:10px;color:var(--text-muted)">${esc(p.at)} · ${p.status === "pending" ? "⏳ awaiting approval" : " approved"}</div></div>
        ${p.status === "pending" ? `<button class="btn-amber" style="height:30px;padding:0 10px;font-size:10.5px;flex-shrink:0" data-act="approve-pay" data-id="${p.id}"><i class="ph-bold ph-check"></i><span>Approve</span></button>` : ""}</div>`).join("") : '<p style="font-size:11.5px;color:var(--text-muted)">No pending payments.</p>'}</div>`, false);
}

export function savePayKeys() {
  const g = id => ((($(id) || {}).value) || "").trim();
  if ($("pkInput") && g("pkInput")) state.payConfig.paystackPublic = g("pkInput");
  if ($("fkInput") && g("fkInput")) state.payConfig.flutterwavePublic = g("fkInput");
  if ($("pkCfg")) state.payConfig.paystackPublic = g("pkCfg");
  if ($("ejsSrv") && g("ejsSrv")) state.payConfig.emailjsServiceId = g("ejsSrv");
  if ($("ejsTpl") && g("ejsTpl")) state.payConfig.emailjsTemplateId = g("ejsTpl");
  if ($("ejsPk") && g("ejsPk")) state.payConfig.emailjsPublicKey = g("ejsPk");
  if ($("bkName")) state.payConfig.bankName = g("bkName");
  if ($("bkAcct")) state.payConfig.bankAccount = g("bkAcct");
  if ($("bkHolder")) state.payConfig.bankHolder = g("bkHolder");
  if ($("ejsWelcome")) state.payConfig.welcomeTemplateId = g("ejsWelcome");
  if ($("bkPhone")) state.payConfig.supportPhone = waPhone(g("bkPhone"));
  state._siteConfigDirty = true;
  persist(); closeModal(); Sound.chime(); toast("💳 Configuration saved — syncing to all devices…");
}

export function approvePay(id) {
  const p = state.pendingPayments.find(x => x.id === id); if (!p) return;
  grantPurchase(p.purpose, p.amount, p.id, "bank transfer (admin approved)");
}

export function openReceipt() {
  const s = myStore() || state.vendors[0] || { name: "De-Ade Campus Store" };
  const ref = "DA-" + Date.now().toString().slice(-8);
  openModal(`${modalHead("Vendor Receipt Generator", "ph-receipt")}
    <div style="background:#F9FAFB;color:#06251A;padding:14px;border-radius:11px;border-top:6px solid var(--amber)">
      <div style="font-weight:800;font-size:14px">✓ De-Ade (Digital Adelabu) Official Receipt</div>
      <div style="margin-top:8px;font-size:12px;line-height:1.8">
        Receipt No: <b>${ref}</b><br>Store: <b>${esc(s.name)}</b><br>Issued: <b>${new Date().toLocaleString()}</b><br>Served by: <b>${esc(state.currentUser ? state.currentUser.name : "De-Ade Team")}</b><br>Status: <b style="color:#059669">PAID IN FULL</b></div>
      <div style="margin-top:10px;font-size:10px;color:#526E5E">Thank you for shopping with a verified UniAbuja student vendor.</div></div>
    <button class="btn-amber wide-btn" style="margin-top:10px" data-act="share-receipt" data-ref="${ref}"><i class="ph-bold ph-whatsapp-logo"></i><span>Send Receipt on WhatsApp</span></button>`, false);
}

export function openDonate() {
  Sound.chime();
  const c = state.payConfig || {};
  const curAmt = Number(state.selectedDonateAmt) || 2000;
  openModal(`${modalHead("Support the De-Ade Campus Team <i class=&quot;ph-fill ph-heart&quot;></i>", "ph-hand-heart")}
    <p style="font-size:12.5px;color:var(--text-sub);margin-bottom:10px">De-Ade (Digital Adelabu) is built by UniAbuja students to keep campus shopping, smart search, and offline study tools free. Pick an amount or transfer directly below:</p>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px">
      ${[500, 1000, 2000, 5000].map(a => `<button type="button" class="filter-pill ${curAmt === a ? "active" : ""}" style="justify-content:center;padding:8px 4px;border-radius:8px;font-weight:800" data-act="donate-amt" data-a="${a}">${naira(a)}</button>`).join("")}
    </div>
    <div class="form-group">
      <label>Or Enter Any Custom Support Amount (₦)</label>
      <input type="number" id="donateCustomInput" min="100" class="form-control" value="${curAmt}" placeholder="2000">
    </div>
    <div style="background:var(--bg-solid);border:1.5px solid var(--em);padding:11px;border-radius:10px;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
        <div>
          <div style="font-size:10px;color:var(--text-muted);font-weight:800;text-transform:uppercase">DIRECT BANK TRANSFER (DONATIONS &amp; SUPPORT)</div>
          <div style="font-size:14px;font-weight:800;margin-top:2px">${esc(c.bankName || "Opay / Kuda")}</div>
          <div style="font-size:13px;margin-top:2px">Acct No: <b style="color:var(--amber);letter-spacing:1px">${esc(c.bankAccount || "9017639070")}</b></div>
          <div style="font-size:11.5px;color:var(--text-sub);margin-top:1px">Name: <b>${esc(c.bankHolder || "Digital Adelabu Ventures")}</b></div>
        </div>
        <button type="button" class="btn-emerald-outline" style="height:31px;padding:0 10px;font-size:10.5px" data-act="copy-donate-acct"><i class="ph-bold ph-copy"></i><span>Copy Acct No</span></button>
      </div>
      ${isAdmin() ? `<button type="button" class="btn-amber" style="height:26px;padding:0 9px;font-size:10px;margin-top:8px" data-act="payments"><i class="ph-bold ph-gear-six"></i><span><i class=&quot;ph-fill ph-crown&quot;></i> Admin: Edit Donation Bank Account &amp; Paystack Key</span></button>` : ""}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
      <button type="button" class="btn-amber" style="height:40px" data-act="donate-checkout"><i class="ph-bold ph-credit-card"></i><span>Donate via Card / Receipt</span></button>
      <button type="button" class="btn-emerald-outline" style="height:40px" data-act="donate-wa"><i class="ph-bold ph-whatsapp-logo"></i><span>Confirm on WhatsApp</span></button>
    </div>`, false);
}
