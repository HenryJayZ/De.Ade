import { ACADEMIC_DEPARTMENTS_LIST, DEFAULT_ORDER_WA, DEFAULT_PDF_IMG, MAX_REVIEW_CHARS } from "../config.js";
import { $, Sound, addNotification, cleanInput, cleanMultiline, deviceNotify, esc, hasRealText, naira, openUrl, requireSafeText, safeUrl, toast, waLink, waPhone } from "../utils.js";
import { persist, state } from "../state.js";
import { isAdmin, isPdfVisible, isTutorOrAdmin, openAuthModal, requireAuth } from "../auth.js";
import { Analytics } from "../analytics.js";
import { closeModal, modalHead, openModal, renderStage } from "../ui.js";

export function renderStudy() {
  const tp = state.tutorProfile, subCount = (Number(tp.followersCount) || 418) + (state.followedTutor ? 1 : 0);
  const TUTOR_COVER = "linear-gradient(135deg, rgba(6,25,15,0.88), rgba(24,56,38,0.92)), url('https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=900&q=80')";

  if (state.studySubTab === "cbt") {
    return `<div class="market-control-bar" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <button class="btn-emerald-outline" style="height:33px;padding:0 11px" data-act="study-sub" data-sub="hub"><i class="ph-bold ph-arrow-left"></i><span>Back to Study Hub</span></button>
      ${isTutorOrAdmin() ? `<button class="btn-amber" style="height:33px;padding:0 12px" data-act="create-cbt"><i class="ph-bold ph-plus-circle"></i><span>+ Create Class CBT</span></button>` : `<span class="soon-tag" style="font-size:10px;padding:4px 9px"><i class=&quot;ph-bold ph-lock&quot;></i> Staff / Tutor / Admin only</span>`}</div>
    <div style="background:var(--bg-surface);border:1.5px solid var(--amber);border-radius:12px;padding:12px">
      <strong style="font-size:15px;display:block;margin-bottom:2px"><i class=&quot;ph-duotone ph-desktop&quot;></i> Practice &amp; Create Class CBT</strong>
      <p style="font-size:11.5px;color:var(--text-muted);margin-bottom:10px">Pick a course to launch the timed CBT simulator with instant grading &amp; tutor explanations.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:7px">
        ${state.cbtQuizzes.map(q => `<div class="map-zone-card reveal" style="border-color:rgba(245,158,11,.55)">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            <div style="width:42px;height:42px;border-radius:10px;background:rgba(245,158,11,.16);border:1.5px solid var(--amber);display:flex;align-items:center;justify-content:center;font-size:20px;color:var(--amber);flex-shrink:0"><i class="ph-duotone ph-desktop"></i></div>
            <div style="min-width:0"><div style="font-weight:800;font-size:13px">${esc(q.courseCode)} · ${esc(q.title)}</div>
            <div style="font-size:11px;color:var(--em);font-weight:700">${(q.questions || []).length} Questions · ⏱️ ${q.durationMins} min · ${esc(q.author)}</div></div></div>
          <button class="btn-amber" style="height:33px;padding:0 12px;font-size:11px;flex-shrink:0" data-act="start-cbt" data-q="${q.id}"><i class="ph-bold ph-play-circle"></i><span>Practice</span></button>${isAdmin() ? `<button class="btn-danger-outline" style="height:33px;padding:0 9px;font-size:11px;flex-shrink:0" data-act="admin-del-cbt-view" data-q="${q.id}" title="Admin delete quiz"><i class=&quot;ph-bold ph-trash&quot;></i></button>` : ""}</div>`).join("")}
      </div></div>`;
  }

  if (state.studySubTab === "timetable") {
    return `<div class="market-control-bar" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <button class="btn-emerald-outline" style="height:33px;padding:0 11px" data-act="study-sub" data-sub="hub"><i class="ph-bold ph-arrow-left"></i><span>Back to Study Hub</span></button>
      <button class="btn-amber" style="height:33px;padding:0 12px" data-act="add-reminder"><i class="ph-bold ph-plus"></i><span>+ Add Reminder</span></button></div>
    <div style="background:var(--bg-surface);border:1.5px solid var(--em);border-radius:12px;padding:12px">
      <strong style="font-size:15px;display:block;margin-bottom:2px">⏰ Personal Study &amp; Tutorial Timetable</strong>
      <p style="font-size:11.5px;color:var(--text-muted);margin-bottom:10px">Set your reading &amp; tutorial schedule · De-Ade fires a real phone alert on time.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:7px">
        ${state.studyReminders.map(sr => `<div class="map-zone-card reveal">
          <div style="min-width:0"><div style="font-weight:800;font-size:12.5px">⏰ ${esc(sr.course)}</div>
          <div style="font-size:11px;color:var(--amber);font-weight:700"> ${esc(sr.dayTime)} ·  ${esc(sr.location)}</div></div>
          <div style="display:flex;gap:4px;flex-shrink:0">
            <button class="btn-emerald-outline" style="height:29px;padding:0 9px;font-size:10.5px" data-act="fire-reminder" data-r="${sr.id}"><i class="ph-bold ph-bell-ringing"></i><span>Test</span></button>
            <button class="close-btn" style="width:29px;height:29px" data-act="del-reminder" data-r="${sr.id}">✕</button></div></div>`).join("") || '<p style="font-size:12px;color:var(--text-muted);padding:10px">No reminders yet · add your first one.</p>'}
      </div></div>`;
  }

  if (state.studySubTab === "donate") {
    const donor = state.currentUser ? `${state.currentUser.name} (${state.currentUser.dept} · ${state.currentUser.level})` : "Verified UniAbuja Member";
    const depts = ACADEMIC_DEPARTMENTS_LIST.filter(d => d !== "All Departments");
    return `<div class="market-control-bar" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <button class="btn-emerald-outline" style="height:33px;padding:0 11px" data-act="study-sub" data-sub="hub"><i class="ph-bold ph-arrow-left"></i><span>Back to Study Hub</span></button>
      <button class="btn-emerald-outline" style="height:33px;padding:0 11px" data-act="study-sub" data-sub="pdf"><i class="ph-bold ph-books"></i><span>View PDFs (${state.pastQuestions.length})</span></button></div>
    <div style="background:var(--bg-surface);border:1.5px solid var(--amber);border-radius:12px;padding:13px">
      <h3 style="font-size:16px;margin-bottom:4px;display:flex;align-items:center;gap:6px"><i class="ph-duotone ph-upload-simple" style="color:var(--amber)"></i><span>Donate a PDF / Past Question / Lecturer Handout</span></h3>
      <p style="font-size:11.5px;color:var(--text-muted);margin-bottom:10px">Allocate your document to the exact Department &amp; Course. Your name is honoured on the card forever.</p>
      <div style="background:rgba(245,158,11,.14);border:1.5px solid var(--amber);padding:10px;border-radius:10px;margin-bottom:10px">
        <div style="font-size:10px;font-weight:800;color:var(--amber);text-transform:uppercase"><i class=&quot;ph-fill ph-crown&quot;></i> Automatic VIP Donor Recognition</div>
        <div style="font-size:12.5px;font-weight:800;margin-top:2px">Credited to: <span style="color:var(--em)">${esc(donor)}</span></div></div>
      <div class="form-group"><label> Allocate to Department / Faculty</label><select id="pdfDeptSelect" class="form-control">${depts.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("")}</select></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group"><label>Course Code</label><input id="pdfCode" class="form-control" placeholder="e.g. PHY 202 / CSC 201"></div>
        <div class="form-group"><label>Session / Year</label><input id="pdfYear" class="form-control" value="2025 / 2026"></div></div>
      <div class="form-group"><label>Document Title</label><input id="pdfTitle" class="form-control" placeholder="e.g. Solved Quantum Mechanics Past Questions & Notes"></div>
      <div class="form-group"><label><i class=&quot;ph-duotone ph-file-text&quot;></i> Attach PDF or photo (Max 15MB)</label><input type="file" accept=".pdf,image/*" class="form-control" id="pdfFile"><div id="pdfFileSlot" style="font-size:11px;color:var(--em);font-weight:700;margin-top:3px"></div></div>
      <div class="form-group"><label>Key summary / question snippet (for zero-data offline reading)</label><textarea id="pdfSnippet" class="form-control" rows="3" placeholder="Paste key questions, formulas or summary notes…"></textarea></div>
      <button class="btn-amber wide-btn" data-act="submit-pdf"><i class="ph-bold ph-hand-heart"></i><span>Publish to Department Vault (Credit My Name)</span></button></div>`;
  }

  if (state.studySubTab === "pdf") {
    const list = state.pastQuestions.filter(pq => isPdfVisible(pq) && (state.pdfDeptFilter === "All Departments" || (pq.department || "") === state.pdfDeptFilter));
    return `<div class="market-control-bar">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <button class="btn-emerald-outline" style="height:33px;padding:0 11px" data-act="study-sub" data-sub="hub"><i class="ph-bold ph-arrow-left"></i><span>Back to Study Hub</span></button>
        <button class="btn-amber" style="height:33px;padding:0 12px" data-act="study-sub" data-sub="donate"><i class="ph-bold ph-upload-simple"></i><span>+ Donate PDF</span></button></div>
      <strong style="font-size:14px;display:block;margin-bottom:5px">📚 Department Past Question Bank (${list.length})</strong>
      <div class="smart-row">${ACADEMIC_DEPARTMENTS_LIST.map(d => `<button class="filter-pill ${state.pdfDeptFilter === d ? "active" : ""}" data-act="pdf-dept" data-dept="${esc(d)}">${esc(d)}</button>`).join("")}</div></div>
    <div class="temu-grid">${list.length ? list.map(pq => {
      const off = !!state.offlineVault[pq.code];
      return `<article class="temu-card reveal">
        <div class="square-pic-wrap" data-act="open-pq" data-code="${esc(pq.code)}">
          <img src="${esc(pq.photoUrl)}" class="square-pic-img" loading="lazy" alt="${esc(pq.code)}">
          <span class="discount-ribbon" style="background:rgba(6,25,15,.9);border:1px solid var(--em);color:var(--em)"> ${esc(pq.department || "Academic")}</span>
          <span class="square-bottom-price">${esc(pq.code)}</span></div>
        <div class="temu-body" data-act="open-pq" data-code="${esc(pq.code)}">
          <div class="temu-prod-title" title="${esc(pq.title)}">${esc(pq.title)}</div>
          <div class="temu-vendor-row"><span>${esc(pq.pages)} · ${off ? "✓ Offline Ready" : "Zero-Data Vault"}</span></div>
          <div class="donor-vip-badge"><i class="ph-fill ph-crown"></i><span style="overflow:hidden;text-overflow:ellipsis">Donated by: ${esc(pq.donor || "Campus Donor")}</span></div>
          <div class="temu-actions">
            <button class="btn-card-store" data-act="toggle-offline" data-code="${esc(pq.code)}">${off ? "Saved ✓" : "Save Offline"}</button>
            <button class="btn-card-order" data-act="open-pq" data-code="${esc(pq.code)}">Read PDF</button></div>
          ${isPdfOwner(pq) || isAdmin() ? `<div style="display:flex;gap:4px;flex-wrap:wrap;padding:0 6px 8px">
            ${isPdfOwner(pq) ? `<button class="btn-emerald-outline" style="height:26px;padding:0 8px;font-size:9.5px" data-act="owner-edit-pdf" data-pq="${pq.id}"><i class=&quot;ph-bold ph-pencil-simple&quot;></i> Edit</button><button class="btn-danger-outline" style="height:26px;padding:0 8px;font-size:9.5px" data-act="owner-del-pdf" data-pq="${pq.id}"><i class=&quot;ph-bold ph-trash&quot;></i> Delete</button>` : ""}
            ${isAdmin() ? `<button class="btn-amber" style="height:26px;padding:0 8px;font-size:9.5px" data-act="admin-edit-pdf" data-pq="${pq.id}"><i class=&quot;ph-bold ph-pencil-simple&quot;></i> Admin</button><button class="btn-emerald-outline" style="height:26px;padding:0 8px;font-size:9.5px" data-act="admin-hide-pdf-view" data-pq="${pq.id}">${pq.hiddenByAdmin ? "Unhide" : "Hide"}</button><button class="btn-danger-outline" style="height:26px;padding:0 8px;font-size:9.5px" data-act="admin-del-pdf-view" data-pq="${pq.id}"><i class=&quot;ph-bold ph-trash&quot;></i></button>` : ""}
          </div>` : ""}</div></article>`;
    }).join("") : `<div style="grid-column:1/-1;text-align:center;padding:24px 12px;background:var(--bg-surface);border:var(--card-border);border-radius:12px">
        <div style="font-weight:800;font-size:13.5px;margin-bottom:4px">No PDFs donated for "${esc(state.pdfDeptFilter)}" yet</div>
        <p style="font-size:11.5px;color:var(--text-muted);margin-bottom:10px">Be the first to donate · your name gets credited.</p>
        <button class="btn-amber" data-act="study-sub" data-sub="donate">+ Donate PDF</button></div>`}</div>`;
  }

  return `<div class="store-profile-card reveal" style="border-radius:14px;border:1.5px solid var(--amber);overflow:hidden;margin-bottom:10px;box-shadow:var(--shadow-soft)">
    <div class="store-cover-banner" style="height:106px;background-image:${TUTOR_COVER}">
      <div class="store-cover-topbar">
        <span class="gps-verified-pill" style="background:rgba(6,25,15,.9)"><i class=&quot;ph-duotone ph-graduation-cap&quot;></i> OFFICIAL ACADEMIC AMBASSADOR</span>
        <button class="store-float-btn amber" style="height:29px;padding:0 10px;font-size:10.5px" data-act="tutor-profile"><i class="ph-bold ph-info"></i><span>View Details</span></button></div></div>
    <div class="store-hero-center" style="padding:0 12px 12px">
      <div class="store-big-avatar" data-act="tutor-profile" style="width:88px;height:88px;margin-top:-44px;cursor:pointer;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#06190F,#183826);font-size:40px;color:var(--amber)"><i class="ph-duotone ph-graduation-cap"></i></div>
      <div class="store-center-name" data-act="tutor-profile" style="cursor:pointer;font-size:17.5px"><span>${esc(tp.title)}</span><i class="ph-fill ph-seal-check" style="color:var(--em);font-size:17px"></i></div>
      <div class="store-center-meta" style="margin-bottom:4px">Best Campus Tutor · ★ 5.0 (${(tp.testimonials || []).length} verified 5.0 GPA results) · ${subCount} subscribers</div>
      <div style="width:100%;max-width:460px;background:linear-gradient(135deg,rgba(245,158,11,.18),rgba(52,211,153,.14));border:1.5px dashed var(--amber);border-radius:9px;padding:8px 10px;margin-bottom:9px">
        <div style="font-size:10px;font-weight:800;color:var(--amber);text-transform:uppercase"><i class=&quot;ph-fill ph-fire&quot;></i> Book on De-Ade &amp; get the 50% discounted tutorial rate</div>
        <div style="font-size:12.5px;font-weight:800;margin-top:1px">Normally <span style="text-decoration:line-through;color:var(--danger)">${naira(tp.normalRate)}</span>/semester · pay <span style="color:var(--em);font-size:14px">${naira(tp.appDiscountRate)}</span> through the app</div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%;max-width:460px">
        <button class="btn-amber" style="height:36px;font-size:11.5px" data-act="book-tutor" data-pkg="-1"><i class="ph-bold ph-whatsapp-logo"></i><span>Book Now (₦10k Deal)</span></button>
        <button class="btn-emerald-outline" style="height:36px;font-size:11.5px" data-act="tutor-profile"><i class="ph-bold ph-sparkle"></i><span>Details &amp; Results</span></button></div>
    </div></div>
  <div style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;padding:0 2px">
    <strong style="font-size:13px"><i class=&quot;ph-duotone ph-package&quot;></i> Study Hub Sections</strong><span style="font-size:10.5px;color:var(--em);font-weight:700">4 dedicated spaces</span></div>
  <div class="study-square-grid">
    <div class="study-square-box reveal" data-act="study-sub" data-sub="cbt">
      <span class="study-square-badge">${state.cbtQuizzes.length} Tests</span>
      <div class="study-square-icon" style="background:rgba(245,158,11,.16);border:1.5px solid var(--amber);color:var(--amber)"><i class="ph-duotone ph-desktop"></i></div>
      <div class="study-square-title">Practice &amp; Create CBT</div><div class="study-square-sub">Timed exam arena with instant grading</div></div>
    <div class="study-square-box reveal" data-act="study-sub" data-sub="timetable">
      <span class="study-square-badge">${state.studyReminders.length} Alerts</span>
      <div class="study-square-icon" style="background:rgba(52,211,153,.16);border:1.5px solid var(--em);color:var(--em)"><i class="ph-duotone ph-alarm"></i></div>
      <div class="study-square-title">Study &amp; Tutorial Timetable</div><div class="study-square-sub">Personal reminders that fire real alerts</div></div>
    <div class="study-square-box reveal" data-act="study-sub" data-sub="donate">
      <span class="study-square-badge">By Dept</span>
      <div class="study-square-icon" style="background:rgba(236,72,153,.16);border:1.5px solid #F472B6;color:#F472B6"><i class="ph-duotone ph-upload-simple"></i></div>
      <div class="study-square-title">Donate PDF / Past Question</div><div class="study-square-sub">Allocate by dept, earn VIP name credit</div></div>
    <div class="study-square-box reveal" data-act="study-sub" data-sub="pdf">
      <span class="study-square-badge">${state.pastQuestions.length} PDFs</span>
      <div class="study-square-icon" style="background:rgba(56,189,248,.16);border:1.5px solid #38BDF8;color:#38BDF8"><i class="ph-duotone ph-books"></i></div>
      <div class="study-square-title">Access Provided PDFs</div><div class="study-square-sub">Browse the bank by department</div></div>
  </div>`;
}

