export function seedUsers() { return []; }

export function seedVendors() { return []; }

export function seedEvents() { return []; }

export function seedAds() { return []; }

export function seedPdfs() {
  return [
    { id: "pq1", code: "PHY 202 / 301", department: "Physics", title: "Quantum Mechanics Solved Vault & Notes", year: "2021 - 2026", pages: "42 Pages · PDF", donor: "Olayemi Henry · Physics", fileUrl: "",
      photoUrl: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80",
      snippet: "Q1: State the time-independent Schrodinger wave equation for a particle in a 1D box of length L and derive the quantized energy eigenvalues En = n²h² / (8mL²)..." },
    { id: "pq2", code: "GST 222 / 311", department: "GST / General Studies", title: "Entrepreneurship & Peace Studies Complete PDF Bank", year: "2020 - 2026", pages: "180 Questions · PDF", donor: "De-Ade Academics", fileUrl: "",
      photoUrl: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=600&q=80",
      snippet: "Q14: Which of the following best describes a Lean Minimum Viable Product (MVP) strategy for student founders? Answer: Building a core functional product to test market demand..." },
    { id: "pq3", code: "MTH 101 / 102", department: "Mathematics & Statistics", title: "Calculus & Algebra Solved Past Questions", year: "2019 - 2026", pages: "64 Pages · PDF", donor: "De-Ade Academics", fileUrl: "",
      photoUrl: "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=600&q=80",
      snippet: "Step-by-step solved UniAbuja MTH 101 & 102 past exam questions covering Mathematical Induction, Binomial Theorem, Complex Numbers, Limits, Differentiation & Integration." },
    { id: "pq4", code: "CSC 201 / 204", department: "Computer Science", title: "Data Structures, Algorithms & Python Programming Handout", year: "2023 - 2026", pages: "55 Pages · PDF", donor: "Chukwuemeka Daniel · Computer Science", fileUrl: "",
      photoUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80",
      snippet: "Solved past questions on Big-O complexity, linked lists, binary search trees, sorting algorithms, and object-oriented Python." }
  ];
}

export function seedQuizzes() {
  return [
    { id: "cbt1", courseCode: "MTH 101 / 102", title: "Algebra, Trigonometry & Calculus Class CBT", author: "De-Ade Academics", durationMins: 5, questions: [
      { q: "Find the derivative d/dx of f(x) = 3x² + 5x - 7.", options: ["6x + 5", "3x + 5", "6x - 7", "x³ + 5x²"], answerIdx: 0, explanation: "Using the power rule d/dx(axⁿ) = n·axⁿ⁻¹: d/dx(3x²) = 6x and d/dx(5x) = 5." },
      { q: "If a quadratic equation x² - 5x + 6 = 0 has roots α and β, what is α + β?", options: ["−6", "5", "−5", "6"], answerIdx: 1, explanation: "For ax² + bx + c = 0, the sum of roots α + β = -b/a = -(-5)/1 = 5." },
      { q: "Evaluate the limit: lim (x → 2) of (x² - 4) / (x - 2).", options: ["0", "2", "4", "Undefined"], answerIdx: 2, explanation: "Factor (x² - 4) as (x - 2)(x + 2). Cancel (x - 2) to get x + 2 = 2 + 2 = 4." }
    ] },
    { id: "cbt2", courseCode: "GST 222 / 311", title: "Entrepreneurship, Peace & Conflict CBT Drill", author: "De-Ade Academics", durationMins: 5, questions: [
      { q: "Which of the following best describes a Minimum Viable Product (MVP) in campus entrepreneurship?", options: ["The most expensive product in a store", "A launch version with core features built to test real customer demand", "A product sold only during convocation", "A government grant document"], answerIdx: 1, explanation: "An MVP is a lean version of a product released to validate real user demand with minimal capital." },
      { q: 'In conflict resolution, "Mediation" involves:', options: ["A neutral third party helping disputants reach a voluntary agreement", "Forcing one party to leave school", "Ignoring the conflict until exams start", "Litigation in the Supreme Court"], answerIdx: 0, explanation: "Mediation uses an impartial third-party mediator to facilitate a mutually acceptable resolution." }
    ] },
    { id: "cbt3", courseCode: "PHY 101 / 202", title: "Mechanics, Waves & Quantum Physics CBT", author: "De-Ade Academics", durationMins: 5, questions: [
      { q: "What is the SI unit of Planck's constant (h)?", options: ["Joule-second (J·s)", "Newton per meter (N/m)", "Watt (W)", "Volt-ampere"], answerIdx: 0, explanation: "From E = hf, h = E/f which has units of Joules divided by 1/seconds = Joule-second (J·s)." },
      { q: "A body of mass 4 kg accelerates at 3 m/s². What is the net force acting on it?", options: ["7 N", "12 N", "1.33 N", "24 N"], answerIdx: 1, explanation: "By Newton's Second Law, F = ma = 4 kg × 3 m/s² = 12 N." }
    ] }
  ];
}

export const DEFAULT_TUTOR_PROFILE = {
  profileVersion: 2,
  title: "Campus Tutorials",
  alias: "De-Ade Campus Tutorials",
  specialty: "",
  currentVenueStatus: "",
  desc: "",
  courses: [],
  phone: "",
  youtubeChannelUrl: "",
  youtubeVideos: [],
  packages: [],
  publishLive: false
};

export const DEFAULT_ABOUT = "De-Ade (Digital Adelabu) was built for the University of Abuja community so student entrepreneurs, Adelabu market stalls, campus tutors, and Keke riders can connect in one place.\n\nOur vision is to put the entire campus market right in your pocket so students can discover products back-to-back, watch product videos, get instant alerts when stores drop new products or discounts, browse verified campus events, and study offline with zero data.\n\nBuilt by students, for students. 🇳🇬";

export const DEFAULT_SUG_SLIDES = [];

export const DEFAULT_PULSE_NOTICES = [];

export const DEFAULT_PULSE_POLLS = [];
