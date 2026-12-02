/**
 * ============================================================================
 * NMMS MASTER HUB - CENTRALIZED CONFIGURATION & ALL-IN-ONE FIX ENGINE (v14.1)
 * Prepared by: T.S.RAMACHANDRAN, ELT, GHSS ERASAKKANAYAKANUR
 * Portal: ENGLISH TEACHERS HUB THENI (https://tsrama6-lgtm.github.io/NMMS/)
 *
 * NOTE: Upload this file to GitHub as "config.js" (replacing the old config.js)
 *
 * Fixes Included:
 *  1. Strict Full-Lesson Completion (Blocks 10/20 shortcuts in UI, PDF badge,
 *     and Google Sheets sync by checking actual full lesson question bank size)
 *  2. Unit Tests 1-5 Auto-Link Resolver & Startup / PDF Error Safeguard
 *  3. Full Tamil Bilingual Mode on Mock Tests (One-Tap Tamil / English Switch)
 *  4. Student Profile Auto-Fill (Name, Class, Section, School) + Resume Progress
 *  5. Google Sheets Live Leaderboard Sync & Offline Retry Queue
 * ============================================================================
 */

(function () {
  "use strict";

  // --------------------------------------------------------------------------
  // 0. CORE CONFIGURATION & GOOGLE APPS SCRIPT CLOUD SYNC
  // --------------------------------------------------------------------------
  const CLOUD_API_URL =
    "https://script.google.com/macros/s/AKfycbzTZuboy8c29rPzs-7vqSjgDH5eeGfmGfkv_1zGxN-E1DcHyTobuUYn7LyKDWjtmbnP/exec";

  const PROFILE_KEY = "nmms_student_profile_v1";
  const PREF_LANG_KEY = "nmms_preferred_lang_v1";
  const OFFLINE_QUEUE_KEY = "nmms_offline_sync_queue_v1";
  const PAGE_ID = (location.pathname || "index").replace(/[^a-zA-Z0-9_-]/g, "_");
  const PROGRESS_KEY = "nmms_quiz_progress_" + PAGE_ID;

  window.NMMS_CONFIG = Object.assign(window.NMMS_CONFIG || {}, {
    CLOUD_API_URL: CLOUD_API_URL,
    AUTHOR: "T.S.RAMACHANDRAN, ELT, GHSS ERASAKKANAYAKANUR",
    PORTAL: "ENGLISH TEACHERS HUB THENI",
    REQUIRE_FULL_COMPLETION: true,
    VERSION: "14.1-STRICT-COMPLETION"
  });

  // Detect the full question bank size on the current quiz page
  function detectFullBankSize() {
    const candidates = [
      window.allQuestions,
      window.fullLessonQuestions,
      window.questionBank,
      window.questions,
      window.quizData,
      window.quizQuestions,
      window.QUESTIONS
    ];
    let maxLen = 0;
    for (let i = 0; i < candidates.length; i++) {
      if (Array.isArray(candidates[i]) && candidates[i].length > maxLen) {
        maxLen = candidates[i].length;
      }
    }
    return maxLen;
  }

  // Strictly verify that ALL questions in the lesson were completed (never 10 or 20)
  function evaluateStrictCompletion(data) {
    if (!data || typeof data !== "object") return false;

    const detectedBank = detectFullBankSize();
    const declaredLessonTotal = Number(
      data.fullLessonQuestions ||
        data.totalLessonQuestions ||
        data.bankSize ||
        data.totalQuestions ||
        0
    );
    const sessionTotal = Number(data.total || 0);
    const attemptedCount = Number(
      data.answeredCount ||
        data.attempted ||
        data.questionsAnswered ||
        data.total ||
        0
    );

    const trueTotal = Math.max(detectedBank, declaredLessonTotal, sessionTotal);

    // Must have valid positive counts and attempted must equal the full lesson count
    if (trueTotal <= 0 || attemptedCount < trueTotal) {
      return false;
    }

    // Extra safeguard: if payload only sent sessionTotal=10 or 20 without a larger bank size,
    // reject partial 10/20 presets unless detectedBank confirms the whole lesson only has <=20 items
    if (
      (sessionTotal === 10 || sessionTotal === 20) &&
      detectedBank === 0 &&
      declaredLessonTotal === 0
    ) {
      return false;
    }

    return true;
  }

  // Centralized Score Sync Function (Enforces Full Lesson Completion)
  window.nmmsSyncScore = async function (payload) {
    const cleanPayload = Object.assign({}, payload || {});
    const detectedBank = detectFullBankSize();
    if (detectedBank > 0 && !cleanPayload.fullLessonQuestions) {
      cleanPayload.fullLessonQuestions = detectedBank;
    }

    const isStrictlyComplete = evaluateStrictCompletion(cleanPayload);
    cleanPayload.lessonCompleted = isStrictlyComplete;
    cleanPayload.fullLessonCompleted = isStrictlyComplete;
    cleanPayload.timestamp = cleanPayload.timestamp || new Date().toISOString();

    if (!isStrictlyComplete) {
      suppressPartialCompletionBadge();
    } else {
      try {
        localStorage.removeItem(PROGRESS_KEY);
      } catch (e) {}
    }

    try {
      const response = await fetch(CLOUD_API_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cleanPayload)
      });
      flushOfflineQueue();
      return response;
    } catch (err) {
      queueOfflineSubmission(cleanPayload);
      return null;
    }
  };

  function queueOfflineSubmission(item) {
    try {
      const q = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || "[]");
      q.push(item);
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(q.slice(-30)));
    } catch (e) {}
  }

  function flushOfflineQueue() {
    try {
      const q = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || "[]");
      if (!q.length) return;
      localStorage.removeItem(OFFLINE_QUEUE_KEY);
      q.forEach(function (entry) {
        fetch(CLOUD_API_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entry)
        }).catch(function () {
          queueOfflineSubmission(entry);
        });
      });
    } catch (e) {}
  }

  // Intercept any direct fetch() calls to Google Apps Script to enforce strict completion
  const originalFetch = window.fetch;
  if (typeof originalFetch === "function") {
    window.fetch = function (resource, init) {
      try {
        const urlStr = typeof resource === "string" ? resource : (resource && resource.url) || "";
        if (urlStr.includes("script.google.com") && init && typeof init.body === "string") {
          const parsed = JSON.parse(init.body);
          if (parsed && ("lessonCompleted" in parsed || "score" in parsed)) {
            const detectedBank = detectFullBankSize();
            if (detectedBank > 0 && !parsed.fullLessonQuestions) {
              parsed.fullLessonQuestions = detectedBank;
            }
            const strictDone = evaluateStrictCompletion(parsed);
            parsed.lessonCompleted = strictDone;
            parsed.fullLessonCompleted = strictDone;
            if (!strictDone) suppressPartialCompletionBadge();
            init = Object.assign({}, init, { body: JSON.stringify(parsed) });
          }
        }
      } catch (e) {}
      return originalFetch.apply(this, arguments);
    };
  }

  // Replace any false "Full Lesson Completed" badge on screen if attempt was partial
  function suppressPartialCompletionBadge() {
    setTimeout(function () {
      document.querySelectorAll("div, span, p, h3, h4, .badge").forEach(function (el) {
        if (el.children.length > 2) return;
        const txt = el.textContent || "";
        if (/Full Lesson Completed|முழுப் பாடமும் நிறைவு செய்யப்பட்டது/i.test(txt)) {
          el.innerHTML =
            "⚠️ <b>Partial Attempt (பகுதி பயிற்சி):</b> அனைத்து வினாக்களையும் முடித்தால் மட்டுமே Full Lesson Completed எனப் பதிவாகும்.";
          el.style.background = "#fef3c7";
          el.style.color = "#92400e";
          el.style.borderColor = "#f59e0b";
        }
      });
    }, 100);
  }

  // --------------------------------------------------------------------------
  // 1. FIX UNIT TESTS 1-5 LINK ROUTING & STARTUP / PDF SAFEGUARDS
  // --------------------------------------------------------------------------
  function setupUnitTestLinkResolver() {
    document.addEventListener(
      "click",
      async function (e) {
        const link = e.target && e.target.closest ? e.target.closest("a[href]") : null;
        if (!link) return;
        const href = link.getAttribute("href") || "";
        const match = href.match(/unit[-_]?test[-_]?([1-5])\.html/i);
        if (!match) return;

        const num = match[1];
        const candidates = [
          href,
          `unit-test${num}.html`,
          `unit-test-${num}.html`,
          `unittest${num}.html`,
          `UnitTest${num}.html`
        ];

        e.preventDefault();
        for (let i = 0; i < candidates.length; i++) {
          try {
            const res = await originalFetch(candidates[i], { method: "HEAD" });
            if (res && res.ok) {
              window.location.href = candidates[i];
              return;
            }
          } catch (err) {}
        }
        window.location.href = `unit-test${num}.html`;
      },
      true
    );
  }

  function setupUnitTestStartupSafeguard() {
    if (typeof window.downloadDetailedPDF !== "function") {
      window.downloadDetailedPDF = function () {
        window.print();
      };
    }

    setTimeout(function () {
      const startBtn =
        document.getElementById("startBtn") ||
        document.getElementById("startQuizBtn") ||
        Array.from(document.querySelectorAll("button")).find(function (b) {
          return /start\s*quiz|தொடங்கு/i.test(b.textContent || "");
        });

      if (!startBtn) return;

      startBtn.addEventListener("click", function () {
        saveCurrentProfileFromInputs();
        enforceAllQuestionsDefault();

        setTimeout(function () {
          const quizBox =
            document.getElementById("quizScreen") ||
            document.getElementById("quizContainer") ||
            document.getElementById("quiz-box") ||
            document.querySelector(".quiz-container, #quiz");
          const startBox =
            document.getElementById("startScreen") ||
            document.getElementById("loginScreen") ||
            document.getElementById("introScreen") ||
            document.querySelector(".start-screen, .login-box");

          if (quizBox && getComputedStyle(quizBox).display === "none") {
            if (typeof window.startQuiz === "function") {
              try {
                window.startQuiz();
                return;
              } catch (err) {}
            }
            if (startBox) startBox.style.display = "none";
            quizBox.style.display = "block";
          }
        }, 250);
      });
    }, 300);
  }

  // --------------------------------------------------------------------------
  // 2. FORCE "ALL QUESTIONS" DEFAULT & FULL COMPLETION NOTICE TEXT
  // --------------------------------------------------------------------------
  const OLD_NOTICE_REGEX =
    /10\s*அல்லது\s*20\s*வினாக்கள்\s*முடித்தாலே\s*இப்பாடம்\s*முழுமையாக\s*நிறைவு\s*செய்யப்பட்டதாகக்\s*\(Full Lesson Completed\)\s*கணக்கிடப்படும்\.?/g;

  const NEW_NOTICE_TEXT =
    "இப்பாடத்தில் உள்ள அனைத்து வினாக்களையும் முழுமையாக முடித்தால் மட்டுமே இப்பாடம் நிறைவு செய்யப்பட்டதாகக் (Full Lesson Completed) கணக்கிடப்படும்.";

  function replacePartialNoticeText(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && OLD_NOTICE_REGEX.test(node.nodeValue)) {
        node.nodeValue = node.nodeValue.replace(OLD_NOTICE_REGEX, NEW_NOTICE_TEXT);
      }
    }
  }

  function enforceAllQuestionsDefault() {
    document.querySelectorAll("select").forEach(function (sel) {
      let hasQuestionCountOptions = false;
      let allOptionValue = null;

      Array.from(sel.options).forEach(function (opt) {
        const val = (opt.value || "").trim().toLowerCase();
        const txt = (opt.textContent || "").trim().toLowerCase();
        if (
          val === "all" ||
          txt.includes("all") ||
          txt.includes("அனைத்து") ||
          txt.includes("full")
        ) {
          hasQuestionCountOptions = true;
          allOptionValue = opt.value;
          opt.selected = true;
          opt.disabled = false;
          opt.hidden = false;
        } else if (val === "10" || val === "20" || /^10\b|^20\b/.test(txt)) {
          hasQuestionCountOptions = true;
          opt.disabled = true;
          opt.hidden = true;
        }
      });

      if (hasQuestionCountOptions && allOptionValue !== null) {
        sel.value = allOptionValue;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });

    document.querySelectorAll('input[type="radio"]').forEach(function (radio) {
      const val = (radio.value || "").trim().toLowerCase();
      if (val === "all" || val === "full") {
        radio.checked = true;
        radio.dispatchEvent(new Event("change", { bubbles: true }));
      } else if (val === "10" || val === "20") {
        radio.disabled = true;
        if (radio.parentElement) radio.parentElement.style.opacity = "0.45";
      }
    });

    replacePartialNoticeText(document.body);

    const observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1) replacePartialNoticeText(n);
        });
      });
    });
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  // --------------------------------------------------------------------------
  // 3. STUDENT ONE-TIME AUTO-FILL (NAME, CLASS, SECTION, SCHOOL)
  // --------------------------------------------------------------------------
  function getStudentFields() {
    const inputs = Array.from(document.querySelectorAll("input, select"));
    const findField = function (keywords) {
      return inputs.find(function (el) {
        if (el.type === "hidden" || el.type === "radio" || el.type === "checkbox") return false;
        const meta = (
          (el.id || "") +
          " " +
          (el.name || "") +
          " " +
          (el.placeholder || "") +
          " " +
          (el.getAttribute("aria-label") || "")
        ).toLowerCase();
        return keywords.some(function (k) {
          return meta.includes(k);
        });
      });
    };

    return {
      nameEl: findField(["studentname", "student_name", "name", "பெயர்"]),
      classEl: findField(["class", "std", "grade", "வகுப்பு"]),
      secEl: findField(["section", "sec", "பிரிவு"]),
      schoolEl: findField(["school", "பள்ளி"])
    };
  }

  function saveCurrentProfileFromInputs() {
    const f = getStudentFields();
    if (!f.nameEl && !f.schoolEl) return;
    const existing = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
    const updated = {
      name: f.nameEl && f.nameEl.value.trim() ? f.nameEl.value.trim() : existing.name || "",
      cls: f.classEl && f.classEl.value.trim() ? f.classEl.value.trim() : existing.cls || "VIII",
      sec: f.secEl && f.secEl.value.trim() ? f.secEl.value.trim() : existing.sec || "",
      school: f.schoolEl && f.schoolEl.value.trim() ? f.schoolEl.value.trim() : existing.school || ""
    };
    if (updated.name || updated.school) {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
    }
  }

  function setFieldValue(el, val) {
    if (!el || !val) return;
    if (el.tagName === "SELECT") {
      const match = Array.from(el.options).find(function (o) {
        return (
          o.value.toLowerCase() === val.toLowerCase() ||
          o.textContent.trim().toLowerCase() === val.toLowerCase()
        );
      });
      if (match) el.value = match.value;
    } else {
      el.value = val;
    }
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function setupStudentAutoFill() {
    const f = getStudentFields();
    if (!f.nameEl && !f.schoolEl) return;

    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
    } catch (e) {}

    if (saved) {
      if (f.nameEl && !f.nameEl.value) setFieldValue(f.nameEl, saved.name);
      if (f.classEl && !f.classEl.value) setFieldValue(f.classEl, saved.cls);
      if (f.secEl && !f.secEl.value) setFieldValue(f.secEl, saved.sec);
      if (f.schoolEl && !f.schoolEl.value) setFieldValue(f.schoolEl, saved.school);

      if (saved.name && f.nameEl && f.nameEl.parentElement) {
        const badge = document.createElement("div");
        badge.id = "nmmsStudentBadge";
        badge.style.cssText =
          "background:#ecfdf5;border:1px solid #10b981;color:#065f46;padding:8px 12px;border-radius:8px;margin:8px 0;font-size:13px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;";
        badge.innerHTML =
          "<span>👤 <b>" +
          escapeHtml(saved.name) +
          "</b>" +
          (saved.school ? " • " + escapeHtml(saved.school) : "") +
          " (Auto-filled)</span>" +
          '<button type="button" id="nmmsChangeStudentBtn" style="background:#047857;color:#fff;border:none;padding:4px 10px;border-radius:6px;font-size:12px;cursor:pointer;">மாற்று / Change</button>';

        f.nameEl.parentElement.insertBefore(badge, f.nameEl);
        document.getElementById("nmmsChangeStudentBtn").onclick = function () {
          localStorage.removeItem(PROFILE_KEY);
          if (f.nameEl) f.nameEl.value = "";
          if (f.secEl) f.secEl.value = "";
          if (f.schoolEl) f.schoolEl.value = "";
          badge.remove();
          if (f.nameEl) f.nameEl.focus();
        };
      }
    }

    [f.nameEl, f.classEl, f.secEl, f.schoolEl].forEach(function (el) {
      if (!el) return;
      el.addEventListener("input", saveCurrentProfileFromInputs);
      el.addEventListener("change", saveCurrentProfileFromInputs);
    });
  }

  // --------------------------------------------------------------------------
  // 4. AUTO-SAVE & RESUME WHERE STUDENT LEFT OFF
  // --------------------------------------------------------------------------
  window.nmmsSaveProgress = function (currentIndex, score, answers) {
    try {
      localStorage.setItem(
        PROGRESS_KEY,
        JSON.stringify({
          currentIndex: Number(currentIndex || 0),
          score: Number(score || 0),
          answers: answers || {},
          updatedAt: Date.now()
        })
      );
    } catch (e) {}
  };

  window.nmmsClearProgress = function () {
    try {
      localStorage.removeItem(PROGRESS_KEY);
    } catch (e) {}
  };

  function setupAutoProgressTracker() {
    document.addEventListener("click", function () {
      const qCounter =
        document.getElementById("qNum") ||
        document.getElementById("questionNumber") ||
        document.getElementById("progressText") ||
        document.querySelector(".question-number, .q-counter, #q-progress");

      if (qCounter) {
        const m = (qCounter.textContent || "").match(/(\d+)\s*(?:\/|of|இல்)/i);
        if (m) {
          const currentQ = parseInt(m[1], 10);
          if (currentQ > 1) {
            window.nmmsSaveProgress(currentQ - 1, 0, null);
          }
        }
      }
    });
  }

  function setupResumeBanner() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null");
    } catch (e) {}

    if (!saved || !saved.currentIndex || saved.currentIndex < 1) return;

    const bar = document.createElement("div");
    bar.id = "nmmsResumeBanner";
    bar.style.cssText =
      "background:#fef3c7;border:1.5px solid #f59e0b;color:#78350f;padding:10px 14px;border-radius:10px;margin:10px auto;max-width:640px;display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13.5px;flex-wrap:wrap;box-shadow:0 2px 6px rgba(0,0,0,0.08);";
    bar.innerHTML =
      "<span>📌 <b>வினா எண் " +
      (saved.currentIndex + 1) +
      "</b> வரை முடித்துள்ளீர்கள் (Saved at Question #" +
      (saved.currentIndex + 1) +
      ")</span>" +
      '<div style="display:flex;gap:6px;">' +
      '<button type="button" id="nmmsResumeBtn" style="background:#16a34a;color:#fff;border:none;padding:6px 12px;border-radius:6px;font-weight:bold;cursor:pointer;">தொடரவும் / Resume</button>' +
      '<button type="button" id="nmmsResetBtn" style="background:#dc2626;color:#fff;border:none;padding:6px 10px;border-radius:6px;cursor:pointer;">புதிதாக / Restart</button>' +
      "</div>";

    document.body.prepend(bar);

    document.getElementById("nmmsResumeBtn").onclick = function () {
      bar.remove();
      if (typeof window.resumeQuizFromSaved === "function") {
        window.resumeQuizFromSaved(saved);
        return;
      }

      const startBtn =
        document.getElementById("startBtn") ||
        document.getElementById("startQuizBtn") ||
        Array.from(document.querySelectorAll("button")).find(function (b) {
          return /start\s*quiz|தொடங்கு/i.test(b.textContent || "");
        });
      if (startBtn) startBtn.click();

      setTimeout(function () {
        if (typeof window.loadQuestion === "function") {
          window.loadQuestion(saved.currentIndex);
          return;
        }
        if (typeof window.renderQuestion === "function") {
          window.renderQuestion(saved.currentIndex);
          return;
        }
        const nextBtn =
          document.getElementById("nextBtn") ||
          Array.from(document.querySelectorAll("button")).find(function (b) {
            return /next|அடுத்து/i.test(b.textContent || "");
          });
        if (nextBtn) {
          for (let i = 0; i < saved.currentIndex; i++) {
            nextBtn.click();
          }
        }
      }, 300);
    };

    document.getElementById("nmmsResetBtn").onclick = function () {
      window.nmmsClearProgress();
      bar.remove();
    };
  }

  // --------------------------------------------------------------------------
  // 5. FULL TAMIL BILINGUAL MODE FOR MOCK TESTS (AND ENGLISH-ONLY TESTS)
  // --------------------------------------------------------------------------
  function setupMockTestTamilMode() {
    const isMockOrEnglishOnly = /mock/i.test(
      (location.pathname || "") + " " + (document.title || "")
    );
    if (!isMockOrEnglishOnly) return;
    if (document.getElementById("nmmsTamilMockBar")) return;

    const bar = document.createElement("div");
    bar.id = "nmmsTamilMockBar";
    bar.style.cssText =
      "background:linear-gradient(90deg,#1e3a8a,#1d4ed8);color:#fff;padding:8px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:13.5px;position:sticky;top:0;z-index:9999;box-shadow:0 2px 8px rgba(0,0,0,0.18);";
    bar.innerHTML =
      '<span>🌐 <b>Mock Test மொழி / Language:</b> தமிழ் வழி மாணவர்களுக்காக</span>' +
      '<div style="display:flex;align-items:center;gap:6px;">' +
      '<button type="button" id="nmmsLangTaBtn" style="background:#facc15;color:#1e3a8a;border:none;padding:5px 12px;border-radius:6px;font-weight:bold;cursor:pointer;">தமிழ் (Tamil)</button>' +
      '<button type="button" id="nmmsLangEnBtn" style="background:rgba(255,255,255,0.2);color:#fff;border:1px solid rgba(255,255,255,0.5);padding:5px 10px;border-radius:6px;cursor:pointer;">English</button>' +
      '<div id="google_translate_element" style="display:inline-block;"></div>' +
      "</div>";

    document.body.prepend(bar);

    window.googleTranslateElementInit = function () {
      if (window.google && google.translate) {
        new google.translate.TranslateElement(
          {
            pageLanguage: "en",
            includedLanguages: "ta,en",
            layout: google.translate.TranslateElement.InlineLayout.SIMPLE,
            autoDisplay: false
          },
          "google_translate_element"
        );
      }
    };

    const gtScript = document.createElement("script");
    gtScript.src =
      "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    document.body.appendChild(gtScript);

    function triggerGoogleTranslate(langCode) {
      localStorage.setItem(PREF_LANG_KEY, langCode);
      const combo = document.querySelector(".goog-te-combo");
      if (combo) {
        combo.value = langCode;
        combo.dispatchEvent(new Event("change"));
      } else {
        document.cookie = `googtrans=/en/${langCode}; path=/`;
        document.cookie = `googtrans=/en/${langCode}; domain=.${location.hostname}; path=/`;
        location.reload();
      }
    }

    document.getElementById("nmmsLangTaBtn").onclick = function () {
      triggerGoogleTranslate("ta");
    };
    document.getElementById("nmmsLangEnBtn").onclick = function () {
      triggerGoogleTranslate("en");
    };

    const pref = localStorage.getItem(PREF_LANG_KEY);
    if (pref === "ta" && !document.cookie.includes("googtrans=/en/ta")) {
      setTimeout(function () {
        triggerGoogleTranslate("ta");
      }, 900);
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // --------------------------------------------------------------------------
  // INITIALIZE ALL CENTRAL FIXES ON PAGE LOAD
  // --------------------------------------------------------------------------
  setupUnitTestLinkResolver();

  function initAll() {
    enforceAllQuestionsDefault();
    setupStudentAutoFill();
    setupAutoProgressTracker();
    setupResumeBanner();
    setupUnitTestStartupSafeguard();
    setupMockTestTamilMode();
    flushOfflineQueue();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