export function openTutorProfile() {
  Sound.tone(560, .05);
  const tp = state.tutorProfile, subCount = (Number(tp.followersCount) || 418) + (state.followedTutor ? 1 : 0), canEdit = isTutorOrAdmin();
  const TUTOR_COVER = "linear-gradient(135deg, rgba(6,25,15,0.88), rgba(24,56,38,0.92)), url('https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=900&q=80')";
  openModal(`<div class="store-profile-card">
    <div class="store-cover-banner" style="background-image:${TUTOR_COVER}">
      <div class="store-cover-topbar">
        <button class="store-float-btn" data-act="close-modal"><i class="ph-bold ph-arrow-left"></i><span>Back</span></button>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${canEdit ? `<button class="store-float-btn" data-act="tutor-alert"><i class="ph-bold ph-broadcast"></i><span>Send Venue Alert</span></button>
          <button class="store-float-btn amber" data-act="tutor-edit"><i class="ph-bold ph-gear-six"></i><span>Manage Profile</span></button>`
          : `<button class="store-float-btn" data-act="auth" data-tab="signin"><i class="ph-bold ph-key"></i><span>Staff / Tutor Sign In</span></button>`}</div></div></div>
    <div class="store-hero-center">
      <div class="store-big-avatar" style="display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#06190F,#183826);font-size:44px;color:var(--amber)"><i class="ph-duotone ph-graduation-cap"></i></div>
      <span class="gps-verified-pill" style="margin-bottom:4px">${esc(tp.badge)}</span>
      <div class="store-center-name"><span>${esc(tp.title)}</span><i class="ph-fill ph-seal-check" style="color:var(--em);font-size:18px"></i></div>
      <div class="store-center-meta">${esc(tp.alias)} · ★ 5.0 · ${subCount} Alert Subscribers</div>
      <div class="store-address-pills"><span class="address-badge"><i class="ph-fill ph-map-pin" style="color:var(--amber)"></i> ${esc(tp.currentVenueStatus || "SLT Hall 2 · 4:00 PM")}</span></div>
      <div style="width:100%;max-width:480px;background:linear-gradient(135deg,rgba(245,158,11,.18),rgba(52,211,153,.15));border:1.5px solid var(--amber);border-radius:10px;padding:9px 11px;margin-bottom:10px;text-align:center">
        <div style="font-size:10px;font-weight:800;color:var(--amber);text-transform:uppercase"><i class=&quot;ph-fill ph-fire&quot;></i> Exclusive De-Ade Student Discount</div>
        <div style="font-size:13.5px;font-weight:800;margin-top:2px">Normally <span style="text-decoration:line-through;color:var(--danger)">${naira(tp.normalRate)}</span>/semester · Book in-app for <span style="color:var(--em);font-size:15px">${naira(tp.appDiscountRate)}</span></div></div>
      <p class="store-center-desc">${esc(tp.desc)}</p>
      <button class="follow-alert-btn ${state.followedTutor ? "following" : ""}" data-act="follow-tutor">
        <i class="ph-bold ${state.followedTutor ? "ph-bell-ringing" : "ph-bell"}"></i>
        <span>${state.followedTutor ? "Subscribed to Tutorial Venue & Time Alerts (" + subCount + ")" : "Follow & Subscribe for Live Tutorial Alerts (" + subCount + ")"}</span></button>
      <div class="follow-alert-sub">Get instant alerts on when tutorials hold and exactly which hall.</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%;margin-top:4px">
        <button class="btn-amber" style="height:37px;font-size:11.5px" data-act="book-tutor" data-pkg="-1"><i class="ph-bold ph-whatsapp-logo"></i><span>Book ${naira(tp.appDiscountRate)} (50% off)</span></button>
        <button class="btn-emerald-outline" style="height:37px;font-size:11.5px" data-act="post-result"><i class="ph-bold ph-medal"></i><span>+ Post My Result</span></button></div>
    </div></div>
    <div style="padding:0 10px 16px">
      <h4 style="font-size:13px;font-weight:800;margin-bottom:6px;color:var(--amber)"><i class="ph-fill ph-youtube-logo"></i> YouTube Class Videos &amp; Lecture Links</h4>
      <div style="margin-bottom:12px">${(tp.youtubeVideos || []).map((v, i) => `<a class="store-product-row" style="text-decoration:none;color:inherit" data-act="yt" data-i="${i}" href="${esc(safeUrl(v.url))}" target="_blank" rel="noopener">
        <div style="display:flex;align-items:center;gap:9px;min-width:0">
          <div style="width:38px;height:38px;border-radius:8px;background:rgba(239,68,68,.16);border:1.5px solid #EF4444;display:flex;align-items:center;justify-content:center;color:#EF4444;font-size:20px;flex-shrink:0"><i class="ph-fill ph-youtube-logo"></i></div>
          <div style="min-width:0"><div style="font-weight:800;font-size:12px">${esc(v.title)}</div><div style="font-size:10.5px;color:var(--em);font-weight:700">▶ Watch class video on YouTube</div></div></div>
        <i class="ph-bold ph-arrow-square-out" style="color:var(--amber)"></i></a>`).join("")}</div>
      <h4 style="font-size:13px;font-weight:800;margin-bottom:6px;color:var(--em)"><i class="ph-duotone ph-chalkboard-teacher"></i> Book Tutorial Sessions (Direct WhatsApp)</h4>
      <div style="margin-bottom:14px">${(tp.packages || []).map((pk, i) => `<div class="store-product-row">
        <div style="min-width:0"><div style="font-weight:800;font-size:12.5px">${esc(pk.name)}</div><div style="font-size:11px;color:var(--amber);font-weight:800">${naira(pk.price)}</div></div>
        <button class="btn-amber" style="height:31px;padding:0 11px;font-size:11px;flex-shrink:0" data-act="book-tutor" data-pkg="${i}"><i class="ph-bold ph-whatsapp-logo"></i><span>Book</span></button></div>`).join("")}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap">
        <h4 style="font-size:13.5px;font-weight:800;margin:0"><i class=&quot;ph-fill ph-trophy&quot;></i> Student Testimonials &amp; 5.0 GPA Result Proofs (${(tp.testimonials || []).length})</h4>
        <button class="btn-amber" style="height:29px;padding:0 11px;font-size:11px" data-act="post-result"><i class="ph-bold ph-camera"></i><span>+ Add Result / Comment</span></button></div>
      <div style="margin-bottom:12px">${(tp.testimonials || []).map(t => `<div class="review-card" style="padding:10px;margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:wrap;margin-bottom:4px">
          <div><strong style="font-size:12.5px">${esc(t.studentName)}</strong><span style="font-size:11px;color:var(--em);font-weight:700;display:block">${esc(t.dept)}</span></div>
          <span class="gps-verified-pill" style="background:rgba(245,158,11,.18);color:var(--amber);border-color:var(--amber)"> ${esc(t.gpaText || "5.00 GPA")}</span></div>
        <p style="font-size:12px;color:var(--text-sub);line-height:1.5;margin-bottom:4px">"${esc(t.comment)}"</p>
        ${t.resultImg ? `<div><div style="font-size:10px;color:var(--text-muted);font-weight:700;margin-top:4px"> Attached result / transcript proof:</div><img src="${esc(t.resultImg)}" class="result-proof-img" loading="lazy" alt="Result proof"></div>` : ""}</div>`).join("")}</div>
    </div>`, true);
}

