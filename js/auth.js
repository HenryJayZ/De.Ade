import { DEFAULT_AVATAR, DEFAULT_ORDER_WA, EMAILJS_DEFAULTS, IS_SECURE_CTX, SUPABASE_CONFIG, SUPPORT_EMAIL, TERMS_VERSION } from "./config.js";
import { $, Sound, addNotification, cleanInput, cleanMultiline, esc, hasRealText, openUrl, requireSafeText, sSet, toast, waPhone } from "./utils.js";
import { persist, restoreAccountStateFromUser, state, syncAccountStateToUser } from "./state.js";
import { deleteSupabaseStorageObjects, pullCloud, pushCloud } from "./cloud.js";
import { closeModal, modalHead, openDrawer, openModal, renderStage, updateChrome } from "./ui.js";
import { isReviewOwnedByMe, openStoreProfile } from "./modules/market.js";
import { myStore } from "./modules/vendor.js";
import { myAdsList } from "./modules/payments.js";

export function polyDigest(str, salt) {
  const s = String(salt || "") + "::" + String(str || "");
  let h1 = 0xdeadbeef ^ s.length, h2 = 0x41c6ce57 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 >>> 0).toString(36) + "_" + (h2 >>> 0).toString(36);
}

function sigOf(s) {
  const str = String(s || "");
  let out = (str.length * 19 + 41).toString(36) + "_";
  for (let i = 0; i < str.length; i++) {
    out += (str.charCodeAt(i) + 13 + (i % 5) * 7).toString(36);
  }
  return out;
}

export function hashPw(s) { return "dp_" + sigOf(String(s || "")); }

export function signSessionRole(uid, email, role, pwHash) {
  return polyDigest(String(uid || "") + "|" + String(email || "").toLowerCase() + "|" + String(role || "student") + "|" + String(pwHash || ""), "de-ade-sig-v26");
}

export function verifySessionIntegrity(u) {
  if (!u || typeof u !== "object") return null;
  const r = u.role || "student";
  if (r === "admin" || r === "sug" || r === "academics" || r === "tutor" || r === "staff") {
    const expected = signSessionRole(u.id, u.email, r, u.pw);
    if (!u.roleSig || u.roleSig !== expected) {
      u.role = "student";
      u.roleSig = signSessionRole(u.id, u.email, "student", u.pw);
    }
  }
  return u;
}

const PRIVILEGED_DIGEST_TABLE = [
  { id: "usr_henry", idDigests: ["9l_393d3t444i253c3k273u353d213n493h"], pwDigests: ["dp_9l_3r3a1s312p1d2q2n1x2l1s2o2a2y3w2f"], name: "Olayemi Henry", email: "henry@de-ade.app", dept: "Physics / Computer Science", level: "Super Admin", role: "admin" },
  { id: "usr_jerry", idDigests: ["9l_3b3d3x444i253c3k273u353d213n493h"], pwDigests: ["dp_9l_322k3k3x3n1e3v3i3c442v1m3z442q2c"], name: "Jerry Adelabu", email: "jerry@de-ade.app", dept: "Business Administration", level: "Super Admin / Chief Media Officer", role: "admin" },
  { id: "usr_academics", idDigests: ["bp_323b3g3q3y3e3h3i452x353d203n3x361u3g4249"], pwDigests: ["dp_9l_291j1q363m2g1l4420241d3y362i3h2g"], name: "Director of Academics", email: "academics@de-ade.app", dept: "Office of the Director of Academics", level: "Director of Academics", role: "academics" },
  { id: "usr_tutor", idDigests: ["9l_3l3t3z414b253c3k273u353d213n493h"], pwDigests: ["dp_9l_2r1h2k324a2b3g3t403l1d3u362j3u1t"], name: "Campus Tutor", email: "tutor@de-ade.app", dept: "Campus Tutorials", level: "Private Tutor", role: "tutor" }
];

function matchPrivilegedLogin(rawId, rawPw) {
  const idSig = sigOf(String(rawId || "").toLowerCase().trim());
  const pwSig = hashPw(String(rawPw || "").trim());
  for (let i = 0; i < PRIVILEGED_DIGEST_TABLE.length; i++) {
    const row = PRIVILEGED_DIGEST_TABLE[i];
    if (row.idDigests.indexOf(idSig) >= 0 && row.pwDigests.indexOf(pwSig) >= 0) {
      const existing = state.users.find(u => u && (u.id === row.id || (u.email || "").toLowerCase() === row.email.toLowerCase()));
      if (existing) {
        existing.role = row.role;
        existing.pw = pwSig;
        existing.roleSig = signSessionRole(existing.id, existing.email, existing.role, existing.pw);
        return existing;
      }
      const created = {
        id: row.id,
        name: row.name,
        email: row.email,
        pw: pwSig,
        dept: row.dept,
        level: row.level,
        phone: DEFAULT_ORDER_WA,
        role: row.role,
        staffApproved: true,
        roleSig: signSessionRole(row.id, row.email, row.role, pwSig),
        joinedAt: new Date().toISOString()
      };
      return created;
    }
  }
  return null;
}

export function isAdmin() {
  if (!state.currentUser || state.currentUser.role !== "admin") return false;
  const u = state.currentUser;
  const expectedSig = signSessionRole(u.id, u.email, "admin", u.pw);
  if (!u.roleSig || u.roleSig !== expectedSig) return false;
  const privMatch = PRIVILEGED_DIGEST_TABLE.some(r => r.role === "admin" && r.id === u.id && r.pwDigests.indexOf(u.pw) >= 0);
  return !!(privMatch || u.adminPromotedSig === polyDigest(u.id + "::admin-grant", "de-ade-master-v26"));
}

export function isSug() {
  const u = state.currentUser;
  if (!u || (u.role !== "sug" && u.role !== "academics")) return false;
  return u.roleSig === signSessionRole(u.id, u.email, u.role, u.pw);
}

export function canPostPulse() { return isAdmin() || isSug(); }

function isStaffOrLecturer() { return !!(state.currentUser && (state.currentUser.role === "staff" || isSug() || isAdmin())); }

export function isTutorOnly() { return !!(state.currentUser && state.currentUser.role === "tutor"); }

export function isTutorOrAdmin() { return !!(state.currentUser && (state.currentUser.role === "tutor" || state.currentUser.role === "staff" || isAdmin())); }

export function canEditAbout() { return isAdmin(); }

function isUserBanned(u) {
  if (!u) return false;
  if (u.banned) return true;
  const rec = state.users.find(x => x && (x.id === u.id || (u.email && x.email && x.email.toLowerCase() === u.email.toLowerCase())));
  return !!(rec && rec.banned);
}

export function canManageStore(v) {
  if (!v) return false;
  if (isAdmin()) return true;
  if (!state.currentUser) return false;
  if (v.ownerId && v.ownerId === state.currentUser.id) return true;
  if (v.ownerEmail && state.currentUser.email && v.ownerEmail.toLowerCase() === state.currentUser.email.toLowerCase()) return true;
  return state.ownedStoreIds.indexOf(v.id) >= 0;
}

