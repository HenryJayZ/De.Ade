import { DEFAULT_FLYER, DEFAULT_ORDER_WA, EVENT_ACCENTS, EVENT_CATEGORIES, SUPPORT_EMAIL, VOLUNTEER_ROLE_PRESETS } from "../config.js";
import { DEFAULT_SUG_SLIDES } from "../seeds.js";
import { $, Sound, addNotification, cleanInput, cleanMultiline, esc, fmtViews, hasRealText, openUrl, requireSafeText, sJSON, sSet, toast, waLink, waPhone } from "../utils.js";
import { persist, state } from "../state.js";
import { canManageEvent, canPostPulse, isAdmin, isEventVisible, isSug, requireAuth } from "../auth.js";
import { Analytics } from "../analytics.js";
import { closeModal, modalHead, openModal, renderStage } from "../ui.js";

function refreshInfoSurface(kind) {
  if (state.activeTab === "sug") { renderStage(); return; }
  if (kind === "polls") openPulsePolls(); else openPulseNotices();
}

export function openPulseNotices() {
  Sound.tone(540, .04);
  const canPost = canPostPulse();
  const notices = (state.pulseNotices || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  openModal(`${modalHead("<i class=&quot;ph-duotone ph-file-text&quot;></i> SUG Circulars & Official Notices", "ph-megaphone-simple")}
    ${canPost ? `<button class="btn-amber wide-btn" style="margin-bottom:10px" data-act="pulse-notice-new"><i class="ph-bold ph-plus-circle"></i><span>+ Publish New Circular (goes to EVERY student's Alerts)</span></button>` : ""}
    ${notices.map(n => `<div style="background:var(--bg-solid);border:1px solid var(--line-border);border-left:3px solid var(--amber);border-radius:9px;padding:10px;margin-bottom:8px;font-size:12px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:4px">
          <strong style="font-size:12px;color:var(--amber)">${esc(n.title)}</strong>
          ${canPost ? `<button type="button" class="close-btn" style="flex-shrink:0" data-act="pulse-notice-del" data-n="${n.id}" title="Delete circular">✕</button>` : ""}
        </div>
        <p style="color:var(--text-sub);line-height:1.5;white-space:pre-wrap">${esc(n.body)}</p>
        <div style="font-size:9.5px;color:var(--text-muted);margin-top:5px"> ${esc(n.by || "SUG Executive Council")} · ${new Date(n.at || Date.now()).toLocaleDateString()}</div>
      </div>`).join("") || '<p style="color:var(--text-muted);font-size:12px;padding:10px">No circulars published yet.</p>'}`, false);
}

export function pulseNoticeNew() {
  if (!canPostPulse()) { Sound.err(); toast("SUG or Admin sign-in required"); return; }
  openModal(`${modalHead("+ Publish SUG Circular", "ph-megaphone-simple")}
    <p style="font-size:11px;color:var(--text-muted);margin-bottom:10px">This reaches every registered student instantly (Pulse + bell notification).</p>
    <div class="form-group"><label>Circular Title</label><input id="pnTitle" class="form-control" maxlength="80" placeholder="e.g. Convocation 2026 Registration Desk"></div>
    <div class="form-group"><label>Message</label><textarea id="pnBody" class="form-control" rows="6" maxlength="800" placeholder="Full notice text for students…"></textarea></div>
    <button class="btn-amber wide-btn" data-act="pulse-notice-save"><i class="ph-bold ph-broadcast"></i><span>Publish Circular to All Students</span></button>`, false);
}

export function savePulseNotice() {
  if (!canPostPulse()) { Sound.err(); return; }
  const g = id => ((($(id) || {}).value) || "").trim();
  const title = requireSafeText(g("pnTitle"), "Circular Title", 3, 80); if (!title) return;
  const body = requireSafeText(g("pnBody"), "Circular Message", 5, 800); if (!body) return;
  state.pulseNotices = state.pulseNotices || [];
  state.pulseNotices.unshift({ id: "notice_" + Date.now(), title, body, by: (state.currentUser && state.currentUser.name) || "SUG Executive Council", at: Date.now() });
  persist();
  addNotification("SUG Official", "New Circular: " + title, "<i class=&quot;ph-duotone ph-file-text&quot;></i> " + title);
  Sound.chime(); toast(" Circular published — every student's bell is pinged");
  refreshInfoSurface("notices");
}

export function pulseNoticeDelete(id) {
  if (!canPostPulse()) { Sound.err(); return; }
  state.pulseNotices = (state.pulseNotices || []).filter(n => n && n.id !== id);
  persist(); Sound.tone(420, .06); toast("Circular deleted");
  refreshInfoSurface("notices");
}

function votedPollIds() { try { return sJSON("de_ade_voted_polls", []); } catch (e) { return []; } }

export function openPulsePolls() {
  Sound.tone(540, .04);
  const canPost = canPostPulse();
  const voted = votedPollIds();
  const polls = (state.pulsePolls || []).slice();
  openModal(`${modalHead("<i class=&quot;ph-duotone ph-chart-bar&quot;></i> Campus Polls · Community Decisions", "ph-chart-bar")}
    ${canPost ? `<button class="btn-amber wide-btn" style="margin-bottom:10px" data-act="pulse-poll-new"><i class="ph-bold ph-plus-circle"></i><span>+ Create New Campus Poll</span></button>` : ""}
    ${polls.map(p => {
      const votes = p.votes || p.options.map(() => 0);
      const total = votes.reduce((a, b) => a + b, 0);
      const myVote = voted.indexOf(p.id) >= 0;
      const closed = p.active === false;
      const maxV = Math.max.apply(null, votes);
      return `<div style="background:var(--bg-solid);border:var(--card-border);border-radius:11px;padding:11px;margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:8px">
          <strong style="font-size:12.5px;line-height:1.35">${esc(p.q)}</strong>
          <div style="display:flex;gap:4px;flex-shrink:0">${closed ? '<span class="role-badge" style="background:var(--bg-elevated);color:var(--text-muted)">CLOSED</span>' : (canPost ? `<button type="button" class="btn-danger-outline" style="height:24px;padding:0 8px;font-size:9.5px" data-act="pulse-poll-close" data-poll="${p.id}">Close</button>` : "")}</div>
        </div>
        ${(p.options || []).map((o, i) => {
          const v = votes[i] || 0, pct = total ? Math.round(v * 100 / total) : 0;
          const lead = v === maxV && v > 0;
          return `<button type="button" class="pulse-poll-option" ${closed || myVote ? "disabled" : ""} data-act="pulse-poll-vote" data-poll="${p.id}" data-idx="${i}"><span style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span>${esc(o)}</span><span style="font-weight:800;color:${lead ? "var(--amber)" : "var(--text-muted)"}">${pct}% · ${v}</span></span><span class="pulse-poll-bar"><span style="width:${pct}%;background:${lead ? "var(--amber)" : "var(--em)"}"></span></span></button>`;
        }).join("")}
        <div style="font-size:9.5px;color:var(--text-muted);margin-top:6px;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap"><span>${total} votes · closes ${esc(p.closesAt || "soon")}</span>${myVote ? '<span style="color:var(--em);font-weight:800">✓ You voted</span>' : (closed ? "Voting closed" : "Tap an option to vote")}</div>
      </div>`;
    }).join("") || '<p style="color:var(--text-muted);font-size:12px;padding:10px">No polls open right now.</p>'}`, false);
}

export function pulsePollNew() {
  if (!canPostPulse()) { Sound.err(); toast("SUG or Admin sign-in required"); return; }
  openModal(`${modalHead("+ Create Campus Poll", "ph-chart-bar")}
    <p style="font-size:11px;color:var(--text-muted);margin-bottom:10px">One vote per student per poll · published to everyone on Pulse.</p>
    <div class="form-group"><label>Poll Question</label><input id="ppQ" class="form-control" maxlength="120" placeholder="e.g. Should SUG publish monthly rep allowances?"></div>
    <div class="form-group"><label>Option A</label><input id="ppA" class="form-control" maxlength="60" placeholder="Yes — full transparency"></div>
    <div class="form-group"><label>Option B</label><input id="ppB" class="form-control" maxlength="60" placeholder="Maybe — next semester"></div>
    <div class="form-group"><label>Option C (optional)</label><input id="ppC" class="form-control" maxlength="60" placeholder="No — keep it private"></div>
    <div class="form-group"><label>Closes on</label><input id="ppWhen" class="form-control" maxlength="30" placeholder="e.g. Nov 27, 2026"></div>
    <button class="btn-amber wide-btn" data-act="pulse-poll-save"><i class="ph-bold ph-check-circle"></i><span>Publish Poll</span></button>`, false);
}

export function savePulsePoll() {
  if (!canPostPulse()) { Sound.err(); return; }
  const g = id => ((($(id) || {}).value) || "").trim();
  const q = requireSafeText(g("ppQ"), "Poll Question", 5, 120); if (!q) return;
  const opts = [g("ppA"), g("ppB"), g("ppC")].map(s => cleanInput(s, 60)).filter(s => hasRealText(s, 1));
  if (opts.length < 2) { Sound.err(); toast("A poll needs at least 2 options"); return; }
  state.pulsePolls = state.pulsePolls || [];
  state.pulsePolls.unshift({ id: "poll_" + Date.now(), q, options: opts, votes: opts.map(() => 0), closesAt: cleanInput(g("ppWhen") || "soon", 30), active: true });
  persist();
  addNotification("SUG Official", "New Campus Poll: " + q, "<i class=&quot;ph-duotone ph-chart-bar&quot;></i> New SUG Poll");
  Sound.chime(); toast(" Poll published to all students");
  refreshInfoSurface("polls");
}

export function pulsePollVote(pid, idx) {
  const p = (state.pulsePolls || []).find(x => x && x.id === pid); if (!p) return;
  if (p.active === false) { Sound.err(); toast("This poll is closed"); return; }
  const voted = votedPollIds();
  if (voted.indexOf(pid) >= 0) { Sound.err(); toast("You already voted in this poll"); return; }
  p.votes = p.votes || p.options.map(() => 0);
  p.votes[idx] = (p.votes[idx] || 0) + 1;
  voted.push(pid); sSet("de_ade_voted_polls", JSON.stringify(voted));
  persist(); Sound.chime();
  refreshInfoSurface("polls");
}

export function pulsePollClose(pid) {
  if (!canPostPulse()) { Sound.err(); return; }
  const p = (state.pulsePolls || []).find(x => x && x.id === pid); if (!p) return;
  p.active = false;
  persist(); Sound.tone(420, .06); toast("Poll closed — results are final");
  refreshInfoSurface("polls");
}

export function pulseVolunteers() {
  Sound.tone(540, .04);
  const events = state.events.filter(ev => ev && (ev.volunteersNeeded || []).length && !ev.hiddenByAdmin && !ev.expired);
  openModal(`${modalHead("🙌 Volunteer Match · Events Needing You", "ph-hand-palm")}
    <p style="font-size:11px;color:var(--text-muted);margin-bottom:10px">Tap a role — WhatsApp opens with the organizer so you can sign up.</p>
    ${events.map(ev => `<div class="store-product-row" style="margin-bottom:6px;gap:8px">
      <div style="min-width:0">
        <div style="font-weight:800;font-size:12px">${esc(ev.title)}</div>
        <div style="font-size:10.5px;color:var(--text-muted)"> ${esc(ev.date)} ·  ${esc(ev.venue)}</div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:5px">${(ev.volunteersNeeded || []).map((r, i) => `<button type="button" class="volunteer-role-pill" data-act="volunteer" data-e="${ev.id}" data-role="${i}"><i class="ph-bold ph-hand-palm"></i><span>${esc(r)}</span></button>`).join("")}</div>
      </div>
      <button class="btn-amber" style="height:28px;padding:0 9px;font-size:10px;flex-shrink:0;align-self:center" data-act="event" data-e="${ev.id}">Open</button>
    </div>`).join("") || '<p style="color:var(--text-muted);font-size:12px;padding:12px 4px">No events on the board need volunteers right now — check back before the next campus night.</p>'}`, false);
}

export function openPulseRights() {
  Sound.tone(540, .04);
  const rights = [
    ["<i class=&quot;ph-duotone ph-bank&quot;></i> Access to the SUG Secretariat", "Any student can walk into the SUG Secretariat at the SUB Complex, Gwagwalada Main Campus, Mon–Fri 9:00 AM–5:00 PM for grievances, appeals and welfare issues."],
    ["📋 Dues & Receipts", "Every SUG dues payment MUST come with a receipt. Lost it? You are entitled to a duplicate within 48 hours."],
    ["<i class=&quot;ph-duotone ph-scales&quot;></i> Senate Appeals & Suspension Letters", "Faculty results, suspension letters and expulsion notices can be appealed to Senate with SUG assistance. Bring your ID and any documents."],
    ["🆘 Emergency Welfare Fund", "Destitute or stranded students can apply for confidential emergency assistance through the SUG Welfare Officer — free and discreet."],
    ["<i class=&quot;ph-duotone ph-megaphone&quot;></i> Right to Assemble", "Students may peacefully assemble without prior permission. Meetings, rallies and student publications are protected."],
    ["<i class=&quot;ph-duotone ph-chart-bar&quot;></i> Vote & Be Voted", "Any bonafide full-time student can contest SUG elections. Nomination forms are free and available at the Secretariat."]
  ];
  openModal(`${modalHead("<i class=&quot;ph-duotone ph-scales&quot;></i> Know Your SUG Rights", "ph-scales")}
    <p style="font-size:11px;color:var(--text-muted);margin-bottom:10px">The Student Union Government exists to protect you — pocket constitution edition:</p>
    ${rights.map(x => `<div style="background:var(--bg-solid);border:1px solid var(--line-border);border-radius:9px;padding:9px 11px;margin-bottom:7px;font-size:11.5px"><strong style="color:var(--em);display:block;margin-bottom:2px">${x[0]}</strong><span style="color:var(--text-sub);line-height:1.5">${x[1]}</span></div>`).join("")}
    <a class="btn-amber wide-btn" style="height:40px;text-decoration:none;margin-top:4px" href="mailto:${SUPPORT_EMAIL}?subject=SUG%20Complaint%20%26%20Rights%20Inquiry"><i class="ph-bold ph-envelope-simple"></i><span>File an Official Complaint to SUG / De-Ade</span></a>`, false);
}

let pulseStripTimer = null;

function centerOffsetOf(strip, i) {
  const el = strip && strip.children[i]; if (!el) return 0;
  return Math.max(0, Math.round(el.offsetLeft + el.offsetWidth / 2 - strip.clientWidth / 2));
}

export function currentCenterIndex(strip) {
  const items = strip.children; if (!items.length) return 0;
  const center = (strip.scrollLeft || 0) + strip.clientWidth / 2;
  let best = 0, bd = Infinity;
  for (let i = 0; i < items.length; i++) {
    const c = items[i].offsetLeft + items[i].offsetWidth / 2;
    const d = Math.abs(c - center);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

function updatePulseDots() {
  const strip = $("pulseStrip"); const dots = $("pulseDots");
  if (!strip || !dots) return;
  const items = strip.children; if (!items.length) return;
  const idx = currentCenterIndex(strip);
  Array.prototype.forEach.call(dots.children, (d, i) => d.classList.toggle("active", i === idx));
}

export function scrollPulseTo(i) {
  const strip = $("pulseStrip"); if (!strip) return;
  strip.scrollTo({ left: centerOffsetOf(strip, i), behavior: "smooth" });
  updatePulseDots();
}

export function startPulseStrip() {
  stopPulseStrip();
  const strip = $("pulseStrip");
  if (!strip) return;
  strip.scrollLeft = centerOffsetOf(strip, 0);
  let lastManual = Date.now();
  const poke = () => { lastManual = Date.now(); };
  strip.addEventListener("pointerenter", poke);
  strip.addEventListener("pointerleave", poke);
  strip.addEventListener("touchstart", poke, { passive: true });
  strip.addEventListener("touchend", poke, { passive: true });
  strip.addEventListener("mousedown", poke);
  strip.addEventListener("wheel", poke, { passive: true });
  strip.addEventListener("scroll", updatePulseDots, { passive: true });
  updatePulseDots();
  pulseStripTimer = setInterval(() => {
    if (Date.now() - lastManual < 3000) return;
    const items = strip.children; if (!items.length) return;
    const max = strip.scrollWidth - strip.clientWidth;
    if (max <= 2) return;
    if (strip.scrollLeft >= max - 2) strip.scrollLeft = centerOffsetOf(strip, 0);
    else strip.scrollLeft += 1.6;
    updatePulseDots();
  }, 16);
}

export function stopPulseStrip() { if (pulseStripTimer) { clearInterval(pulseStripTimer); pulseStripTimer = null; } }

document.addEventListener("keydown", e => {
  if (state.activeTab !== "events") return;
  const strip = $("pulseStrip"); if (!strip) return;
  const idx = currentCenterIndex(strip);
  if (e.key === "ArrowLeft") { scrollPulseTo(Math.max(0, idx - 1)); e.preventDefault(); }
  else if (e.key === "ArrowRight") { scrollPulseTo(Math.min(strip.children.length - 1, idx + 1)); e.preventDefault(); }
});

let pulseDrag = null;

document.addEventListener("pointerdown", e => {
  if (e.pointerType !== "mouse") return;
  const strip = $("pulseStrip");
  if (strip && strip.contains(e.target)) {
    pulseDrag = { strip, startX: e.clientX, scrollLeft: strip.scrollLeft, moved: false };
    strip.classList.add("dragging");
  }
}, true);

document.addEventListener("pointermove", e => {
  if (!pulseDrag) return;
  const dx = e.clientX - pulseDrag.startX;
  if (Math.abs(dx) > 5) pulseDrag.moved = true;
  pulseDrag.strip.scrollLeft = pulseDrag.scrollLeft - dx;
  e.preventDefault();
}, true);

function endPulseDrag() {
  if (pulseDrag) {
    if (pulseDrag.moved) window._pulseDragJust = Date.now();
    pulseDrag.strip.classList.remove("dragging");
    pulseDrag = null;
  }
}

document.addEventListener("pointerup", endPulseDrag, true);

document.addEventListener("pointercancel", endPulseDrag, true);

document.addEventListener("click", e => {
  if (window._pulseDragJust && Date.now() - window._pulseDragJust < 300 && e.target.closest && e.target.closest("#pulseStrip")) {
    e.stopPropagation();
    e.preventDefault();
    window._pulseDragJust = 0;
  }
}, true);

function isSugOfficialEvent(ev) {
  return !!(ev && (ev.isSugOfficial || ev.id === "e2" || ev.creatorId === "usr_sug" || (ev.creatorEmail && ev.creatorEmail.toLowerCase() === "sug@de-ade.app") || /sug/i.test(ev.tag || "")));
}

function toLocalDateTime(ts) {
  const d = new Date(ts), p = n => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes());
}

function renderEventCard(ev) {
  const manage = canManageEvent(ev), views = Number(ev.views) || 0, ratio = ev.flyerRatio || "4/5", sug = isSugOfficialEvent(ev);
  const showPartnerBrand = sug;
  const showViews = ev.showViews !== false || manage;
  const accent = /^#[0-9a-fA-F]{3,8}$/.test((ev.accent || "").trim()) ? ev.accent.trim() : "";
  let wrap = "aspect-ratio:4/5;", fit = "object-fit:cover;width:100%;height:100%;";
  if (ratio === "auto") { wrap = "min-height:190px;max-height:300px;"; fit = "object-fit:contain;width:100%;height:auto;max-height:300px;"; }
  else if (ratio === "1/1") wrap = "aspect-ratio:1/1;";
  else if (ratio === "16/9") wrap = "aspect-ratio:16/9;";
  let border = "";
  if (ev.hiddenByAdmin && isAdmin()) border = "border:1.5px dashed var(--danger)";
  else if (showPartnerBrand) border = "border:1.5px solid var(--amber);box-shadow:0 4px 16px rgba(245,158,11,.18)";
  else if (accent) border = "border:1.5px solid " + accent + ";box-shadow:0 4px 16px " + accent + "33";
  let ribbon;
  if (ev.hiddenByAdmin && isAdmin()) ribbon = `<span class="discount-ribbon" style="background:#111827;color:#FCA5A5"> HIDDEN (SHADOW)</span>`;
  else if (ev.expired) ribbon = `<span class="discount-ribbon" style="background:#1F2937;color:#D1D5DB;border:1px solid #4B5563">⏳ EXPIRED</span>`;
  else if (showPartnerBrand) ribbon = `<span class="discount-ribbon" style="background:linear-gradient(135deg,#F59E0B,#EA580C);color:#241300;border:1px solid #FFF"> SUG OFFICIAL · PINNED</span>`;
  else {
    const label = esc(ev.tagText || ev.category || ev.tag || "Educational");
    ribbon = accent
      ? `<span class="discount-ribbon" style="background:rgba(6,25,15,.92);border:1.5px solid ${accent};color:${accent}"> ${label}</span>`
      : `<span class="discount-ribbon" style="background:rgba(6,25,15,.9);border:1px solid var(--em);color:var(--em)"> ${label}</span>`;
  }
  return `<article class="temu-card reveal" style="${border}">
      <div class="event-flyer-wrap" data-act="event" data-e="${ev.id}" style="${wrap}">
        <img src="${esc(ev.photoUrl)}" class="event-flyer-img" style="${fit}" loading="lazy" decoding="async" alt="${esc(ev.title)}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=600&q=80'">
        ${ribbon}
        ${manage ? `<div class="card-quick-tools">
          ${isAdmin() ? `<button class="quick-circle-btn" style="background:rgba(6,25,15,.92)!important" data-act="admin-hide-event" data-e="${ev.id}" title="${ev.hiddenByAdmin ? "Unhide Event" : "Shadow-Hide Event"}"><i class="ph-bold ${ev.hiddenByAdmin ? "ph-eye" : "ph-eye-slash"}"></i></button>` : ""}
          <button class="quick-circle-btn" style="background:rgba(245,158,11,.94)!important;color:#241300!important;border-color:#FBBF24!important" data-act="edit-event" data-e="${ev.id}" title="Edit event"><i class="ph-bold ph-pencil-simple" style="color:#241300!important"></i></button>
          <button class="quick-circle-btn" style="background:rgba(239,68,68,.92)!important;border-color:#FCA5A5!important" data-act="confirm-delete-event" data-e="${ev.id}" title="Take down event"><i class="ph-bold ph-trash"></i></button></div>` : ""}
        <span class="square-bottom-price">${esc(ev.price)}</span>
        ${showViews && views > 0 ? `<span class="event-views-pill"><i class="ph-fill ph-eye"></i> ${fmtViews(views)} views</span>` : ""}</div>
      <div class="temu-body" data-act="event" data-e="${ev.id}">
        <div class="temu-prod-title" title="${esc(ev.title)}">${esc(ev.title)}</div>
        <div class="temu-vendor-row"><span> ${esc(ev.date)}${ev.time ? " · " + esc(ev.time) : ""}</span></div>
        <div class="temu-vendor-row" style="margin-top:-2px"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis"> ${esc(ev.venue)}</span>${showViews && views > 0 ? `<span style="color:var(--em);font-weight:800;flex-shrink:0">${fmtViews(views)} views</span>` : ""}</div>
        <div class="temu-actions">
          ${manage
            ? `<button class="btn-card-store" data-act="edit-event" data-e="${ev.id}"><i class="ph-bold ph-pencil-simple"></i><span>Edit</span></button>
               <button class="btn-card-order" style="background:rgba(239,68,68,.14);border:1px solid var(--danger);color:var(--danger)" data-act="confirm-delete-event" data-e="${ev.id}"><i class="ph-bold ph-trash"></i><span>Take Down</span></button>`
            : `<button class="btn-card-store" data-act="event" data-e="${ev.id}"><i class="ph-bold ph-info"></i><span>Details</span></button>
               <button class="btn-card-order" data-act="remind" data-e="${ev.id}"><i class="ph-bold ph-bell-ringing"></i><span>Remind Me</span></button>`}
        </div></div></article>`;
}

export function sugTickerSlides() {
  if (!Array.isArray(state.sugSlides)) {
    try {
      const raw = localStorage.getItem("de_ade_sug_slides_v1");
      state.sugSlides = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT_SUG_SLIDES));
      if (!Array.isArray(state.sugSlides)) state.sugSlides = JSON.parse(JSON.stringify(DEFAULT_SUG_SLIDES));
    } catch (e) {
      state.sugSlides = JSON.parse(JSON.stringify(DEFAULT_SUG_SLIDES));
    }
  }
  return state.sugSlides;
}

function renderSugTicker() {
  const slides = sugTickerSlides().filter(s => s && s.img);
  if (!slides.length) return "";
  const canPost = canPostPulse();
  const one = slides.map(s => `<div class="sug-ticker-slide" data-act="sug-slide-detail" data-s="${esc(s.id)}" title="${esc(s.title || "SUG Spotlight")}">
      <img src="${esc(s.img)}" alt="${esc(s.title || "SUG Spotlight")}" loading="lazy" onerror="this.onerror=null;this.src='icon.jpg'">
      <span class="sug-ticker-shade"></span>
      <span class="sug-ticker-body">
        ${s.kicker ? `<span class="sug-ticker-kicker">${esc(s.kicker)}</span>` : ""}
        <span class="sug-ticker-title">${esc(s.title || "")}</span>
        <span class="sug-ticker-cta"><i class="ph-bold ph-arrow-square-in"></i> Open full details</span>
      </span>
      ${canPost ? `<button type="button" class="sug-ticker-del" data-act="sug-slide-del" data-s="${esc(s.id)}" title="Delete this slide">✕</button>` : ""}
    </div>`).join("");
  const dur = Math.max(28, slides.length * 15);
  return `<div class="sug-ticker" style="--ticker-dur:${dur}s" aria-label="SUG Spotlight banner">
    <div class="sug-ticker-viewport"><div class="sug-ticker-track">${one}${one}</div></div>
    ${canPost ? `<div style="display:flex;justify-content:flex-end;gap:6px;padding:6px 8px;border-top:1px solid rgba(245,158,11,.25)"><button type="button" class="btn-amber" style="height:28px;padding:0 10px;font-size:10px" data-act="sug-slide-add"><i class="ph-bold ph-plus-circle"></i><span>Add SUG Slide (16:9)</span></button></div>` : ""}
  </div>`;
}

export function openSugSlideCreator() {
  if (!canPostPulse()) { Sound.err(); toast("SUG or Admin sign-in required"); return; }
  openModal(`${modalHead("Add SUG Spotlight (Full Event Details)", "ph-megaphone")}
    <p style="font-size:11.5px;color:var(--text-muted);margin-bottom:10px">Fill in the details like a campus event — students will open this as a <b>full page</b> inside the app (same tab) with arrows to swipe through spotlights.</p>
    <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:8px">
      <div class="form-group"><label>Headline / Event Title</label><input id="sugSlideTitle" class="form-control" maxlength="90" placeholder="e.g. Convocation 2026 — Registration Now Open"></div>
      <div class="form-group"><label>Kicker / Category Tag</label><input id="sugSlideKicker" class="form-control" maxlength="26" placeholder="e.g. CONVOCATION"></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Event Date</label><input id="sugSlideDate" class="form-control" placeholder="e.g. Fri, Nov 27, 2026"></div>
      <div class="form-group"><label>Event Time</label><input id="sugSlideTime" class="form-control" placeholder="e.g. 4:00 PM WAT"></div>
    </div>
    <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:8px">
      <div class="form-group"><label>Venue / Location</label><input id="sugSlideVenue" class="form-control" placeholder="e.g. SLT Auditorium"></div>
      <div class="form-group"><label>Ticket / Entry Fee</label><input id="sugSlidePrice" class="form-control" placeholder="e.g. FREE Entry or ₦1,000"></div>
    </div>
    <div class="form-group"><label>Organizer WhatsApp Number</label><input id="sugSlidePhone" class="form-control" value="${esc((state.currentUser && state.currentUser.phone) || DEFAULT_ORDER_WA)}"></div>
    <div class="form-group"><label>Full Details / Description</label><textarea id="sugSlideBody" class="form-control" rows="5" maxlength="2000" placeholder="Write everything students need to know: full programme, speakers, requirements, dress code, who to contact…"></textarea></div>
    <label class="btn-amber wide-btn" style="cursor:pointer;justify-content:center"><i class="ph-bold ph-images"></i><span>Choose 16:9 Spotlight Image…</span><input type="file" accept="image/*" style="display:none" id="sugSlideFile"></label>`, false);
}

export function openSugSlidePage(sid) {
  const slides = sugTickerSlides().filter(x => x && x.img);
  const s = slides.find(x => x.id === sid);
  if (!s) { Sound.err(); toast("That spotlight slide is no longer available"); renderStage(); return; }
  state.spotlightSlideId = sid;
  state.spotlightPrevTab = state.spotlightPrevTab || state.activeTab || "events";
  Sound.tone(560, .05);
  closeModal();
  renderStage();
  try { window.scrollTo({ top: 0, behavior: "auto" }); } catch (e) {}
}

export function closeSugSlidePage() {
  const back = state.spotlightPrevTab || "events";
  state.spotlightSlideId = null;
  state.spotlightPrevTab = null;
  state.activeTab = back;
  renderStage();
}

export function renderSpotlightPage(sid) {
  const slides = sugTickerSlides().filter(x => x && x.img);
  if (!slides.length) { state.spotlightSlideId = null; return renderEvents(); }
  let idx = slides.findIndex(x => x.id === sid);
  if (idx < 0) { idx = 0; state.spotlightSlideId = slides[0].id; }
  const s = slides[idx];
  const prevId = slides[(idx - 1 + slides.length) % slides.length].id;
  const nextId = slides[(idx + 1) % slides.length].id;
  const dots = slides.map((sl, i) => `<button type="button" data-act="sug-slide-jump" data-s="${esc(sl.id)}" title="Slide ${i + 1}" aria-label="Slide ${i + 1}" style="width:${i === idx ? 22 : 8}px;height:8px;border-radius:99px;border:none;cursor:pointer;padding:0;background:${i === idx ? 'var(--amber)' : 'rgba(255,255,255,.35)'};transition:all .2s"></button>`).join("");
  const hasBody = typeof s.body === "string" && s.body.trim();
  const date = (s.date || "").trim();
  const time = (s.time || "").trim();
  const venue = (s.venue || "").trim();
  const price = (s.price || "").trim();
  const phone = (s.phone || "").trim();
  const hasMeta = date || time || venue || price;
  return `<div class="reveal in" style="padding-bottom:24px">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
      <button type="button" class="store-float-btn" data-act="sug-slide-back" style="position:static"><i class="ph-bold ph-arrow-left"></i><span>Back</span></button>
      <div style="flex:1;min-width:0">
        <div style="font-weight:800;font-size:13px">SUG Spotlight</div>
        <div style="font-size:10px;color:var(--text-muted)">${idx + 1} of ${slides.length}</div>
      </div>
      ${canPostPulse() ? `<button type="button" class="btn-amber" style="height:30px;padding:0 10px;font-size:10px" data-act="sug-slide-add"><i class="ph-bold ph-plus-circle"></i><span>Add Slide</span></button>` : ""}
    </div>
    <div style="position:relative;border-radius:16px;overflow:hidden;border:1.5px solid rgba(245,158,11,.5);background:#07140C;margin-bottom:10px">
      <img src="${esc(s.img)}" alt="${esc(s.title || "SUG Spotlight")}" style="width:100%;aspect-ratio:16/9;object-fit:cover;display:block" onerror="this.onerror=null;this.src='icon.jpg'">
      ${s.kicker ? `<span style="position:absolute;top:12px;left:12px;font-size:9px;font-weight:800;letter-spacing:1.2px;color:#241300;background:var(--amber);padding:3px 10px;border-radius:99px;text-transform:uppercase">${esc(s.kicker)}</span>` : ""}
      ${slides.length > 1 ? `
      <button type="button" data-act="sug-slide-jump" data-s="${esc(prevId)}" aria-label="Previous" title="Previous" style="position:absolute;left:10px;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(6,25,15,.72);color:#fff;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px)"><i class="ph-bold ph-caret-left"></i></button>
      <button type="button" data-act="sug-slide-jump" data-s="${esc(nextId)}" aria-label="Next" title="Next" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(6,25,15,.72);color:#fff;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px)"><i class="ph-bold ph-caret-right"></i></button>` : ""}
    </div>
    ${slides.length > 1 ? `<div style="display:flex;justify-content:center;align-items:center;gap:6px;margin-bottom:14px">${dots}</div>` : `<div style="margin-bottom:14px"></div>`}
    <div style="padding:0 2px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap">
        ${s.kicker ? `<span class="gps-verified-pill"><i class="ph-fill ph-tag"></i> ${esc(s.kicker)}</span>` : "<span></span>"}
        ${price ? `<span style="font-size:15px;font-weight:800;color:var(--amber)">${esc(price)}</span>` : ""}
      </div>
      <h2 style="font-size:20px;font-weight:800;line-height:1.22;margin-bottom:10px">${esc(s.title || "Untitled SUG Spotlight")}</h2>
      ${hasMeta ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:6px;margin-bottom:12px">
        ${date ? `<div style="background:var(--bg-elevated);border:1px solid var(--line-border);padding:8px 10px;border-radius:8px"><div style="color:var(--text-muted);font-weight:700;font-size:10px">EVENT DATE</div><div style="font-weight:800;margin-top:2px">${esc(date)}</div></div>` : ""}
        ${time ? `<div style="background:var(--bg-elevated);border:1px solid var(--line-border);padding:8px 10px;border-radius:8px"><div style="color:var(--text-muted);font-weight:700;font-size:10px">EVENT TIME</div><div style="font-weight:800;color:var(--amber);margin-top:2px">⏰ ${esc(time)}</div></div>` : ""}
        ${venue ? `<div style="background:var(--bg-elevated);border:1px solid var(--line-border);padding:8px 10px;border-radius:8px"><div style="color:var(--text-muted);font-weight:700;font-size:10px">VENUE</div><div style="font-weight:800;color:var(--em);margin-top:2px">${esc(venue)}</div></div>` : ""}
        ${price ? `<div style="background:var(--bg-elevated);border:1px solid var(--line-border);padding:8px 10px;border-radius:8px"><div style="color:var(--text-muted);font-weight:700;font-size:10px">TICKET / ENTRY</div><div style="font-weight:800;margin-top:2px">${esc(price)}</div></div>` : ""}
      </div>` : ""}
      <div style="background:var(--bg-solid);border:var(--card-border);padding:12px;border-radius:10px;margin-bottom:12px">
        <div style="font-size:11px;font-weight:800;color:var(--em);text-transform:uppercase;margin-bottom:5px">About This Spotlight</div>
        ${hasBody ? `<p style="font-size:13px;color:var(--text-sub);line-height:1.65;white-space:pre-line">${esc(s.body.trim())}</p>` : `<p style="font-size:12.5px;color:var(--text-muted);line-height:1.6"><i class="ph-bold ph-info"></i> Full details haven't been published for this spotlight yet — check back soon for the complete programme and updates.</p>`}
        ${s.at ? `<div style="font-size:10px;color:var(--text-muted);margin-top:10px"><i class="ph-bold ph-clock"></i> Published ${esc(new Date(Number(s.at)).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }))}</div>` : ""}
      </div>
      ${phone ? `<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn-amber" style="flex:1;height:42px" data-act="sug-slide-contact" data-s="${esc(s.id)}"><i class="ph-bold ph-whatsapp-logo"></i><span>Contact Organizer</span></button></div>` : ""}
    </div>
  </div>`;
}

export function renderEvents() {
  const visibleEvents = state.events.filter(isEventVisible);
  const mineCount = visibleEvents.filter(canManageEvent).length;
  const allowPartnerPost = canPostPulse();
  const showPartnersUi = allowPartnerPost;
  const cats = showPartnersUi
    ? ((state.currentUser || mineCount > 0) ? ["All", "SUG Official", "My Events"].concat(EVENT_CATEGORIES) : ["All", "SUG Official"].concat(EVENT_CATEGORIES))
    : ((state.currentUser || mineCount > 0) ? ["All", "My Events"].concat(EVENT_CATEGORIES) : ["All"].concat(EVENT_CATEGORIES));
  const isSugEvent = isSugOfficialEvent;
  const sortedEvents = visibleEvents.slice().sort((a, b) => (isSugEvent(b) ? 1 : 0) - (isSugEvent(a) ? 1 : 0));
  const filtered = sortedEvents.filter(ev => {
    if (state.eventCategoryFilter === "All") return true;
    if (state.eventCategoryFilter === "SUG Official") return isSugEvent(ev);
    if (state.eventCategoryFilter === "My Events") return canManageEvent(ev);
    return (ev.category || "Educational") === state.eventCategoryFilter;
  });
  const sugEvents = sortedEvents.filter(isSugEvent);
  const studentAndCampusEvents = filtered.filter(ev => !isSugEvent(ev));
  const cards = (state.eventCategoryFilter === "All" ? studentAndCampusEvents : filtered).map(renderEventCard).join("");
  const notices = (state.pulseNotices || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const pollsOpen = (state.pulsePolls || []).filter(p => p.active !== false);
  const volunteerAsking = visibleEvents.filter(e => (e.volunteersNeeded || []).length).length;
  const stripSource = sugEvents.length ? sugEvents.concat(studentAndCampusEvents) : sortedEvents;
  const strip = stripSource.length ? stripSource.map(ev => {
    const sug = isSugEvent(ev);
    const viewCount = Number(ev.views) || 0;
    return `<button type="button" class="pulse-ad" data-act="event" data-e="${ev.id}">
      <img class="pulse-ad-img" src="${esc(ev.photoUrl)}" alt="${esc(ev.title)}" loading="lazy" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=70'">
      <span class="pulse-ad-shade"></span>
      <span class="pulse-ad-tag">${sug ? "SUG OFFICIAL" : esc(ev.category || "EVENT")}</span>
      ${viewCount > 0 ? `<span class="pulse-ad-views"><i class="ph-fill ph-eye"></i> ${fmtViews(viewCount)}</span>` : ""}
      <span class="pulse-ad-body">
        <span class="pulse-ad-title">${esc(ev.title)}</span>
        <span class="pulse-ad-meta"><i class="ph-bold ph-calendar-blank"></i> ${esc(ev.date)}${ev.time ? " · " + esc(ev.time) : ""}</span>
      </span>
    </button>`;
  }).join("") : `<p style="color:#B0C4B7;font-size:12px;padding:14px 4px;text-align:center">No featured SUG events yet.</p>`;
  const dots = stripSource.map((_, i) => `<button type="button" class="pulse-dot${i === 0 ? " active" : ""}" data-act="pulse-dot" data-i="${i}" aria-label="Slide ${i + 1}"></button>`).join("");
  const hero = showPartnersUi ? `<section class="pulse-hero pulse-hero-v2">
    <span class="pulse-hero-kicker"><i class="ph-fill ph-seal-check"></i> STUDENT UNION GOVERNMENT · UNIVERSITY OF ABUJA</span>
    <div class="pulse-hero-crest">SUG</div>
    <h2>The Official Voice of the<br>UniAbuja <em>Student Body</em></h2>
    <div class="pulse-hero-rule"><span></span>✦<span></span></div>
    <div class="pulse-hero-foot">
      <span><i class="ph-duotone ph-bank"></i> SUG Secretariat · SUB Complex, Gwagwalada Main Campus</span>
      <button type="button" style="color:var(--amber);font-weight:800;font-size:10px;text-decoration:underline;cursor:pointer" data-act="open-sug-page">Open SUG Hub →</button>
    </div>
    <div class="pulse-inhero">
      <button type="button" class="pulse-arrow pulse-arrow-left" data-act="pulse-arrow" data-dir="-1" aria-label="Previous events"><i class="ph-bold ph-caret-left"></i></button>
      <div class="pulse-strip" id="pulseStrip">${strip}</div>
      <button type="button" class="pulse-arrow pulse-arrow-right" data-act="pulse-arrow" data-dir="1" aria-label="Next events"><i class="ph-bold ph-caret-right"></i></button>
      <div class="pulse-dots" id="pulseDots">${dots}</div>
    </div>
  </section>` : "";
  const nextSug = sugEvents.length ? sugEvents[0] : null;
  const officialTop = nextSug && state.eventCategoryFilter !== "SUG Official" ? `<section class="store-profile-card reveal" style="border-radius:16px;border:1.5px solid var(--amber);overflow:hidden;margin:2px 0 10px;box-shadow:0 10px 34px rgba(245,158,11,.22)">
    <div class="store-cover-banner" style="height:118px;position:relative;background:linear-gradient(140deg,#06190F 0%,#10301F 46%,#06190F 100%)">
      <span aria-hidden="true" style="position:absolute;right:8px;bottom:-22px;font-weight:900;font-size:118px;letter-spacing:-5px;color:rgba(245,158,11,.17);line-height:1;user-select:none">SUG</span>
      <div class="store-cover-topbar">
        <span class="gps-verified-pill" style="background:rgba(6,25,15,.92);border:1px solid rgba(52,211,153,.5)"><i class="ph-duotone ph-bank" style="color:var(--em)"></i> STUDENT UNION GOVERNMENT</span>
        <button class="store-float-btn amber" style="height:30px;padding:0 12px;font-size:10.5px" data-act="open-sug-page"><i class="ph-bold ph-arrow-right"></i><span>View Details</span></button>
      </div></div>
    <div class="store-hero-center" style="padding:0 14px 14px;position:relative">
      <div class="store-big-avatar" style="width:98px;height:98px;margin-top:-49px;border-radius:50%;background:radial-gradient(circle at 50% 30%,#FDE68A,#F59E0B 58%,#92400E);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:22px;letter-spacing:3px;padding-left:3px;color:#241300;border:3px solid #FFFDF5;box-shadow:0 8px 30px rgba(245,158,11,.5)">SUG</div>
      <div class="store-center-name" style="font-size:19.5px"><span>Student Union Government</span><i class="ph-fill ph-seal-check" style="color:var(--em);font-size:19px"></i></div>
      <div class="store-center-meta" style="margin-bottom:8px">The Official Voice of the UniAbuja Student Body</div>
      <button type="button" data-act="event" data-e="${nextSug.id}" style="cursor:pointer;width:100%;max-width:460px;background:linear-gradient(135deg,rgba(245,158,11,.18),rgba(52,211,153,.14));border:1.5px dashed var(--amber);border-radius:9px;padding:8px 10px;margin-bottom:9px;text-align:center;display:block">
        <span style="font-size:9.5px;font-weight:800;color:var(--amber);text-transform:uppercase;display:block"><i class="ph-fill ph-fire"></i> Next Official Event — Tap for Details</span>
        <b style="font-size:13.5px;color:var(--text-main);display:block;margin-top:2px">${esc(nextSug.title)}</b>
        <span style="display:block;font-size:10px;color:var(--text-muted);margin-top:2px"><i class="ph-bold ph-calendar-blank"></i> ${esc(nextSug.date)}${nextSug.time ? " · " + esc(nextSug.time) : ""}${nextSug.venue ? " · " + esc(nextSug.venue) : ""}</span>
      </button>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%;max-width:460px">
        <button class="btn-amber" style="height:38px;font-size:11.5px" data-act="event" data-e="${nextSug.id}"><i class="ph-bold ph-confetti"></i><span>View Official Event</span></button>
        <button class="btn-emerald-outline" style="height:38px;font-size:11.5px" data-act="open-sug-page"><i class="ph-bold ph-seal-check"></i><span>SUG Hub →</span></button>
      </div>
    </div></section>` : "";
  const belowPartnersArea = `<div class="market-control-bar" style="margin-top:10px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div style="min-width:0">
        <strong style="font-size:15px;display:block"><i class="ph-duotone ph-confetti"></i> Student &amp; Campus Events</strong>
        <span style="font-size:11.5px;color:var(--text-muted)">Post your own student event, departmental mixer, show, or tutorial right under the SUG spotlight.</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="btn-emerald-outline" style="height:36px;padding:0 12px;font-size:11px" data-act="open-sug-page"><i class="ph-bold ph-megaphone-simple"></i><span>SUG Hub →</span></button>
      </div>
    </div>
    <div class="pg-chips">
      <button class="pg-chip" data-act="pulse-notices-open"><i class="ph-bold ph-megaphone-simple"></i><span>SUG Circulars</span><b>${notices.length}</b></button>
      <button class="pg-chip" data-act="pulse-polls-open"><i class="ph-bold ph-chart-bar"></i><span>Polls</span><b>${pollsOpen.length}</b></button>
      <button class="pg-chip" data-act="pulse-volunteers"><i class="ph-bold ph-hand-palm"></i><span>Volunteer</span><b>${volunteerAsking}</b></button>
      <button class="pg-chip" data-act="pulse-rights"><i class="ph-bold ph-scales"></i><span>Campus Rights</span></button>
    </div>
    <div class="smart-row">${cats.map(c => `<button class="filter-pill ${state.eventCategoryFilter === c ? "active" : ""}" data-act="ev-cat" data-cat="${esc(c)}">${c === "All" ? "All Events (" + studentAndCampusEvents.length + ")" : (c === "SUG Official" ? "SUG Featured (" + sugEvents.length + ")" : (c === "My Events" ? "My Events (" + mineCount + ")" : c))}</button>`).join("")}</div>
  </div>
  <div style="margin:8px 2px 6px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
    <strong style="font-size:13.5px"><i class="ph-bold ph-calendar"></i> ${state.eventCategoryFilter === "All" ? "Students &amp; Campus Events (" + studentAndCampusEvents.length + ")" : esc(state.eventCategoryFilter === "SUG Official" ? "SUG Featured Events" : state.eventCategoryFilter) + " (" + filtered.length + ")"}</strong>
  </div>
  <div class="temu-grid" id="pulseGrid">${cards || `<div style="grid-column:1/-1;text-align:center;padding:24px 12px;background:rgba(6,25,15,.6);border:1px dashed rgba(245,158,11,.4);border-radius:12px"><div style="font-weight:800;font-size:13.5px;color:#E8F0E8;margin-bottom:8px">No events in this category yet</div><button type="button" class="btn-amber" data-act="create-event"><i class="ph-bold ph-plus-circle"></i><span>+ Create the First Event</span></button></div>`}</div>
  <div style="display:flex;justify-content:center;margin:13px 2px 2px">
    <button type="button" class="btn-amber wide-btn" style="max-width:480px;height:46px;font-size:13px;border-radius:12px" data-act="create-event"><i class="ph-bold ph-plus-circle"></i><span>+ Create Event</span></button>
  </div>`;
  return `<div class="pulse-shell">${hero}${officialTop}${renderSugTicker()}${belowPartnersArea}</div>`;
}

export function renderSugPage() {
  const visibleEvents = state.events.filter(isEventVisible);
  const isSugEvent = isSugOfficialEvent;
  const sugEvents = visibleEvents.filter(isSugEvent);
  const otherEvents = visibleEvents.filter(ev => !isSugEvent(ev));
  const canPost = canPostPulse();
  const notices = (state.pulseNotices || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const polls = (state.pulsePolls || []).slice();
  const voted = votedPollIds();
  const openPolls = polls.filter(p => p && p.active !== false).length;
  const volAsking = visibleEvents.filter(e => (e.volunteersNeeded || []).length).length;
  const noticeCards = notices.map(n => `<div class="sug-notice">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:4px">
        <strong style="font-size:12px;color:var(--amber)">${esc(n.title)}</strong>
        ${canPost ? `<button type="button" class="close-btn" style="flex-shrink:0" data-act="pulse-notice-del" data-n="${n.id}" title="Delete circular">✕</button>` : ""}
      </div>
      <p>${esc(n.body)}</p>
      <div style="font-size:9.5px;color:var(--text-muted);margin-top:6px">${esc(n.by || "SUG Executive Council")} · ${new Date(n.at || Date.now()).toLocaleDateString()}</div>
    </div>`).join("");
  const pollCards = polls.map(p => {
    if (!p) return "";
    const votes = p.votes || (p.options || []).map(() => 0);
    const total = votes.reduce((a, b) => a + b, 0);
    const myVote = voted.indexOf(p.id) >= 0;
    const closed = p.active === false;
    const maxV = votes.length ? Math.max.apply(null, votes) : 0;
    return `<div style="background:var(--bg-surface);border:var(--card-border);border-radius:12px;padding:12px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:8px">
        <strong style="font-size:12.5px;line-height:1.35">${esc(p.q)}</strong>
        <div style="display:flex;gap:4px;flex-shrink:0">${closed ? '<span class="role-badge" style="background:var(--bg-elevated);color:var(--text-muted)">CLOSED</span>' : (canPost ? `<button type="button" class="btn-danger-outline" style="height:26px;padding:0 10px;font-size:10px" data-act="pulse-poll-close" data-poll="${p.id}">Close</button>` : "")}</div>
      </div>
      ${(p.options || []).map((o, i) => {
        const v = votes[i] || 0, pct = total ? Math.round(v * 100 / total) : 0;
        const lead = v === maxV && v > 0;
        return `<button type="button" class="pulse-poll-option" ${closed || myVote ? "disabled" : ""} data-act="pulse-poll-vote" data-poll="${p.id}" data-idx="${i}"><span style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span>${esc(o)}</span><span style="font-weight:800;color:${lead ? "var(--amber)" : "var(--text-muted)"}">${pct}% · ${v}</span></span><span class="pulse-poll-bar"><span style="width:${pct}%;background:${lead ? "var(--amber)" : "var(--em)"}"></span></span></button>`;
      }).join("")}
      <div style="font-size:9.5px;color:var(--text-muted);margin-top:6px;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap"><span>${total} votes · closes ${esc(p.closesAt || "soon")}</span>${myVote ? '<span style="color:var(--em);font-weight:800">✓ You voted</span>' : (closed ? "Voting closed" : "Tap an option to vote")}</div>
    </div>`;
  }).join("");
  return `<div class="store-profile-card reveal" style="border-radius:16px;border:1.5px solid var(--amber);overflow:hidden;margin-bottom:10px;box-shadow:0 10px 34px rgba(245,158,11,.25)">
    <div class="store-cover-banner" style="height:118px;position:relative;background:linear-gradient(140deg,#06190F 0%,#10301F 46%,#06190F 100%)">
      <span aria-hidden="true" style="position:absolute;right:8px;bottom:-22px;font-weight:900;font-size:120px;letter-spacing:-5px;color:rgba(245,158,11,.17);line-height:1;user-select:none">SUG</span>
      <div class="store-cover-topbar">
        <span class="gps-verified-pill" style="background:rgba(6,25,15,.92);border:1px solid rgba(52,211,153,.5)"><i class="ph-duotone ph-bank" style="color:var(--em)"></i> STUDENT UNION GOVERNMENT · UNIVERSITY OF ABUJA</span>
        <button class="store-float-btn" style="height:29px;padding:0 10px;font-size:10.5px" data-act="tab" data-tab="events"><i class="ph-bold ph-arrow-left"></i><span>Back to Pulse</span></button>
      </div></div>
    <div class="store-hero-center" style="padding:0 12px 12px;position:relative">
      <div class="store-big-avatar" style="width:98px;height:98px;margin-top:-49px;border-radius:50%;background:radial-gradient(circle at 50% 30%,#FDE68A,#F59E0B 58%,#92400E);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:21px;letter-spacing:2.5px;padding-left:2.5px;color:#241300;border:3px solid #FFFDF5;box-shadow:0 8px 30px rgba(245,158,11,.5)">SUG</div>
      <div class="store-center-name" style="font-size:19px"><span>Student Union Government</span><i class="ph-fill ph-seal-check" style="color:var(--em);font-size:18px"></i></div>
      <div class="store-center-meta" style="margin-bottom:6px">The Official Voice of the UniAbuja Student Body</div>


      ${canPost ? `<div style="width:100%;max-width:460px;background:linear-gradient(135deg,rgba(245,158,11,.18),rgba(52,211,153,.14));border:1.5px dashed var(--amber);border-radius:9px;padding:8px 10px;margin-bottom:9px;text-align:center">
        <div style="font-size:10px;font-weight:800;color:var(--amber);text-transform:uppercase"><i class="ph-fill ph-fire"></i> Post Your Own Event — Free Forever</div>
        <div style="font-size:12px;font-weight:700;margin-top:1px">Any signed-in student can publish · SUG pins official events to the top of Pulse</div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%;max-width:460px">
        <button class="btn-amber" style="height:36px;font-size:11.5px" data-act="create-event"><i class="ph-bold ph-plus-circle"></i><span>+ Create Event</span></button>
        <button class="btn-emerald-outline" style="height:36px;font-size:11.5px" data-act="pulse-poll-new"><i class="ph-bold ph-megaphone-simple"></i><span>+ Poll</span></button></div>` : `<a class="btn-emerald-outline wide-btn" style="height:40px;text-decoration:none;font-size:12px" href="#sugNotices"><i class="ph-bold ph-megaphone-simple"></i><span>Read Official Circulars</span></a>`}
    </div></div>
    ${renderSugTicker()}
    <div style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;padding:0 2px">
      <strong style="font-size:13px"><i class="ph-duotone ph-package"></i> SUG Hub Sections</strong><span style="font-size:10.5px;color:var(--em);font-weight:700">4 dedicated spaces</span></div>
    <div class="study-square-grid">
      <a class="study-square-box reveal" href="#sugSpotlight" style="text-decoration:none;color:inherit">
        <span class="study-square-badge">${sugEvents.length} Pinned</span>
        <div class="study-square-icon" style="background:rgba(245,158,11,.16);border:1.5px solid var(--amber);color:var(--amber)"><i class="ph-duotone ph-confetti"></i></div>
        <div class="study-square-title">Official Spotlight</div><div class="study-square-sub">Pinned SUG &amp; official events</div></a>
      <a class="study-square-box reveal" href="#sugNotices" style="text-decoration:none;color:inherit">
        <span class="study-square-badge">${notices.length} Circulars</span>
        <div class="study-square-icon" style="background:rgba(236,72,153,.16);border:1.5px solid #F472B6;color:#F472B6"><i class="ph-duotone ph-megaphone-simple"></i></div>
        <div class="study-square-title">SUG Circulars</div><div class="study-square-sub">Verified announcements &amp; updates</div></a>
      <a class="study-square-box reveal" href="#sugPolls" style="text-decoration:none;color:inherit">
        <span class="study-square-badge">${openPolls} Open</span>
        <div class="study-square-icon" style="background:rgba(56,189,248,.16);border:1.5px solid #38BDF8;color:#38BDF8"><i class="ph-duotone ph-chart-bar"></i></div>
        <div class="study-square-title">Campus Polls</div><div class="study-square-sub">One vote per student · transparent</div></a>
      <a class="study-square-box reveal" href="#sugCommunity" style="text-decoration:none;color:inherit">
        <span class="study-square-badge">${otherEvents.length} Events</span>
        <div class="study-square-icon" style="background:rgba(52,211,153,.16);border:1.5px solid var(--em);color:var(--em)"><i class="ph-duotone ph-users"></i></div>
        <div class="study-square-title">Student Events</div><div class="study-square-sub">Community picks &amp; mixers</div></a>
    </div>

    <div class="sug-sec" id="sugSpotlight" style="scroll-margin-top:76px">
      <h3><i class="ph-fill ph-seal-check" style="color:var(--amber)"></i> SUG Official Spotlight</h3>
      <span class="sug-sec-note">PINNED FIRST · SUG</span>
    </div>
    ${sugEvents.length ? `<div class="temu-grid">${sugEvents.map(renderEventCard).join("")}</div>` : `<div class="sug-empty">No SUG-pinned official events right now.<br>Tap <b>+ Create Event</b> to publish.</div>`}

    <div class="sug-sec" id="sugNotices" style="scroll-margin-top:76px">
      <h3><i class="ph-fill ph-megaphone-simple" style="color:var(--amber)"></i> SUG Circulars &amp; Notices</h3>
      ${canPost ? `<button class="btn-emerald-outline" style="height:30px;padding:0 10px;font-size:11px" data-act="pulse-notice-new"><i class="ph-bold ph-plus-circle"></i><span>+ Publish Circular</span></button>` : ""}
    </div>
    ${noticeCards || '<div class="sug-empty">No circulars published yet.</div>'}

    <div class="sug-sec" id="sugPolls" style="scroll-margin-top:76px">
      <h3><i class="ph-fill ph-chart-bar" style="color:var(--em)"></i> Campus Polls · Community Decisions</h3>
      ${canPost ? `<button class="btn-emerald-outline" style="height:30px;padding:0 10px;font-size:11px" data-act="pulse-poll-new"><i class="ph-bold ph-plus-circle"></i><span>+ Create Poll</span></button>` : ""}
    </div>
    ${pollCards || '<div class="sug-empty">No polls open right now.</div>'}

    <div class="sug-sec" id="sugCommunity" style="margin-top:6px;border-top:1.5px dashed var(--line-border);padding-top:14px;scroll-margin-top:76px">
      <h3 style="color:var(--text-sub)"><i class="ph-bold ph-users"></i> Students' &amp; Vendors' Events</h3>
      ${canPost ? `<button type="button" class="btn-emerald-outline" style="height:30px;padding:0 11px;font-size:11px" data-act="create-event"><i class="ph-bold ph-plus-circle"></i><span>+ Create Event</span></button>` : ""}
    </div>
    ${otherEvents.length ? `<div class="temu-grid">${otherEvents.map(renderEventCard).join("")}</div>` : '<div class="sug-empty">No student or vendor events right now.</div>'}
  </div>`;
}

export function openEventDetail(eid) {
  Sound.tone(550, .05);
  const ev = state.events.find(x => x.id === eid); if (!ev) return;
  ev.views = (Number(ev.views) || 850) + 1; persist();
  Analytics.trackAction("event_view");
  if (state.activeTab === "events") renderStage();
  const manage = canManageEvent(ev), vols = ev.volunteersNeeded || [];
  openModal(`<div class="product-detail-stage">
    <div class="prod-media-box" style="aspect-ratio:auto;max-height:520px;display:flex;align-items:center;justify-content:center;background:#07140C">
      <div class="store-cover-topbar">
        <button class="store-float-btn" data-act="close-modal"><i class="ph-bold ph-arrow-left"></i><span>Back</span></button>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${manage ? `<button class="store-float-btn amber" data-act="edit-event" data-e="${ev.id}"><i class="ph-bold ph-pencil-simple"></i><span>Edit</span></button>
          <button class="store-float-btn" style="background:rgba(220,38,38,.9);border-color:#FCA5A5" data-act="confirm-delete-event" data-e="${ev.id}"><i class="ph-bold ph-trash"></i><span>Take Down</span></button>` : ""}
          <button class="store-float-btn" data-act="drawer-open"><i class="ph-bold ph-list"></i><span>Menu</span></button></div></div>
      <img src="${esc(ev.photoUrl)}" alt="${esc(ev.title)}" style="width:100%;height:auto;max-height:520px;object-fit:contain;display:block" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=600&q=80'">
      ${manage || ev.showViews !== false ? `<span class="event-views-pill" style="font-size:11px;padding:4px 10px"><i class="ph-fill ph-eye"></i> ${Number(ev.views).toLocaleString()} views</span>` : ""}</div>
    <div style="padding:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <span class="gps-verified-pill"><i class="ph-fill ph-tag"></i> ${esc(ev.category || ev.tag)}</span>
          ${manage || ev.showViews !== false ? `<span class="gps-verified-pill" style="background:rgba(245,158,11,.16);color:var(--amber);border-color:var(--amber)">${Number(ev.views).toLocaleString()} Views</span>` : ""}
          ${manage ? '<span class="role-badge admin"><i class=&quot;ph-fill ph-crown&quot;></i> Official Publisher</span>' : ""}</div>
        <span style="font-size:15px;font-weight:800;color:var(--amber)">${esc(ev.price)}</span></div>
      <h2 style="font-size:19px;font-weight:800;line-height:1.22;margin-bottom:8px">${esc(ev.title)}</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:6px;margin-bottom:12px">
        <div style="background:var(--bg-elevated);border:1px solid var(--line-border);padding:8px 10px;border-radius:8px"><div style="color:var(--text-muted);font-weight:700;font-size:10px">EVENT DATE</div><div style="font-weight:800;margin-top:2px"> ${esc(ev.date)}</div></div>
        <div style="background:var(--bg-elevated);border:1px solid var(--line-border);padding:8px 10px;border-radius:8px"><div style="color:var(--text-muted);font-weight:700;font-size:10px">EVENT TIME</div><div style="font-weight:800;color:var(--amber);margin-top:2px">⏰ ${esc(ev.time || "TBA")}</div></div>
        <div style="background:var(--bg-elevated);border:1px solid var(--line-border);padding:8px 10px;border-radius:8px"><div style="color:var(--text-muted);font-weight:700;font-size:10px">VENUE</div><div style="font-weight:800;color:var(--em);margin-top:2px"> ${esc(ev.venue)}</div></div>
        ${ev.expiresAt ? `<div style="background:var(--bg-elevated);border:1px solid var(--line-border);padding:8px 10px;border-radius:8px"><div style="color:var(--text-muted);font-weight:700;font-size:10px">AUTO-${ev.expiryMode === "delete" ? "DELETE" : "DISAPPEAR"}</div><div style="font-weight:800;margin-top:2px">⏳ ${new Date(ev.expiresAt).toLocaleString()}</div></div>` : ""}</div>
      <div style="background:var(--bg-solid);border:var(--card-border);padding:11px;border-radius:9px;margin-bottom:12px">
        <div style="font-size:11px;font-weight:800;color:var(--em);text-transform:uppercase;margin-bottom:4px">About This Event</div>
        <p style="font-size:12.5px;color:var(--text-sub);line-height:1.55">${esc(ev.desc || "Official University of Abuja campus event hosted on De-Ade Pulse.")}</p>
        ${vols.length ? `<div class="volunteer-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:7px">
            <strong style="font-size:12.5px;color:var(--em);display:flex;align-items:center;gap:5px"><i class="ph-fill ph-hands-clapping" style="color:var(--amber)"></i><span>Volunteers Needed</span></strong>
            <span style="font-size:10.5px;color:var(--text-muted)">Tap a unit to WhatsApp the organizer</span></div>
          <div style="margin-bottom:9px">${vols.map((r, i) => `<button type="button" class="volunteer-role-pill" data-act="volunteer" data-e="${ev.id}" data-role="${i}"><i class="ph-bold ph-hand-palm"></i><span>${esc(r)}</span></button>`).join("")}</div>
          <button type="button" class="btn-amber wide-btn" data-act="volunteer" data-e="${ev.id}" data-role="-1"><i class="ph-bold ph-whatsapp-logo"></i><span>Contact Event Organizer on WhatsApp to Volunteer</span></button></div>` : ""}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button class="btn-amber" style="flex:1;height:40px" data-act="remind" data-e="${ev.id}"><i class="ph-bold ph-bell-ringing"></i><span>Set Event Reminder</span></button>
        <button class="btn-emerald-outline" style="height:40px" data-act="map-event" data-e="${ev.id}"><i class="ph-bold ph-map-trifold"></i><span>Venue on Map</span></button></div>
    </div></div>`, true);
}

export function volunteer(eid, roleIdx) {
  if (!requireAuth(() => volunteer(eid, roleIdx), "volunteer for a campus event")) return;
  const ev = state.events.find(x => x.id === eid); if (!ev) return;
  const role = Number(roleIdx) >= 0 ? (ev.volunteersNeeded || [])[Number(roleIdx)] : "";
  const me = state.currentUser ? `My name is ${state.currentUser.name} (${state.currentUser.dept}, ${state.currentUser.level}). ` : "";
  openUrl(waLink(ev.organizerPhone || DEFAULT_ORDER_WA, `Hi! I saw your event "${ev.title}" (${ev.date}) on De-Ade Pulse and I would love to volunteer ${role ? 'for the "' + role + '" unit' : "as an event volunteer"}. ${me}`));
}

export function setReminder(eid) {
  if (!requireAuth(() => setReminder(eid), "set an event reminder")) return;
  const ev = state.events.find(x => x.id === eid); if (!ev) return;
  Sound.chime();
  addNotification("De-Ade Pulse Reminder", `Reminder set for "${ev.title}" (${ev.date} · ${ev.time || "TBA"} at ${ev.venue}).`, "<i class=&quot;ph-duotone ph-confetti&quot;></i> Pulse Event Reminder Set!");
}

export function openEventEditor(existing) {
  if (!state.currentUser) {
    requireAuth(() => openEventEditor(existing), "create or edit a campus event");
    return;
  }
  if (existing && !canManageEvent(existing)) {
    Sound.err();
    toast("You can only edit an event that you created.");
    return;
  }
  const isEdit = !!existing;
  state.editingEventId = isEdit ? existing.id : null;
  state.tempEventPhoto = isEdit ? existing.photoUrl : null;
  state.tempEventVolunteerRoles = isEdit && Array.isArray(existing.volunteersNeeded) ? existing.volunteersNeeded.slice() : ["Protocol", "Media / Photography", "Ushering"];
  const curCat = isEdit ? (existing.category || "Educational") : "Educational";
  const curRatio = isEdit ? (existing.flyerRatio || "4/5") : "4/5";
  const curAccent = isEdit ? (existing.accent || "") : "";
  const curShowViews = isEdit ? existing.showViews !== false : true;
  const curTagText = isEdit ? (existing.tagText || "") : "";
  const curExpiryKind = isEdit ? (existing.expiryKind || (existing.expiresAt ? "custom" : "never")) : "never";
  const curExpiryMode = isEdit ? (existing.expiryMode || "hide") : "hide";
  const customDt = isEdit && existing.expiresAt ? toLocalDateTime(existing.expiresAt) : "";
  const isSugPinned = isEdit ? !!(existing.isSugOfficial || existing.id === "e2") : canPostPulse();
  const phone = isEdit ? (existing.organizerPhone || DEFAULT_ORDER_WA) : ((state.currentUser && state.currentUser.phone) || DEFAULT_ORDER_WA);
  openModal(`${modalHead(isEdit ? "Edit Campus Event" : (canPostPulse() ? "Publish SUG / Campus Event" : "Create Student / Campus Event"), "ph-confetti")}
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap">
      <img id="evPhotoPreview" src="${esc(isEdit ? existing.photoUrl : DEFAULT_FLYER)}" style="width:70px;height:88px;border-radius:10px;object-fit:cover;border:1.5px solid var(--amber);background:#07140C">
      <div style="flex:1;min-width:180px">
        <div style="display:flex;gap:6px;margin-bottom:5px;flex-wrap:wrap">
          <label class="btn-emerald-outline" style="cursor:pointer;flex:1"><i class="ph-bold ph-camera"></i><span>${isEdit ? "Change Flyer" : "Upload Flyer"}</span><input type="file" accept="image/*" style="display:none" id="evFlyerFile"></label>
          <button type="button" class="btn-amber" data-act="pick-template" data-target="event"><i class="ph-bold ph-images"></i><span>Use Template</span></button>
        </div>
        <select id="evFlyerRatio" class="form-control" style="padding:6px 8px;font-size:11.5px">
          <option value="auto" ${curRatio === "auto" ? "selected" : ""}>📐 Original Full Flyer Size (No Crop)</option>
          <option value="4/5" ${curRatio === "4/5" ? "selected" : ""}>📱 Portrait Poster Flyer (4:5)</option>
          <option value="1/1" ${curRatio === "1/1" ? "selected" : ""}>⬛ Square Flyer (1:1)</option>
          <option value="16/9" ${curRatio === "16/9" ? "selected" : ""}><i class=&quot;ph-duotone ph-image&quot;></i> Landscape Banner (16:9)</option></select></div></div>
    ${canPostPulse() ? `<label style="display:flex;align-items:center;gap:8px;padding:9px 11px;border-radius:9px;background:rgba(245,158,11,.14);border:1.5px solid var(--amber);margin-bottom:10px;cursor:pointer;font-size:12px;font-weight:800;color:var(--amber)">
      <input type="checkbox" id="evSugPin" ${isSugPinned ? "checked" : ""} style="width:17px;height:17px;accent-color:var(--amber)">
      <span><i class="ph-duotone ph-bank"></i> Pin to Top as Official SUG Event (Appears in the Top SUG Spotlight)</span>
    </label>` : ""}
    <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:8px">
      <div class="form-group"><label>Event Title</label><input id="evTitle" class="form-control" placeholder="e.g. SUG Congress & Orientation Week" value="${isEdit ? esc(existing.title) : ""}"></div>
      <div class="form-group"><label>Category</label><select id="evCategory" class="form-control">${EVENT_CATEGORIES.map(c => `<option value="${esc(c)}" ${curCat === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Event Date</label><input id="evDate" class="form-control" placeholder="e.g. Fri, Nov 27, 2026" value="${isEdit ? esc(existing.date) : ""}"></div>
      <div class="form-group"><label>Event Time</label><input id="evTime" class="form-control" placeholder="e.g. 4:00 PM WAT" value="${isEdit ? esc(existing.time || "4:00 PM WAT") : ""}"></div></div>
    <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:8px">
      <div class="form-group"><label>Venue / Location</label><input id="evVenue" class="form-control" placeholder="e.g. SLT Auditorium" value="${isEdit ? esc(existing.venue) : ""}"></div>
      <div class="form-group"><label>Ticket / Entry Fee</label><input id="evPrice" class="form-control" placeholder="e.g. FREE Entry or ₦1,000" value="${isEdit ? esc(existing.price) : ""}"></div></div>
    <div class="form-group"><label>🤝 Volunteers Needed (tap roles, add custom below)</label>
      <div style="margin-bottom:6px" id="evVolChips">${VOLUNTEER_ROLE_PRESETS.map((r, i) => `<button type="button" class="volunteer-role-pill ${state.tempEventVolunteerRoles.indexOf(r) >= 0 ? "selected" : ""}" data-act="vol-chip" data-role="${i}">${esc(r)}</button>`).join("")}</div>
      <input id="evCustomVols" class="form-control" placeholder="Other roles (comma-separated, e.g. Choir, Security, Decor)"></div>
    <div class="form-group"><label> Organizer WhatsApp Number</label><input id="evPhone" class="form-control" value="${esc(phone)}"></div>
    <div class="form-group"><label>🎨 Card Accent Colour <span style="color:var(--text-muted);font-weight:400">(recolors this event's badge &amp; border)</span></label>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:5px">${EVENT_ACCENTS.map(a => `<button type="button" class="ev-accent-swatch ${curAccent === a.value ? "sel" : ""}" data-act="ev-accent" data-accent="${a.value}" title="${esc(a.name)}" aria-label="${esc(a.name)}" style="background:${a.value || "linear-gradient(135deg,#34D399,#059669)"}"></button>`).join("")}</div>
      <input type="hidden" id="evAccent" value="${esc(curAccent)}"></div>
    <div style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end">
      <div class="form-group"><label>🏷️ Custom Ribbon Text <span style="color:var(--text-muted);font-weight:400">(blank = auto)</span></label><input id="evTagText" class="form-control" maxlength="26" placeholder="e.g. GRAND SHOWCASE" value="${esc(curTagText)}"></div>
      <label style="display:flex;align-items:center;gap:7px;height:40px;padding:0 12px;border:1px solid var(--line-border);border-radius:9px;cursor:pointer;font-size:11.5px;font-weight:700;background:var(--bg-elevated)" title="Show or hide the view counter for everyone"><input type="checkbox" id="evShowViews" ${curShowViews ? "checked" : ""} style="width:16px;height:16px;accent-color:var(--amber)"><span>👁️ Views</span></label>
    </div>
    <div class="form-group"><label>Event Description</label><textarea id="evDesc" class="form-control" rows="3" placeholder="Full details, speakers, dress code, side attractions…">${isEdit ? esc(existing.desc || "") : ""}</textarea></div>
    <div class="form-group" style="border:1.5px dashed rgba(245,158,11,.55);border-radius:12px;padding:11px;background:rgba(245,158,11,.08)">
      <label style="display:flex;align-items:center;gap:6px;color:var(--amber)"><i class="ph-duotone ph-timer"></i> Auto-Expiry Timer — the event disappears/deletes itself</label>
      <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:8px;margin-top:6px">
        <select id="evExpiryKind" class="form-control" onchange="var w=document.getElementById('evExpiryCustomWrap'); if(w) w.style.display = this.value==='custom' ? 'block' : 'none'">
          <option value="never" ${curExpiryKind === "never" ? "selected" : ""}>∞ Never — manual Take Down only</option>
          <option value="1h" ${curExpiryKind === "1h" ? "selected" : ""}>Auto-remove after 1 hour</option>
          <option value="24h" ${curExpiryKind === "24h" ? "selected" : ""}>Auto-remove after 24 hours</option>
          <option value="3d" ${curExpiryKind === "3d" ? "selected" : ""}>Auto-remove after 3 days</option>
          <option value="7d" ${curExpiryKind === "7d" ? "selected" : ""}>Auto-remove after 7 days</option>
          <option value="eventEnd" ${curExpiryKind === "eventEnd" ? "selected" : ""}>Auto-remove when the event date passes</option>
          <option value="custom" ${curExpiryKind === "custom" ? "selected" : ""}>Custom date &amp; time…</option>
        </select>
        <select id="evExpiryAction" class="form-control">
          <option value="hide" ${curExpiryMode !== "delete" ? "selected" : ""}>Just disappear (hidden, still manageable)</option>
          <option value="delete" ${curExpiryMode === "delete" ? "selected" : ""}>Delete FOREVER (removes completely)</option>
        </select>
      </div>
      <div id="evExpiryCustomWrap" style="display:${curExpiryKind === "custom" ? "block" : "none"};margin-top:8px">
        <input type="datetime-local" id="evExpiryCustom" class="form-control" value="${esc(customDt)}">
        <p style="font-size:9.5px;color:var(--text-muted);margin-top:4px">Pick exactly when this event should auto-${curExpiryMode === "delete" ? "delete" : "disappear"}.</p>
      </div>
      <p style="font-size:9.5px;color:var(--text-muted);margin-top:6px">⏰ Whatever you pick, you can still <b>Take Down</b> manually anytime. Managers see expired events with an ⏳ EXPIRED badge.</p>
    </div>
    <div style="display:flex;gap:8px">
      <button class="btn-amber" style="flex:1;height:42px" data-act="save-event"><i class="ph-bold ph-check-circle"></i><span>${isEdit ? "Save Event Changes" : "Publish Event to Pulse"}</span></button>
      ${isEdit ? `<button class="btn-danger-outline" style="height:42px" data-act="confirm-delete-event" data-e="${existing.id}"><i class="ph-bold ph-trash"></i><span>Take Down</span></button>` : ""}</div>`, false);
}

export function createEventFlow() {
  if (!state.currentUser) {
    requireAuth(createEventFlow, "create a campus event on Pulse");
    return;
  }
  openEventEditor(null);
}

export function saveEvent() {
  if (!state.currentUser) {
    requireAuth(saveEvent, "publish your campus event");
    return;
  }
  const g = id => ((($(id) || {}).value) || "").trim();
  const title = requireSafeText(g("evTitle"), "Event Title", 3, 120);
  if (!title) return;
  const dupEv = state.events.find(e => e && e.id !== state.editingEventId && (e.title || "").trim().toLowerCase() === title.toLowerCase());
  if (dupEv) {
    Sound.err();
    toast("An event with that exact title already exists on Pulse.");
    return;
  }
  const cat = cleanInput(g("evCategory") || "Educational", 40);
  const ratio = g("evFlyerRatio") || "4/5";
  const dateStr = requireSafeText(g("evDate") || "Date TBA", "Event Date", 2, 60);
  if (!dateStr) return;
  const timeStr = cleanInput(g("evTime") || "12:00 PM WAT", 40);
  const venueStr = requireSafeText(g("evVenue") || "UniAbuja Campus", "Event Venue", 2, 100);
  if (!venueStr) return;
  const priceStr = cleanInput(g("evPrice") || "FREE Entry", 40);
  const descStr = cleanMultiline(g("evDesc") || "Official campus event published on De-Ade Pulse.", 800);
  const extra = g("evCustomVols") ? g("evCustomVols").split(",").map(s => cleanInput(s, 40)).filter(s => hasRealText(s, 2)) : [];
  const vols = Array.from(new Set(state.tempEventVolunteerRoles.concat(extra)));
  const phone = waPhone(g("evPhone") || DEFAULT_ORDER_WA);
  const sugPin = canPostPulse() ? !!(($("evSugPin") && $("evSugPin").checked) || isSug()) : false;
  const expiryKind = ($("evExpiryKind") && $("evExpiryKind").value) || "never";
  const nowTs = Date.now();
  let expiresAt = 0;
  if (expiryKind === "1h") expiresAt = nowTs + 3600e3;
  else if (expiryKind === "24h") expiresAt = nowTs + 86400e3;
  else if (expiryKind === "3d") expiresAt = nowTs + 3 * 86400e3;
  else if (expiryKind === "7d") expiresAt = nowTs + 7 * 86400e3;
  else if (expiryKind === "eventEnd") { const p = Date.parse(dateStr); expiresAt = isNaN(p) ? nowTs + 7 * 86400e3 : p + 86399000; }
  else if (expiryKind === "custom") { const p = Date.parse(($("evExpiryCustom") && $("evExpiryCustom").value) || ""); expiresAt = isNaN(p) ? 0 : p; }
  const expiryMode = ($("evExpiryAction") && $("evExpiryAction").value) === "delete" ? "delete" : "hide";
  const accentRaw = ($("evAccent") && $("evAccent").value) || "";
  const accent = /^#[0-9a-fA-F]{3,8}$/.test(accentRaw) ? accentRaw : "";
  const tagText = cleanInput(g("evTagText"), 26);
  const showViews = !!($("evShowViews") && $("evShowViews").checked);
  const expiredFlag = !!(expiresAt && expiresAt <= nowTs && expiryMode === "hide");
  if (state.editingEventId) {
    const ev = state.events.find(x => x.id === state.editingEventId);
    if (ev) {
      ev.title = title; ev.category = cat; ev.tag = sugPin ? "SUG Official" : cat; ev.isSugOfficial = sugPin; ev.flyerRatio = ratio;
      ev.date = dateStr; ev.time = timeStr;
      ev.venue = venueStr; ev.price = priceStr;
      ev.volunteersNeeded = vols; ev.organizerPhone = phone; ev.desc = descStr;
      ev.expiresAt = expiresAt; ev.expiryKind = expiryKind; ev.expiryMode = expiryMode;
      ev.accent = accent; ev.tagText = tagText; ev.showViews = showViews; ev.expired = expiredFlag;
      if (state.tempEventPhoto) ev.photoUrl = state.tempEventPhoto;
      state.editingEventId = null; state.tempEventPhoto = null; persist(); closeModal(); Sound.chime();
      toast("✓ Event changes saved"); renderStage(); return;
    }
  }
  const id = "e_" + Date.now();
  state.events.unshift({
    id, title, category: cat, tag: sugPin ? "SUG Official" : cat, isSugOfficial: sugPin, flyerRatio: ratio,
    date: dateStr, time: timeStr,
    venue: venueStr, price: priceStr,
    views: 1, volunteersNeeded: vols, organizerPhone: phone,
    expiresAt, expiryKind, expiryMode, accent, tagText, showViews, expired: expiredFlag,
    desc: descStr,
    photoUrl: state.tempEventPhoto || DEFAULT_FLYER,
    creatorId: state.currentUser ? state.currentUser.id : null,
    creatorEmail: state.currentUser ? (state.currentUser.email || "") : "", createdByMe: true
  });
  state.ownedEventIds.push(id);
  state.editingEventId = null; state.tempEventPhoto = null;
  persist(); closeModal(); Sound.chime();
  toast(" " + title + " published to Pulse!");
  addNotification("De-Ade Pulse", `New campus event: ${title} · ${dateStr} at ${venueStr}.`, "<i class=&quot;ph-duotone ph-confetti&quot;></i> New Event on Pulse!");
  renderStage();
}

export function confirmDeleteEvent(eid) {
  const ev = state.events.find(x => x.id === eid); if (!ev) return;
  if (!canManageEvent(ev)) { Sound.err(); toast("Only SUG or an Admin can take this event down"); return; }
  openModal(`${modalHead("Take Down Event?", "ph-warning-octagon")}
    <div style="padding:12px;border-radius:10px;background:rgba(239,68,68,.1);border:1.5px solid var(--danger);margin-bottom:14px">
      <div style="font-weight:800;font-size:14px;margin-bottom:4px">Remove "${esc(ev.title)}" from Pulse?</div>
      <p style="font-size:12px;color:var(--text-sub);line-height:1.45">Students will no longer see this event. This cannot be undone.</p></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button class="btn-emerald-outline" style="height:40px" data-act="close-modal"><span>No, Keep Event</span></button>
      <button class="btn-danger-outline" style="height:40px;background:var(--danger);color:#fff;font-weight:800" data-act="delete-event" data-e="${ev.id}"><i class="ph-bold ph-trash"></i><span>Yes, Take Down</span></button></div>`, false);
}

export function deleteEvent(eid) {
  const i = state.events.findIndex(x => x.id === eid); if (i < 0) return;
  const removed = state.events.splice(i, 1)[0];
  if (state.deletedEventIds && state.deletedEventIds.indexOf(eid) < 0) state.deletedEventIds.push(eid);
  state.ownedEventIds = state.ownedEventIds.filter(x => x !== eid);
  state.sponsoredAds = state.sponsoredAds.filter(a => a.eventId !== eid);
  persist(); closeModal(); Sound.tone(420, .07);
  toast("Event taken down: " + removed.title); renderStage();
}