export function bookTutor(pkgIdx) {
  if (!requireAuth(() => bookTutor(pkgIdx), "book the Academic Ambassador")) return;
  const tp = state.tutorProfile, i = Number(pkgIdx);
  const pkg = i >= 0 && tp.packages[i] ? tp.packages[i] : { name: "Full Semester Tutorial Pass (50% Off De-Ade Rate)", price: tp.appDiscountRate };
  const me = state.currentUser ? `My name is ${state.currentUser.name} (${state.currentUser.dept}).` : "";
  openUrl(waLink(tp.phone || DEFAULT_ORDER_WA, `Hello ${tp.title} (${tp.alias})! I am booking you through the De-Ade App for "${pkg.name}" (${naira(pkg.price)}). ${me}`));
}

export function followTutor() {
  if (!requireAuth(followTutor, "subscribe to tutorial alerts")) return;
  state.followedTutor = !state.followedTutor; persist();
  const tp = state.tutorProfile; Sound.chime();
  if (state.followedTutor) addNotification(tp.title, `You are now subscribed to ${tp.title}! Current tutorial venue: ${tp.currentVenueStatus || "SLT Hall 2 · 4:00 PM"}`, "<i class=&quot;ph-duotone ph-graduation-cap&quot;></i> Subscribed to Tutorial Alerts!");
  else toast("Unsubscribed from tutorial alerts");
  openTutorProfile();
}