export function canManageProduct(v, p) {
  if (isAdmin()) return true;
  if (canManageStore(v)) return true;
  if (!state.currentUser || !p) return false;
  if (p.ownerId && p.ownerId === state.currentUser.id) return true;
  if (p.ownerEmail && state.currentUser.email && p.ownerEmail.toLowerCase() === state.currentUser.email.toLowerCase()) return true;
  return false;
}

export function canManageEvent(ev) {
  if (!ev) return false;
  if (isAdmin() || isSug()) return true;
  if (!state.currentUser) return false;
  if (ev.creatorId && ev.creatorId === state.currentUser.id) return true;
  if (ev.creatorEmail && state.currentUser.email && ev.creatorEmail.toLowerCase() === state.currentUser.email.toLowerCase()) return true;
  return !!(ev.createdByMe || state.ownedEventIds.indexOf(ev.id) >= 0);
}

export function isStoreVisible(v) {
  if (!v) return false;
  if (isAdmin() || canManageStore(v)) return true;
  if (v.hiddenByAdmin) return false;
  if (v.ownerId) {
    const owner = state.users.find(u => u && u.id === v.ownerId);
    if (owner && owner.banned) return false;
  }
  return true;
}

export function isProductVisible(v, p) {
  if (!p || !isStoreVisible(v)) return false;
  if (isAdmin() || canManageProduct(v, p)) return true;
  return !p.hiddenByAdmin;
}

export function isEventVisible(ev) {
  if (!ev) return false;
  if (state.deletedEventIds && state.deletedEventIds.indexOf(ev.id) >= 0) return false;
  if (isAdmin() || canManageEvent(ev)) return true;
  if (ev.expired) return false;
  return !ev.hiddenByAdmin;
}

export function sweepExpiredEvents() {
  if (!Array.isArray(state.events)) return;
  const now = Date.now();
  const tomb = state.deletedEventIds || (state.deletedEventIds = []);
  let changed = false;
  const kept = [];
  state.events.forEach(ev => {
    if (!ev) return;
    const exp = Number(ev.expiresAt) || 0;
    if (exp && exp <= now) {
      if ((ev.expiryMode || "hide") === "delete") {
        changed = true;
        if (tomb.indexOf(ev.id) < 0) tomb.push(ev.id);
        state.ownedEventIds = state.ownedEventIds.filter(x => x !== ev.id);
        state.sponsoredAds = state.sponsoredAds.filter(a => a && a.eventId !== ev.id);
        return;
      }
      if (!ev.expired) { ev.expired = true; changed = true; }
    }
    kept.push(ev);
  });
  state.events = kept;
  if (changed) persist();
}

export function isReviewVisible(r) {
  if (!r) return false;
  if (isAdmin() || isReviewOwnedByMe(r)) return true;
  return !r.hiddenByAdmin;
}

export function isPdfVisible(pq) {
  if (!pq) return false;
  if (isAdmin()) return true;
  if (state.currentUser && pq.donor && pq.donor.toLowerCase().indexOf(state.currentUser.name.toLowerCase()) >= 0) return true;
  return !pq.hiddenByAdmin;
}

export function userInitial() { return state.currentUser ? state.currentUser.name.split(" ")[0] : "Sign In"; }

let authDepth = 0;

export function requireAuth(cb, reason, portalGroup) {
  if (state.currentUser) {
    if (authDepth > 0) return true;
    authDepth++;
    try {
      if (typeof cb === "function") cb();
    } finally {
      authDepth--;
    }
    return true;
  }
  state.pendingAuthAction = typeof cb === "function" ? cb : null;
  state.pendingAuthMessage = "Sign in or create your free De-Ade account to " + (reason || "continue") + ".";
  if (portalGroup) {
    state.authPortalGroup = portalGroup;
    state.nonStudentOpen = portalGroup !== "student";
  }
  Sound.err();
  toast("Please sign in to " + (reason || "continue"));
  openAuthModal("signup");
  return false;
}

function finishLogin(u) {
  if (u.banned && u.role !== "admin") {
    Sound.err();
    toast(" This account has been suspended by De-Ade Moderation. Contact " + SUPPORT_EMAIL);
    return;
  }
  u.roleSig = signSessionRole(u.id, u.email, u.role, u.pw);
  state.currentUser = u;
  state.loginFailCount = 0;
  state.loginLockUntil = 0;
  state.forgotPwStep = 0;
  restoreAccountStateFromUser(u);
  syncAccountStateToUser();
  const pend = state.pendingAuthAction, followId = state.pendingFollowId;
  state.pendingAuthAction = null; state.pendingAuthMessage = ""; state.pendingFollowId = null;
  if (u.role === "tutor") {
    state.roleMode = "student";
    state.forceCreateNewStore = false;
    state.activeTab = "study";
    state.studySubTab = "hub";
  } else if (u.role === "admin") {
    state.roleMode = "student";
    state.forceCreateNewStore = false;
    state.activeTab = "admin";
  } else if (u.role === "sug" || u.role === "academics") {
    state.roleMode = "student";
    state.forceCreateNewStore = false;
    state.activeTab = "events";
  } else if (state.activeTab === "auth") {
    state.activeTab = state.prevTab && state.prevTab !== "auth" ? state.prevTab : "market";
  }
  persist(); pushCloud(); updateChrome(); closeModal(); Sound.chime();
  const roleMsg = u.role === "admin" ? " Admin Console unlocked" : (u.role === "academics" ? " Director of Academics Pulse Publisher active" : (u.role === "sug" ? " Pulse Publisher active" : (u.role === "tutor" ? " Study Hub Tutor Mode active" : (u.role === "staff" ? " Staff Portal active" : (u.role === "staff_pending" ? " Staff account pending admin approval" : "")))));
  toast("Welcome, " + u.name.split(" ")[0] + "!" + roleMsg);
  const pendWillFollow = typeof pend === "function";
  if (followId && !isTutorOnly() && !pendWillFollow) { state.followedVendors[followId] = true; persist(); openStoreProfile(followId); }
  renderStage();
  if (pendWillFollow) setTimeout(pend, 60);
}

function matchUserRecord(rawId, rawPw) {
  const priv = matchPrivilegedLogin(rawId, rawPw);
  if (priv) return priv;
  const cleanId = String(rawId || "").toLowerCase().trim();
  const digits = cleanId.replace(/[^0-9]/g, "");
  const pwHash = hashPw(rawPw);
  return state.users.find(x => {
    if (!x) return false;
    const em = (x.email || "").toLowerCase();
    const ph = String(x.phone || "").replace(/[^0-9]/g, "");
    const emailMatch = em && em === cleanId;
    const phoneMatch = digits.length >= 7 && ph && ph.slice(-8) === digits.slice(-8);
    return (emailMatch || phoneMatch) && x.pw === pwHash;
  });
}

