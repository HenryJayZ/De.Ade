export const APP_VERSION = "28.1";

export const TERMS_VERSION = "2026-12-05";

export const UI_TAB_STICKY_MS = 5 * 60 * 1000;

export const IS_SECURE_CTX = location.protocol === "http:" || location.protocol === "https:" || location.hostname === "localhost";

export const DEFAULT_ORDER_WA = "2349017639070";

export const SUPPORT_EMAIL = "de.ade.reply@gmail.com";

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

export const MAX_VIDEO_BYTES = 20 * 1024 * 1024;

export const MAX_REVIEW_CHARS = 1024;

export const FREE_IMAGE_SLOTS = 10;

export const EXTRA_SLOT_FEE = 200;

export const PRODUCT_PACK_SIZE = 10;

export const FREE_PRODUCT_LIMIT = 10;

export const EXTRA_PRODUCT_FEE = 500;

export const VIDEO_PASS_FEE = 500;

export const DEFAULT_AVATAR = "icon.jpg";

export const DEFAULT_COVER = "https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=900&q=80";

export const DEFAULT_FLYER = "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=600&q=80";

export const DEFAULT_PDF_IMG = "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=600&q=80";

export const DEMO_SAMPLE_VIDEO = "https://assets.mixkit.co/videos/preview/mixkit-hands-holding-a-smart-watch-with-a-green-screen-42865-large.mp4";

export const SUPABASE_CONFIG = {
  url: "https://btymstuefixtafcksmjg.supabase.co",
  table: "deade_stores",
  analyticsTable: "deade_analytics",
  bucket: "de-ade-media",
  publishableKey: "sb_publishable_PgR5NkoIVYubwmfO-cwd9w_c2CfLYjB"
};

export const EMAILJS_DEFAULTS = {
  serviceId: "service_pixauwu",
  templateId: "template_qwerty7",
  publicKey: "cny82m9e3_QV8_4YV"
};