export function openPostResult() {
  if (!requireAuth(openPostResult, "post a result & testimonial")) return;
  Sound.chime();
  const me = state.currentUser || {};
  openModal(`${modalHead("Post Your Exam Result & Testimonial", "ph-medal")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Taught by <strong>${esc(state.tutorProfile.title)}</strong>? Add your name, department, score and a picture of your result.</p>
    <div class="form-group"><label>Your Full Name</label><input id="tmName" class="form-control" value="${esc(me.name || "")}" placeholder="e.g. Chukwuemeka Daniel"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Department</label><input id="tmDept" class="form-control" value="${esc(me.dept || "")}" placeholder="Computer Science"></div>
      <div class="form-group"><label>GPA / Exam Result</label><input id="tmGpa" class="form-control" placeholder="5.00 GPA / A in MTH 101"></div></div>
    <div class="form-group"><label>📸 Attach a picture of your result</label>
      <label class="btn-emerald-outline wide-btn" style="cursor:pointer"><i class="ph-bold ph-camera"></i><span>Choose result picture</span><input type="file" accept="image/*" style="display:none" id="tmFile"></label>
      <img id="tmPreview" style="display:none;width:100%;max-height:170px;object-fit:contain;border-radius:8px;border:1.5px solid var(--amber);margin-top:6px;background:#07140C"></div>
    <div class="form-group"><label>Your comment / testimonial (max ${MAX_REVIEW_CHARS} chars)</label><textarea id="tmComment" maxlength="${MAX_REVIEW_CHARS}" class="form-control" rows="3" placeholder="Tell students how the tutorial classes helped you pass…"></textarea></div>
    <button class="btn-amber wide-btn" data-act="submit-result"><i class="ph-bold ph-paper-plane-tilt"></i><span>Publish My Result &amp; Comment</span></button>`, false);
}