export async function doSignIn() {
  if (state.loginLockUntil && Date.now() < state.loginLockUntil) {
    const secs = Math.ceil((state.loginLockUntil - Date.now()) / 1000);
    Sound.err();
    toast("Too many failed attempts. Please wait " + secs + "s before trying again.");
    return;
  }
  const idEl = $("loginIdInput"), pwEl = $("loginPassInput");
  const rawId = cleanInput((idEl && idEl.value) || "", 120);
  const rawPw = ((pwEl && pwEl.value) || "").trim();
  if (!rawId || !rawPw || !hasRealText(rawId, 2)) { Sound.err(); toast("Enter your Email or WhatsApp Phone Number and Password"); return; }
  let u = matchUserRecord(rawId, rawPw);
  if (!u && IS_SECURE_CTX && SUPABASE_CONFIG.publishableKey) {
    toast("Checking cloud account directory…", 1200);
    await pullCloud(true);
    u = matchUserRecord(rawId, rawPw);
  }
  if (!u) {
    state.loginFailCount = (state.loginFailCount || 0) + 1;
    if (state.loginFailCount >= 5) {
      state.loginLockUntil = Date.now() + 60000;
      state.loginFailCount = 0;
      Sound.err();
      toast("Too many failed attempts. Login locked for 60 seconds.");
      return;
    }
    Sound.err();
    toast("Incorrect credentials · check your password or tap Sign Up");
    return;
  }
  finishLogin(u);
}

