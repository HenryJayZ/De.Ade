import { EMAILJS_DEFAULTS, PRODUCT_PACK_SIZE, SUPPORT_EMAIL } from "../config.js";
import { $, Sound, addNotification, cleanInput, esc, naira, toast, waPhone } from "../utils.js";
import { persist, state } from "../state.js";
import { canManageEvent, canManageStore, isAdmin, requireAuth } from "../auth.js";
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

function makePaymentRef(purpose) {
  const codes = {
    donation: "DON", "extra-img-slot": "IMG", "unlock-video-pass": "VID",
    product: "PROD", event: "EVT", ad: "AD", store: "STR", addr2: "ADR", verify: "VER"
  };
  const code = codes[purpose] || "PAY";
  return "DEADE-" + code + "-" + (1000 + Math.floor(Math.random() * 9000));
}

function bankAccounts() {
  const c = state.payConfig || {};
  const out = [];
  const opay = String(c.opayAccount || "").replace(/[^0-9]/g, "");
  const kuda = String(c.kudaAccount || "").replace(/[^0-9]/g, "");
  if (opay) out.push({ key: "opay", label: "Opay", account: opay, name: String(c.opayName || "").trim() || "De-Ade Campus" });
  if (kuda && kuda !== opay) out.push({ key: "kuda", label: "Kuda", account: kuda, name: String(c.kudaName || "").trim() || "De-Ade Campus" });
  return out;
}

function bankCardHtml(b) {
  return `<div style="background:var(--bg-solid);border:1.5px solid var(--em);border-radius:10px;padding:10px;margin-bottom:8px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
      <div>
        <div style="font-size:10px;color:var(--text-muted);font-weight:800;text-transform:uppercase">${esc(b.label)} transfer</div>
        <div style="font-size:14.5px;font-weight:800;margin-top:2px">${esc(b.name)}</div>
        <div style="font-size:13px;margin-top:2px">Account: <b style="color:var(--amber);letter-spacing:1px">${esc(b.account)}</b></div>
      </div>
      <button type="button" class="btn-emerald-outline" style="height:31px;padding:0 10px;font-size:10.5px" data-act="copy-donate-acct" data-bank="${b.key}"><i class="ph-bold ph-copy"></i><span>Copy Account</span></button>
    </div>
  </div>`;
}