export function submitResult() {
  if (!requireAuth(submitResult, "post a testimonial")) return;
  const g = id => ((($(id) || {}).value) || "").trim();
  const nm = requireSafeText(g("tmName") || (state.currentUser ? state.currentUser.name : "UniAbuja Student"), "Your Name", 2, 80);
  if (!nm) return;
  const commentTxt = requireSafeText(g("tmComment"), "Your Testimonial Comment", 3, MAX_REVIEW_CHARS);
  if (!commentTxt) return;
  state.tutorProfile.testimonials.unshift({
    id: "tm_" + Date.now(), studentName: nm, dept: cleanInput(g("tmDept") || (state.currentUser ? state.currentUser.dept : "Physical Sciences"), 80),
    level: "", gpaText: cleanInput(g("tmGpa") || "5.00 GPA Result", 50), stars: 5,
    comment: commentTxt,
    resultImg: state.tempTutorResultImg || "", time: "Verified Student Testimonial"
  });
  state.tempTutorResultImg = ""; persist(); Sound.chime(); toast(" Testimonial & result proof posted!"); openTutorProfile();
}

export function openTutorAlert() {
  if (!isTutorOrAdmin()) { Sound.err(); toast("Only the Academic Ambassador or an Admin can broadcast venue alerts"); return; }
  Sound.chime();
  const tp = state.tutorProfile;
  openModal(`${modalHead("Send Tutorial Venue & Time Alert", "ph-bell-ringing")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Notify every subscribed student that it is time for tutorial and tell them the exact hall you are in.</p>
    <div class="form-group"><label>Course &amp; Tutorial Topic</label><input id="taCourse" class="form-control" value="MTH 101 / 102 Calculus & CBT Revision"></div>
    <div class="form-group"><label> Where are you currently holding the tutorial?</label><input id="taVenue" class="form-control" value="${esc(tp.currentVenueStatus || "SLT Auditorium Hall 2 (Permanent Site)")}"></div>
    <div class="form-group"><label>⏰ Time / Status</label><input id="taTime" class="form-control" value="Starting Now · 4:00 PM WAT"></div>
    <button class="btn-amber wide-btn" data-act="send-tutor-alert"><i class="ph-bold ph-broadcast"></i><span>Send Live Alert to Subscribers</span></button>`, false);
}

export function sendTutorAlert() {
  const tp = state.tutorProfile, g = id => ((($(id) || {}).value) || "").trim();
  const c = cleanInput(g("taCourse") || "Campus Tutorial", 80), v = cleanInput(g("taVenue") || "SLT Hall 2", 100), t = cleanInput(g("taTime") || "Starting Now", 60);
  tp.currentVenueStatus = v + " · " + t; closeModal(); persist();
  addNotification(tp.title, `<i class=&quot;ph-duotone ph-megaphone&quot;></i> Time for Tutorial (${c})! We are currently at: ${v} (${t}). Tap to join or practise the class CBT.`, "<i class=&quot;ph-duotone ph-graduation-cap&quot;></i> Tutorial Alert · " + v);
  toast("Live tutorial alert broadcast sent"); renderStage();
}

export function openTutorEdit() {
  if (!isTutorOrAdmin()) { Sound.err(); toast("Sign in under Staff / Tutor to manage this profile"); openAuthModal("signin"); return; }
  const tp = state.tutorProfile;
  openModal(`${modalHead("Stevematics Ambassador Dashboard", "ph-graduation-cap")}
    <div class="form-group"><label>Display Title</label><input id="teTitle" class="form-control" value="${esc(tp.title)}"></div>
    <div class="form-group"><label>Alias / Brand</label><input id="teAlias" class="form-control" value="${esc(tp.alias)}"></div>
    <div class="form-group"><label>Profile Description &amp; Track Record</label><textarea id="teDesc" class="form-control" rows="3">${esc(tp.desc)}</textarea></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>WhatsApp Number</label><input id="tePhone" class="form-control" value="${esc(tp.phone)}"></div>
      <div class="form-group"><label>Current Venue &amp; Time</label><input id="teVenue" class="form-control" value="${esc(tp.currentVenueStatus || "")}"></div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Normal Semester Rate (₦)</label><input id="teNormal" type="number" class="form-control" value="${tp.normalRate}"></div>
      <div class="form-group"><label>De-Ade Discount Rate (₦)</label><input id="teDiscount" type="number" class="form-control" value="${tp.appDiscountRate}"></div></div>
    <div class="form-group"><label>Main YouTube Channel</label><input id="teChannel" class="form-control" value="${esc(tp.youtubeChannelUrl)}"></div>
    <div style="padding:10px;border-radius:9px;background:var(--bg-elevated);border:1px solid var(--line-border);margin-bottom:10px">
      <strong style="font-size:12px;color:var(--amber);display:block;margin-bottom:6px">+ Attach a new YouTube class video</strong>
      <div class="form-group"><label>Class / Topic Title</label><input id="teYtTitle" class="form-control" placeholder="MTH 102 Integration By Parts Live Class"></div>
      <div class="form-group" style="margin-bottom:0"><label>YouTube Video URL</label><input id="teYtUrl" class="form-control" placeholder="https://youtu.be/…"></div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button class="btn-amber" style="height:40px" data-act="save-tutor"><i class="ph-bold ph-check-circle"></i><span>Save Profile</span></button>
      <button class="btn-emerald-outline" style="height:40px" data-act="create-cbt"><i class="ph-bold ph-desktop"></i><span>+ Create Class CBT</span></button></div>`, false);
}

export function saveTutor() {
  const tp = state.tutorProfile, g = id => ((($(id) || {}).value) || "").trim();
  if (g("teTitle")) tp.title = cleanInput(g("teTitle"), 80);
  if (g("teAlias")) tp.alias = cleanInput(g("teAlias"), 80);
  if (g("teDesc")) tp.desc = cleanMultiline(g("teDesc"), 500);
  if (g("tePhone")) tp.phone = waPhone(g("tePhone"));
  if (g("teVenue")) tp.currentVenueStatus = cleanInput(g("teVenue"), 100);
  if ($("teNormal")) tp.normalRate = Number($("teNormal").value) || tp.normalRate;
  if ($("teDiscount")) tp.appDiscountRate = Number($("teDiscount").value) || tp.appDiscountRate;
  if (g("teChannel") && safeUrl(g("teChannel"))) tp.youtubeChannelUrl = safeUrl(g("teChannel"));
  if (g("teYtTitle") && safeUrl(g("teYtUrl"))) tp.youtubeVideos.unshift({ id: "yt_" + Date.now(), title: cleanInput(g("teYtTitle"), 100), url: safeUrl(g("teYtUrl")) });
  persist(); Sound.chime(); toast("Ambassador profile updated"); openTutorProfile();
}