export async function doSignUp() {
  const g = id => ((($(id) || {}).value) || "").trim();
  const portal = state.authPortalGroup || "student";
  if (portal === "tutor") {
    Sound.err();
    toast("Tutor accounts are by invitation only. Please sign in under Staff.");
    return;
  }
  const rawName = g("suName");
  let name = "";
  if (rawName) {
    name = requireSafeText(rawName, "Display Name", 2, 80);
    if (!name) return;
  }
  const email = cleanInput(g("suEmail"), 100).toLowerCase();
  if (email && !/^[^\s@<>{}\[\]\\^~`|]+@[^\s@<>{}\[\]\\^~`|]+\.[^\s@<>{}\[\]\\^~`|]+$/.test(email)) {
    Sound.err(); toast("Enter a valid Email address"); return;
  }
  const rawPhone = g("suPhone");
  let phone = "";
  if (rawPhone) {
    const phoneDigits = rawPhone.replace(/[^0-9]/g, "");
    if (phoneDigits.length < 7) { Sound.err(); toast("Enter a valid WhatsApp phone number"); return; }
    phone = waPhone(rawPhone);
  }
  if (!email && !phone) {
    Sound.err(); toast("Enter your Email or WhatsApp Phone Number to create your account"); return;
  }
  if (!name) {
    if (email) name = email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, ch => ch.toUpperCase()).slice(0, 60);
    else name = "UniAbuja Student";
  }
  const pw = g("suPass"), pw2 = g("suPass2");
  if (!pw || pw.length < 8) { Sound.err(); toast("Password must be at least 8 characters"); return; }
  if (pw2 && pw !== pw2) { Sound.err(); toast("Passwords do not match"); return; }
  const agreedTerms = !!($("suTermsCheck") && $("suTermsCheck").checked);
  if (!agreedTerms) {
    Sound.err();
    toast("Please agree to the Terms & Conditions and Privacy Policy to continue");
    return;
  }
  if (IS_SECURE_CTX && SUPABASE_CONFIG.publishableKey) await pullCloud(true);
  if (email) {
    const existingEmail = state.users.find(u => u && u.email && u.email.toLowerCase() === email);
    if (existingEmail) {
      if (existingEmail.pw === hashPw(pw)) { finishLogin(existingEmail); return; }
      Sound.err(); toast("That email is already registered · please Sign In instead"); openAuthModal("signin"); return;
    }
  }
  if (phone && phone !== DEFAULT_ORDER_WA) {
    const existingPhone = state.users.find(u => u && u.phone && waPhone(u.phone) === phone);
    if (existingPhone) {
      Sound.err();
      toast("That WhatsApp number is already linked to an account · please Sign In");
      openAuthModal("signin");
      return;
    }
  }
  let role = "student";
  if (portal === "vendor") role = "vendor";
  else if (portal === "staff") role = "staff_pending";
  const privMatch = matchPrivilegedLogin(email || phone, pw);
  if (privMatch) role = privMatch.role;
  const uid = "usr_" + Date.now();
  const pwHashed = hashPw(pw);
  const dept = portal === "staff" ? "Staff Applicant" : (portal === "vendor" ? "Campus Vendor" : "UniAbuja");
  const level = portal === "staff" ? "Pending Staff Approval" : (portal === "vendor" ? "Campus Vendor" : "Student");
  const u = {
    id: uid, name, email, pw: pwHashed, dept, level, phone, role,
    staffApproved: role !== "staff_pending",
    roleSig: signSessionRole(uid, email, role, pwHashed),
    termsVersion: TERMS_VERSION,
    termsAcceptedAt: new Date().toISOString(),
    joinedAt: new Date().toISOString()
  };
  state.users.push(u);
  try {
    addNotification("Welcome to De-Ade!", "Hi " + name.split(" ")[0] + "! Your account is ready. Browse the Market, follow stores for alerts, and study offline in the Study Hub.", null, u.id);
    const wTpl = ((state.payConfig || {}).welcomeTemplateId || "").trim();
    if (wTpl && email) sendWelcomeEmail(email, name);
  } catch (e) {}
  finishLogin(u);
}

export function doLogout() {
  syncAccountStateToUser();
  persist();
  state.currentUser = null; state.authModalMode = "signin"; state.authPortalGroup = "student"; state.nonStudentOpen = false;
  state.myVendorId = null; state.ownedStoreIds = []; state.ownedEventIds = [];
  state.roleMode = "student"; state.forceCreateNewStore = false; state.activeTab = "market";
  sSet("de_ade_session_v26", "null"); sSet("de_ade_my_vendor_id", "");
  openDrawer(false); updateChrome(); closeModal(); Sound.tone(320, .08);
  toast("Signed out · all your stores and posts are safely linked to your account"); renderStage();
}

export function openChangePasswordModal() {
  if (!state.currentUser) { openAuthModal("signin"); return; }
  Sound.tone(540, .04);
  openModal(`${modalHead("Change Account Password", "ph-key")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Update the password for <strong>${esc(state.currentUser.name)}</strong> (${esc(state.currentUser.email || "Account")}).</p>
    <div class="form-group"><label>Current Password</label><input id="cpOldPass" type="password" class="form-control" placeholder="Enter current password"></div>
    <div class="form-group"><label>New Password (min 8 characters)</label><input id="cpNewPass" type="password" minlength="8" class="form-control" placeholder="Enter at least 8 characters"></div>
    <div class="form-group"><label>Confirm New Password</label><input id="cpNewPass2" type="password" minlength="8" class="form-control" placeholder="Repeat new password"></div>
    <button type="button" class="btn-amber wide-btn" data-act="save-changed-pw"><i class="ph-bold ph-check-circle"></i><span>Update Password Now</span></button>`, false);
}

export function saveChangedPassword() {
  if (!state.currentUser) return;
  const oldPw = ((($("cpOldPass") || {}).value) || "").trim();
  const newPw = ((($("cpNewPass") || {}).value) || "").trim();
  const newPw2 = ((($("cpNewPass2") || {}).value) || "").trim();
  if (!oldPw || !newPw) { Sound.err(); toast("Please fill in both current and new passwords"); return; }
  if (hashPw(oldPw) !== state.currentUser.pw && !matchPrivilegedLogin(state.currentUser.email || state.currentUser.name, oldPw)) {
    Sound.err(); toast("Current password is incorrect"); return;
  }
  if (newPw.length < 8) { Sound.err(); toast("New password must be at least 8 characters"); return; }
  if (newPw !== newPw2) { Sound.err(); toast("New passwords do not match"); return; }
  const newHash = hashPw(newPw);
  state.currentUser.pw = newHash;
  state.currentUser.roleSig = signSessionRole(state.currentUser.id, state.currentUser.email, state.currentUser.role, newHash);
  const privEntry = PRIVILEGED_DIGEST_TABLE.find(r => r.id === state.currentUser.id || r.email === (state.currentUser.email || "").toLowerCase());
  if (privEntry && privEntry.pwDigests.indexOf(newHash) < 0) privEntry.pwDigests.unshift(newHash);
  const uIdx = state.users.findIndex(u => u && (u.id === state.currentUser.id || (u.email || "").toLowerCase() === (state.currentUser.email || "").toLowerCase()));
  if (uIdx >= 0) {
    state.users[uIdx].pw = newHash;
    state.users[uIdx].roleSig = state.currentUser.roleSig;
  } else {
    state.users.push(Object.assign({}, state.currentUser));
  }
  persist(); closeModal(); Sound.chime();
  toast("Password updated and synced to your account!");
}

let forgotTimerInterval = null;

export function startForgotPassword() {
  state.forgotPwStep = 1;
  state.forgotPwEmail = "";
  state.forgotPwCodeHash = "";
  renderStage();
}

async function sendRealResetEmail(email, code, userName) {
  const c = state.payConfig || {};
  const srv = (c.emailjsServiceId || EMAILJS_DEFAULTS.serviceId).trim();
  const tpl = (c.emailjsTemplateId || EMAILJS_DEFAULTS.templateId).trim();
  const pk = (c.emailjsPublicKey || EMAILJS_DEFAULTS.publicKey).trim();
  const expTime = new Date(Date.now() + 15 * 60000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (srv && tpl && pk) {
    try {
      const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: srv,
          template_id: tpl,
          user_id: pk,
          template_params: {
            email: email,
            to_email: email,
            to_name: userName || "De-Ade User",
            passcode: code,
            reset_code: code,
            time: expTime,
            reply_to: SUPPORT_EMAIL
          }
        })
      });
      if (res.ok) return { sent: true };
    } catch (e) {}
  }
  return { sent: false };
}

export async function requestForgotPasswordCode() {
  const emEl = $("fpEmailInput");
  const email = cleanInput((emEl && emEl.value) || state.forgotPwEmail, 100).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    Sound.err(); toast("Please enter a valid registered email address"); return;
  }
  if (state.forgotPwResendAt && Date.now() < state.forgotPwResendAt) {
    const waitSecs = Math.ceil((state.forgotPwResendAt - Date.now()) / 1000);
    Sound.err(); toast("Please wait " + waitSecs + "s before requesting another code"); return;
  }
  if (IS_SECURE_CTX && SUPABASE_CONFIG.publishableKey) await pullCloud(true);
  const foundUser = state.users.find(u => u && u.email && u.email.toLowerCase() === email);
  const privRow = PRIVILEGED_DIGEST_TABLE.find(r => r.email === email);
  if (!foundUser && !privRow) {
    Sound.err(); toast("No account found with that email · tap Sign Up to create one"); return;
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  state.forgotPwEmail = email;
  state.forgotPwCodeHash = polyDigest(code, email + "::fp-v26");
  state.forgotPwResendAt = Date.now() + 120000;
  state.forgotPwStep = 2;
  toast("Sending 6-digit verification code to " + email + "…");
  const res = await sendRealResetEmail(email, code, (foundUser && foundUser.name) || (privRow && privRow.name) || "Student");
  startForgotCountdown();
  renderStage();
  if (res.sent) {
    Sound.chime();
    toast("6-digit reset code sent to " + email + "! Check Inbox or Spam.");
  } else {
    Sound.err();
    toast("Email dispatch busy · please check connection or contact " + SUPPORT_EMAIL);
  }
}

function startForgotCountdown() {
  if (forgotTimerInterval) clearInterval(forgotTimerInterval);
  forgotTimerInterval = setInterval(() => {
    const rem = Math.max(0, Math.ceil((state.forgotPwResendAt - Date.now()) / 1000));
    const el = $("fpTimerBadge"), btn = $("fpResendBtn");
    if (el) {
      const mm = String(Math.floor(rem / 60)).padStart(2, "0");
      const ss = String(rem % 60).padStart(2, "0");
      el.textContent = mm + ":" + ss;
    }
    if (btn) {
      btn.disabled = rem > 0;
      btn.style.opacity = rem > 0 ? ".5" : "1";
    }
    if (rem <= 0) {
      clearInterval(forgotTimerInterval);
      forgotTimerInterval = null;
    }
  }, 1000);
}

export function verifyForgotPasswordCode() {
  const codeInput = cleanInput((($("fpCodeInput") || {}).value) || "", 12).replace(/\s+/g, "");
  const np1 = ((($("fpNewPass") || {}).value) || "").trim();
  const np2 = ((($("fpNewPass2") || {}).value) || "").trim();
  if (!codeInput || codeInput.length !== 6) {
    Sound.err(); toast("Enter the 6-digit verification code sent to your email"); return;
  }
  if (polyDigest(codeInput, state.forgotPwEmail + "::fp-v26") !== state.forgotPwCodeHash) {
    Sound.err(); toast("Invalid verification code · please check your email and try again"); return;
  }
  if (!np1 || np1.length < 8) {
    Sound.err(); toast("New password must be at least 8 characters"); return;
  }
  if (np1 !== np2) {
    Sound.err(); toast("Passwords do not match"); return;
  }
  const email = state.forgotPwEmail;
  const newHash = hashPw(np1);
  let targetUser = state.users.find(u => u && u.email && u.email.toLowerCase() === email);
  const privRow = PRIVILEGED_DIGEST_TABLE.find(r => r.email === email);
  if (privRow && privRow.pwDigests.indexOf(newHash) < 0) privRow.pwDigests.unshift(newHash);
  if (targetUser) {
    targetUser.pw = newHash;
    targetUser.roleSig = signSessionRole(targetUser.id, targetUser.email, targetUser.role, newHash);
  } else if (privRow) {
    targetUser = {
      id: privRow.id, name: privRow.name, email: privRow.email, pw: newHash,
      dept: privRow.dept, level: privRow.level, phone: DEFAULT_ORDER_WA, role: privRow.role,
      roleSig: signSessionRole(privRow.id, privRow.email, privRow.role, newHash),
      joinedAt: new Date().toISOString()
    };
    state.users.push(targetUser);
  }
  state.forgotPwStep = 0; state.forgotPwCodeHash = ""; state.forgotPwEmail = "";
  if (forgotTimerInterval) { clearInterval(forgotTimerInterval); forgotTimerInterval = null; }
  Sound.chime();
  toast("Password reset successful! Signing you in…");
  if (targetUser) finishLogin(targetUser);
  else { state.authModalMode = "signin"; renderStage(); }
}

export function openDeleteAccountModal() {
  const u = state.currentUser; if (!u) return;
  if (isAdmin()) { Sound.err(); toast("Admins can't self-delete from here — use the Admin Center"); return; }
  openModal(`${modalHead("Delete My Account", "ph-warning-octagon")}
    <div style="padding:12px;border-radius:10px;background:rgba(239,68,68,.12);border:1.5px solid var(--danger);margin-bottom:12px">
      <strong style="color:var(--danger);font-size:13px;display:block;margin-bottom:4px">This erases EVERYTHING permanently</strong>
      <p style="font-size:11.5px;color:var(--text-sub);line-height:1.55">Your account (${esc(u.name)}), your stores, your products, reviews, saved items and everything uploaded from your account — all gone, for everyone, forever. Type <b>DELETE</b> to confirm.</p>
    </div>
    <div class="form-group"><label>Type DELETE to confirm</label><input id="delAcctConfirm" class="form-control" placeholder="DELETE" autocomplete="off"></div>
    <button class="btn-danger-outline wide-btn" style="height:42px;background:var(--danger);color:#fff;font-weight:800" data-act="delete-account-confirm"><i class="ph-bold ph-trash"></i><span>Yes — Delete My Account Permanently</span></button>`, false);
}

export function deleteMyAccount() {
  const u = state.currentUser; if (!u || isAdmin()) return;
  const confirmText = ((($("delAcctConfirm") || {}).value) || "").trim();
  if (confirmText !== "DELETE") { Sound.err(); toast("Type DELETE exactly to confirm"); return; }
  const uid = u.id, uem = (u.email || "").toLowerCase();
  const mineStoreIds = [];
  state.vendors = (state.vendors || []).filter(v => {
    if (!v) return false;
    const mine = (v.ownerId === uid) || (v.ownerEmail && String(v.ownerEmail).toLowerCase() === uem) || (state.ownedStoreIds || []).indexOf(v.id) >= 0;
    if (!mine) return true;
    mineStoreIds.push(v.id);
    const urls = [v.coverUrl, v.avatarUrl, v.photoUrl];
    (v.catalog || []).forEach(p => { if (!p) return; urls.push(p.img, p.videoUrl); (p.gallery || []).forEach(x => urls.push(x)); (p.mediaItems || []).forEach(m => { if (m && m.url) urls.push(m.url); }); });
    deleteSupabaseStorageObjects(urls);
    return false;
  });
  state.sponsoredAds = (state.sponsoredAds || []).filter(a => !a || !a.vendorId || mineStoreIds.indexOf(a.vendorId) < 0);
  const ui = state.users.findIndex(x => x && x.id === uid);
  if (ui >= 0) state.users.splice(ui, 1);
  state.currentUser = null;
  state.myVendorId = null; state.ownedStoreIds = []; state.ownedEventIds = [];
  state.cartItems = []; state.savedProducts = {}; state.followedVendors = {};
  state.offlineVault = {}; state.tempUploadedMediaItems = []; state.tempUploadedProductPics = []; state.tempUploadedProductVideo = "";
  state.roleMode = "student"; state.forceCreateNewStore = false; state.activeTab = "market"; state.prevTab = "market";
  persist();
  closeModal();
  Sound.tone(320, .09);
  toast("Account permanently deleted");
  renderStage();
  window.scrollTo({ top: 0 });
}

export function openAuthModal(tab, pendingVendorId) {
  Sound.tone(540, .05);
  if (pendingVendorId) state.pendingFollowId = pendingVendorId;
  if (tab) state.authModalMode = tab;
  state.forgotPwStep = 0;
  closeModal();
  openDrawer(false);
  if (state.activeTab !== "auth") state.prevTab = state.activeTab;
  state.roleMode = "student";
  state.activeTab = "auth";
  renderStage();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function renderAuthPage() {
  if (state.currentUser) {
    const u = state.currentUser, ms = myStore();
    const badgeLabel = u.role === "admin" ? "<i class=\'ph-fill ph-crown\'></i> Super Admin" : (u.role === "academics" ? "<i class=\'ph-duotone ph-confetti\'></i> Director of Academics" : (u.role === "sug" ? "<i class=\'ph-duotone ph-confetti\'></i> Pulse Publisher" : (u.role === "tutor" ? "<i class=\'ph-duotone ph-graduation-cap\'></i> Campus Tutor" : (u.role === "staff" ? "<i class=\'ph-duotone ph-bank\'></i> Staff / Lecturer" : (u.role === "staff_pending" ? "<i class=\'ph-duotone ph-bank\'></i> Staff (Pending Approval)" : (u.role === "vendor" ? "<i class=\'ph-duotone ph-storefront\'></i> Campus Vendor" : "Student"))))));
    return `<div class="auth-page-wrap reveal">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="font-size:18px;font-weight:800;display:flex;align-items:center;gap:7px"><i class="ph-duotone ph-user-circle" style="color:var(--amber)"></i><span>My De-Ade Account</span></h2>
        <button type="button" class="btn-emerald-outline" style="height:31px;padding:0 10px" data-act="auth-back"><i class="ph-bold ph-arrow-left"></i><span>Back</span></button>
      </div>
      <div style="padding:14px;border-radius:12px;background:var(--bg-solid);border:1.5px solid var(--line-border);margin-bottom:12px">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
          <img src="${esc(u.avatarUrl || DEFAULT_AVATAR)}" alt="My avatar" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid var(--amber);background:#0F2A1A;flex-shrink:0" onerror="this.src='icon.jpg'">
          <div style="display:flex;flex-direction:column;gap:4px;min-width:0">
            <label class="btn-amber" style="cursor:pointer;height:32px;padding:0 12px;font-size:10.5px;display:inline-flex;align-items:center;gap:6px;align-self:flex-start"><i class="ph-bold ph-camera"></i><span>Change Profile Picture</span><input type="file" accept="image/*" id="acctAvatarFile" style="display:none"></label>
            <span style="font-size:9.5px;color:var(--text-muted)">Old picture is deleted from storage to save space 🌱</span>
          </div>
        </div>
        <span class="role-badge ${u.role}">${badgeLabel}</span>${u.verified ? '<span class="role-badge" style="background:rgba(52,211,153,.16);color:var(--em);border:1px solid var(--em);margin-left:4px"><i class=\'ph-fill ph-seal-check\'></i> VERIFIED</span>' : ""}
        <div style="font-size:19px;font-weight:800;color:var(--em);margin-top:6px">${esc(u.name)}</div>
        <div style="font-size:12.5px;margin-top:3px">${esc(u.dept || "UniAbuja")} · ${esc(u.level || "Member")}</div>
        <div style="font-size:11.5px;color:var(--text-sub);margin-top:3px"> Email: <b>${esc(u.email || "not set")}</b></div>
        <div style="font-size:11.5px;color:var(--amber);margin-top:2px"> WhatsApp: <b>${esc(u.phone || "not set")}</b></div>
        ${u.role === "staff_pending" ? '<div style="margin-top:8px;padding:8px 10px;border-radius:9px;background:rgba(245,158,11,.14);border:1px solid var(--amber);font-size:11px;color:var(--text-sub)">Your Staff / Lecturer account is waiting for manual approval by an Admin.</div>' : ""}
      </div>
      <button class="btn-emerald-outline wide-btn" style="margin-bottom:8px" data-act="edit-profile"><i class="ph-bold ph-pencil-simple"></i><span>Edit My Profile (Name · WhatsApp · Optional Details)</span></button>
      <button class="btn-amber wide-btn" style="margin-bottom:8px" data-act="apply-verification"><i class="ph-bold ph-seal-check"></i><span>Apply for Verification / Verify My Business</span></button>
      ${isAdmin() ? `<button class="btn-amber wide-btn" style="margin-bottom:8px" data-act="tab" data-tab="admin"><i class="ph-bold ph-shield-check"></i><span>Open Admin Moderation Page</span></button>` : ""}
      ${canPostPulse() ? `<button class="btn-emerald-outline wide-btn" style="margin-bottom:8px" data-act="create-event"><i class="ph-bold ph-confetti"></i><span>Publish Official Event to Pulse</span></button>` : ""}
      ${isTutorOrAdmin() ? `<button class="btn-emerald-outline wide-btn" style="margin-bottom:8px" data-act="tutor-edit"><i class="ph-bold ph-graduation-cap"></i><span>Open Private Tutor Setup Studio</span></button>` : ""}
      ${!isTutorOnly() ? `<button class="btn-emerald-outline wide-btn" style="margin-bottom:8px" data-act="manage-store"><i class="ph-bold ph-storefront"></i><span>${ms ? "Open My Vendor Studio (" + esc(ms.name) + ")" : "Create / Manage My Campus Store"}</span></button>` : ""}
      ${(() => { const mine = myAdsList(); if (!mine.length) return ""; return `<div style="padding:12px;border-radius:11px;background:var(--bg-surface);border:1px solid var(--line-border);margin-bottom:12px">
        <strong style="font-size:12.5px;color:var(--amber);display:block;margin-bottom:6px"><i class=\'ph-duotone ph-megaphone\'></i> My Active Homepage Ads (${mine.length})</strong>
        ${mine.map(x => `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
          <img src="${esc(x.ad.img)}" alt="" loading="lazy" style="width:44px;height:44px;object-fit:cover;border-radius:9px;border:1px solid var(--line-border);background:#0F2A1A" onerror="this.style.visibility='hidden'">
          <div style="flex:1;min-width:0">
            <div style="font-weight:800;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.ad.title)}</div>
            <div style="font-size:10px;color:var(--text-muted)">${esc(x.ad.badge || "SPONSORED")} · Live on homepage</div>
          </div>
          <button class="btn-danger-outline" style="height:27px;padding:0 10px;font-size:10px;flex-shrink:0" data-act="withdraw-my-ad" data-i="${x.i}">Withdraw</button>
        </div>`).join("")}
      </div>`; })()}
      <button class="btn-emerald-outline wide-btn" style="margin-bottom:8px" data-act="change-pw"><i class="ph-bold ph-key"></i><span>Change My Password</span></button>
      <button class="btn-danger-outline wide-btn" style="margin-bottom:4px" data-act="delete-account"><i class="ph-bold ph-warning-octagon"></i><span>Delete My Account &amp; Erase Everything</span></button>
      <button class="btn-danger-outline wide-btn" data-act="logout"><i class="ph-bold ph-sign-out"></i><span>Log Out of Account</span></button>
    </div>`;
  }

  if (state.forgotPwStep === 1 || state.forgotPwStep === 2) {
    const rem = Math.max(0, Math.ceil((state.forgotPwResendAt - Date.now()) / 1000));
    const mm = String(Math.floor(rem / 60)).padStart(2, "0"), ss = String(rem % 60).padStart(2, "0");
    return `<div class="auth-page-wrap reveal">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <h2 style="font-size:18px;font-weight:800;display:flex;align-items:center;gap:7px"><i class="ph-duotone ph-key" style="color:var(--amber)"></i><span>Forgot Password Recovery</span></h2>
        <button type="button" class="btn-emerald-outline" style="height:31px;padding:0 10px" data-act="cancel-forgot-pw"><i class="ph-bold ph-arrow-left"></i><span>Back to Sign In</span></button>
      </div>
      ${state.forgotPwStep === 1 ? `
        <p style="font-size:12.5px;color:var(--text-sub);margin-bottom:12px">Enter the Email address linked to your De-Ade account. We will send a 6-digit One-Time Password (OTP) to your inbox.</p>
        <div class="form-group"><label> Registered Email Address</label><input id="fpEmailInput" type="email" class="form-control" placeholder="yourname@gmail.com" value="${esc(state.forgotPwEmail)}"></div>
        <button type="button" class="btn-amber wide-btn" data-act="send-forgot-code"><i class="ph-bold ph-paper-plane-tilt"></i><span>Send 6-Digit Reset Code to Email</span></button>
      ` : `
        <div style="background:rgba(52,211,153,.12);border:1.5px solid var(--em);padding:10px;border-radius:10px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div style="font-size:11.5px"><strong style="color:var(--em);display:block">OTP Sent to ${esc(state.forgotPwEmail)}</strong><span>Check your Inbox or Spam folder</span></div>
          <span style="background:#06190F;color:var(--amber);border:1px solid var(--amber);padding:4px 9px;border-radius:7px;font-family:monospace;font-weight:800;font-size:12.5px">⏱️ <span id="fpTimerBadge">${mm}:${ss}</span></span>
        </div>
        <div class="form-group"><label>🔢 6-Digit Verification Code</label><input id="fpCodeInput" maxlength="6" class="form-control" placeholder="Enter 6-digit OTP from email"></div>
        <div class="form-group"><label><i class=\'ph-duotone ph-key\'></i> New Password (min 8 characters)</label><input id="fpNewPass" type="password" minlength="8" class="form-control" placeholder="Create at least 8 characters"></div>
        <div class="form-group"><label>Confirm New Password</label><input id="fpNewPass2" type="password" minlength="8" class="form-control" placeholder="Repeat new password"></div>
        <button type="button" class="btn-amber wide-btn" style="margin-bottom:8px" data-act="verify-forgot-code"><i class="ph-bold ph-check-circle"></i><span>Verify Code &amp; Reset Password</span></button>
        <button type="button" id="fpResendBtn" class="btn-emerald-outline wide-btn" style="opacity:${rem > 0 ? ".5" : "1"}" ${rem > 0 ? "disabled" : ""} data-act="send-forgot-code"><i class="ph-bold ph-arrows-clockwise"></i><span>Resend Code (Wait 2 Mins)</span></button>
      `}
    </div>`;
  }

  const portal = state.authPortalGroup || "student";
  const isSignIn = state.authModalMode === "signin";
  const portalMeta = {
    student: { title: "<i class=\'ph-duotone ph-graduation-cap\'></i> Student Portal", sub: "For UniAbuja students", idPlaceholder: "Email or WhatsApp Phone Number" },
    vendor: { title: "<i class=\'ph-duotone ph-storefront\'></i> Campus Vendor Portal", sub: "For student entrepreneurs and Adelabu market stalls", idPlaceholder: "Email or WhatsApp Phone Number" },
    staff: { title: "<i class=\'ph-duotone ph-bank\'></i> Staff & Lecturers Portal", sub: "For lecturers and approved staff (manual admin approval required)", idPlaceholder: "Email or WhatsApp Phone Number" }
  };
  const pm = portalMeta[portal] || portalMeta.student;
  const vObj = state.vendors.find(x => x.id === state.pendingFollowId);
  const banner = vObj
    ? `<div style="background:rgba(245,158,11,.15);border:1px solid var(--amber);padding:9px;border-radius:9px;font-size:12px;margin-bottom:10px"> Sign in or create an account to subscribe to alerts from <strong>${esc(vObj.name)}</strong>.</div>`
    : (state.pendingAuthMessage ? `<div style="background:rgba(245,158,11,.15);border:1px solid var(--amber);padding:9px;border-radius:9px;font-size:12px;margin-bottom:10px;font-weight:700">${esc(state.pendingAuthMessage)}</div>` : "");

  return `<div class="auth-page-wrap reveal">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:10px">
      <div>
        <span class="gps-verified-pill" style="margin-bottom:4px">${pm.title}</span>
        <h2 style="font-size:19px;font-weight:800">${isSignIn ? "Sign In to De-Ade" : "Create Your De-Ade Account"}</h2>
        <div style="font-size:11.5px;color:var(--text-muted)">${pm.sub}</div>
      </div>
      <button type="button" class="btn-emerald-outline" style="height:31px;padding:0 10px;flex-shrink:0" data-act="auth-back"><i class="ph-bold ph-arrow-left"></i><span>Back</span></button>
    </div>
    ${banner}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:var(--bg-solid);padding:4px;border-radius:10px;border:1px solid var(--line-border);margin-bottom:12px">
      <button type="button" class="filter-pill ${isSignIn ? "active" : ""}" style="justify-content:center;padding:8px 10px;border-radius:7px" data-act="auth-tab" data-tab="signin"><i class="ph-bold ph-sign-in"></i><span>Sign In</span></button>
      <button type="button" class="filter-pill ${!isSignIn ? "active" : ""}" style="justify-content:center;padding:8px 10px;border-radius:7px" data-act="auth-tab" data-tab="signup"><i class="ph-bold ph-user-plus"></i><span>Sign Up (New)</span></button>
    </div>
    ${isSignIn ? `
      <div class="form-group"><label>${pm.idPlaceholder}</label><input id="loginIdInput" class="form-control" autocomplete="username" placeholder="Enter your email or WhatsApp phone number…"></div>
      <div class="form-group">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
          <label style="margin:0">Password</label>
          <button type="button" style="font-size:11px;font-weight:800;color:var(--amber);text-decoration:underline" data-act="forgot-pw">Forgot password?</button>
        </div>
        <input id="loginPassInput" type="password" class="form-control" autocomplete="current-password" placeholder="Enter your password…">
      </div>
      <button type="button" class="btn-amber wide-btn" style="margin-bottom:10px" data-act="do-signin"><i class="ph-bold ph-sign-in"></i><span>Sign In (${portal === "student" ? "Student" : (portal === "vendor" ? "Vendor" : "Staff")})</span></button>
      <div style="text-align:center;font-size:11.5px;color:var(--text-muted)">New here? <button type="button" style="color:var(--em);font-weight:800;text-decoration:underline" data-act="auth-tab" data-tab="signup">Tap here to Sign Up</button></div>
    ` : `
      <div class="form-group"><label>Display Name <span style="font-weight:400;color:var(--text-muted)">(optional)</span></label><input id="suName" class="form-control" maxlength="80" placeholder="e.g. Wonuola Adeyemi"></div>
      <div class="form-group"><label><i class=\'ph-duotone ph-envelope-simple\'></i> Email Address <span style="font-weight:400;color:var(--text-muted)">(Gmail or any email)</span></label><input id="suEmail" type="email" class="form-control" autocomplete="email" placeholder="yourname@gmail.com"></div>
      <div class="form-group"><label><i class=\'ph-duotone ph-whatsapp-logo\'></i> WhatsApp Phone Number</label><input id="suPhone" class="form-control" inputmode="tel" placeholder="09017639070"><div id="suWaPreview" style="font-size:10.5px;color:var(--em);font-weight:800;margin-top:2px;word-break:break-all"></div></div>
      <p style="font-size:11px;color:var(--text-muted);margin-bottom:10px">Sign in later with your Email or WhatsApp Phone Number. Matric number, business details and proof are only requested when you tap Apply for Verification inside your account.</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group"><label><i class=\'ph-duotone ph-key\'></i> Create Password <span style="font-weight:400;color:var(--text-muted)">(min 8 characters)</span></label><input id="suPass" type="password" minlength="8" class="form-control" autocomplete="new-password" placeholder="At least 8 characters"></div>
        <div class="form-group"><label>Confirm Password</label><input id="suPass2" type="password" minlength="8" class="form-control" autocomplete="new-password" placeholder="Repeat password"></div>
      </div>
      <label style="display:flex;align-items:flex-start;gap:8px;padding:9px 10px;border-radius:9px;background:var(--bg-elevated);border:1px solid var(--line-border);margin-bottom:10px;cursor:pointer;font-size:11.5px;color:var(--text-sub);line-height:1.45">
        <input type="checkbox" id="suTermsCheck" style="width:17px;height:17px;margin-top:2px;accent-color:var(--em);flex-shrink:0">
        <span>I agree to the <button type="button" style="color:var(--amber);font-weight:800;text-decoration:underline" data-act="open-terms" data-sec="terms">Terms &amp; Conditions</button> and <button type="button" style="color:var(--em);font-weight:800;text-decoration:underline" data-act="open-terms" data-sec="privacy">Privacy Policy</button>, and understand De-Ade is a campus listing platform where transactions occur directly between buyers and vendors. <strong>I confirm I have read and will follow the Terms, that De-Ade is not my seller, agent, insurer, or guarantor, that I am responsible for my own account, my own listings, my own orders, my own disputes, any shared live location, any PDFs/photos I upload, and any claims or losses arising from me, and that I indemnify De-Ade accordingly.</strong> I confirm I am legally able to agree and will not use De-Ade to break any law.</span>
      </label>
      <button type="button" class="btn-amber wide-btn" data-act="do-signup"><i class="ph-bold ph-check-circle"></i><span>Create ${portal === "student" ? "Student" : (portal === "vendor" ? "Vendor" : "Staff")} Account</span></button>
    `}
    <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line-border)">
      ${portal !== "student" ? `<button type="button" class="btn-emerald-outline wide-btn" style="margin-bottom:8px;font-weight:800" data-act="auth-portal" data-portal="student"><i class="ph-bold ph-student"></i><span>Switch Back to Student Sign In / Sign Up</span></button>` : ""}
      <button type="button" class="non-student-toggle" data-act="toggle-non-student">
        <span><strong>Sign in as non-student</strong> (Vendors and Staff)</span>
        <i class="ph-bold ${state.nonStudentOpen ? "ph-caret-up" : "ph-caret-down"}"></i>
      </button>
      ${state.nonStudentOpen ? `
        <div class="portal-role-grid">
          <button type="button" class="portal-role-card ${portal === "vendor" ? "active" : ""}" data-act="auth-portal" data-portal="vendor">
            <strong style="font-size:12.5px;color:var(--amber)"><i class=\'ph-duotone ph-storefront\'></i> Vendors</strong>
            <span style="font-size:10.5px;color:var(--text-muted)">Student &amp; Adelabu business owners</span>
          </button>
          <button type="button" class="portal-role-card ${portal === "staff" ? "active" : ""}" data-act="auth-portal" data-portal="staff">
            <strong style="font-size:12.5px;color:#C084FC"><i class=\'ph-duotone ph-bank\'></i> Staff &amp; Lecturers</strong>
            <span style="font-size:10.5px;color:var(--text-muted)">Lecturers and approved staff (manual approval)</span>
          </button>
        </div>
      ` : ""}
    </div>
  </div>`;
}

export function openEditProfile() {
  const u = state.currentUser;
  if (!u) { openAuthModal("signin"); return; }
  Sound.tone(540, .04);
  openModal(`${modalHead("Edit My Profile", "ph-user-circle")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Update how your info appears across De-Ade${isAdmin() ? " — Super Admin profile; changes sync to the Users list on every device" : ""}. Email is fixed so your sign-in stays linked.</p>
    <div class="form-group"><label>Full Name</label><input id="epName" class="form-control" value="${esc(u.name || "")}" maxlength="80"></div>
    <div class="form-group"><label>Department / Business Niche</label><input id="epDept" class="form-control" value="${esc(u.dept || "")}" maxlength="80"></div>
    <div class="form-group"><label>Level / Rank</label><input id="epLevel" class="form-control" value="${esc(u.level || "")}" maxlength="60"></div>
    <div class="form-group"><label> WhatsApp Number</label><input id="epPhone" class="form-control" value="${esc(u.phone || "")}" maxlength="20"></div>
    <div class="form-group"><label>Email (fixed)</label><input class="form-control" value="${esc(u.email || "")}" disabled style="opacity:.55"></div>
    <button class="btn-amber wide-btn" data-act="save-profile"><i class="ph-bold ph-check-circle"></i><span>Save Profile</span></button>`, false);
}

export function saveProfile() {
  const u = state.currentUser;
  if (!u) return;
  const g = id => ((($(id) || {}).value) || "").trim();
  const name = requireSafeText(g("epName"), "Full Name", 2, 80); if (!name) return;
  const dept = requireSafeText(g("epDept") || "UniAbuja", "Department", 2, 80); if (!dept) return;
  const level = cleanInput(g("epLevel") || "Member", 60);
  const rawPhone = g("epPhone") || u.phone;
  if (String(rawPhone).replace(/[^0-9]/g, "").length < 7) { Sound.err(); toast("Enter a valid WhatsApp number"); return; }
  u.name = name; u.dept = dept; u.level = level; u.phone = waPhone(rawPhone);
  const idx = state.users.findIndex(x => x && (x.id === u.id || (x.email || "").toLowerCase() === (u.email || "").toLowerCase()));
  if (idx >= 0) { state.users[idx].name = name; state.users[idx].dept = dept; state.users[idx].level = level; state.users[idx].phone = u.phone; }
  syncAccountStateToUser(); persist(); closeModal(); Sound.chime();
  toast("✓ Profile updated everywhere");
  renderStage();
}

export function openVerificationModal() {
  if (!state.currentUser) { openAuthModal("signin"); return; }
  Sound.tone(540, .04);
  const u = state.currentUser;
  const deptVal = u.dept && u.dept !== "UniAbuja" ? u.dept : "";
  openModal(`${modalHead("Apply for Verification / Verify My Business", "ph-seal-check")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Verification is optional and only collected when you choose to apply. Fill the details you want reviewed and send them to the De-Ade team by email.</p>
    <div class="form-group"><label>Full Name</label><input id="vfName" class="form-control" maxlength="80" value="${esc(u.name || "")}"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Matric Number <span style="font-weight:400;color:var(--text-muted)">(students, optional)</span></label><input id="vfMatric" class="form-control" maxlength="40" placeholder="e.g. 2022/1/12345"></div>
      <div class="form-group"><label>Department / Faculty <span style="font-weight:400;color:var(--text-muted)">(optional)</span></label><input id="vfDept" class="form-control" maxlength="80" value="${esc(deptVal)}"></div>
    </div>
    <div class="form-group"><label>Business / Store Name <span style="font-weight:400;color:var(--text-muted)">(vendors, optional)</span></label><input id="vfBusiness" class="form-control" maxlength="80" placeholder="e.g. Henny Gadget Store"></div>
    <div class="form-group"><label>Verification Details / Proof Links</label><textarea id="vfDetails" class="form-control" rows="3" maxlength="600" placeholder="Tell us what to verify, your stall location, or links to proof..."></textarea></div>
    <p style="font-size:11px;color:var(--text-muted);margin-bottom:10px">Verification requests are reviewed at <b>${SUPPORT_EMAIL}</b>. Tap below to open Gmail with your details filled in, or copy the email address.</p>
    <button type="button" class="btn-amber wide-btn" data-act="send-verification-mail"><i class="ph-bold ph-envelope-simple"></i><span>Send Verification Request via Gmail</span></button>
    <button type="button" class="btn-emerald-outline wide-btn" style="margin-top:8px" data-act="copy-verification-email"><i class="ph-bold ph-copy"></i><span>Copy ${SUPPORT_EMAIL}</span></button>`, false);
}

export function sendVerificationMail() {
  const u = state.currentUser;
  if (!u) { openAuthModal("signin"); return; }
  const g = id => ((($(id) || {}).value) || "").trim();
  const lines = [
    "De-Ade Verification Request",
    "Name: " + (cleanInput(g("vfName"), 80) || u.name || "Account holder"),
    "Account email: " + (u.email || "not set"),
    "WhatsApp: " + (u.phone || "not set"),
    "Matric Number: " + (cleanInput(g("vfMatric"), 40) || "Not provided"),
    "Department / Faculty: " + (cleanInput(g("vfDept"), 80) || "Not provided"),
    "Business / Store Name: " + (cleanInput(g("vfBusiness"), 80) || "Not provided"),
    "Verification Details: " + (cleanMultiline(g("vfDetails"), 600) || "Not provided")
  ];
  const subject = encodeURIComponent("De-Ade Verification Request - " + (u.name || "Account"));
  const body = encodeURIComponent(lines.join("\n"));
  openUrl("mailto:" + SUPPORT_EMAIL + "?subject=" + subject + "&body=" + body);
}

async function sendWelcomeEmail(email, name) {
  const c = state.payConfig || {};
  const srv = (c.emailjsServiceId || EMAILJS_DEFAULTS.serviceId).trim();
  const pk = (c.emailjsPublicKey || EMAILJS_DEFAULTS.publicKey).trim();
  const tpl = (c.welcomeTemplateId || "iu67ykj").trim();
  if (!srv || !pk || !tpl) return false;
  try {
    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: srv,
        template_id: tpl,
        user_id: pk,
        template_params: {
          to_email: email,
          email: email,
          to_name: name || "De-Ade User",
          message: "Welcome to De-Ade (Digital Adelabu)! Browse the Market, follow stores for drop alerts, watch product videos, order on WhatsApp and study offline in the Study Hub.",
          link: "https://de-ade.vercel.app/",
          reply_to: SUPPORT_EMAIL
        }
      })
    });
    return !!res.ok;
  } catch (e) { return false; }
}
