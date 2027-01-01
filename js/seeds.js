import { DEFAULT_ORDER_WA, DEMO_SAMPLE_VIDEO } from "./config.js";

export function seedUsers() { return []; }

export function seedVendors() {
  return [
    {
      id: "v1", name: "Mama T Adelabu Jollof", category: "Food", verified: false,
      location: "Adelabu Market, Stall 14", address2: "Permanent Site Hostel Gate (Evening Spot)",
      lat: 8.9793, lng: 7.1786, rating: "4.9", followers: 343, ownerId: null,
      coverUrl: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80",
      avatarUrl: "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=400&q=80",
      photoUrl: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80",
      desc: "Famous Adelabu Stall 14 kitchen serving hot smoky party jollof, fried rice, plantain, and peppered turkey across UniAbuja.",
      phone: DEFAULT_ORDER_WA,
      reviews: [
        { user: "Wonuola", stars: 5, text: "The smoky party jollof and turkey arrived hot at Female Hostel." },
        { user: "Tede", stars: 5, text: "Best portion size in Adelabu right now." }
      ],
      catalog: [
        { id: "p1", name: "Smoky Party Jollof + Turkey", price: 2500, oldPrice: null, discountPct: 0, outOfStock: false, likes: 42,
          tags: "hungry lunch dinner food rice chop eat jollof turkey",
          img: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80",
          gallery: [
            "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80"
          ],
          videoUrl: DEMO_SAMPLE_VIDEO, hasVideo: true,
          variants: ["Spicy Peppered Turkey", "Grilled Chicken Combo", "Extra Plantain + Beef"],
          prodDesc: "Firewood-smoked Nigerian party jollof rice served hot with sweet fried plantain (dodo), coleslaw, and a jumbo piece of peppered turkey.",
          prodReviews: [
            { user: "Wonuola", stars: 5, text: "The turkey was huge and the jollof had that real smoky party taste." },
            { user: "Rowland", stars: 5, text: "Ordered the Extra Plantain combo, 10/10." }
          ] },
        { id: "p2", name: "Special Fried Rice + Grilled Chicken", price: 2800, oldPrice: null, discountPct: 0, outOfStock: false, likes: 29,
          tags: "hungry lunch dinner food rice chicken eat",
          img: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80",
          gallery: ["https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80"],
          videoUrl: "", hasVideo: false,
          variants: ["Regular Portion", "Jumbo Bowl + Salad", "Half & Half (Jollof + Fried)"],
          prodDesc: "Rich basmati fried rice loaded with liver, sweet corn, green peas, and flame-grilled chicken.",
          prodReviews: [{ user: "Tede", stars: 5, text: "The Half & Half option is elite." }] }
      ]
    },
    {
      id: "v2", name: "LuxeHair by Sandra", category: "Wigs & beauty", verified: false,
      location: "Permanent Site Female Hostel Block B", address2: "", lat: 8.9829, lng: 7.1764,
      rating: "4.8", followers: 289, ownerId: null,
      coverUrl: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80",
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
      photoUrl: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80",
      desc: "Student-friendly luxury hair studio in Permanent Site Hostel. Bone straight revamping, frontal installations, and bounce closure wigs.",
      phone: DEFAULT_ORDER_WA,
      reviews: [{ user: "Jadesola", stars: 5, text: "Revamped my old wig and made it look brand new for departmental dinner." }],
      catalog: [
        { id: "p3", name: "12-Inch Bounce Closure Wig", price: 24000, oldPrice: 28000, discountPct: 15, outOfStock: false, likes: 64,
          tags: "hair salon wig babe beauty party dress",
          img: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80",
          gallery: [
            "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=600&q=80"
          ],
          videoUrl: DEMO_SAMPLE_VIDEO, hasVideo: true,
          variants: ["Natural Black (1B)", "Honey Blonde Highlight", "Burgundy Wine (99J)"],
          prodDesc: "100% virgin human hair blend 12-inch piano bounce wig with pre-plucked 4x4 HD lace closure. Ready to wear out of the box.",
          prodReviews: [
            { user: "Jadesola", stars: 5, text: "The Burgundy Wine (99J) color looks so rich in sunlight." },
            { user: "Glory", stars: 5, text: "Super soft and zero shedding." }
          ] },
        { id: "p4", name: "Wig Revamping + Conditioning", price: 6000, oldPrice: null, discountPct: 0, outOfStock: false, likes: 31,
          tags: "hair salon revamp wash beauty",
          img: "https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=600&q=80",
          gallery: ["https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=600&q=80"],
          videoUrl: "", hasVideo: false,
          variants: ["Bone Straight Flat-Iron", "Body Wave Curls", "Deep Wash + Lace Tint"],
          prodDesc: "Bring your old tangled wigs back to life with deep steam conditioning, frontal knots bleaching, and salon styling.",
          prodReviews: [{ user: "Wonuola", stars: 5, text: "My wig came back smelling amazing." }] }
      ]
    },
    {
      id: "v3", name: "Odafe Studio & Visuals", category: "Tech & design", verified: false,
      location: "Campus Creators Academy Studio", address2: "Faculty of Arts Media Desk", lat: 8.9784, lng: 7.1798,
      rating: "5.0", followers: 199, ownerId: null,
      coverUrl: "https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=900&q=80",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
      photoUrl: "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=600&q=80",
      desc: "Official graphic design and branding studio for UniAbuja student entrepreneurs, campus shows, and departmental executives.",
      phone: DEFAULT_ORDER_WA,
      reviews: [{ user: "Jerry", stars: 5, text: "Delivered our orientation flyer in less than 12 hours." }],
      catalog: [
        { id: "p5", name: "Campus Event Flyer Design", price: 7000, oldPrice: null, discountPct: 0, outOfStock: false, likes: 38,
          tags: "graphics poster party flyer design logo show",
          img: "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=600&q=80",
          gallery: [
            "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=600&q=80"
          ],
          videoUrl: "", hasVideo: false,
          variants: ["Instagram 4:5 Portrait", "WhatsApp Status 9:16 + Square", "Print-Ready A3 Poster"],
          prodDesc: "High-converting church, dinner, party, or business promo flyer delivered in crisp 4K resolution with 2 free revisions.",
          prodReviews: [{ user: "Jerry", stars: 5, text: "Cleanest typography on campus." }] },
        { id: "p6", name: "Full Brand Identity & Logo", price: 15000, oldPrice: null, discountPct: 0, outOfStock: false, likes: 27,
          tags: "graphics business brand logo startup",
          img: "https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=600&q=80",
          gallery: ["https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=600&q=80"],
          videoUrl: "", hasVideo: false,
          variants: ["Minimalist Monogram", "3D Mockup + T-Shirt Pack", "Full Social Media Kit"],
          prodDesc: "Complete startup logo package including transparent PNGs, vector SVG source files, color palette, and T-shirt/bag mockups.",
          prodReviews: [{ user: "Henny", stars: 5, text: "The negative space bag cutout was fire." }] }
      ]
    },
    {
      id: "v4", name: "T-Man Crispy Reels", category: "Tech & design", verified: false,
      location: "Mini Campus / Gwagwalada", address2: "", lat: 8.9434, lng: 7.0818,
      rating: "4.9", followers: 164, ownerId: null,
      coverUrl: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=900&q=80",
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
      photoUrl: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=600&q=80",
      desc: "60fps mobile videography shoots, TikTok transitions, and high-retention IG Reel editing for campus creators.",
      phone: DEFAULT_ORDER_WA,
      reviews: [{ user: "Glory", stars: 5, text: "My product reel hit 15k views after T-Man edited the captions." }],
      catalog: [
        { id: "p7", name: "Viral TikTok & IG Reel Edit", price: 7000, oldPrice: null, discountPct: 0, outOfStock: false, likes: 45,
          tags: "video shoot reel tiktok edit content creator",
          img: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=600&q=80",
          gallery: ["https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=600&q=80"],
          videoUrl: DEMO_SAMPLE_VIDEO, hasVideo: true,
          variants: ["30s Fast-Cut + Captions", "60s Storytime + Sound FX", "On-Campus Shoot + Edit"],
          prodDesc: "Send your raw clips and get a color-graded 60fps vertical video with animated captions and sound risers.",
          prodReviews: [{ user: "Glory", stars: 5, text: "Turnaround time was super fast." }] }
      ]
    },
    {
      id: "v5", name: "CrunchBox Snacks", category: "Food", verified: false,
      location: "Faculty of Science (SLT) Walkway", address2: "", lat: 8.9816, lng: 7.1819,
      rating: "4.7", followers: 93, ownerId: null,
      coverUrl: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80",
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
      photoUrl: "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=600&q=80",
      desc: "Crunchy milky chin-chin and spiced coated peanuts made fresh daily for lectures and night class.",
      phone: DEFAULT_ORDER_WA,
      reviews: [{ user: "Basit", stars: 5, text: "Saved me during 3-hour Physics lectures." }],
      catalog: [
        { id: "p8", name: "Jumbo Jar Milky Chin-Chin", price: 2000, oldPrice: null, discountPct: 0, outOfStock: false, likes: 33,
          tags: "hungry snack chop chin-chin peanuts study",
          img: "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=600&q=80",
          gallery: ["https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&w=600&q=80"],
          videoUrl: "", hasVideo: false,
          variants: ["Vanilla Milky Jar", "Cinnamon Nutmeg Jar", "Student Pouch Pack"],
          prodDesc: "Rich, crunchy, non-oily milky chin-chin sealed in an airtight reusable jar for hostel study sessions.",
          prodReviews: [{ user: "Basit", stars: 5, text: "Not hard at all, super crunchy and milky." }] },
        { id: "p11", name: "Spiced Coated Peanuts Tub", price: 1200, oldPrice: null, discountPct: 0, outOfStock: false, likes: 19,
          tags: "hungry snack chop peanuts study",
          img: "https://images.unsplash.com/photo-1567892737950-30c4db37cd89?auto=format&fit=crop&w=600&q=80",
          gallery: ["https://images.unsplash.com/photo-1567892737950-30c4db37cd89?auto=format&fit=crop&w=600&q=80"],
          videoUrl: "", hasVideo: false,
          variants: ["Honey Roasted", "Suya Pepper Spice"],
          prodDesc: "Crunchy Burger-style coated groundnuts roasted fresh every morning.", prodReviews: [] }
      ]
    },
    {
      id: "v6", name: "Emmy Gadget Hub", category: "Gadgets", verified: false,
      location: "Adelabu Plaza, Block B", address2: "Mini Campus Gate Kiosk 4", lat: 8.9787, lng: 7.1793,
      rating: "4.9", followers: 215, ownerId: null,
      coverUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80",
      avatarUrl: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80",
      photoUrl: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=600&q=80",
      desc: "Original 20,000mAh powerbanks, fast Type-C cords, LED ring lights, and wireless lapel microphones with campus warranty.",
      phone: DEFAULT_ORDER_WA,
      reviews: [{ user: "Kojo", stars: 5, text: "Powerbank charges my phone 4 times when NEPA takes light." }],
      catalog: [
        { id: "p9", name: "20,000mAh Fast Powerbank", price: 16500, oldPrice: null, discountPct: 0, outOfStock: false, likes: 51,
          tags: "battery dead charge nepa light phone gadget powerbank",
          img: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=600&q=80",
          gallery: [
            "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=600&q=80"
          ],
          videoUrl: DEMO_SAMPLE_VIDEO, hasVideo: true,
          variants: ["Matte Black (22.5W)", "Forest Green Edition", "Arctic White"],
          prodDesc: "Heavy-duty 20,000mAh PD fast-charging powerbank with built-in Type-C & iPhone cables and LED percentage display.",
          prodReviews: [{ user: "Kojo", stars: 5, text: "Charges my Samsung from 0 to 100 in less than an hour." }] },
        { id: "p10", name: "Wireless Creator Lapel Mic", price: 8500, oldPrice: null, discountPct: 0, outOfStock: false, likes: 24,
          tags: "phone audio mic video shoot creator gadget",
          img: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=600&q=80",
          gallery: ["https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=600&q=80"],
          videoUrl: "", hasVideo: false,
          variants: ["Type-C (Android / iPhone 15+)", "Lightning (iPhone 11-14)", "Dual Mic (2 Transmitters)"],
          prodDesc: "Plug-and-play noise-cancelling wireless clip microphone for recording crystal clear TikToks and vlogs around noisy campus.",
          prodReviews: [{ user: "T-Man", stars: 5, text: "Blocks out generator noise completely." }] }
      ]
    }
  ];
}