let cbtTimer = null;

export function startCbt(qid) {
  if (!requireAuth(() => startCbt(qid), "practise CBT exams")) return;
  const q = state.cbtQuizzes.find(x => x.id === qid) || state.cbtQuizzes[0]; if (!q) return;
  Sound.chime();
  Analytics.trackAction("cbt_start");
  state.activeCbtQuizId = q.id; state.cbtAnswers = {}; state.cbtSubmitted = false;
  state.cbtTimeRemaining = (Number(q.durationMins) || 5) * 60;
  if (cbtTimer) clearInterval(cbtTimer);
  cbtTimer = setInterval(() => {
    if (state.cbtSubmitted || state.cbtTimeRemaining <= 0) {
      clearInterval(cbtTimer); cbtTimer = null;
      if (!state.cbtSubmitted && state.cbtTimeRemaining <= 0) submitCbt();
      return;
    }
    state.cbtTimeRemaining--;
    const el = $("cbtLiveTimer");
    if (el) el.textContent = String(Math.floor(state.cbtTimeRemaining / 60)).padStart(2, "0") + ":" + String(state.cbtTimeRemaining % 60).padStart(2, "0");
  }, 1000);
  renderCbt();
}

export function submitCbt() { Analytics.trackAction("cbt_submit"); if (cbtTimer) { clearInterval(cbtTimer); cbtTimer = null; } state.cbtSubmitted = true; Sound.chime(); renderCbt(); }

export function renderCbt() {
  const q = state.cbtQuizzes.find(x => x.id === state.activeCbtQuizId); if (!q) return;
  const qs = q.questions || [], total = qs.length;
  let correct = 0;
  if (state.cbtSubmitted) qs.forEach((qq, i) => { if (state.cbtAnswers[i] === Number(qq.answerIdx)) correct++; });
  const pct = total ? Math.round(correct / total * 100) : 0;
  const mm = String(Math.floor(state.cbtTimeRemaining / 60)).padStart(2, "0"), ss = String(state.cbtTimeRemaining % 60).padStart(2, "0");
  openModal(`<div class="modal-header">
      <div style="min-width:0"><span class="gps-verified-pill" style="margin-bottom:3px"> ${esc(q.courseCode)} CBT SIMULATOR</span>
      <h3 style="font-size:15px"><span>${esc(q.title)}</span></h3></div>
      <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
        <span id="cbtLiveTimer" style="background:#06190F;color:var(--amber);border:1.5px solid var(--amber);padding:4px 9px;border-radius:8px;font-family:monospace;font-size:13px;font-weight:800">${mm}:${ss}</span>
        <button class="close-btn" data-act="close-cbt">✕</button></div></div>
    ${state.cbtSubmitted ? `<div style="background:linear-gradient(135deg,rgba(52,211,153,.18),rgba(245,158,11,.18));border:2px solid var(--em);border-radius:12px;padding:12px;text-align:center;margin-bottom:12px">
      <div style="font-size:11px;font-weight:800;color:var(--em);text-transform:uppercase">CBT Practice Result</div>
      <div style="font-size:26px;font-weight:800;margin:2px 0">${correct} / ${total} (${pct}%)</div>
      <div style="font-size:12px;color:var(--text-sub);margin-bottom:8px">${pct >= 70 ? "<i class=&quot;ph-fill ph-fire&quot;></i> Distinction level · you are ready for a 5.0 GPA!" : "📚 Review the explanations below or book a tutorial session."}</div>
      <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">
        <button class="btn-amber" data-act="start-cbt" data-q="${q.id}"><i class="ph-bold ph-arrows-clockwise"></i> Retake CBT</button>
        <button class="btn-emerald-outline" data-act="book-tutor" data-pkg="2"><i class="ph-bold ph-whatsapp-logo"></i> Discuss with Tutor</button></div></div>` : ""}
    ${qs.map((qq, qi) => {
      const picked = state.cbtAnswers[qi];
      return `<div style="background:var(--bg-solid);border:var(--card-border);border-radius:10px;padding:11px;margin-bottom:10px">
        <div style="font-size:11px;font-weight:800;color:var(--amber);margin-bottom:4px">QUESTION ${qi + 1} OF ${total}</div>
        <div style="font-size:13.5px;font-weight:800;margin-bottom:9px;line-height:1.35">${esc(qq.q)}</div>
        ${(qq.options || []).map((o, oi) => {
          const letter = ["A", "B", "C", "D"][oi] || String(oi + 1);
          let cls = "cbt-option-btn";
          if (!state.cbtSubmitted && picked === oi) cls += " selected";
          if (state.cbtSubmitted) { if (oi === Number(qq.answerIdx)) cls += " correct"; else if (picked === oi) cls += " wrong"; }
          return `<button type="button" class="${cls}" data-act="cbt-pick" data-q="${qi}" data-o="${oi}">
            <span style="width:24px;height:24px;border-radius:6px;background:var(--bg-solid);border:1px solid var(--line-border);display:inline-flex;align-items:center;justify-content:center;font-size:11px;flex-shrink:0">${letter}</span>
            <span style="flex:1">${esc(o)}</span></button>`;
        }).join("")}
        ${state.cbtSubmitted && qq.explanation ? `<div style="margin-top:6px;padding:8px 10px;border-radius:8px;background:rgba(52,211,153,.12);border:1px solid var(--em);font-size:11.5px;color:var(--text-sub)"><strong style="color:var(--em)"> Tutor Explanation:</strong> ${esc(qq.explanation)}</div>` : ""}</div>`;
    }).join("")}
    ${!state.cbtSubmitted ? `<button class="btn-amber wide-btn" style="font-size:13px" data-act="submit-cbt"><i class="ph-bold ph-check-circle"></i><span>Submit CBT Exam &amp; View Instant Score</span></button>` : ""}`, false, true);
}