export const TEMPLATE_GALLERY = [
  { label: "Party Jollof & Turkey", cat: "Food", url: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80" },
  { label: "Grilled Platter", cat: "Food", url: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80" },
  { label: "Kitchen Cover", cat: "Cover", url: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80" },
  { label: "Milky Chin-Chin", cat: "Food", url: "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=600&q=80" },
  { label: "Spiced Peanuts", cat: "Food", url: "https://images.unsplash.com/photo-1567892737950-30c4db37cd89?auto=format&fit=crop&w=600&q=80" },
  { label: "Bounce Wig", cat: "Beauty", url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80" },
  { label: "Salon Styling", cat: "Beauty", url: "https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=600&q=80" },
  { label: "Beauty Cover", cat: "Cover", url: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80" },
  { label: "Fast Powerbank", cat: "Gadgets", url: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=600&q=80" },
  { label: "Wireless Lapel Mic", cat: "Gadgets", url: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=600&q=80" },
  { label: "Tech Setup", cat: "Gadgets", url: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=600&q=80" },
  { label: "Flyer & Graphics", cat: "Design", url: "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=600&q=80" },
  { label: "Brand Identity", cat: "Design", url: "https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=600&q=80" },
  { label: "Video Reel Edit", cat: "Design", url: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=600&q=80" },
  { label: "Tech Mixer Flyer", cat: "Event", url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=600&q=80" },
  { label: "Academic Summit", cat: "Event", url: "https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=600&q=80" },
  { label: "Sports Cup Final", cat: "Event", url: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=600&q=80" },
  { label: "Social Night", cat: "Event", url: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=600&q=80" }
];

export const SMART_SYNONYMS = {
  hungry: ["jollof", "rice", "turkey", "chicken", "chin-chin", "food", "snacks", "peanuts", "lunch"],
  eat: ["jollof", "rice", "turkey", "chicken", "chin-chin", "food"],
  lunch: ["jollof", "rice", "turkey", "chicken", "food"], dinner: ["jollof", "rice", "turkey", "chicken", "food"],
  chop: ["jollof", "rice", "chin-chin", "food"], snack: ["chin-chin", "peanuts", "food"],
  hair: ["wig", "closure", "frontal", "revamping", "braids", "beauty", "sandra"],
  salon: ["wig", "closure", "revamping", "beauty"], babe: ["wig", "beauty", "closure"],
  battery: ["powerbank", "charge", "cord", "oraimo", "gadgets", "emmy"],
  light: ["powerbank", "ring light", "charge", "gadgets"], nepa: ["powerbank", "charge", "gadgets"],
  phone: ["powerbank", "mic", "lapel", "gadgets", "reel"],
  party: ["flyer", "event", "jollof", "wig", "design", "reel"],
  graphics: ["flyer", "logo", "brand", "design", "odafe"], poster: ["flyer", "logo", "design", "odafe"],
  video: ["reel", "tiktok", "edit", "shoot", "t-man"], shoot: ["reel", "tiktok", "video", "ring light"],
  study: ["pdf", "past question", "cbt", "tutorial", "notes"], exam: ["cbt", "past question", "pdf", "tutorial"]
};

export const STORE_BASE_CATEGORIES = ["Food", "Wigs", "Beauty", "Fashion", "Clothing", "Footwear", "Sneakers", "Gadgets", "Tech", "Design", "Perfumes", "Skincare", "Books", "Stationery", "Hostel Essentials", "Laundry", "Cleaning", "Photography", "Shoots", "Services", "Repairs", "Other"];

export const STORE_CATEGORIES_LIST = STORE_BASE_CATEGORIES.slice();

export const CAMPUS_ZONES = ["Gwagwalada Main Campus", "Ido Mini Campus", "Giri Campus", "Sabo Ido", "Mini Campus"];

export const ACADEMIC_DEPARTMENTS_LIST = ["All Departments", "Physics", "Computer Science", "Mathematics & Statistics", "Chemistry & Biology", "Engineering", "Economics & Management", "Law & Arts", "Medicine & Health", "GST / General Studies"];

export const VOLUNTEER_ROLE_PRESETS = ["Protocol", "Media / Photography", "Ushering", "Content Creators", "Instrumentalists", "Sound & Technical", "Logistics / Welfare", "Stage Management"];

export const EVENT_CATEGORIES = ["Educational", "Tech/Career", "Social", "Sports", "Religious", "Business"];

export const EVENT_ACCENTS = [ { name: "Default Theme", value: "" }, { name: "SUG Amber", value: "#F59E0B" }, { name: "Emerald", value: "#10B981" }, { name: "Crimson", value: "#EF4444" }, { name: "Violet", value: "#8B5CF6" }, { name: "Sky", value: "#38BDF8" }, { name: "Rose", value: "#FB7185" } ];

export const LANDMARKS = [
  { id: "lm1", verified: true, icon: "<i class=\'ph-duotone ph-bank\'></i>", name: "Senate & Admin Building", category: "Admin / Senate", zone: "faculty", lat: 8.9822, lng: 7.1811, desc: "Central administrative headquarters, Vice-Chancellor office, and student records / clearance." },
  { id: "lm2", verified: true, icon: "🔬", name: "Faculty of Science & SLT Auditorium", category: "Faculty / Lecture Hall", zone: "faculty", lat: 8.9816, lng: 7.1819, desc: "Science Lecture Theatre (SLT), Physics, Chemistry, Biology, Computer Science & Maths labs." },
  { id: "lm3", verified: true, icon: "📚", name: "Central University Library", category: "Library & Study", zone: "faculty", lat: 8.9811, lng: 7.1804, desc: "Main campus research library, e-library CBT halls, and quiet reading commons." },
  { id: "lm4", verified: true, icon: "<i class=\'ph-duotone ph-graduation-cap\'></i>", name: "Convocation Square & Main Auditorium", category: "Hall / Auditorium", zone: "faculty", lat: 8.9831, lng: 7.1825, desc: "Main matriculation, convocation, SUG summits, and 1,500-seater auditorium." },
  { id: "lm5", verified: true, icon: "💼", name: "Faculty of Management & Social Sciences", category: "Faculty / Lecture Hall", zone: "faculty", lat: 8.9802, lng: 7.1828, desc: "Economics, Accounting, Business Admin, Political Science & Sociology lecture halls." },
  { id: "lm6", verified: false, icon: "<i class=\'ph-duotone ph-scales\'></i>", name: "Faculty of Law & Moot Court", category: "Faculty / Lecture Hall", zone: "faculty", lat: 8.9808, lng: 7.1796, desc: "Law library, Moot Court complex, and lecture theatres." },
  { id: "lm7", verified: false, icon: "⚙️", name: "Faculty of Engineering & Workshops", category: "Faculty / Lecture Hall", zone: "faculty", lat: 8.9798, lng: 7.1835, desc: "Civil, Mechanical, Electrical & Chemical Engineering lecture halls and laboratories." },
  { id: "lm8", verified: false, icon: "🏥", name: "University Health Services (Campus Clinic)", category: "Medical / Emergency", zone: "hostel", lat: 8.9824, lng: 7.1778, desc: "24/7 Student medical center, NHIS clinic, pharmacy, and ambulance bay." },
  { id: "lm9", verified: true, icon: "<i class=\'ph-duotone ph-house\'></i>", name: "Permanent Site Female & Male Hostels", category: "Student Hostels", zone: "hostel", lat: 8.9829, lng: 7.1764, desc: "Main campus student residential blocks, common rooms, and butteries." },
  { id: "lm10", verified: true, icon: "<i class=\'ph-duotone ph-storefront\'></i>", name: "Adelabu Student Market & SUB Walkway", category: "Market / SUB", zone: "adelabu", lat: 8.9793, lng: 7.1786, desc: "Main student shopping hub, restaurants, printing presses, banks & Student Union Building." },
  { id: "lm11", verified: false, icon: "⚽", name: "Main Sports Complex & Football Pitch", category: "Sports / Recreation", zone: "adelabu", lat: 8.9804, lng: 7.1779, desc: "Main stadium pitch, basketball & volleyball courts, and fitness center." },
  { id: "lm12", verified: true, icon: "⛩️", name: "UniAbuja Main Gate (Airport Road)", category: "Campus Gate / Keke Park", zone: "all", lat: 8.9845, lng: 7.1842, desc: "Primary entrance along Airport Road, security post, and main Keke/Shuttle park." },
  { id: "lm13", verified: true, icon: "<i class=\'ph-duotone ph-van\'></i>", name: "Mini Campus Gate & Halls (Gwagwalada)", category: "Mini Campus", zone: "mini", lat: 8.9434, lng: 7.0818, desc: "Gwagwalada Mini Campus faculties, hostels, and shuttle terminal." }
];

export const ZONES_META = {
  all: { label: "All UniAbuja Campus Zones", lat: 8.9807, lng: 7.1805, zoom: 15, g: "University+of+Abuja+Main+Campus" },
  adelabu: { label: "Adelabu Market Stalls", lat: 8.9793, lng: 7.1786, zoom: 17, g: "8.9793,7.1786" },
  plaza: { label: "Adelabu Plaza & Creator Studios", lat: 8.9785, lng: 7.1795, zoom: 17, g: "8.9785,7.1795" },
  hostel: { label: "Permanent Site Hostels", lat: 8.9829, lng: 7.1764, zoom: 17, g: "8.9829,7.1764" },
  faculty: { label: "Faculties / SLT / Library", lat: 8.9816, lng: 7.1819, zoom: 16, g: "8.9816,7.1819" },
  mini: { label: "Mini Campus (Gwagwalada)", lat: 8.9434, lng: 7.0818, zoom: 15, g: "University+of+Abuja+Mini+Campus+Gwagwalada" }
};

export const APP_TOUR_STEPS = [
  { badge: "STEP 1 OF 5 · CAMPUS MARKET", title: "<i class=\'ph-duotone ph-storefront\'></i> Browse 1:1 Student Stores & Products", desc: "Scroll through verified UniAbuja student products back-to-back. Tap any product to view its gallery, floating captions, and reviews, and order directly on WhatsApp.", tab: "market", cta: "Explore Market" },
  { badge: "STEP 2 OF 5 · VENDOR ONBOARDING", title: "<i class=\'ph-fill ph-rocket-launch\'></i> Open Your Free Campus Store in 60 Seconds", desc: "Your first store on De-Ade is 100% FREE. Crop a cover photo and 1:1 profile picture (or pick a built-in template), upload up to 10 product photos with captions, and receive orders on WhatsApp.", tab: "vendor", cta: "Open Vendor Guide" },
  { badge: "STEP 3 OF 5 · DE-ADE PULSE", title: "<i class=\'ph-duotone ph-confetti\'></i> Official Campus Updates & Campus Events", desc: "Browse official campus updates and student events, set phone reminders, or tap a volunteer unit to join the organizing team.", tab: "events", cta: "Check Out Pulse" },
  { badge: "STEP 4 OF 5 · STUDY & CBT HUB", title: "<i class=\'ph-duotone ph-graduation-cap\'></i> Timed CBTs & Offline Past Questions", desc: "Drill timed CBT exams with instant grading, download solved past questions by department, and check upcoming campus tutorials.", tab: "study", cta: "Open Study Hub" },
  { badge: "STEP 5 OF 5 · SATELLITE CAMPUS MAP", title: "<i class=\'ph-duotone ph-map-trifold\'></i> Pinpoint Every Stall, Faculty, SLT & Hostel", desc: "Switch between Satellite and Simple views to locate any vendor's stall, lecture theatre, Senate building, or hostel with 1-tap walking directions.", tab: "map", cta: "Open Campus Map" }
];

export const PAGE_HELP = {
  market: { title: "🛒 Market Quick Help", tips: [
    "Tap any product card to open its details page — gallery, video, colours/variants and student reviews.",
    "Tap <b>Order</b> and WhatsApp opens with your order pre-filled for the vendor.",
    "Tap the ♡ heart to like a product · tap the store avatar to visit that store.",
    "Tap <b>Follow for New Product &amp; Discount Alerts</b> on a store — every drop lands in your <i class=\'ph-duotone ph-bell-ringing\'></i> bell.",
    "Use <b>Smart Search</b> above the grid (try jollof, wig or powerbank) and the ₦ price filters." ] },
  vendor: { title: "🏪 Vendor Studio Quick Help", tips: [
    "Open your studio from <i class=\'ph-bold ph-list\'></i> Menu → <b>Manage My Store</b>, or the big + button on mobile.",
    "Add products one by one: up to 10 free photos, a video, colours/variants and a description.",
    "Mark items <b>Out of Stock</b> or set a <b>% discount</b> — followers get pinged automatically.",
    "Share your <b>Store Link</b> on WhatsApp status — it deep-links straight into your store.",
    "First store is 100% FREE · extra stores &amp; a 2nd address cost ₦1,000." ] },
  events: { title: "<i class=\'ph-duotone ph-confetti\'></i> Pulse Quick Help", tips: [
    "Official campus updates are pinned at the top — tap any event for date, venue and details.",
    "Any signed-in student can publish an event under Student &amp; Campus Events for free.",
    "Check back every Friday — the campus calendar lives here." ] },
  study: { title: "<i class=\'ph-duotone ph-graduation-cap\'></i> Study Hub Quick Help", tips: [
    "Practice <b>timed CBTs</b> with instant grading — perfect for MTH and GST prep.",
    "Browse solved <b>PDFs by department</b> — free once you sign up.",
    "<b>Donate a PDF</b> you already have and earn VIP donor credit.",
    "Set <b>Study &amp; Tutorial Alerts</b> to get nudged before class.",
    "Campus tutorials are coming soon. Tutors can open the private setup studio from their account." ] },
  map: { title: "<i class=\'ph-duotone ph-map-trifold\'></i> Map Quick Help", tips: [
    "Switch between <b>Satellite</b> and <b>Simple</b> views up top.",
    "Tap any pin — stalls, faculties, hostels, clinic — for one-tap walking directions.",
    "Use <b><i class=\'ph-fill ph-map-pin\'></i> Near Me</b> to GPS-detect the nearest landmarks." ] },
  keke: { title: "🛵 Keke Quick Help", tips: [
    "Keke Dispatch is coming soon — tap <b>Join the Waitlist</b> to be first in line.",
    "For now, order straight from vendors via WhatsApp and arrange delivery privately." ] },
  admin: { title: "<i class=\'ph-fill ph-crown\'></i> Admin Console Quick Help", tips: [
    "Tabs: Stores &amp; Products · Reviews · Events &amp; Ads · PDFs &amp; CBTs · Users &amp; Launch.",
    "Tap the big <b>stat cards</b> at the top (Stores, Products, Users…) to drill in and manage directly.",
    "Tap <b>Sync Cloud</b> to push every edit to all browsers and phones.",
    "The About story and donate bank account save from the Admin / Payments panels and now sync everywhere.",
    "Users tab: copy all emails, broadcast studio, edit roles, promote, ban/unban." ] },
  auth: { title: "<i class=\'ph-duotone ph-user\'></i> Account Quick Help", tips: [
    "Your role badge (Student · Vendor · Admin) shows on this page.",
    "Tap <b>Edit My Profile</b> to update name, department, level &amp; WhatsApp number.",
    "Change your password here — forgotten it? Use <b>Forgot Password</b> on the sign-in screen.",
    "Your stores, likes, follows and saved items stay linked to this account." ] }
};
