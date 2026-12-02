// =========================================================================
// NMMS MASTER HUB CONFIGURATION & BILINGUAL (ENGLISH / TAMIL) ENGINE
// Edit this ONE file on GitHub (even from mobile!) to update all 107 quizzes
// =========================================================================

window.NMMS_CONFIG = {
  CLOUD_API_URL: "https://script.google.com/macros/s/AKfycbzTZuboy8c29rPzs-7vqSjgDH5eeGfmGfkv_1zGxN-E1DcHyTobuUYn7LyKDWjtmbnP/exec",
  MAT_URL: "https://tsrama6-lgtm.github.io/mat/",
  SOCIAL7_URL: "https://tsrama6-lgtm.github.io/NMMSVIISOCIAL/",
  MATHS_URL: "",
  PYQ_URL: "",
  MOCK_URL: "",
  UNIT_URL: ""
};

// Shared cloud sync helper used automatically by all quizzes
window.nmmsSyncScore = function(payload) {
  const url = (window.NMMS_CONFIG && window.NMMS_CONFIG.CLOUD_API_URL || "").trim();
  const statusEl = document.getElementById("cloudSyncStatus");
  const isEn = window.nmmsGetLang && window.nmmsGetLang() === "en";
  if (!url) {
    if (statusEl) statusEl.style.display = "none";
    return;
  }
  if (statusEl) {
    statusEl.style.display = "block";
    statusEl.textContent = isEn
      ? "☁️ Saving score to Online Leaderboard..."
      : "☁️ மதிப்பெண் ஆன்லைனில் சேமிக்கப்படுகிறது...";
  }
  fetch(url, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(Object.assign({ lessonCompleted: true }, payload))
  })
  .then(function() {
    if (statusEl) {
      statusEl.textContent = isEn
        ? "✅ Score saved to Online Leaderboard!"
        : "✅ மதிப்பெண் ஆன்லைன் தரப்பட்டியலில் (Online Leaderboard) சேமிக்கப்பட்டது!";
      statusEl.style.color = "var(--success, #10b981)";
    }
  })
  .catch(function() {
    if (statusEl) {
      statusEl.textContent = isEn
        ? "⚠️ Offline mode (Score saved locally on your device)."
        : "⚠️ ஆன்லைன் இணைப்பு இல்லை (மதிப்பெண் உங்கள் மொபைலில் சேமிக்கப்பட்டுள்ளது).";
      statusEl.style.color = "var(--warning, #f59e0b)";
    }
  });
};