export function openCreateCbt() {
  if (!isTutorOrAdmin()) { Sound.err(); toast("Only Staff, Tutors or Admins can publish CBT tests"); return; }
  Sound.chime();
  const optBlock = (n, label, colour) => `<div style="padding:10px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--line-border);margin-bottom:9px">
    <strong style="font-size:12px;color:${colour};display:block;margin-bottom:6px">${label}</strong>
    <input id="cbtQ${n}" class="form-control" placeholder="Type question ${n}…" style="margin-bottom:6px">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px">
      <input id="cbtQ${n}A" class="form-control" placeholder="Option A"><input id="cbtQ${n}B" class="form-control" placeholder="Option B">
      <input id="cbtQ${n}C" class="form-control" placeholder="Option C"><input id="cbtQ${n}D" class="form-control" placeholder="Option D"></div>
    <div style="display:grid;grid-template-columns:1fr 1.5fr;gap:6px">
      <select id="cbtQ${n}Ans" class="form-control"><option value="0">Correct: A</option><option value="1">Correct: B</option><option value="2">Correct: C</option><option value="3">Correct: D</option></select>
      <input id="cbtQ${n}Exp" class="form-control" placeholder="Short step-by-step explanation…"></div></div>`;
  openModal(`${modalHead("Create Class CBT Practice Quiz", "ph-exam")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Publish CBT practice tests so students can drill what was taught in class.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Course Code</label><input id="ncCode" class="form-control" placeholder="MTH 102 / STA 111"></div>
      <div class="form-group"><label>Time Limit (minutes)</label><input id="ncMins" type="number" class="form-control" value="5"></div></div>
    <div class="form-group"><label>Class Topic / CBT Title</label><input id="ncTitle" class="form-control" placeholder="Matrices, Determinants & Eigenvalues Drill"></div>
    ${optBlock(1, "Question 1 (required)", "var(--amber)")}
    ${optBlock(2, "Question 2 (optional)", "var(--em)")}
    ${optBlock(3, "Question 3 (optional)", "#38BDF8")}
    <button class="btn-amber wide-btn" data-act="save-cbt"><i class="ph-bold ph-rocket-launch"></i><span>Publish CBT to Study Hub</span></button>`, false);
}

export function saveCbt() {
  const g = id => ((($(id) || {}).value) || "").trim();
  const code = requireSafeText(g("ncCode"), "Course Code", 2, 30);
  const q1 = requireSafeText(g("cbtQ1"), "Question 1", 3, 300);
  if (!code || !q1) return;
  const titleClean = cleanInput(g("ncTitle"), 100) || "Class Practice CBT";
  const dupCbt = state.cbtQuizzes.find(q => q && (q.courseCode || "").toLowerCase() === code.toLowerCase() && (q.title || "").toLowerCase() === titleClean.toLowerCase());
  if (dupCbt) { Sound.err(); toast("A CBT quiz with that Course Code and Title already exists."); return; }
  const qs = [];
  [1, 2, 3].forEach(n => {
    const qt = cleanInput(g("cbtQ" + n), 300); if (!hasRealText(qt, 3)) return;
    qs.push({ q: qt, options: [cleanInput(g("cbtQ" + n + "A"), 140) || "Option A", cleanInput(g("cbtQ" + n + "B"), 140) || "Option B", cleanInput(g("cbtQ" + n + "C"), 140) || "Option C", cleanInput(g("cbtQ" + n + "D"), 140) || "Option D"], answerIdx: Number((($("cbtQ" + n + "Ans") || {}).value) || 0), explanation: cleanInput(g("cbtQ" + n + "Exp"), 300) || "Solved in class tutorial." });
  });
  state.cbtQuizzes.unshift({ id: "cbt_" + Date.now(), courseCode: code.toUpperCase(), title: titleClean, author: (state.currentUser && state.currentUser.name) || "Our Brand Ambassador for Academics", durationMins: Number(g("ncMins")) || 5, questions: qs });
  persist(); closeModal(); Sound.chime();
  toast(code.toUpperCase() + " CBT published for students!"); renderStage();
}

export function openAddReminder() {
  if (!requireAuth(openAddReminder, "set a personal study reminder")) return;
  Sound.chime();
  openModal(`${modalHead("Add Class / Study Timetable Reminder", "ph-alarm")}
    <p style="font-size:12px;color:var(--text-sub);margin-bottom:10px">Set a personal study target, tutorial class or revision block and De-Ade fires a real phone alert.</p>
    <div class="form-group"><label>Course Code / Study Goal</label><input id="rmCourse" class="form-control" placeholder="MTH 102 Calculus Revision / Night Class"></div>
    <div class="form-group"><label>Day &amp; Time</label><input id="rmTime" class="form-control" placeholder="Today · 6:00 PM"></div>
    <div class="form-group"><label>Venue / Location</label><input id="rmLoc" class="form-control" placeholder="SLT Hall / Hostel Desk / YouTube Live"></div>
    <button class="btn-amber wide-btn" data-act="save-reminder"><i class="ph-bold ph-bell-ringing"></i><span>Save Reminder &amp; Enable Alert</span></button>`, false);
}

export function saveReminder() {
  const g = id => ((($(id) || {}).value) || "").trim();
  const course = requireSafeText(g("rmCourse"), "Course / Study Goal", 2, 100);
  if (!course) return;
  const dupRem = state.studyReminders.find(r => r && (r.course || "").toLowerCase() === course.toLowerCase());
  if (dupRem) { Sound.err(); toast("You already have a reminder for that course."); return; }
  const item = { id: "sr_" + Date.now(), course, dayTime: cleanInput(g("rmTime"), 60) || "Daily Reminder", location: cleanInput(g("rmLoc"), 80) || "Campus Study", active: true };
  state.studyReminders.unshift(item); persist(); closeModal();
  deviceNotify("⏰ Study Reminder Scheduled!", item.course + " (" + item.dayTime + " · " + item.location + ")");
  renderStage();
}

export function findPdf(id) { return state.pastQuestions.find(p => p && String(p.id) === String(id)) || null; }

function isPdfOwner(pq) {
  const u = state.currentUser; if (!u || !pq) return false;
  if (pq.ownerId && pq.ownerId === u.id) return true;
  if (pq.ownerEmail && String(pq.ownerEmail).toLowerCase() === String(u.email || "").toLowerCase()) return true;
  if (pq.donor && u.name && String(pq.donor).indexOf(u.name) >= 0) return true;
  return false;
}