function hostedLinkValue() {
  const raw = String((state.payConfig && state.payConfig.hostedPayLink) || "").trim();
  return /^https?:\/\//i.test(raw) ? raw : "";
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
  const ref = makePaymentRef(purpose);
  const banks = bankAccounts();
  const hosted = hostedLinkValue();
  const paystackReady = !!String((state.payConfig && state.payConfig.paystackPublic) || "").trim();
  const labels = {
    event: "Event Organizer Pass",
    ad: "Homepage Rolling Ad Slot",
    store: "Additional Store Slot",
    addr2: "Second Store Address Slot",
    "extra-img-slot": "Extra Product Image Slot (+1 Photo)",
    "unlock-video-pass": "Monthly Video Upload Pass (30 Days)",
    product: "Extra 10 Product Slots",
    verify: "Store GPS Verification",
    donation: "Support De-Ade Campus Student Team",
    custom: "De-Ade Campus Payment"
  };
  openModal(`${modalHead("Payment · " + naira(amt), "ph-credit-card")}
    <div style="background:var(--bg-solid);border:1.5px solid var(--amber);padding:11px;border-radius:10px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:8px">
      <div><strong style="color:var(--amber);display:block">${esc(labels[purpose] || labels.custom)}</strong>
      <span style="font-size:11px;color:var(--text-muted)">Direct bank transfer is the primary payment method</span></div>
      <strong style="color:var(--amber);font-size:17px">${naira(amt)}</strong></div>
    <div style="border:1.5px solid var(--amber);border-radius:12px;padding:11px;margin-bottom:10px;background:rgba(245,158,11,.06)">
      <div style="font-size:11px;font-weight:800;color:var(--amber);text-transform:uppercase;margin-bottom:7px">1. Transfer to a bank account</div>
      ${banks.length ? banks.map(bankCardHtml).join("") : '<p style="font-size:11.5px;color:var(--text-muted)">Bank account details will appear here once configured by an admin.</p>'}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;padding-top:8px;border-top:1px dashed var(--line-border)">
        <div style="font-size:12px">Reference: <b style="color:var(--em);letter-spacing:.5px">${esc(ref)}</b></div>
        <button type="button" class="btn-emerald-outline" style="height:29px;padding:0 9px;font-size:10.5px" data-act="copy-pay-value" data-val="${esc(ref)}"><i class="ph-bold ph-copy"></i><span>Copy Ref</span></button>
      </div>
      <div style="font-size:10.5px;color:var(--text-muted);margin-top:6px">Use the reference as your transfer narration so the admin can match your payment quickly.</div>
    </div>
    <div style="font-size:11px;font-weight:800;color:var(--amber);text-transform:uppercase;margin-bottom:6px">2. Send your proof for manual approval</div>
    <div style="display:grid;gap:8px;margin-bottom:10px">
      <button class="btn-amber wide-btn" data-act="pay-bank" data-amount="${amt}" data-purpose="${esc(purpose)}" data-ref="${esc(ref)}"><i class="ph-bold ph-bank"></i><span>I Have Paid · Submit Proof for Approval</span></button>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button class="btn-emerald-outline wide-btn" data-act="pay-proof-wa" data-amount="${amt}" data-purpose="${esc(purpose)}" data-ref="${esc(ref)}"><i class="ph-bold ph-whatsapp-logo"></i><span>Send Proof on WhatsApp</span></button>
        <button class="btn-emerald-outline wide-btn" data-act="pay-proof-mail" data-amount="${amt}" data-purpose="${esc(purpose)}" data-ref="${esc(ref)}"><i class="ph-bold ph-envelope-simple"></i><span>Send Proof via Gmail</span></button>
      </div>
    </div>
    ${hosted ? `<button class="btn-emerald-outline wide-btn" style="margin-bottom:8px" data-act="pay-hosted-link"><i class="ph-bold ph-link"></i><span>Pay via Hosted Link (Selar / Flutterwave / Paystack)</span></button>` : ""}
    ${paystackReady ? `<button class="btn-emerald-outline wide-btn" style="margin-bottom:8px" data-act="pay-paystack" data-amount="${amt}" data-purpose="${esc(purpose)}"><i class="ph-bold ph-lightning"></i><span>Pay with Card / USSD (Paystack)</span></button>` : ""}
    ${isAdmin() ? `<button class="btn-danger-outline wide-btn" data-act="pay-grant" data-amount="${amt}" data-purpose="${esc(purpose)}"><i class="ph-bold ph-shield-check"></i><span>Admin: Grant Free (No Payment)</span></button>` : ""}
    <div style="margin-top:12px;padding:10px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--line-border);font-size:11px;color:var(--text-muted);line-height:1.5">
      <b style="color:var(--em)"><i class="ph-duotone ph-shield-check"></i> 100% Safe Campus Checkout:</b> Direct bank transfer with a unique reference is reviewed and approved by a De-Ade admin. <button type="button" style="color:var(--amber);font-weight:800;text-decoration:underline" data-act="trust-safety">Learn how De-Ade protects your money</button>.</div>`, false);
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

export function payBank(amount, purpose, ref) {
  const payRef = String(ref || "").trim() || makePaymentRef(purpose);
  const banks = bankAccounts();
  const u = state.currentUser;
  const who = u ? ((u.name || "") + (u.email ? " · " + u.email : (u.phone ? " · " + u.phone : ""))).trim() : "";
  openModal(`${modalHead("Bank Transfer Proof", "ph-bank")}
    <div style="background:var(--bg-solid);border:1.5px solid var(--amber);padding:11px;border-radius:10px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div><div style="font-size:10px;color:var(--text-muted);font-weight:800;text-transform:uppercase">Payment reference</div>
        <div style="font-size:15px;font-weight:800;color:var(--em);letter-spacing:.5px">${esc(payRef)}</div></div>
        <button type="button" class="btn-emerald-outline" style="height:29px;padding:0 9px;font-size:10.5px" data-act="copy-pay-value" data-val="${esc(payRef)}"><i class="ph-bold ph-copy"></i><span>Copy Ref</span></button>
      </div>
      <div style="font-size:12px;color:var(--text-sub);margin-top:5px">Amount: <b style="color:var(--amber)">${naira(amount)}</b> · Purpose: ${esc(String(purpose))}</div>
    </div>
    ${banks.length ? banks.map(bankCardHtml).join("") : '<p style="font-size:11.5px;color:var(--text-muted)">No bank account has been configured yet. Please contact support.</p>'}
    <div class="form-group"><label>Your Name / Email / Phone (so we credit the right account)</label><input id="bpWho" class="form-control" value="${esc(who)}"></div>
    <div class="form-group"><label>Screenshot / Receipt of Transfer (optional)</label><input type="file" accept="image/*" class="form-control" id="bpFile"></div>
    <button class="btn-amber wide-btn" data-act="submit-bank" data-amount="${amount}" data-purpose="${esc(purpose)}" data-ref="${esc(payRef)}"><i class="ph-bold ph-paper-plane-tilt"></i><span>I Have Paid · Submit for Approval</span></button>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
      <button class="btn-emerald-outline wide-btn" data-act="pay-proof-wa" data-amount="${amount}" data-purpose="${esc(purpose)}" data-ref="${esc(payRef)}"><i class="ph-bold ph-whatsapp-logo"></i><span>WhatsApp Proof</span></button>
      <button class="btn-emerald-outline wide-btn" data-act="pay-proof-mail" data-amount="${amount}" data-purpose="${esc(purpose)}" data-ref="${esc(payRef)}"><i class="ph-bold ph-envelope-simple"></i><span>Gmail Proof</span></button>
    </div>`, false);
}

export function submitBankProof(amount, purpose, ref) {
  const payRef = String(ref || "").trim() || makePaymentRef(purpose);
  const gWho = (($("bpWho") || {}).value || "").trim();
  const who = cleanInput(gWho, 120) || (state.currentUser ? (state.currentUser.email || state.currentUser.phone || state.currentUser.name) : "Campus User");
  state.pendingPayments.unshift({ id: "pay_" + Date.now(), ref: payRef, who, amount: Number(amount), purpose, status: "pending", proof: state.tempBankProof || "", at: new Date().toLocaleString() });
  state.tempBankProof = ""; persist(); closeModal(); Sound.chime();
  toast("✓ Payment submitted (Ref " + payRef + ") · an admin will approve it shortly");
  addNotification("De-Ade Finance", "Bank transfer of " + naira(amount) + " for " + purpose + " submitted by " + who + " (Ref " + payRef + "). Awaiting admin approval.", "New Pending Payment");
}

export function grantPurchase(purpose, amount, ref, method) {
  if (purpose === "product") state.productCreateCredits += PRODUCT_PACK_SIZE;
  else if (purpose === "event") state.eventCreateCredits += 1;
  else if (purpose === "ad") state.adCampaignCredits += 1;
  else if (purpose === "store") state.extraStoreCredits += 1;
  else if (purpose === "extra-img-slot") state.extraImageSlots = Number(state.extraImageSlots || 0) + 1;
  else if (purpose === "unlock-video-pass") state.videoUploadPassUntil = Date.now() + 30 * 24 * 60 * 60 * 1000;
  else if (purpose === "addr2") { state.unlockedSecondAddress["new_draft"] = true; if (state.myVendorId) state.unlockedSecondAddress[state.myVendorId] = true; }
  const pp = state.pendingPayments.find(x => x.id === ref || x.ref === ref);
  if (pp) pp.status = "approved";
  persist(); closeModal(); Sound.chime();
  toast("Unlocked (" + (method || "paid") + ") · " + naira(amount));
  addNotification("De-Ade Payments", "Payment of " + naira(amount) + " for " + purpose + " confirmed via " + (method || "gateway") + ".", "Payment Confirmed");
  if (purpose === "event") openEventEditor(null);
  else if (purpose === "ad") openRunAd();
  else renderStage();
}

export function openPaymentsHub() {
  if (!isAdmin()) { openTrustSafety(); return; }
  Sound.chime();
  const c = state.payConfig, pend = state.pendingPayments;
  openModal(`${modalHead("Payments, Bank & EmailJS Hub (Admin)", "ph-wallet")}
    <div style="background:linear-gradient(135deg,rgba(245,158,11,.16),rgba(52,211,153,.14));border:1.5px solid var(--amber);border-radius:12px;padding:12px;margin-bottom:12px">
      <div style="font-size:11px;font-weight:800;color:var(--amber);text-transform:uppercase"><i class="ph-duotone ph-coins"></i> Direct Bank Transfer &amp; Payment Config</div>
      <div style="font-size:12px;color:var(--text-sub);margin-top:3px">Direct bank transfer with a reference code is the primary launch payment method. EmailJS is pre-linked to <b>${esc(c.emailjsServiceId)}</b> / <b>${esc(c.emailjsTemplateId)}</b> (${SUPPORT_EMAIL}).</div></div>
    <div style="padding:10px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--line-border);margin-bottom:10px">
      <strong style="font-size:12px;color:var(--em);display:block;margin-bottom:6px"><i class="ph-duotone ph-bank"></i> Bank Accounts (empty fields are hidden from users)</strong>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group"><label>Opay Account Number (optional)</label><input id="opayAcct" class="form-control" inputmode="numeric" maxlength="12" value="${esc(c.opayAccount || "")}" placeholder="10-digit account number"></div>
        <div class="form-group"><label>Opay Account Name</label><input id="opayName" class="form-control" maxlength="80" value="${esc(c.opayName || "")}" placeholder="e.g. Digital Adelabu Ventures"></div>
        <div class="form-group"><label>Kuda Account Number (optional)</label><input id="kudaAcct" class="form-control" inputmode="numeric" maxlength="12" value="${esc(c.kudaAccount || "")}" placeholder="Leave blank if not used"></div>
        <div class="form-group"><label>Kuda Account Name</label><input id="kudaName" class="form-control" maxlength="80" value="${esc(c.kudaName || "")}" placeholder="Leave blank if not used"></div>
      </div>
      <div class="form-group" style="margin-bottom:4px"><label>Hosted Payment Link (Selar / Flutterwave / Paystack Link, optional)</label><input id="hostedLink" class="form-control" value="${esc(c.hostedPayLink || "")}" placeholder="https://selar.co/your-launch-link"></div>
      <p style="font-size:10.5px;color:var(--text-muted)">A hosted link shows as an extra button in the payment modal automatically when filled. Opay and Kuda must never share the same account number.</p>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Finance WhatsApp</label><input id="bkPhone" class="form-control" value="${esc(c.supportPhone)}"></div>
      <div class="form-group"><label>Paystack Public Key (optional)</label><input id="pkCfg" class="form-control" value="${esc(c.paystackPublic)}" placeholder="pk_test_xxxxxxxxxxxx"></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
      <div class="form-group"><label>EmailJS Service ID</label><input id="ejsSrv" class="form-control" value="${esc(c.emailjsServiceId || EMAILJS_DEFAULTS.serviceId)}"></div>
      <div class="form-group"><label>EmailJS Template ID</label><input id="ejsTpl" class="form-control" value="${esc(c.emailjsTemplateId || EMAILJS_DEFAULTS.templateId)}"></div>
      <div class="form-group"><label>EmailJS Public Key</label><input id="ejsPk" class="form-control" value="${esc(c.emailjsPublicKey || EMAILJS_DEFAULTS.publicKey)}"></div>
    </div>
    <div class="form-group"><label>Welcome Email Template ID <span style="font-weight:400;color:var(--text-muted)">(optional · sign-up welcome message)</span></label><input id="ejsWelcome" class="form-control" value="${esc(c.welcomeTemplateId || "")}" placeholder="template_xxxxxxxx · blank = in-app welcome only"></div>
    <button class="btn-amber wide-btn" data-act="save-pay-keys"><i class="ph-bold ph-check-circle"></i><span>Save Configuration</span></button>
    <h4 style="font-size:13px;font-weight:800;margin:14px 0 6px">Pending bank-transfer proofs (${pend.length})</h4>
    <div style="margin-bottom:12px">${pend.length ? pend.map(p => `<div class="store-product-row">
        <div style="min-width:0"><div style="font-weight:800;font-size:12px">${esc(p.who)}</div>
        <div style="font-size:11px;color:var(--amber);font-weight:700">${naira(p.amount)} · ${esc(p.purpose)} · Ref ${esc(p.ref || p.id)}</div>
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
  if ($("ejsWelcome")) state.payConfig.welcomeTemplateId = g("ejsWelcome");
  if ($("bkPhone")) state.payConfig.supportPhone = waPhone(g("bkPhone"));
  if ($("opayAcct")) state.payConfig.opayAccount = g("opayAcct").replace(/[^0-9]/g, "");
  if ($("opayName")) state.payConfig.opayName = g("opayName");
  if ($("kudaAcct")) state.payConfig.kudaAccount = g("kudaAcct").replace(/[^0-9]/g, "");
  if ($("kudaName")) state.payConfig.kudaName = g("kudaName");
  if ($("hostedLink")) {
    const link = g("hostedLink");
    state.payConfig.hostedPayLink = /^https?:\/\//i.test(link) ? link : "";
  }
  if (state.payConfig.kudaAccount && state.payConfig.kudaAccount === state.payConfig.opayAccount) state.payConfig.kudaAccount = "";
  delete state.payConfig.bankName; delete state.payConfig.bankAccount; delete state.payConfig.bankHolder;
  state._siteConfigDirty = true;
  persist(); closeModal(); Sound.chime(); toast("Configuration saved · syncing to all devices…");
}

export function approvePay(id) {
  const p = state.pendingPayments.find(x => x.id === id); if (!p) return;
  grantPurchase(p.purpose, p.amount, p.id, "bank transfer (admin approved)");
}

export function openReceipt() {
  if (!requireAuth(null, "generate a vendor receipt")) return;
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
  const curAmt = Number(state.selectedDonateAmt) || 2000;
  const banks = bankAccounts();
  openModal(`${modalHead("Support the De-Ade Campus Team", "ph-hand-heart")}
    <p style="font-size:12.5px;color:var(--text-sub);margin-bottom:10px">De-Ade (Digital Adelabu) is built by UniAbuja students to keep campus shopping, smart search, and offline study tools free. Pick an amount or transfer directly below:</p>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px">
      ${[500, 1000, 2000, 5000].map(a => `<button type="button" class="filter-pill ${curAmt === a ? "active" : ""}" style="justify-content:center;padding:8px 4px;border-radius:8px;font-weight:800" data-act="donate-amt" data-a="${a}">${naira(a)}</button>`).join("")}
    </div>
    <div class="form-group">
      <label>Or Enter Any Custom Support Amount (₦)</label>
      <input type="number" id="donateCustomInput" min="100" class="form-control" value="${curAmt}" placeholder="2000">
    </div>
    ${banks.length ? banks.map(bankCardHtml).join("") : `<div style="background:var(--bg-solid);border:1.5px solid var(--em);padding:11px;border-radius:10px;margin-bottom:12px;font-size:11.5px;color:var(--text-muted)">Bank transfer details are not configured yet. Please contact ${esc(SUPPORT_EMAIL)}.</div>`}
    ${isAdmin() ? `<button type="button" class="btn-amber" style="height:30px;padding:0 10px;font-size:10px;margin-bottom:10px" data-act="payments"><i class="ph-bold ph-gear-six"></i><span>Admin: Edit Payment Accounts &amp; Hosted Link</span></button>` : ""}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
      <button type="button" class="btn-amber" style="height:40px" data-act="donate-checkout"><i class="ph-bold ph-credit-card"></i><span>Continue to Payment</span></button>
      <button type="button" class="btn-emerald-outline" style="height:40px" data-act="donate-wa"><i class="ph-bold ph-whatsapp-logo"></i><span>Confirm on WhatsApp</span></button>
    </div>`, false);
}