// =========================================================================
// BILINGUAL ENGLISH / TAMIL TRANSLATION ENGINE (FOR ENGLISH MEDIUM STUDENTS)
// =========================================================================
(function() {
  const LANG_KEY = "nmms_lang";
  const CACHE_KEY = "nmms_tr_cache_v1";
  let memCache = {};
  try {
    memCache = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
  } catch (e) { memCache = {}; }

  let saveTimer = null;
  function persistCache() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function() {
      try {
        const keys = Object.keys(memCache);
        if (keys.length > 2500) {
          const trimmed = {};
          keys.slice(keys.length - 2000).forEach(function(k) { trimmed[k] = memCache[k]; });
          memCache = trimmed;
        }
        localStorage.setItem(CACHE_KEY, JSON.stringify(memCache));
      } catch (e) {}
    }, 500);
  }

  const EXACT_DICT = {
    "🏠 முகப்பு": "🏠 Home",
    "🏛️ Master Hub": "🏛️ Master Hub",
    "🏠 Master Hub": "🏠 Master Hub",
    "NMMS முழுப் பயிற்சி மையம் (MAT & SAT)": "NMMS Complete Practice Hub (MAT & SAT)",
    "MAT, அறிவியல் (7th & 8th), சமூக அறிவியல் (7th & 8th), கணிதம், முந்தைய ஆண்டு வினாத்தாள்கள், மாதிரித் தேர்வுகள் & அலகுத் தேர்வுகள் — அனைத்தும் ஒரே இணைப்பில்!": "MAT, Science (7th & 8th), Social Science (7th & 8th), Maths, Previous Year Questions, Mock Tests & Unit Tests — All in One Portal!",
    "🏆 ஆன்லைன் தரப்பட்டியல் & மாணவர் நிறைவு கண்காணிப்பு": "🏆 Online Leaderboard & Student Completion Tracker",
    "மொத்த மாணவர்கள்": "Total Students",
    "மொத்த தேர்வுகள்": "Total Attempts",
    "மொத்த இலக்குப் பாடங்கள்": "Total Target Lessons",
    "🥇 தரவரிசை & நிறைவு %": "🥇 Rank & Completion %",
    "🥇 Top 10 தரவரிசை & நிறைவு %": "🥇 Top 10 Rank & Completion %",
    "🏅 ஒருங்கிணைந்த Top 10 தரப்பட்டியல் (Combined Top 10 Leaderboard)": "🏅 Combined Top 10 Leaderboard",
    "✅ முழுப் பாடமும் நிறைவு செய்யப்பட்டது! (Full Lesson Completed)": "✅ Full Lesson Completed!",
    "✅ 10 அல்லது 20 வினாக்கள் முடித்தாலே இப்பாடம் முழுமையாக நிறைவு செய்யப்பட்டதாகக் (Full Lesson Completed) கணக்கிடப்படும்.": "✅ Completing 10 or 20 questions marks this entire lesson as fully completed.",
    "📌 குறிப்பு: ஒவ்வொரு பாடத்திலும் 10 அல்லது 20 வினாக்கள் முடித்தாலே அப்பாடம் முழுமையாக நிறைவு செய்யப்பட்டதாகக் (100% Lesson Completed) கணக்கிடப்படும்.": "📌 Note: Completing 10 or 20 questions in a lesson counts as full lesson completion.",
    "📲 WhatsApp நினைவூட்டல்": "📲 WhatsApp Reminders",
    "👨‍🏫 அனைத்து தேர்வுகள்": "👨‍🏫 All Attempts",
    "அனைத்து பாடங்கள்": "All Subjects",
    "Maths (கணிதம்)": "Maths (SAT)",
    "Mock Test (மாதிரித் தேர்வு)": "Mock Test",
    "📚 பாடப் பிரிவுகள் (Subjects — Live Now)": "📚 Subjects — Live Now",
    "🚀 விரைவில் இணைக்கப்படும் பிரிவுகள் (Upcoming Modules)": "🚀 Upcoming Modules",
    "NMMS MAT (மனத்திறன் தேர்வு)": "NMMS MAT (Mental Ability Test)",
    "20 அலகுகள் — எண் தொடர், எழுத்துத் தொடர், ஒப்புமை, திசைகள் & அனைத்து MAT பயிற்சிகள்": "20 Units — Number Series, Letter Series, Analogy, Directions & All MAT Practice",
    "🚀 MAT பயிற்சியைத் தொடங்கு (20 அலகுகள்)": "🚀 Start MAT Practice (20 Units)",
    "SCIENCE (அறிவியல் - 7th & 8th)": "SCIENCE (Class 7 & Class 8)",
    "7-ஆம் வகுப்பு (16 பாடங்கள்) மற்றும் 8-ஆம் வகுப்பு (17 பாடங்கள்) அறிவியல் முழுப் பயிற்சி": "Class 7 (16 Lessons) & Class 8 (17 Lessons) Complete Science Practice",
    "📗 7-ஆம் வகுப்பு அறிவியல் (16 பாடங்கள்)": "📗 Class 7 Science (16 Lessons)",
    "📘 8-ஆம் வகுப்பு அறிவியல் (17 பாடங்கள்)": "📘 Class 8 Science (17 Lessons)",
    "SOCIAL SCIENCE (சமூக அறிவியல்)": "SOCIAL SCIENCE (Class 7 & Class 8)",
    "7th (27 பாடங்கள்) & 8th (19 பாடங்கள்) — வரலாறு, புவியியல், குடிமையியல் & பொருளியல்": "Class 7 (27 Lessons) & Class 8 (19 Lessons) — History, Geography, Civics & Economics",
    "📗 7-ஆம் வகுப்பு சமூக அறிவியல் (27 பாடங்கள்)": "📗 Class 7 Social Science (27 Lessons)",
    "📘 8-ஆம் வகுப்பு சமூக அறிவியல் (19 பாடங்கள்)": "📘 Class 8 Social Science (19 Lessons)",
    "MATHS (கணிதம் - SAT 6 பாடங்கள்)": "MATHS (SAT 6 Chapters)",
    "மெய்யெண்கள், அளவைகள், இயற்கணிதம், இலாபம்-நட்டம், வடிவியல் & புள்ளியியல் (130 வினாக்கள்)": "Number System, Measurements, Algebra, Profit & Loss, Geometry & Statistics (130 Qs)",
    "🚀 கணிதம் பயிற்சியைத் தொடங்கு (6 பாடங்கள்)": "🚀 Start Maths Practice (6 Chapters)",
    "MOCK TEST (NMMS மாதிரித் தேர்வுகள்)": "MOCK TEST (NMMS Model Tests)",
    "Question Bank 1 & 2 — MAT, Reasoning & கணித மாதிரித் தேர்வுகள் (83 வினாக்கள்)": "Question Bank 1 & 2 — MAT, Reasoning & Arithmetic Mock Tests (83 Qs)",
    "🚀 மாதிரித் தேர்வைத் தொடங்கு (2 தேர்வுகள்)": "🚀 Start Mock Test (2 Tests)",
    "PREVIOUS YEAR QUESTIONS (PYQ)": "PREVIOUS YEAR QUESTIONS (PYQ)",
    "கடந்த ஆண்டு NMMS அரசுத் தேர்வு வினாத்தாள்கள் (MAT & SAT)": "Past Years Official NMMS Exam Question Papers (MAT & SAT)",
    "⏳ விரைவில் வரும் (Coming Soon)": "⏳ Coming Soon",
    "UNIT TEST (அலகுத் தேர்வுகள்)": "UNIT TEST (Chapter-wise Tests)",
    "பாட வாரியான மற்றும் வாராந்திர அலகுத் தேர்வுகள்": "Lesson-wise and Weekly Unit Tests",
    "📲 மாணவர்களுடன் பகிரவும்": "📲 Share with Students",
    "இந்த ஒரே இணைப்பை WhatsApp-இல் அனுப்பினால் அனைத்து NMMS தேர்வுகளையும் எழுதலாம்.": "Share this single link on WhatsApp so students can access all NMMS tests.",
    "WhatsApp பகிர்வு": "Share on WhatsApp",
    "📲 WhatsApp பகிர்வு": "📲 Share on WhatsApp",
    "📊 மாணவர் நிறைவு முன்னேற்றம் (Completion Progress)": "📊 Student Completion Progress",
    "சராசரி மதிப்பெண்": "Average Score",
    "🏅 ஒருங்கிணைந்த தரப்பட்டியல் (Combined Leaderboard)": "🏅 Combined Leaderboard",
    "🌟 மாணவர் தரவரிசை": "🌟 Student Ranking",
    "🏆 சிறந்த மதிப்பெண்கள்": "🏆 Top Scores",
    "மனத்திறன் தேர்வு (MAT) இணையவழிப் பயிற்சி மையம்": "Mental Ability Test (MAT) Online Practice Hub",
    "7-ஆம் வகுப்பு அறிவியல் முழுப் பயிற்சி மையம்": "Class 7 Science Complete Practice Hub",
    "8-ஆம் வகுப்பு அறிவியல் இணையவழிப் பயிற்சி மையம்": "Class 8 Science Online Practice Hub",
    "சமூக அறிவியல் இணையவழிப் பயிற்சி மையம்": "Class 7 Social Science Online Practice Hub",
    "8-ஆம் வகுப்பு சமூக அறிவியல் முழுப் பயிற்சி மையம்": "Class 8 Social Science Complete Practice Hub",
    "NMMS கணிதம் முழுப் பயிற்சி மையம் (6 பாடங்கள்)": "NMMS Mathematics Complete Practice Hub (6 Chapters)",
    "NMMS மாதிரித் தேர்வு மையம் (Question Bank 1 & 2)": "NMMS Mock Test Hub (Question Bank 1 & 2)",
    "🚀 தேர்வைத் தொடங்கு": "🚀 Start Test",
    "மாணவர் பெயர் (Student Name)": "Student Name",
    "பள்ளி பெயர் (School Name)": "School Name",
    "தேர்வு முறையைத் தேர்ந்தெடுக்கவும்": "Select Test Mode",
    "🎯 பயிற்சி முறை (Practice)": "🎯 Practice Mode",
    "உடனடி விடை சரிபார்ப்பு, 50:50 உதவி, தொடர் வெற்றி (Streak) புள்ளிகள்.": "Instant answer check, 50:50 lifeline, and Streak bonus points.",
    "⏱️ தேர்வு முறை (Exam)": "⏱️ Exam Mode",
    "நேரக்கட்டுப்பாடு (1 நிமிடம்/வினா), இறுதியில் முழு மதிப்பெண் & PDF அறிக்கை.": "Timed test (1 min/question) with final score & PDF report.",
    "வினாக்களின் எண்ணிக்கை": "Number of Questions",
    "வினா வரிசை": "Question Order",
    "வரிசைப்படி (Sequential)": "Sequential Order",
    "கலந்து (Random Shuffle)": "Random Shuffle",
    "🚀 தேர்வைத் தொடங்கு (Start Quiz)": "🚀 Start Quiz",
    "📋 வினாக்கள்": "📋 Questions",
    "✖ வெளியேறு": "✖ Exit",
    "⬅ முந்தையது": "⬅ Previous",
    "அடுத்தது ➡": "Next ➡",
    "✔ தேர்வை முடி (Submit)": "✔ Submit Test",
    "சரியானவை": "Correct",
    "தவறானவை": "Wrong",
    "அதிகபட்ச Streak 🔥": "Max Streak 🔥",
    "எடுத்த நேரம் ⏱️": "Time Taken ⏱️",
    "📄 விரிவான அறிக்கை (PDF)": "📄 Detailed Report (PDF)",
    "📜 சான்றிதழ் (PNG)": "📜 Certificate (PNG)",
    "🔁 தவறானவற்றை மட்டும் மீண்டும் செய்": "🔁 Retry Wrong Only",
    "🏠 முகப்பு / புதிய தேர்வு": "🏠 Home / New Test",
    "📖 விடை ஆய்வு (Answer Review)": "📖 Answer Review",
    "அனைத்தும்": "All",
    "தவறானவை": "Wrong",
    "சரியானவை": "Correct",
    "குறித்தவை ★": "Bookmarked ★",
    "💡 விளக்கம்: ON": "💡 Explanations: ON",
    "💡 விளக்கம்: OFF": "💡 Explanations: OFF",
    "எதுவுமில்லை": "None of these",
    "அனைத்தும்": "All of the above",
    "அனைத்தும் சரி": "All are correct",
    "மேற்கண்ட அனைத்தும்": "All of the above",
    "கூற்று சரி; காரணம் தவறு": "Assertion is true; Reason is false",
    "கூற்று தவறு; காரணம் சரி": "Assertion is false; Reason is true",
    "கூற்று மற்றும் காரணம் தவறு": "Both Assertion and Reason are false",
    "கூற்று மற்றும் காரணம் சரி": "Both Assertion and Reason are true",
    "உண்மை": "True",
    "தவறு": "False",
    "சரி": "Correct",
    "பருவம் 1": "Term 1",
    "பருவம் 2": "Term 2",
    "பருவம் 3": "Term 3",
    "இயற்பியல்": "Physics",
    "வேதியியல்": "Chemistry",
    "உயிரியல்": "Biology",
    "கணினி அறிவியல்": "Computer Science",
    "வரலாறு": "History",
    "புவியியல்": "Geography",
    "குடிமையியல்": "Civics",
    "பொருளியல்": "Economics",
    "எண்ணியல்": "Number System",
    "அளவைகள்": "Measurements",
    "இயற்கணிதம்": "Algebra",
    "வாழ்வியல் கணிதம்": "Life Mathematics",
    "வடிவியல்": "Geometry",
    "புள்ளியியல்": "Statistics & Data Handling",
    "மொழிசார்": "Verbal Reasoning",
    "படங்கள்": "Non-Verbal & Figures"
  };

  const PLACEHOLDER_DICT = {
    "உங்கள் பெயரை உள்ளிடவும்": "Enter your name",
    "எ.கா: GHSS ERASAKKANAYAKANUR": "e.g. GHSS ERASAKKANAYAKANUR",
    "🔍 மாணவர் பெயர் / பள்ளி பெயர் தேடவும்...": "🔍 Search student name / school name..."
  };

  function quickPhraseTranslate(str) {
    if (!str) return str;
    const trimmed = str.trim();
    if (EXACT_DICT[trimmed]) return EXACT_DICT[trimmed];
    if (memCache[trimmed]) return memCache[trimmed];

    let s = str;
    s = s.replace(/அனைத்தும்\s*\((\d+)\)/g, "All ($1)");
    s = s.replace(/பருவம்\s*(\d+)\s*\((\d+)\)/g, "Term $1 ($2)");
    s = s.replace(/பருவம்\s*(\d+)/g, "Term $1");
    s = s.replace(/இயற்பியல்\s*\((\d+)\)/g, "Physics ($1)");
    s = s.replace(/வேதியியல்\s*\((\d+)\)/g, "Chemistry ($1)");
    s = s.replace(/உயிரியல்\s*\((\d+)\)/g, "Biology ($1)");
    s = s.replace(/கணினி அறிவியல்\s*\((\d+)\)/g, "Computer Science ($1)");
    s = s.replace(/வரலாறு\s*\((\d+)\)/g, "History ($1)");
    s = s.replace(/புவியியல்\s*\((\d+)\)/g, "Geography ($1)");
    s = s.replace(/குடிமையியல்\s*\((\d+)\)/g, "Civics ($1)");
    s = s.replace(/பொருளியல்\s*\((\d+)\)/g, "Economics ($1)");
    s = s.replace(/மொழிசார் காரணம் அறிதல்\s*\((\d+)\)/g, "Verbal Reasoning ($1)");
    s = s.replace(/படங்கள் & மொழிசாரா\s*\((\d+)\)/g, "Non-Verbal & Figures ($1)");
    s = s.replace(/(\d+)\s*வினாக்கள்\s*\(விரைவுப் பயிற்சி\)/g, "$1 Questions (Quick Practice)");
    s = s.replace(/(\d+)\s*வினாக்கள்\s*\(சிறப்புப் பயிற்சி\)/g, "$1 Questions (Standard Practice)");
    s = s.replace(/(\d+)\s*வினாக்கள்\s*\(தீவிரப் பயிற்சி\)/g, "$1 Questions (Intensive Practice)");
    s = s.replace(/(\d+)\s*வினாக்கள்\s*\(பயிற்சி\)/g, "$1 Questions (Practice)");
    s = s.replace(/அனைத்து\s*(\d+)\s*வினாக்கள்\s*\(முழுப் பாடம்\)/g, "All $1 Questions (Full Lesson)");
    s = s.replace(/அனைத்து\s*(\d+)\s*வினாக்கள்\s*\(முழுத் தேர்வு\)/g, "All $1 Questions (Full Test)");
    s = s.replace(/(\d+)\s*வினாக்கள்/g, "$1 Questions");
    s = s.replace(/(\d+)\s*பாடங்கள்/g, "$1 Lessons");
    s = s.replace(/(\d+)\s*அலகுகள்/g, "$1 Units");
    s = s.replace(/(\d+)\s*தேர்வுகள்/g, "$1 Tests");
    s = s.replace(/பாடம்\s*(\d+)/g, "Lesson $1");
    s = s.replace(/அலகு\s*(\d+)/g, "Unit $1");
    s = s.replace(/மாதிரித் தேர்வு\s*(\d+)/g, "Mock Test $1");
    s = s.replace(/வகுப்பு\s*(\d+)/g, "Class $1");
    return s;
  }

  function hasTamil(str) {
    return /[\u0B80-\u0BFF]/.test(String(str || ""));
  }

  window.nmmsGetLang = function() {
    try {
      return localStorage.getItem(LANG_KEY) === "en" ? "en" : "ta";
    } catch (e) { return "ta"; }
  };

  window.nmmsGetCachedTranslation = function(text) {
    if (!text) return text;
    const t = String(text).trim();
    if (!t || !hasTamil(t)) return text;
    if (EXACT_DICT[t]) return EXACT_DICT[t];
    if (memCache[t]) return memCache[t];
    const quick = quickPhraseTranslate(t);
    if (!hasTamil(quick)) return quick;
    return null;
  };

  const inflight = {};
  window.nmmsTranslateText = function(text) {
    const raw = String(text || "");
    const t = raw.trim();
    if (!t || !hasTamil(t)) return Promise.resolve(raw);
    const cached = window.nmmsGetCachedTranslation(t);
    if (cached) return Promise.resolve(cached);
    if (inflight[t]) return inflight[t];

    const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=ta&tl=en&dt=t&q=" + encodeURIComponent(t);
    inflight[t] = fetch(url)
      .then(function(r) { return r.json(); })
      .then(function(data) {
        delete inflight[t];
        if (Array.isArray(data) && Array.isArray(data[0])) {
          const translated = data[0].map(function(part) { return part[0] || ""; }).join("").trim();
          if (translated) {
            memCache[t] = translated;
            persistCache();
            return translated;
          }
        }
        return raw;
      })
      .catch(function() {
        delete inflight[t];
        return raw;
      });
    return inflight[t];
  };

  window.nmmsTranslateBatch = function(texts, onUpdate) {
    if (window.nmmsGetLang() !== "en") return Promise.resolve();
    const unique = [];
    const seen = {};
    (texts || []).forEach(function(item) {
      const t = String(item || "").trim();
      if (t && hasTamil(t) && !window.nmmsGetCachedTranslation(t) && !seen[t]) {
        seen[t] = true;
        unique.push(t);
      }
    });
    if (!unique.length) return Promise.resolve();
    return Promise.all(unique.map(function(t) { return window.nmmsTranslateText(t); }))
      .then(function() {
        if (typeof onUpdate === "function") onUpdate();
      });
  };

  const origNodeMap = new WeakMap();

  window.nmmsApplyDomTranslations = function(root) {
    const lang = window.nmmsGetLang();
    const container = root || document.body;
    if (!container) return;

    document.querySelectorAll("#langBtn, .lang-btn").forEach(function(btn) {
      btn.textContent = lang === "en" ? "🌐 தமிழ்" : "🌐 English";
      btn.title = lang === "en" ? "தமிழுக்கு மாற்றவும் (Switch to Tamil)" : "Translate to English (For English Medium)";
    });

    container.querySelectorAll("input[placeholder]").forEach(function(inp) {
      if (!inp.dataset.taPh) inp.dataset.taPh = inp.placeholder;
      if (lang === "en") {
        inp.placeholder = PLACEHOLDER_DICT[inp.dataset.taPh] || inp.dataset.taPh;
      } else {
        inp.placeholder = inp.dataset.taPh;
      }
    });

    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
    const dynamicTexts = [];
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      const tag = parent.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || parent.id === "langBtn") continue;

      if (!origNodeMap.has(node)) {
        origNodeMap.set(node, node.nodeValue);
      }
      const orig = origNodeMap.get(node);
      if (!orig || !orig.trim()) continue;

      if (lang === "ta") {
        if (node.nodeValue !== orig) node.nodeValue = orig;
      } else {
        if (!hasTamil(orig)) continue;
        const lead = (orig.match(/^\s*/) || [""])[0];
        const trail = (orig.match(/\s*$/) || [""])[0];
        const core = orig.trim();
        const cached = window.nmmsGetCachedTranslation(core);
        if (cached) {
          node.nodeValue = lead + cached + trail;
        } else {
          const quick = quickPhraseTranslate(core);
          node.nodeValue = lead + quick + trail;
          if (hasTamil(quick) && core.length <= 240) {
            dynamicTexts.push(core);
          }
        }
      }
    }

    if (lang === "en" && dynamicTexts.length) {
      window.nmmsTranslateBatch(dynamicTexts, function() {
        if (window.nmmsGetLang() === "en") {
          window.nmmsApplyDomTranslations(container);
        }
      });
    }
  };

  window.nmmsToggleLang = function() {
    const next = window.nmmsGetLang() === "en" ? "ta" : "en";
    try { localStorage.setItem(LANG_KEY, next); } catch (e) {}
    window.nmmsApplyDomTranslations(document.body);
    if (typeof window.onNmmsLangChange === "function") {
      window.onNmmsLangChange(next);
    }
  };

  document.addEventListener("DOMContentLoaded", function() {
    if (window.nmmsGetLang() === "en") {
      window.nmmsApplyDomTranslations(document.body);
    }
  });
})();