export function openEditPdfModal(pq, mode) {
  if (!pq) return;
  const adminMode = mode === "admin" && isAdmin();
  if (!adminMode && !isPdfOwner(pq)) { Sound.err(); toast("You can only edit a document you donated"); return; }
  const deptOptions = ACADEMIC_DEPARTMENTS_LIST.filter(d => d !== "All Departments").map(d => `<option value="${esc(d)}" ${pq.department === d ? "selected" : ""}>${esc(d)}</option>`).join("");
  openModal(`${modalHead(adminMode ? "Admin · Edit PDF Document" : "Edit My Donated PDF", "ph-books")}
    <div class="form-group"><label>Course Code</label><input id="epCode" class="form-control" maxlength="30" value="${esc(pq.code)}"></div>
    <div class="form-group"><label>Document Title</label><input id="epTitle" class="form-control" maxlength="120" value="${esc(pq.title)}"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <div class="form-group"><label>Department</label><select id="epDept" class="form-control">${deptOptions}</select></div>
      <div class="form-group"><label>Session / Year</label><input id="epYear" class="form-control" maxlength="30" value="${esc(pq.year || "2025 / 2026")}"></div>
    </div>
    <div class="form-group"><label>Donor Credit Name</label><input id="epDonor" class="form-control" maxlength="80" value="${esc(pq.donor || "")}"></div>
    <div class="form-group"><label>Key Summary / Snippet</label><textarea id="epSnippet" class="form-control" rows="3" maxlength="1200">${esc(pq.snippet || "")}</textarea></div>
    ${adminMode ? `<label style="display:flex;align-items:center;gap:8px;padding:9px 10px;border:1.5px solid var(--danger);border-radius:9px;margin-bottom:8px;cursor:pointer"><input type="checkbox" id="epHidden" ${pq.hiddenByAdmin ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--danger)"><span style="font-size:12px;font-weight:700"><i class=&quot;ph-fill ph-eye-slash&quot;></i> Shadow-Hide from students</span></label>` : ""}
    <button class="btn-amber wide-btn" data-act="save-pdf-edit" data-pq="${pq.id}" data-mode="${mode}"><i class="ph-bold ph-check-circle"></i><span>Save Changes</span></button>`, false);
}

export function savePdfEdit(id, mode) {
  const pq = findPdf(id); if (!pq) return;
  const adminMode = mode === "admin" && isAdmin();
  if (!adminMode && !isPdfOwner(pq)) { Sound.err(); return; }
  const g = id => ((($(id) || {}).value) || "").trim();
  const code = requireSafeText(g("epCode"), "Course Code", 2, 30); if (!code) return;
  const title = requireSafeText(g("epTitle"), "Document Title", 3, 120); if (!title) return;
  pq.code = code.toUpperCase();
  pq.title = title;
  const dept = g("epDept"); if (dept) pq.department = cleanInput(dept, 60);
  if (g("epYear")) pq.year = cleanInput(g("epYear"), 30);
  if (g("epDonor")) pq.donor = cleanInput(g("epDonor"), 80);
  if ($("epSnippet")) pq.snippet = cleanMultiline(g("epSnippet"), 1200);
  if (adminMode && $("epHidden")) pq.hiddenByAdmin = !!$("epHidden").checked;
  persist(); Sound.chime(); toast(adminMode ? "PDF document updated by admin" : "Your donated PDF has been updated");
  closeModal(); renderStage();
}

export function deletePdfById(id, adminMode) {
  const pq = findPdf(id); if (!pq) return;
  if (!adminMode && !isAdmin() && !isPdfOwner(pq)) { Sound.err(); toast("You can only delete a document you donated"); return; }
  state.pastQuestions = state.pastQuestions.filter(p => p && String(p.id) !== String(id));
  persist(); Sound.tone(420, .06); toast("PDF removed"); renderStage();
}

export function togglePdfHiddenById(id) {
  const pq = findPdf(id); if (!pq || !isAdmin()) return;
  pq.hiddenByAdmin = !pq.hiddenByAdmin;
  persist(); Sound.chime();
  toast(pq.hiddenByAdmin ? "PDF shadow-hidden from students" : "PDF visible to everyone again");
  renderStage();
}

export function submitPdf() {
  if (!requireAuth(submitPdf, "donate a PDF to the community bank")) return;
  const g = id => ((($(id) || {}).value) || "").trim();
  const code = requireSafeText(g("pdfCode"), "Course Code", 2, 30);
  const title = requireSafeText(g("pdfTitle"), "Document Title", 3, 120);
  if (!code || !title) return;
  const dupPdf = state.pastQuestions.find(p => p && (p.code || "").toLowerCase() === code.toLowerCase() && (p.title || "").toLowerCase() === title.toLowerCase());
  if (dupPdf) { Sound.err(); toast("That exact PDF title and course code has already been uploaded."); return; }
  const dept = cleanInput(g("pdfDeptSelect") || "Physics", 60);
  const donor = state.currentUser ? `${cleanInput(state.currentUser.name, 60)}${state.currentUser.role === "staff" ? " · Lecturer / Staff" : ""}` : "UniAbuja Student Donor";
  state.pastQuestions.unshift({ id: "pq_" + Date.now(), code: code.toUpperCase(), department: dept, title, year: cleanInput(g("pdfYear"), 30) || "2025 / 2026",
    ownerId: state.currentUser ? state.currentUser.id : null,
    ownerEmail: state.currentUser ? (state.currentUser.email || "").toLowerCase() : "",
    pages: state.tempDonatedPdfFileName || "Community PDF Note", donor, fileUrl: state.tempDonatedPdfDataUrl || "", photoUrl: DEFAULT_PDF_IMG,
    snippet: cleanMultiline(g("pdfSnippet"), 1200) || "Donated community past question and lecture study guide." });
  state.tempDonatedPdfDataUrl = ""; state.tempDonatedPdfFileName = "";
  state.pdfDeptFilter = dept; state.studySubTab = "pdf";
  persist(); closeModal(); Sound.chime();
  toast(" Thank you! PDF allocated to " + dept + " and credited to your name."); renderStage();
}

export function openPQ(code) {
  if (!requireAuth(() => openPQ(code), "read provided PDFs & past questions")) return;
  const pq = state.pastQuestions.find(x => x.code === code) || state.pastQuestions[0]; if (!pq) return;
  Analytics.trackAction("pdf_read");
  openModal(`<div class="modal-header"><div style="min-width:0">
      <span class="gps-verified-pill" style="margin-bottom:3px">📚 ${esc(pq.code)} · ${esc(pq.department || "Academic Vault")} · ${esc(pq.year || "Study Vault")}</span>
      <h3><span>${esc(pq.title)}</span></h3></div><button class="close-btn" data-act="close-modal">✕</button></div>
    <div class="donor-vip-badge" style="font-size:11.5px;padding:6px 10px;margin-bottom:10px"><i class="ph-fill ph-crown" style="font-size:15px"></i><span>Proudly donated by: <strong>${esc(pq.donor || "Campus Academic Vault")}</strong> · ${esc(pq.pages)}</span></div>
    <div style="background:var(--bg-solid);border:var(--card-border);padding:12px;border-radius:10px;font-family:ui-monospace,monospace;font-size:12px;line-height:1.6;margin-bottom:12px;white-space:pre-wrap">${esc(pq.snippet)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${pq.fileUrl ? `<a class="btn-amber" style="flex:1;height:37px;text-decoration:none" href="${esc(safeUrl(pq.fileUrl))}" download target="_blank" rel="noopener"><i class="ph-bold ph-download-simple"></i><span>Download Attached PDF</span></a>` : ""}
      <button class="btn-emerald-outline" style="flex:1;height:37px" data-act="toggle-offline" data-code="${esc(pq.code)}"><i class="ph-bold ph-wifi-slash"></i><span>${state.offlineVault[pq.code] ? "Remove Offline" : "Save Offline"}</span></button>
      <button class="btn-emerald-outline" style="flex:1;height:37px" data-act="book-tutor" data-pkg="2"><i class="ph-bold ph-whatsapp-logo"></i><span>Ask Ambassador to Solve This</span></button></div>`, false);
}

export function toggleOffline(code) {
  if (!requireAuth(() => toggleOffline(code), "save PDFs to your offline vault")) return;
  state.offlineVault[code] = !state.offlineVault[code]; persist(); Sound.chime();
  if (state.offlineVault[code]) Analytics.trackAction("pdf_offline");
  toast(code + (state.offlineVault[code] ? " saved to offline vault" : " removed from offline vault")); renderStage();
}

export function stopCbtTimer() {
  if (cbtTimer) { clearInterval(cbtTimer); cbtTimer = null; }
}