export function seedEvents() {
  return [
    { id: "e2", title: "SUG Orientation & Academic Excellence Summit", category: "Educational", tag: "SUG Official", isSugOfficial: true, date: "Mon, Nov 16, 2026", time: "10:00 AM WAT", venue: "Convocation Square / Main Auditorium", price: "FREE Entry", views: 0,
      volunteersNeeded: ["Ushering", "Protocol", "Logistics / Welfare"], organizerPhone: DEFAULT_ORDER_WA, flyerRatio: "4/5", creatorId: "usr_sug", creatorEmail: "sug@de-ade.app", createdByMe: false,
      desc: "Official University of Abuja Student Union Government (SUG) orientation seminar for 100L to 400L students covering CBT exam strategies, CGPA calculation, scholarship opportunities, and campus safety.",
      photoUrl: "https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=600&q=80" },
    { id: "e1", title: "Physical Sciences Tech & Career Mixer", category: "Tech/Career", tag: "Tech/Career", isSugOfficial: false, date: "Fri, Nov 13, 2026", time: "4:00 PM WAT", venue: "SLT Auditorium, Main Campus", price: "FREE Entry", views: 0,
      volunteersNeeded: ["Media / Photography", "Content Creators", "Protocol", "Sound & Technical"], organizerPhone: DEFAULT_ORDER_WA, flyerRatio: "4/5", creatorId: null, creatorEmail: "", createdByMe: false,
      desc: "Hands-on campus workshop covering AI product photography, mobile videography, remote tech internships, and student startup networking. Refreshments provided for early attendees.",
      photoUrl: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=600&q=80" },
    { id: "e3", title: "Adelabu Student Founders & Business Fair", category: "Business", tag: "Business", isSugOfficial: false, date: "Thu, Nov 19, 2026", time: "12:00 PM WAT", venue: "Adelabu Market Walkway & SUB", price: "FREE Entry", views: 0,
      volunteersNeeded: ["Content Creators", "Media / Photography", "Ushering"], organizerPhone: DEFAULT_ORDER_WA, flyerRatio: "4/5", creatorId: null, creatorEmail: "", createdByMe: false,
      desc: "Live exhibition of top student-owned brands on De-Ade! Come sample food stalls, test gadgets, book wig revamps at 20% discount, and learn how to scale your campus hustle.",
      photoUrl: "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=600&q=80" },
    { id: "e4", title: "Inter-Faculty Champions Cup Final", category: "Sports", tag: "Sports", date: "Sat, Nov 21, 2026", time: "3:00 PM WAT", venue: "Main Sports Complex", price: "₦500 Regular", views: 0,
      volunteersNeeded: ["Media / Photography", "Logistics / Welfare", "Protocol"], organizerPhone: DEFAULT_ORDER_WA, flyerRatio: "4/5", creatorId: null, creatorEmail: "", createdByMe: false,
      desc: "Final football showdown between Physical Sciences and Management Sciences followed by medal presentation and jersey giveaways.",
      photoUrl: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=600&q=80" },
    { id: "e5", title: "All-Campus Worship & Exam Success Night", category: "Religious", tag: "Religious", date: "Sun, Nov 22, 2026", time: "5:00 PM WAT", venue: "Main Auditorium, Permanent Site", price: "FREE Entry", views: 0,
      volunteersNeeded: ["Instrumentalists", "Ushering", "Protocol", "Sound & Technical", "Media / Photography"], organizerPhone: DEFAULT_ORDER_WA, flyerRatio: "4/5", creatorId: null, creatorEmail: "", createdByMe: false,
      desc: "Powerful inter-denominational campus praise, worship, and prayer night ahead of semester exams featuring joint campus mass choir and guest ministers.",
      photoUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80" },
    { id: "e6", title: "Freshers Welcome & Afro-Fusion Social Night", category: "Social", tag: "Social", date: "Fri, Nov 27, 2026", time: "6:00 PM WAT", venue: "SUB Open Arena", price: "₦1,000 Regular", views: 0,
      volunteersNeeded: ["Protocol", "Content Creators", "Stage Management", "Ushering"], organizerPhone: DEFAULT_ORDER_WA, flyerRatio: "4/5", creatorId: null, creatorEmail: "", createdByMe: false,
      desc: "Campus social mixer featuring live student performances, comedy, red carpet interviews, food vendors, and games.",
      photoUrl: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=600&q=80" }
  ];
}

export function seedAds() {
  return [
    { id: "ad1", type: "product", vendorId: "v2", prodId: "p3", badge: "15% OFF DEAL", title: "12-Inch Bounce Closure Wig", sub: "LuxeHair by Sandra · Hostel Block B", priceText: "₦24,000", img: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80" },
    { id: "ad2", type: "product", vendorId: "v1", prodId: "p1", badge: "HOT LUNCH AD", title: "Smoky Party Jollof + Turkey", sub: "Mama T Adelabu Jollof · Stall 14", priceText: "₦2,500", img: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80" },
    { id: "ad3", type: "event", eventId: "e1", badge: "PULSE EVENT", title: "Physical Sciences Tech Mixer", sub: "Fri, Nov 13 · SLT Auditorium", priceText: "FREE ENTRY", img: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=600&q=80" },
    { id: "ad4", type: "product", vendorId: "v6", prodId: "p9", badge: "NEPA SAVER", title: "20,000mAh Fast Powerbank", sub: "Emmy Gadget Hub · Adelabu Plaza", priceText: "₦16,500", img: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=600&q=80" },
    { id: "ad5", type: "product", vendorId: "v3", prodId: "p5", badge: "CREATOR PROMO", title: "24-Hr Express Event Flyer", sub: "Odafe Studio & Visuals", priceText: "₦7,000", img: "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=600&q=80" }
  ];
}

export function seedPdfs() {
  return [
    { id: "pq1", code: "PHY 202 / 301", department: "Physics", title: "Quantum Mechanics Solved Vault & Notes", year: "2021 - 2026", pages: "42 Pages · PDF", donor: "Olayemi Henry · Physics", fileUrl: "",
      photoUrl: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80",
      snippet: "Q1: State the time-independent Schrodinger wave equation for a particle in a 1D box of length L and derive the quantized energy eigenvalues En = n²h² / (8mL²)..." },
    { id: "pq2", code: "GST 222 / 311", department: "GST / General Studies", title: "Entrepreneurship & Peace Studies Complete PDF Bank", year: "2020 - 2026", pages: "180 Questions · PDF", donor: "SUG Academic Committee", fileUrl: "",
      photoUrl: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=600&q=80",
      snippet: "Q14: Which of the following best describes a Lean Minimum Viable Product (MVP) strategy for student founders? Answer: Building a core functional product to test market demand..." },
    { id: "pq3", code: "MTH 101 / 102", department: "Mathematics & Statistics", title: "Stevematics Calculus & Algebra Solved Past Questions", year: "2019 - 2026", pages: "64 Pages · PDF", donor: "Our Brand Ambassador for Academics", fileUrl: "",
      photoUrl: "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=600&q=80",
      snippet: "Step-by-step solved UniAbuja MTH 101 & 102 past exam questions covering Mathematical Induction, Binomial Theorem, Complex Numbers, Limits, Differentiation & Integration." },
    { id: "pq4", code: "CSC 201 / 204", department: "Computer Science", title: "Data Structures, Algorithms & Python Programming Handout", year: "2023 - 2026", pages: "55 Pages · PDF", donor: "Chukwuemeka Daniel · Computer Science", fileUrl: "",
      photoUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80",
      snippet: "Solved past questions on Big-O complexity, linked lists, binary search trees, sorting algorithms, and object-oriented Python." }
  ];
}

export function seedQuizzes() {
  return [
    { id: "cbt1", courseCode: "MTH 101 / 102", title: "Algebra, Trigonometry & Calculus Class CBT", author: "Our Brand Ambassador for Academics", durationMins: 5, questions: [
      { q: "Find the derivative d/dx of f(x) = 3x² + 5x - 7.", options: ["6x + 5", "3x + 5", "6x - 7", "x³ + 5x²"], answerIdx: 0, explanation: "Using the power rule d/dx(axⁿ) = n·axⁿ⁻¹: d/dx(3x²) = 6x and d/dx(5x) = 5." },
      { q: "If a quadratic equation x² - 5x + 6 = 0 has roots α and β, what is α + β?", options: ["−6", "5", "−5", "6"], answerIdx: 1, explanation: "For ax² + bx + c = 0, the sum of roots α + β = -b/a = -(-5)/1 = 5." },
      { q: "Evaluate the limit: lim (x → 2) of (x² - 4) / (x - 2).", options: ["0", "2", "4", "Undefined"], answerIdx: 2, explanation: "Factor (x² - 4) as (x - 2)(x + 2). Cancel (x - 2) to get x + 2 = 2 + 2 = 4." }
    ] },
    { id: "cbt2", courseCode: "GST 222 / 311", title: "Entrepreneurship, Peace & Conflict CBT Drill", author: "Our Brand Ambassador for Academics", durationMins: 5, questions: [
      { q: "Which of the following best describes a Minimum Viable Product (MVP) in campus entrepreneurship?", options: ["The most expensive product in a store", "A launch version with core features built to test real customer demand", "A product sold only during convocation", "A government grant document"], answerIdx: 1, explanation: "An MVP is a lean version of a product released to validate real user demand with minimal capital." },
      { q: 'In conflict resolution, "Mediation" involves:', options: ["A neutral third party helping disputants reach a voluntary agreement", "Forcing one party to leave school", "Ignoring the conflict until exams start", "Litigation in the Supreme Court"], answerIdx: 0, explanation: "Mediation uses an impartial third-party mediator to facilitate a mutually acceptable resolution." }
    ] },
    { id: "cbt3", courseCode: "PHY 101 / 202", title: "Mechanics, Waves & Quantum Physics CBT", author: "Our Brand Ambassador for Academics", durationMins: 5, questions: [
      { q: "What is the SI unit of Planck's constant (h)?", options: ["Joule-second (J·s)", "Newton per meter (N/m)", "Watt (W)", "Volt-ampere"], answerIdx: 0, explanation: "From E = hf, h = E/f which has units of Joules divided by 1/seconds = Joule-second (J·s)." },
      { q: "A body of mass 4 kg accelerates at 3 m/s². What is the net force acting on it?", options: ["7 N", "12 N", "1.33 N", "24 N"], answerIdx: 1, explanation: "By Newton's Second Law, F = ma = 4 kg × 3 m/s² = 12 N." }
    ] }
  ];
}

export const DEFAULT_TUTOR_PROFILE = {
  title: "Our Brand Ambassador for Academics",
  alias: "Stevematics Academic Hub",
  badge: "<i class=&quot;ph-duotone ph-graduation-cap&quot;></i> OFFICIAL ACADEMIC BRAND AMBASSADOR",
  specialty: "100L to 400L Maths, Calculus, Statistics, Physics & CBT Exam Mastery",
  currentVenueStatus: "SLT Hall 2 / Central Library Tutorial Wing · Today 4:00 PM WAT",
  followersCount: 418, normalRate: 20000, appDiscountRate: 10000,
  desc: "Verified De-Ade Academic Brand Ambassador coaching UniAbuja students to 5.00 GPAs. Book through De-Ade to get 50% OFF semester tutorials (₦10,000 instead of ₦20,000).",
  phone: DEFAULT_ORDER_WA,
  youtubeChannelUrl: "https://www.youtube.com/@Stevematics",
  youtubeVideos: [
    { id: "yt1", title: "MTH 101 / 102: Calculus, Limits & Differentiation Crash Course", url: "https://www.youtube.com/results?search_query=calculus+limits+tutorial" },
    { id: "yt2", title: "How to Score a 5.0 GPA in UniAbuja CBT & Written Exams", url: "https://www.youtube.com/results?search_query=engineering+mathematics+tutorial" }
  ],
  packages: [
    { name: "Full Semester Tutorial Pass (De-Ade 50% Off Deal · normally ₦20,000)", price: 10000 },
    { name: "1-on-1 Intensive Exam Prep Session", price: 3000 },
    { name: "Past Question & CBT Walkthrough Bootcamp", price: 2000 }
  ],
  testimonials: [
    { id: "tm1", studentName: "Chukwuemeka Daniel", dept: "Computer Science", level: "200L", gpaText: "5.00 GPA (First Class)", stars: 5,
      comment: "Before joining the Ambassador's tutorial classes and practicing his CBT questions, MTH 101 & PHY 102 looked impossible. My semester result came out straight A's!",
      resultImg: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=700&q=80", time: "Verified Result Slip" },
    { id: "tm2", studentName: "Aisha Bello", dept: "Economics", level: "300L", gpaText: "4.88 CGPA · A in Quantitative Methods", stars: 5,
      comment: "His step-by-step breakdown and YouTube revision links made Statistics and Calculus effortless. Best tutor on campus, hands down.",
      resultImg: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=700&q=80", time: "Verified Result Slip" }
  ]
};

export const DEFAULT_ABOUT = "De-Ade (Digital Adelabu) was built for the University of Abuja community so student entrepreneurs, Adelabu market stalls, campus tutors, and Keke riders can connect in one place.\n\nOur vision is to put the entire campus market right in your pocket so students can discover products back-to-back, watch product videos, get instant alerts when stores drop new products or discounts, browse verified campus events, and study offline with zero data.\n\nBuilt by students, for students. 🇳🇬";

export const DEFAULT_SUG_SLIDES = [
  { id: "sugslide_seed_1", kicker: "UNIA Sports", title: "UniAbuja Inter-Faculty Sports Day & Athletics Trials", img: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=78", body: "Come rep your faculty and feel the campus pride! This spotlight brings together football, basketball, volleyball, table tennis and track athletics in one big day of trials and fixtures.\n\nProgramme highlights:\n• 9:00 AM — Opening march-past & warm-up at the Main Bowl\n• 10:00 AM — 100m, 200m & relay heats (track)\n• 12:00 PM — Faculty football knockout fixtures\n• 2:30 PM — Basketball & volleyball court games\n• 4:30 PM — Table tennis finals & medal presentation\n\nWho can participate: all registered UniAbuja students (bring your valid student ID). Team captains should submit squad lists at the Sports Desk 30 minutes before each fixture. Spectators are welcome — come cheer loud! For trials, registration and team enquiries, contact the SUG Sports Desk on WhatsApp.", date: "Sat, Nov 28, 2026", time: "9:00 AM – 5:00 PM WAT", venue: "University Main Sports Complex, Gwagwalada", price: "FREE Entry", phone: DEFAULT_ORDER_WA },
  { id: "sugslide_seed_2", kicker: "Student Life", title: "Student Affairs & SUG Welfare Desk — Help & Services Day", img: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=78", body: "A one-stop welfare day for every UniAbuja student. The SUG Welfare Committee and the Student Affairs Office will be on ground to sort issues, answer questions and point you to the right services.\n\nServices & support available:\n• Hostel allocation enquiries & appeal guidance\n• Scholarship, bursary and financial-aid information\n• Student ID card renewal & replacement steps\n• Campus shuttle schedules (Gwagwalada ↔ Ido Mini Campus)\n• Counselling referrals & general student support\n\nWhat to bring: your student ID, admission letter and any receipts/documents related to your enquiry. Walk in, take a number, and you’ll be attended to in order. For urgent welfare concerns, message the SUG Welfare Desk on WhatsApp.", date: "Wed, Nov 25, 2026", time: "10:00 AM – 4:00 PM WAT", venue: "Student Affairs Office, Admin Block, Gwagwalada Main Campus", price: "FREE for all students", phone: DEFAULT_ORDER_WA },
  { id: "sugslide_seed_3", kicker: "Academics", title: "Faculties & Courses — Registration & Exam Prep Clinic", img: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=78", body: "Get your academics in order before deadlines hit. Faculty reps and the SUG Academic Committee will run a hands-on clinic to help you navigate portals, timetables and exam preparation.\n\nWhat’s covered:\n• Course registration & add/drop guidance (step-by-step)\n• How to find lecture timetables and departmental handbooks\n• Exam timetable walk-through and results-portal tips\n• Past-question & study-resource pointers per faculty\n• Q&A with faculty representatives\n\nCome with your student portal login details (keep your password private) and a list of your courses. Laptops/phones are welcome so you can sort things on the spot. For academic enquiries, reach the SUG Academic Committee on WhatsApp.", date: "Mon, Nov 23, 2026", time: "11:00 AM – 3:00 PM WAT", venue: "Faculty of Social Sciences Lecture Theatre, Gwagwalada", price: "FREE Entry", phone: DEFAULT_ORDER_WA }
];

export const DEFAULT_PULSE_NOTICES = [
  { id: "notice_seed_1", title: "Convocation 2026 Registration Desk Opens", body: "All 2026 graduands: bring admission letter, payment receipts and passport photographs to the SUG Secretariat Desk at the SUB Complex, Gwagwalada Main Campus, Nov 16–20, 10:00 AM – 4:00 PM daily. Late registration attracts a fine.", by: "SUG Executive Council", at: Date.now() - 86400000 },
  { id: "notice_seed_2", title: "Hostel Allocation Appeals Close Friday", body: "Hostel allocation appeals close this Friday. Visit the SUG Secretariat with your original receipts and ID card. The campus shuttle to Ido Mini Campus resumes Monday 7:00 AM.", by: "SUG Executive Council", at: Date.now() - 43200000 }
];

export const DEFAULT_PULSE_POLLS = [
  { id: "poll_seed_1", q: "Should the SUG publish monthly faculty-rep allowances & expenses?", options: ["Yes — full transparency", "Maybe — publish from next semester", "No — keep it private"], votes: [86, 41, 19], closesAt: "Nov 27, 2026", active: true }
];
