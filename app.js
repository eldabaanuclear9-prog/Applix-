const _APPLIX_CFG = window.APPLIX_CONFIG || {};
    const SUPABASE_URL = (_APPLIX_CFG.SUPABASE_URL || "https://ytwfccmnkxhwqekayehb.supabase.co").trim();
    const SUPABASE_PUBLISHABLE_KEY = (_APPLIX_CFG.SUPABASE_ANON_KEY || "sb_publishable_-zWpjjDu891mYLPV_ajjNg_kMC5l41X").trim();
    const SCHOOL_EMAIL_DOMAIN = (_APPLIX_CFG.SCHOOL_EMAIL_DOMAIN || "accounts.applix.local").trim();
    const AVATAR_BUCKET = _APPLIX_CFG.AVATAR_BUCKET || "avatars";
    const SCHOOL_LOGO_BUCKET = _APPLIX_CFG.SCHOOL_LOGO_BUCKET || "school-logos";
    const MANAGE_ACCOUNTS_FN = _APPLIX_CFG.MANAGE_ACCOUNTS_FN || "manage-accounts";
    const AI_FUNCTION_NAME = _APPLIX_CFG.AI_FUNCTION_NAME || "applix-ai";
    const PUSH_FUNCTION_NAME = _APPLIX_CFG.PUSH_FUNCTION_NAME || "send-web-push";
    const CONFIG_VAPID_PUBLIC_KEY = (_APPLIX_CFG.VAPID_PUBLIC_KEY || "").trim();
    const IS_SUPER_PORTAL_BOOT = Boolean(window.APPLIX_SUPER_PORTAL) ||
      window.location.pathname.toLowerCase().endsWith("/super.html") ||
      (window.location.hash || "").toLowerCase().includes("super-admin") ||
      new URLSearchParams(window.location.search).get("portal") === "super";
    const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        storageKey: IS_SUPER_PORTAL_BOOT ? "applix-super-auth" : "applix-school-auth",
        persistSession: true,
        autoRefreshToken: true
      }
    });

    // =========================================================================
    // محمّل المكتبات الذكي عند الطلب (Lazy Loader) لتسريع فتح المنصة 5 أضعاف
    // =========================================================================
    const LIB_URLS = {
      tus: "https://cdn.jsdelivr.net/npm/tus-js-client@4/dist/tus.min.js",
      xlsx: "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js",
      mammoth: "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js",
      pdfjs: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
      html2pdf: "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js",
    };
    const _loadedLibs = {};
    function loadLib(key) {
      if (_loadedLibs[key]) return _loadedLibs[key];
      const url = LIB_URLS[key];
      if (!url) return Promise.reject(new Error("مكتبة غير معروفة: " + key));
      _loadedLibs[key] = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = url;
        s.async = true;
        s.onload = () => {
          if (key === "pdfjs" && window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc =
              "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
          }
          resolve();
        };
        s.onerror = () => {
          delete _loadedLibs[key];
          reject(new Error("تعذر تحميل مكتبة " + key + " — تحقق من الإنترنت."));
        };
        document.head.appendChild(s);
      });
      return _loadedLibs[key];
    }

    const skeletonHtml = (cards = 3, tallFirst = false) =>
      `<div class="skel-stack">${Array.from({ length: cards }, (_, i) => `<div class="skel-card ${tallFirst && i === 0 ? "tall" : ""}"></div>`).join("")}</div>`;

    const svgIco = (paths, size = 18) => `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
    const ICO = {
      school: svgIco('<path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/>', 20),
      layers: svgIco('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>', 20),
      user: svgIco('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', 18),
      users: svgIco('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', 17),
      shield: svgIco('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', 20),
      award: svgIco('<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>', 19),
      star: svgIco('<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>', 17),
      cpu: svgIco('<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>', 20),
      book: svgIco('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>', 18),
      sheet: svgIco('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h8M12 13v4"/>', 22),
      doc: svgIco('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h5"/>', 22),
      pdf: svgIco('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15h6"/>', 22),
      key: svgIco('<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>', 17),
      cloud: svgIco('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>', 17),
      trash: svgIco('<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>', 16),
      download: svgIco('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', 16),
      camera: svgIco('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>', 16),
      lock: svgIco('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', 16),
      save: svgIco('<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>', 16),
      emblem: svgIco('<polygon points="12 2 19 6 19 18 12 22 5 18 5 6 12 2"/><circle cx="12" cy="12" r="3"/>', 34),
      calendar: svgIco('<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>', 17),
      bell: svgIco('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>', 17),
      edit: svgIco('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>', 16),
      check: svgIco('<polyline points="20 6 9 17 4 12"/>', 16),
      sliders: svgIco('<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/>', 17),
      upload: svgIco('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>', 16),
      spark: svgIco('<path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z"/>', 17),
      send: svgIco('<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>', 17),
      copy: svgIco('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', 14),
      paperclip: svgIco('<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>', 19),
      file: svgIco('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>', 16),
      back: svgIco('<polyline points="9 18 15 12 9 6"/>', 18),
      menu: svgIco('<path d="M4 7h16M4 12h16M4 17h16"/>', 18),
      clipboard: svgIco('<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/>', 18),
      eye: svgIco('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>', 16),
      mic: svgIco('<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>', 16),
      video: svgIco('<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>', 16),
      play: svgIco('<polygon points="5 3 19 12 5 21 5 3"/>', 16),
      pause: svgIco('<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>', 16),
      stop: svgIco('<rect x="5" y="5" width="14" height="14" rx="2"/>', 16),
      zoomIn: svgIco('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/>', 16),
      zoomOut: svgIco('<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/>', 16),
      home: svgIco('<path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1z"/>', 18),
      flame: svgIco('<path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4.4 2.2-5.7-.1 1.5.8 2.7 1.8 2.7C11.4 7 11 4.5 12 2z"/>', 16),
      volOn: svgIco('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>', 16),
      volOff: svgIco('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>', 16),
      bolt: svgIco('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>', 16),
      trophy: svgIco('<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>', 17),
      activity: svgIco('<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>', 17),
    };

    const FILE_CATEGORIES = ["كتب دراسية", "مذكرات وشرح", "امتحانات سابقة", "مراجعات نهائية", "عروض تقديمية وفيديوهات"];
    const ACCEPTED_EXT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.mp4,.webm,.mov,.mkv,.png,.jpg,.jpeg,.webp,video/*,image/*,application/pdf";
    const DAYS_AR = [{ v: 6, label: "السبت" }, { v: 0, label: "الأحد" }, { v: 1, label: "الإثنين" }, { v: 2, label: "الثلاثاء" }, { v: 3, label: "الأربعاء" }, { v: 4, label: "الخميس" }];
    const AUDIENCE_LABELS = { all: "لكل المدرسة", students: "للطلاب فقط", teachers: "للمدرسين فقط" };
    const ROLE_LABELS = { super_admin: "Super Admin", school_admin: "مدير مدرسة", assistant_admin: "مساعد إداري", teacher: "مدرس", student: "طالب" };
    const EXAM_STATUS_LABELS = { draft: "مسودة (بانتظار الاعتماد)", published: "معتمد ومنشور", cancelled: "ملغى" };
    const BADGE_ICON_OPTS = [
      { key: "award", label: "وسام التميز" },
      { key: "star", label: "نجمة التفوق" },
      { key: "shield", label: "درع الإبداع" },
      { key: "book", label: "شارة العلم" },
      { key: "cpu", label: "شارة التكنولوجيا" },
    ];
    const renderBadgeIcon = (k) => ICO[k] || ICO.award;
    const DEFAULT_APPLIX_SVG = `<svg width="24" height="24" viewBox="0 0 36 36" fill="none"><path d="M7 27L14 9L21 27" stroke="#F1F7FC" stroke-width="2.6" stroke-linecap="square"/><path d="M10.5 21H17.5" stroke="#18D2BD" stroke-width="2.4" stroke-linecap="square"/><path d="M21 9L29.5 27" stroke="#F1F7FC" stroke-width="2.4" stroke-linecap="square"/><path d="M29.5 9L26.5 15.2" stroke="#18D2BD" stroke-width="2.4" stroke-linecap="square"/><path d="M24 20.6L21 27" stroke="#18D2BD" stroke-width="2.4" stroke-linecap="square"/></svg>`;

    let ACTIVE_EXAM_TIMER = null;
    let ACTIVE_EXAM_SYNC_CLEANUP = null;
    let ACTIVE_PROCTOR_CLEANUP = null;
    let ACTIVE_AI_SPEECH = null;
    const stopAiVoiceRecognition = () => {
      if (ACTIVE_AI_SPEECH) {
        try { ACTIVE_AI_SPEECH.onend = null; ACTIVE_AI_SPEECH.stop(); } catch (_) {}
        ACTIVE_AI_SPEECH = null;
      }
      const mb = $("aiMicBtn");
      if (mb) mb.classList.remove("recording");
    };
    const clearExamTimer = () => {
      if (ACTIVE_EXAM_TIMER) { clearInterval(ACTIVE_EXAM_TIMER); ACTIVE_EXAM_TIMER = null; }
      if (typeof ACTIVE_PROCTOR_CLEANUP === "function") {
        try { ACTIVE_PROCTOR_CLEANUP(); } catch (_) {}
        ACTIVE_PROCTOR_CLEANUP = null;
      }
      if (typeof ACTIVE_EXAM_SYNC_CLEANUP === "function") {
        try { ACTIVE_EXAM_SYNC_CLEANUP(); } catch (_) {}
        ACTIVE_EXAM_SYNC_CLEANUP = null;
      }
    };

    const STATE = {
      lang: "ar", theme: "dark", route: "landing", section: "overview", superManagedSchool: null,
      schoolTab: "curriculum", staffSubTab: "teachers", assistantTab: "curriculum",
      teacherTab: "lessons", studentTab: "home",
      studentExamSubTab: "available", communitySubTab: "leaderboard",
      activeExamBuilderId: null, activeExamResultsId: null, activeStudentAttempt: null,
      studentSelectedGradeId: null, studentSelectedSpecId: "all", studentSearch: "", studentCategoryFilter: "الكل",
      ttGradeFilter: "all", ttSpecFilter: "all",
      libSearch: "", libGradeFilter: "all", libSpecFilter: "all", libSubFilter: "all", libTypeFilter: "all",
      dbSearch: "", dbRoleFilter: "all", dbSubTab: "accounts",
      dbStatus: { state: "checking", latencyMs: null, error: null },
      schools: [], session: null, userRecord: null, profileRecord: null, memberships: [],
      assistantPermissions: new Set(), pendingMfaFactorId: null,
      logoMgrSchoolId: null, pendingSchoolLogoFile: null, pendingSchoolLogoDataUrl: "",
      pendingAvatarFile: null, pendingAvatarDataUrl: "", pendingCertPhotoFile: null, pendingCertPhotoDataUrl: "", certPhotoCacheBust: 0,
      bulkSchoolId: null, bulkRows: [],
      studentStatsCache: { userId: null, points: 0, rank: "#—", loadedAt: 0 },
      aiMode: "explain", aiSubject: "عام", aiMessages: [], aiLoadedUserId: null,
      aiQuota: { remaining: null, limit: null }, aiGeneratedMcqs: [], aiSettingsOpen: false, aiPendingFile: null, aiLoadingFile: null, aiLoadedPdf: null, aiTone: "egyptian", aiQuizCount: 5, aiQuizDiff: "medium", aiDraftPrompt: "", studentMyGradeId: "", adminStuSearch: "", adminStuSort: "recent", adminStaffSearch: "", portfolioTarget: null, activeSchoolsCount: 0, schoolsLoadedAt: 0, superSchoolsSearch: "", _lastDrawerKey: "", _lastBottomKey: "", examsSubTab: "list", examResultsSearch: "", examResultsFilter: "all", examGradesFilterExam: "all", bankSearch: "", bankSubjectFilter: "all", bankDiffFilter: "all", aiVoiceLang: "ar-EG", notifCenterTab: "all", notifCloudItems: [], notifLiveAlerts: [], riskSearch: "", riskLevelFilter: "all", riskSubjectFilter: "all", riskReturnRoute: null, teacherAssignSearch: "", teacherAssignFilter: "all", aiDepth: "deep", apploMuted: false, apploCollapsed: false, axDockHidden: false,
    };

    function showToast(msg, isError = false) {
      const wrap = $("toastWrap");
      if (!wrap) return;
      const el = document.createElement("div");
      el.className = "toast" + (isError ? " err" : "");
      el.textContent = msg;
      wrap.appendChild(el);
      setTimeout(() => el.remove(), isError ? 6000 : 3500);
    }

    // أي عملية حفظ/حذف تفشل لازم المستخدم يعرف، والخطوات اللي بعدها تقف
    class DbError extends Error {
      constructor(error) { super(error?.message || "db error"); this.name = "DbError"; }
    }
    const must = async (query) => {
      const res = await query;
      if (res?.error) throw new DbError(res.error);
      return res;
    };
    window.addEventListener("unhandledrejection", (e) => {
      if (e.reason?.name !== "DbError") return;
      e.preventDefault();
      console.error(e.reason);
      showToast(navigator.onLine ? "العملية ما تمتش. حاول تاني، ولو اتكررت تأكد إن عندك صلاحية." : "مفيش اتصال بالإنترنت، العملية ما تمتش.", true);
      document.querySelectorAll('#mainView button[type="submit"]:disabled, #mainView input[type="checkbox"]:disabled').forEach((el) => {
        el.disabled = false;
        if (el.type === "checkbox") el.checked = !el.checked;
      });
    });
    // منع التسليم المكرر لو المستخدم داس على الزرار مرتين
    const lastSubmit = new WeakMap();
    document.addEventListener("submit", (e) => {
      const now = Date.now();
      if (now - (lastSubmit.get(e.target) || 0) < 1000) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      lastSubmit.set(e.target, now);
    }, true);

    const $ = (id) => document.getElementById(id);

    // =========================================================================
    // الكاش والروابط المؤمنة
    // =========================================================================
    // =========================================================================
    // أدوات الأداء: Debounce / Throttle / منع الطلبات المكررة / Timeout / تحرير الذاكرة
    // =========================================================================
    function debounce(fn, wait = 180) {
      let t = null;
      return (...args) => {
        if (t) clearTimeout(t);
        t = setTimeout(() => { t = null; fn(...args); }, wait);
      };
    }
    function throttle(fn, wait = 180) {
      let last = 0, t = null;
      return (...args) => {
        const now = Date.now();
        if (now - last >= wait) { last = now; fn(...args); }
        else {
          if (t) clearTimeout(t);
          t = setTimeout(() => { last = Date.now(); t = null; fn(...args); }, wait - (now - last));
        }
      };
    }
    const INFLIGHT_REQ = new Map();
    function dedup(key, factory) {
      if (INFLIGHT_REQ.has(key)) return INFLIGHT_REQ.get(key);
      const p = Promise.resolve().then(factory).finally(() => { INFLIGHT_REQ.delete(key); });
      INFLIGHT_REQ.set(key, p);
      return p;
    }
    function withTimeout(promise, ms = 16000, msg = "الاتصال بطيء حاليًا، يرجى المحاولة مجددًا.") {
      let timer = null;
      const to = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(msg)), ms); });
      return Promise.race([promise, to]).finally(() => { if (timer) clearTimeout(timer); });
    }
    const TRACKED_BLOB_URLS = new Set();
    function trackBlobUrl(url) {
      if (url && typeof url === "string" && url.startsWith("blob:")) TRACKED_BLOB_URLS.add(url);
      return url;
    }
    function revokeTrackedBlobUrls() {
      TRACKED_BLOB_URLS.forEach((u) => { try { URL.revokeObjectURL(u); } catch (_) {} });
      TRACKED_BLOB_URLS.clear();
    }
    let _webpSupported = null;
    function supportsWebpEncode() {
      if (_webpSupported !== null) return _webpSupported;
      try {
        const c = document.createElement("canvas");
        c.width = 2; c.height = 2;
        _webpSupported = c.toDataURL("image/webp").startsWith("data:image/webp");
      } catch (_) { _webpSupported = false; }
      return _webpSupported;
    }
    document.addEventListener("visibilitychange", () => {
      document.body.classList.toggle("perf-paused", document.hidden);
    });

    const URL_CACHE = new Map();
    const CACHE_TTL_MS = 90000;
    const CACHE = {
      student: { schoolId: null, anns: [], grades: [], specs: [], subjects: [], units: [], lessons: [], loadedAt: 0 },
      curriculum: { schoolId: null, grades: [], specs: [], subjects: [], units: [], lessons: [], loadedAt: 0 },
      library: { schoolId: null, items: [], loadedAt: 0 },
      staff: { schoolId: null, teachers: [], assistants: [], assignments: [], permDefs: [], permAssigns: [], loadedAt: 0 },
      students: { schoolId: null, list: [], loadedAt: 0 },
      timetables: { schoolId: null, list: [], loadedAt: 0 },
      studentsDir: { schoolId: null, map: new Map(), loadedAt: 0 },
      superDb: { users: [], audits: [], alerts: [], loadedAt: 0 },
      superOv: { schools: [], members: [], alertsCount: 0, has2FA: false, loadedAt: 0 },
    };

    function clearAppCaches() { URL_CACHE.clear(); revokeTrackedBlobUrls(); STATE.aiMessages = []; STATE.aiLoadedUserId = null; STATE.aiGeneratedMcqs = []; STATE.aiQuota = { remaining: null, limit: null }; Object.values(CACHE).forEach((c) => { c.loadedAt = 0; if ("schoolId" in c) c.schoolId = null; }); }
    function invalidateSchoolCaches() { Object.keys(CACHE).forEach((k) => { CACHE[k].loadedAt = 0; }); }

    async function getSignedUrlCached(path) {
      if (!path) return null;
      if (path.startsWith("http://") || path.startsWith("https://")) return path;
      const hit = URL_CACHE.get(path);
      if (hit && hit.exp > Date.now()) return hit.url;
      return dedup(`sign:${path}`, async () => {
        const { data } = await sb.storage.from("applix-files").createSignedUrl(path, 3600);
        if (data?.signedUrl) {
          URL_CACHE.set(path, { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 });
          return data.signedUrl;
        }
        return null;
      });
    }

    async function batchSignPaths(paths) {
      const unique = [...new Set(paths.filter((p) => p && !p.startsWith("http://") && !p.startsWith("https://") && !(URL_CACHE.get(p)?.exp > Date.now())))];
      if (!unique.length) return;
      try {
        if (typeof sb.storage.from("applix-files").createSignedUrls === "function") {
          for (let i = 0; i < unique.length; i += 40) {
            const chunk = unique.slice(i, i + 40);
            const { data } = await sb.storage.from("applix-files").createSignedUrls(chunk, 3600);
            if (Array.isArray(data)) {
              const exp = Date.now() + 50 * 60 * 1000;
              data.forEach((row) => {
                if (row?.path && row?.signedUrl) URL_CACHE.set(row.path, { url: row.signedUrl, exp });
              });
            }
          }
          return;
        }
      } catch (_) {}
      await Promise.all(unique.slice(0, 12).map((p) => getSignedUrlCached(p)));
    }

    async function resolveSchoolLogoUrl(logoPath) {
      if (!logoPath) return "";
      if (logoPath.startsWith("http://") || logoPath.startsWith("https://")) return logoPath;
      if (logoPath.startsWith("school-logos/")) {
        const signed = await getSignedUrlCached(logoPath);
        if (signed) return signed;
      }
      const { data: pub } = sb.storage.from(SCHOOL_LOGO_BUCKET).getPublicUrl(logoPath);
      return pub?.publicUrl || "";
    }

    function resolveAvatarUrl(avatarPath) {
      if (!avatarPath) return "";
      if (avatarPath.startsWith("http://") || avatarPath.startsWith("https://")) return avatarPath;
      const { data: pub } = sb.storage.from(AVATAR_BUCKET).getPublicUrl(avatarPath);
      return pub?.publicUrl || "";
    }

    let _imgObserver = null;
    async function hydrateImgElements(imgEls) {
      if (!imgEls.length) return;
      const storagePaths = [];
      imgEls.forEach((img) => {
        const p = img.getAttribute("data-cover-path");
        if (!p) return;
        const isLogo = img.hasAttribute("data-school-logo");
        if (!isLogo || p.startsWith("school-logos/")) storagePaths.push(p);
      });
      if (storagePaths.length) await batchSignPaths(storagePaths);
      await Promise.all(imgEls.map(async (img) => {
        if (!img.isConnected) return;
        const p = img.getAttribute("data-cover-path");
        if (!p) return;
        img.loading = "lazy";
        img.decoding = "async";
        const url = img.hasAttribute("data-school-logo") ? await resolveSchoolLogoUrl(p) : await getSignedUrlCached(p);
        if (url) { img.src = url; img.hidden = false; }
      }));
    }

    async function hydrateSignedImages() {
      const imgs = Array.from(document.querySelectorAll("img[data-cover-path]")).filter((img) => !img.dataset.hydrated);
      if (!imgs.length) return;
      if (typeof IntersectionObserver !== "function" || imgs.length <= 6) {
        imgs.forEach((im) => { im.dataset.hydrated = "1"; });
        return hydrateImgElements(imgs);
      }
      if (_imgObserver) { try { _imgObserver.disconnect(); } catch (_) {} }
      let pending = [];
      let flushTimer = null;
      const flush = () => {
        const batch = pending.splice(0, pending.length);
        if (batch.length) hydrateImgElements(batch);
      };
      _imgObserver = new IntersectionObserver((entries) => {
        entries.forEach((ent) => {
          if (ent.isIntersecting) {
            const el = ent.target;
            _imgObserver.unobserve(el);
            if (!el.dataset.hydrated) {
              el.dataset.hydrated = "1";
              pending.push(el);
            }
          }
        });
        if (pending.length) {
          if (flushTimer) clearTimeout(flushTimer);
          flushTimer = setTimeout(flush, 35);
        }
      }, { rootMargin: "260px 0px" });
      imgs.forEach((img) => _imgObserver.observe(img));
    }

    const isSuperAdminRoute = () => Boolean(window.APPLIX_SUPER_PORTAL) || window.location.pathname.toLowerCase().endsWith("/super.html") || (window.location.hash || "").toLowerCase().includes("super-admin") || new URLSearchParams(window.location.search).get("portal") === "super";
    const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

    // تنضيف HTML الناتج من ملفات المستخدمين (Word / Excel) قبل عرضه
    const sanitizeDocHtml = (html) => {
      const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
      doc.querySelectorAll("script,style,iframe,frame,object,embed,form,input,button,textarea,select,link,meta,base,svg,math,template,noscript").forEach((el) => el.remove());
      doc.body.querySelectorAll("*").forEach((el) => {
        Array.from(el.attributes).forEach((a) => {
          const n = a.name.toLowerCase(), v = a.value.replace(/[\u0000-\u0020]/g, "");
          const ok = n === "href" ? /^(https?:|mailto:|tel:|#)/i.test(v)
            : n === "src" ? /^data:image\/(png|jpe?g|gif|webp|bmp);/i.test(v)
            : ["alt", "title", "dir", "colspan", "rowspan", "id", "start"].includes(n);
          if (!ok) el.removeAttribute(a.name);
        });
        if (el.tagName === "A" && /^https?:/i.test(el.getAttribute("href") || "")) { el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener noreferrer"); }
      });
      return doc.body.innerHTML;
    };
    const idToInternalEmail = (rawId) => `${String(rawId || "").trim().toLowerCase().replace(/[^a-z0-9._-]/g, "")}@${SCHOOL_EMAIL_DOMAIN}`;
    const shuffleArray = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const formatLocalDT = (d) => { const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
    function guessMimeType(name, fb = "") {
      const ext = (name || "").split(".").pop().toLowerCase();
      return ({ pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", mkv: "video/x-matroska", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" })[ext] || fb || "application/octet-stream";
    }
    function fileTypeKey(name, mime = "") {
      const ext = (name || "").split(".").pop().toLowerCase(), m = (mime || "").toLowerCase();
      if (ext === "pdf" || m.includes("pdf")) return "pdf";
      if (ext === "doc" || ext === "docx" || m.includes("word")) return "word";
      if (ext === "ppt" || ext === "pptx" || m.includes("presentation") || m.includes("powerpoint")) return "ppt";
      if (ext === "xls" || ext === "xlsx" || m.includes("excel") || m.includes("spreadsheet")) return "excel";
      if (["mp4", "webm", "mov", "mkv"].includes(ext) || m.startsWith("video/")) return "video";
      if (["png", "jpg", "jpeg", "webp", "gif"].includes(ext) || m.startsWith("image/")) return "image";
      return "other";
    }
    const fileTypeLabel = (n, m = "") => ({ pdf: "PDF", word: "Word", ppt: "PowerPoint", excel: "Excel", video: "فيديو", image: "صورة", other: "ملف" })[fileTypeKey(n, m)];
    const formatBytes = (b) => { const n = Number(b) || 0; return n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`; };

    async function uploadFileResumable({ file, objectPath, onProgress, onStatus }) {
      if (!navigator.onLine) throw new Error("لا يوجد اتصال بالإنترنت. وصّل الشبكة ثم اضغط استكمال الرفع.");
      const { data: { session } } = await sb.auth.getSession();
      if (!session) throw new Error("انتهت الجلسة، سجل الدخول مرة أخرى.");
      const mimeType = guessMimeType(file.name, file.type);
      if (!window.tus) { try { await loadLib("tus"); } catch (_) {} }
      if (window.tus && typeof window.tus.Upload === "function") {
        return new Promise((resolve, reject) => {
          let settled = false;
          const fail = (msg) => { if (settled) return; settled = true; window.removeEventListener("offline", onOff); reject(new Error(msg)); };
          const upload = new window.tus.Upload(file, {
            endpoint: `${SUPABASE_URL}/storage/v1/upload/resumable`,
            retryDelays: [0, 2000, 4000, 8000],
            headers: { authorization: `Bearer ${session.access_token}`, apikey: SUPABASE_PUBLISHABLE_KEY, "x-upsert": "true" },
            uploadDataDuringCreation: true, removeFingerprintOnSuccess: true,
            metadata: { bucketName: "applix-files", objectName: objectPath, contentType: mimeType, cacheControl: "3600" },
            chunkSize: 6 * 1024 * 1024,
            onError(err) { fail(!navigator.onLine ? "انقطع الإنترنت أثناء الرفع. اضغط استكمال عند عودته." : `تعذر الرفع: ${err?.message || "خطأ في الشبكة"}`); },
            onProgress(u, t) { if (onProgress) onProgress(t > 0 ? Math.min(100, Math.round((u / t) * 100)) : 0, u, t); },
            onSuccess() { if (settled) return; settled = true; window.removeEventListener("offline", onOff); if (onProgress) onProgress(100, file.size, file.size); resolve({ objectPath, mimeType }); },
          });
          const onOff = () => { if (onStatus) onStatus("انقطع الإنترنت — إيقاف مؤقت..."); try { upload.abort(); } catch (_) {} fail("انقطع الإنترنت أثناء الرفع."); };
          window.addEventListener("offline", onOff);
          upload.findPreviousUploads().then((prev) => { if (prev.length) { if (onStatus) onStatus("جارٍ استكمال الرفع..."); upload.resumeFromPreviousUpload(prev[0]); } else if (onStatus) onStatus("جارٍ رفع الملف..."); upload.start(); }).catch(() => { if (onStatus) onStatus("جارٍ رفع الملف..."); upload.start(); });
        });
      }
      const { error } = await sb.storage.from("applix-files").upload(objectPath, file, { contentType: mimeType, upsert: true });
      if (error) throw error;
      if (onProgress) onProgress(100, file.size, file.size);
      return { objectPath, mimeType };
    }

    async function triggerFastDownload({ id, kind, filePath, fileName, btnEl }) {
      const orig = btnEl.textContent; btnEl.disabled = true; btnEl.textContent = "جارٍ التحضير...";
      try {
        const { data, error } = await sb.storage.from("applix-files").createSignedUrl(filePath, 3600, { download: fileName || true });
        if (error || !data?.signedUrl) throw new Error(error?.message || "تعذر تجهيز رابط التحميل.");
        if (id && kind === "library") sb.rpc("increment_library_download", { p_lib_id: id }).then(() => {});
        else if (id && kind === "lesson") sb.rpc("increment_lesson_download", { p_lesson_id: id }).then(() => {});
        // No XP awarded for file downloads
        window.location.assign(data.signedUrl);
      } catch (err) { showToast(err.message || "خطأ أثناء التحميل.", true); }
      finally { setTimeout(() => { btnEl.disabled = false; btnEl.textContent = orig; }, 900); }
    }

    function canOpenWithAi(fileName, mimeType = "") {
      const k = fileTypeKey(fileName, mimeType);
      const ext = (fileName || "").split(".").pop().toLowerCase();
      return k === "pdf" || k === "image" || ext === "docx" || ["txt", "csv", "md"].includes(ext);
    }

    let _aiPendingRefreshHook = null;
    let _aiFileAbortCtrl = null;
    const refreshAiPendingUi = () => { if (typeof _aiPendingRefreshHook === "function") _aiPendingRefreshHook(); };

    async function renderPdfPageAsAttachment(pdfDoc, pageNum, fileName, fileSize) {
      const safePage = Math.max(1, Math.min(pdfDoc.numPages, Number(pageNum) || 1));
      const page = await pdfDoc.getPage(safePage);
      const vp0 = page.getViewport({ scale: 1 });
      const scale = Math.min(2.0, Math.max(1.2, 1300 / Math.max(vp0.width, vp0.height, 1)));
      const vp = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(vp.width);
      canvas.height = Math.round(vp.height);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
      return {
        name: `${fileName} — صفحة ${safePage} من ${pdfDoc.numPages}`,
        baseName: fileName,
        size: fileSize || 0,
        kind: "pdf_page",
        mime_type: "image/jpeg",
        previewUrl: dataUrl,
        base64: dataUrl.split(",")[1] || "",
        extracted_text: null,
        pdfPage: safePage,
        pdfTotalPages: pdfDoc.numPages,
      };
    }

    async function downloadStorageBlobWithProgress(filePath, signal, onProgress) {
      const url = await getSignedUrlCached(filePath);
      if (url) {
        try {
          const res = await fetch(url, { signal });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const total = Number(res.headers.get("content-length")) || 0;
          if (res.body && typeof res.body.getReader === "function") {
            const reader = res.body.getReader();
            const chunks = [];
            let received = 0;
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              chunks.push(value);
              received += value.byteLength;
              if (onProgress) {
                const pct = total > 0 ? Math.min(82, Math.round((received / total) * 80)) : Math.min(75, 12 + Math.round(received / 250000));
                const lbl = total > 0
                  ? `جارٍ تحميل الملف (${formatBytes(received)} / ${formatBytes(total)})...`
                  : `جارٍ تحميل الملف (${formatBytes(received)})...`;
                onProgress(pct, lbl);
              }
            }
            return new Blob(chunks, { type: res.headers.get("content-type") || "application/octet-stream" });
          }
          return await res.blob();
        } catch (err) {
          if (err?.name === "AbortError") throw err;
          // Fallback to official Supabase Storage download method
        }
      }
      if (onProgress) onProgress(30, "جارٍ سحب الملف من السحابة...");
      const { data: dlBlob, error: dlErr } = await sb.storage.from("applix-files").download(filePath);
      if (dlErr || !dlBlob) throw new Error(dlErr?.message || "تعذر تحميل الملف لقراءته.");
      return dlBlob;
    }

    async function askAiAboutFile({ filePath, fileName, mimeType, subjectName }) {
      if (!filePath) return;
      if (_aiFileAbortCtrl) { try { _aiFileAbortCtrl.abort(); } catch (_) {} }
      _aiFileAbortCtrl = new AbortController();
      const signal = _aiFileAbortCtrl.signal;
      const safeName = fileName || "document.pdf";

      // Switch IMMEDIATELY to full-screen APPLIX AI with live progress bar
      STATE.aiPendingFile = null;
      STATE.aiLoadedPdf = null;
      STATE.aiLoadingFile = { name: safeName, pct: 6, status: "جارٍ تجهيز الرابط وتحميل الملف..." };
      if (subjectName) STATE.aiSubject = subjectName;
      STATE.route = "ai_assistant";
      render();

      const updateProg = (pct, status) => {
        if (!STATE.aiLoadingFile) return;
        STATE.aiLoadingFile.pct = Math.max(STATE.aiLoadingFile.pct, Math.min(99, pct));
        STATE.aiLoadingFile.status = status;
        refreshAiPendingUi();
      };

      try {
        const blob = await downloadStorageBlobWithProgress(filePath, signal, updateProg);
        if (signal.aborted) return;
        updateProg(85, "جارٍ قراءة وتجهيز الملف للمعلم الذكي...");
        const file = new File([blob], safeName, { type: guessMimeType(safeName, mimeType || blob.type) });
        const prepared = await prepareAiAttachment(file, updateProg);
        if (signal.aborted) return;
        STATE.aiLoadingFile = null;
        STATE.aiPendingFile = prepared;
        refreshAiPendingUi();
        showToast(`تم إرفاق «${safeName}» بنجاح — اكتب سؤالك الآن.`);
        if ($("aiInput")) $("aiInput").focus();
      } catch (err) {
        if (err?.name === "AbortError") return;
        STATE.aiLoadingFile = null;
        refreshAiPendingUi();
        showToast(err.message || "تعذر نقل الملف إلى المعلم الذكي.", true);
      } finally {
        if (_aiFileAbortCtrl && _aiFileAbortCtrl.signal === signal) _aiFileAbortCtrl = null;
      }
    }

    // =========================================================================
    // معاينة الملفات داخل المنصة (PDF تفاعلي / صور / فيديو / Word / Excel)
    // =========================================================================
    let _previewAbortCtrl = null;
    function closeFilePreviewModal() {
      if (_previewAbortCtrl) { try { _previewAbortCtrl.abort(); } catch (_) {} _previewAbortCtrl = null; }
      const modal = $("filePreviewModal");
      if (modal) { modal.hidden = true; modal.innerHTML = ""; }
      document.body.style.overflow = "";
    }

    async function openFilePreviewModal({ filePath, fileName, mimeType = "", subjectName = "عام" }) {
      if (!filePath) return;
      const modal = $("filePreviewModal");
      if (!modal) return;
      if (_previewAbortCtrl) { try { _previewAbortCtrl.abort(); } catch (_) {} }
      _previewAbortCtrl = new AbortController();
      const signal = _previewAbortCtrl.signal;

      const safeName = fileName || "ملف";
      const kind = fileTypeKey(safeName, mimeType);
      const canAi = canOpenWithAi(safeName, mimeType);

      document.body.style.overflow = "hidden";
      modal.hidden = false;
      modal.innerHTML = `
        <div class="preview-topbar">
          <div class="row" style="min-width:0;gap:8px;">
            <button type="button" class="ai-icon-act" id="pvCloseBtn" title="إغلاق">×</button>
            <div class="preview-title">${esc(safeName)}</div>
          </div>
          <div class="row" style="gap:6px;flex-shrink:0;">
            ${canAi ? `<button type="button" class="btn btn-ai-inline btn-sm" id="pvAskAiBtn">${ICO.spark} APPLIX AI</button>` : ""}
            <button type="button" class="btn btn-primary btn-sm" id="pvDlBtn">${ICO.download} تحميل</button>
          </div>
        </div>
        <div class="preview-toolbar" id="pvToolbar" hidden></div>
        <div class="preview-stage" id="pvStage">
          <div class="card stack" style="width:min(100%,460px);margin:auto;text-align:center;">
            <strong id="pvLoadLbl">جارٍ تجهيز المعاينة داخل المنصة...</strong>
            <div class="progress-track"><div class="progress-fill" id="pvProgFill" style="width:15%;"></div></div>
          </div>
        </div>`;

      $("pvCloseBtn").addEventListener("click", closeFilePreviewModal);
      if ($("pvAskAiBtn")) {
        $("pvAskAiBtn").addEventListener("click", () => {
          closeFilePreviewModal();
          askAiAboutFile({ filePath, fileName: safeName, mimeType, subjectName });
        });
      }
      $("pvDlBtn").addEventListener("click", () => triggerFastDownload({ filePath, fileName: safeName, kind: "other", btnEl: $("pvDlBtn") }));

      const stage = $("pvStage"), toolbar = $("pvToolbar");
      try {
        const url = await getSignedUrlCached(filePath);
        if (signal.aborted) return;
        if (!url) throw new Error("تعذر إنشاء رابط المعاينة.");

        // 1) Images
        if (kind === "image") {
          stage.innerHTML = `<img loading="lazy" decoding="async" src="${esc(url)}" class="preview-media" alt="${esc(safeName)}" />`;
          return;
        }

        // 2) Videos
        if (kind === "video") {
          stage.innerHTML = `<video src="${esc(url)}" class="preview-media" controls playsinline preload="metadata" style="width:min(100%,900px);"></video>`;
          return;
        }

        // 3) Interactive PDF Canvas Viewer (works smoothly on Android/iOS & Desktop)
        if (kind === "pdf") {
          const blob = await downloadStorageBlobWithProgress(filePath, signal, (pct, lbl) => {
            if ($("pvLoadLbl")) $("pvLoadLbl").textContent = lbl;
            if ($("pvProgFill")) $("pvProgFill").style.width = `${pct}%`;
          });
          if (signal.aborted) return;
          if ($("pvLoadLbl")) $("pvLoadLbl").textContent = "جارٍ تشغيل عارض الـ PDF...";
          if (!window.pdfjsLib) await loadLib("pdfjs");
          const pdfDoc = await window.pdfjsLib.getDocument({ data: await blob.arrayBuffer() }).promise;
          if (signal.aborted) return;

          let curPage = 1, zoom = 1.25, rendering = false;
          toolbar.hidden = false;
          toolbar.innerHTML = `
            <button type="button" class="btn btn-outline btn-sm" id="pvPrevP">السابق</button>
            <div class="row" style="gap:4px;">
              <input type="number" id="pvPageIn" class="input mono" min="1" max="${pdfDoc.numPages}" value="1" style="width:68px;min-height:34px;text-align:center;padding:0 6px;" />
              <span class="text-xs muted mono">/ ${pdfDoc.numPages}</span>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="pvNextP">التالي</button>
            <button type="button" class="ai-icon-act" id="pvZoomOut" title="تصغير">${ICO.zoomOut}</button>
            <button type="button" class="ai-icon-act" id="pvZoomIn" title="تكبير">${ICO.zoomIn}</button>
            <button type="button" class="btn btn-teal btn-sm" id="pvAiThisPage">${ICO.spark} اشرح هذه الصفحة</button>`;

          stage.innerHTML = `<canvas id="pvPdfCanvas" class="preview-pdf-canvas"></canvas>`;

          const renderPage = async (num) => {
            if (rendering) return;
            rendering = true;
            curPage = Math.max(1, Math.min(pdfDoc.numPages, Number(num) || 1));
            if ($("pvPageIn")) $("pvPageIn").value = curPage;
            $("pvPrevP").disabled = curPage <= 1;
            $("pvNextP").disabled = curPage >= pdfDoc.numPages;
            try {
              const page = await pdfDoc.getPage(curPage);
              const vp0 = page.getViewport({ scale: 1 });
              const fitW = Math.min(window.innerWidth - 28, 900);
              const baseScale = fitW / Math.max(vp0.width, 1);
              const dpr = Math.min(window.devicePixelRatio || 1, 2);
              const vp = page.getViewport({ scale: baseScale * zoom * dpr });
              const canvas = $("pvPdfCanvas");
              if (!canvas) return;
              canvas.width = Math.round(vp.width);
              canvas.height = Math.round(vp.height);
              canvas.style.width = `${Math.round(vp.width / dpr)}px`;
              canvas.style.height = `${Math.round(vp.height / dpr)}px`;
              const ctx = canvas.getContext("2d");
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              await page.render({ canvasContext: ctx, viewport: vp }).promise;
            } finally { rendering = false; }
          };

          $("pvPrevP").addEventListener("click", () => renderPage(curPage - 1));
          $("pvNextP").addEventListener("click", () => renderPage(curPage + 1));
          $("pvPageIn").addEventListener("change", () => renderPage($("pvPageIn").value));
          $("pvZoomIn").addEventListener("click", () => { zoom = Math.min(2.4, zoom + 0.25); renderPage(curPage); });
          $("pvZoomOut").addEventListener("click", () => { zoom = Math.max(0.75, zoom - 0.25); renderPage(curPage); });
          $("pvAiThisPage").addEventListener("click", async () => {
            const btn = $("pvAiThisPage"); btn.disabled = true; btn.textContent = "جارٍ النقل...";
            try {
              STATE.aiLoadedPdf = { doc: pdfDoc, name: safeName, size: blob.size, numPages: pdfDoc.numPages, currentPage: curPage };
              STATE.aiPendingFile = await renderPdfPageAsAttachment(pdfDoc, curPage, safeName, blob.size);
              if (subjectName) STATE.aiSubject = subjectName;
              closeFilePreviewModal();
              STATE.route = "ai_assistant";
              render();
              showToast(`تم نقل صفحة ${curPage} إلى APPLIX AI — اسأل عنها الآن.`);
            } catch (e) {
              showToast(e.message || "تعذر نقل الصفحة.", true);
              btn.disabled = false; btn.innerHTML = `${ICO.spark} اشرح هذه الصفحة`;
            }
          });

          await renderPage(1);
          return;
        }

        // 4) Word (.docx)
        const ext = safeName.split(".").pop().toLowerCase();
        if (ext === "docx") {
          const blob = await downloadStorageBlobWithProgress(filePath, signal, (pct, lbl) => {
            if ($("pvLoadLbl")) $("pvLoadLbl").textContent = lbl;
            if ($("pvProgFill")) $("pvProgFill").style.width = `${pct}%`;
          });
          if (signal.aborted) return;
          if (!window.mammoth) await loadLib("mammoth");
          const res = await window.mammoth.convertToHtml({ arrayBuffer: await blob.arrayBuffer() });
          stage.innerHTML = `<div class="preview-doc-paper" dir="auto">${sanitizeDocHtml(res.value) || "<p>الملف فارغ.</p>"}</div>`;
          return;
        }

        // 5) Excel (.xlsx / .xls / .csv)
        if (kind === "excel" || ext === "csv") {
          const blob = await downloadStorageBlobWithProgress(filePath, signal, (pct, lbl) => {
            if ($("pvLoadLbl")) $("pvLoadLbl").textContent = lbl;
            if ($("pvProgFill")) $("pvProgFill").style.width = `${pct}%`;
          });
          if (signal.aborted) return;
          if (!window.XLSX) await loadLib("xlsx");
          const wb = XLSX.read(await blob.arrayBuffer(), { type: "array" });
          const htmlTbl = XLSX.utils.sheet_to_html(wb.Sheets[wb.SheetNames[0]]);
          stage.innerHTML = `<div class="preview-doc-paper" dir="auto">${sanitizeDocHtml(htmlTbl)}</div>`;
          return;
        }

        // 6) PowerPoint / Other office docs via Office/Google Viewer fallback
        const viewerUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`;
        stage.innerHTML = `
          <iframe src="${esc(viewerUrl)}" style="width:min(100%,960px);height:78vh;border:1px solid var(--border-subtle);border-radius:12px;background:#fff;" title="${esc(safeName)}"></iframe>
          <div class="text-xs muted">إذا لم تظهر المعاينة تلقائيًا لهذا النوع من الملفات، يمكنك الضغط على «تحميل» بالأعلى.</div>`;
      } catch (err) {
        if (err?.name === "AbortError") return;
        stage.innerHTML = `<div class="card stack" style="max-width:460px;margin:auto;text-align:center;"><div class="notice notice-danger">${esc(err.message || "تعذر عرض معاينة الملف.")}</div><button type="button" class="btn btn-primary btn-sm" id="pvErrDl">تحميل الملف مباشرة</button></div>`;
        if ($("pvErrDl")) $("pvErrDl").addEventListener("click", () => triggerFastDownload({ filePath, fileName: safeName, kind: "other", btnEl: $("pvErrDl") }));
      }
    }

    function bindDownloadButtons() {
      document.querySelectorAll("[data-dl-path]").forEach((btn) => btn.addEventListener("click", () => triggerFastDownload({
        id: btn.getAttribute("data-dl-id"), kind: btn.getAttribute("data-dl-kind") || "lesson",
        filePath: btn.getAttribute("data-dl-path"), fileName: btn.getAttribute("data-dl-name"), btnEl: btn,
      })));
      document.querySelectorAll("[data-ask-ai-path]").forEach((btn) => btn.addEventListener("click", () => askAiAboutFile({
        filePath: btn.getAttribute("data-ask-ai-path"),
        fileName: btn.getAttribute("data-ask-ai-name"),
        mimeType: btn.getAttribute("data-ask-ai-mime") || "",
        subjectName: btn.getAttribute("data-ask-ai-subject") || "عام",
        btnEl: btn,
      })));
      document.querySelectorAll("[data-preview-path]").forEach((btn) => btn.addEventListener("click", () => openFilePreviewModal({
        filePath: btn.getAttribute("data-preview-path"),
        fileName: btn.getAttribute("data-preview-name"),
        mimeType: btn.getAttribute("data-preview-mime") || "",
        subjectName: btn.getAttribute("data-preview-subject") || "عام",
      })));
    }

    const passwordFieldHtml = (id, ph = "••••••", req = true, minLen = "") => `<div class="pass-wrap"><input id="${id}" class="input" type="password" ${req ? "required" : ""} ${minLen ? `minlength="${minLen}"` : ""} placeholder="${esc(ph)}" autocomplete="current-password" /><button type="button" class="pass-toggle" data-toggle-pass="${id}" aria-label="إظهار"><svg class="eye-open" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-closed" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" hidden><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.77 21.77 0 0 1 5.06-5.94"/><path d="M1 1l22 22"/></svg></button></div>`;
    function bindPasswordToggles() {
      document.querySelectorAll("[data-toggle-pass]").forEach((b) => b.addEventListener("click", () => {
        const i = $(b.getAttribute("data-toggle-pass")); if (!i) return;
        const sh = i.type === "password"; i.type = sh ? "text" : "password";
        b.querySelector(".eye-open").hidden = sh; b.querySelector(".eye-closed").hidden = !sh;
      }));
    }

    async function callManageAccounts(payload) {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) throw new Error("انتهت الجلسة.");
      const res = await fetch(`${SUPABASE_URL}/functions/v1/${MANAGE_ACCOUNTS_FN}`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, apikey: SUPABASE_PUBLISHABLE_KEY }, body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `خطأ (${res.status})`);
      return data;
    }

    async function probeHealthLight() {
      return dedup("probe_health_light", async () => {
        const t0 = performance.now();
        try {
          const res = await withTimeout(
            sb.from("schools").select("id", { count: "exact", head: true }).eq("status", "active"),
            10000,
            "تعذر الاتصال بقاعدة البيانات"
          );
          STATE.dbStatus = res.error
            ? { state: "error", latencyMs: Math.round(performance.now() - t0), error: res.error.message }
            : { state: "connected", latencyMs: Math.round(performance.now() - t0), error: null };
          if (!res.error && typeof res.count === "number") STATE.activeSchoolsCount = res.count;
        } catch (err) {
          STATE.dbStatus = { state: "error", latencyMs: Math.round(performance.now() - t0), error: err?.message || "Network error" };
        }
        updateCloudPill();
      });
    }

    async function probeAndLoadSchools(force = false) {
      if (!force && STATE.schools.length && STATE.schoolsLoadedAt && Date.now() - STATE.schoolsLoadedAt <= CACHE_TTL_MS) {
        updateCloudPill();
        return;
      }
      return dedup("probe_load_schools", async () => {
        const t0 = performance.now();
        let res = await sb.from("schools").select("id, slug, name_ar, name_en, status, logo_path, logo_shape, created_at").order("created_at").limit(300);
        if (res.error && String(res.error.message || "").includes("logo_shape")) {
          res = await sb.from("schools").select("id, slug, name_ar, name_en, status, logo_path, created_at").order("created_at").limit(300);
        }
        STATE.dbStatus = res.error ? { state: "error", latencyMs: Math.round(performance.now() - t0), error: res.error.message } : { state: "connected", latencyMs: Math.round(performance.now() - t0), error: null };
        if (!res.error) {
          STATE.schools = (res.data || []).map((s) => ({ ...s, logo_shape: s.logo_shape || "circle" }));
          STATE.activeSchoolsCount = STATE.schools.filter((s) => s.status === "active").length;
          STATE.schoolsLoadedAt = Date.now();
        }
        updateCloudPill();
      });
    }

    async function loadAuthenticatedContext() {
      const { data: { session } } = await sb.auth.getSession();
      STATE.session = session; STATE.userRecord = null; STATE.profileRecord = null; STATE.memberships = []; STATE.assistantPermissions = new Set();
      if (!session) return;
      const uid = session.user.id;
      const [uR, pR, mR] = await Promise.all([
        sb.from("users").select("id, platform_code, is_super_admin, global_status, must_change_password").eq("id", uid).maybeSingle().then((r) => r.error ? sb.from("users").select("id, platform_code, is_super_admin, global_status").eq("id", uid).maybeSingle() : r),
        sb.from("profiles").select("*").eq("user_id", uid).maybeSingle(),
        sb.from("school_memberships").select("id, school_id, role, membership_status, schools(*)").eq("user_id", uid).eq("membership_status", "active"),
      ]);
      STATE.userRecord = uR.data || null; STATE.profileRecord = pR.data || null; STATE.memberships = mR.data || [];
      const u = STATE.userRecord, schoolStatus = STATE.memberships[0]?.schools?.status;
      if (u && (u.global_status !== "active" || (!u.is_super_admin && schoolStatus && schoolStatus !== "active"))) {
        await sb.auth.signOut();
        STATE.session = null; STATE.userRecord = null; STATE.profileRecord = null; STATE.memberships = [];
        showToast("تم إيقاف الحساب أو المدرسة مؤقتًا. تواصل مع الإدارة.", true);
        return;
      }
      const ast = STATE.memberships.find((m) => m.role === "assistant_admin");
      if (ast) {
        const { data: perms } = await sb.from("permission_assignments").select("permission_key").eq("membership_id", ast.id);
        STATE.assistantPermissions = new Set((perms || []).map((p) => p.permission_key));
      }
      const stuMem = STATE.memberships.find((m) => m.role === "student");
      if (stuMem) { syncAxProgressToCloud(stuMem.school_id).catch(() => {}); }
      loadServerReadAnnouncementIds().catch(() => {});
      syncExistingPushSubscription().catch(() => {});
      startRealtimeNotifications();
      refreshNotificationCenter().catch(() => {});
    }

    // =========================================================================
    // محرك إشعارات Web Push الحقيقية + تتبع قراءة الإعلانات على السيرفر + Realtime
    // =========================================================================
    let _serverReadAnnIds = new Set();
    let _notifRealtimeChan = null;
    let _cachedVapidKey = CONFIG_VAPID_PUBLIC_KEY || "";

    function isIosDevice() {
      return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    }
    function isStandalonePwa() {
      return Boolean(window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator.standalone === true);
    }
    function urlBase64ToUint8Array(base64String) {
      const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
      const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
      const rawData = atob(base64);
      const output = new Uint8Array(rawData.length);
      for (let i = 0; i < rawData.length; ++i) output[i] = rawData.charCodeAt(i);
      return output;
    }

    async function loadServerReadAnnouncementIds() {
      if (!STATE.session) { _serverReadAnnIds = new Set(); return _serverReadAnnIds; }
      try {
        const { data, error } = await sb.rpc("get_my_read_announcement_ids");
        if (!error && Array.isArray(data)) {
          _serverReadAnnIds = new Set(data.map((id) => String(id)));
          const local = loadSeenAnnsSet();
          _serverReadAnnIds.forEach((id) => local.add(id));
          try { localStorage.setItem(getSeenAnnsKey(), JSON.stringify([...local].slice(-150))); } catch (_) {}
        }
      } catch (_) {}
      return _serverReadAnnIds;
    }

    async function callPushEdgeFn(payload) {
      const { data: { session } } = await sb.auth.getSession();
      const headers = { "Content-Type": "application/json", apikey: SUPABASE_PUBLISHABLE_KEY };
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
      const res = await fetch(`${SUPABASE_URL}/functions/v1/${PUSH_FUNCTION_NAME}`, {
        method: "POST", headers, body: JSON.stringify(payload),
      });
      return await res.json().catch(() => ({}));
    }

    async function getVapidPublicKeySafe() {
      if (_cachedVapidKey) return _cachedVapidKey;
      try {
        const res = await callPushEdgeFn({ action: "get_public_key" });
        if (res?.public_key) _cachedVapidKey = String(res.public_key).trim();
      } catch (_) {}
      return _cachedVapidKey;
    }

    async function syncExistingPushSubscription() {
      if (!STATE.session || !("serviceWorker" in navigator) || !("PushManager" in window)) return false;
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
      try {
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          const vapid = await getVapidPublicKeySafe();
          if (!vapid) return false;
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapid),
          });
        }
        const json = sub?.toJSON?.();
        if (json?.endpoint && json?.keys?.p256dh && json?.keys?.auth) {
          const sid = getActiveSchool()?.id || STATE.memberships?.[0]?.school_id || null;
          await sb.rpc("save_my_push_subscription", {
            p_school_id: sid,
            p_endpoint: json.endpoint,
            p_p256dh: json.keys.p256dh,
            p_auth: json.keys.auth,
            p_user_agent: navigator.userAgent || "",
          });
          return true;
        }
      } catch (_) {}
      return false;
    }

    async function requestAndEnableWebPush() {
      if (isIosDevice() && !isStandalonePwa()) {
        showToast("على أجهزة الآيفون: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية» وافتح التطبيق لتفعيل إشعارات الموبايل.", true);
        return false;
      }
      if (typeof Notification === "undefined") {
        showToast("هذا المتصفح لا يدعم إشعارات المتصفح.", true);
        return false;
      }
      try {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          showToast("لم يتم السماح بالإشعارات. يمكنك تفعيلها لاحقًا من إعدادات المتصفح.", true);
          return false;
        }
        const ok = await syncExistingPushSubscription();
        if (ok) {
          showToast("تم تفعيل إشعارات الموبايل الحقيقية بنجاح — ستصلك التنبيهات حتى والمنصة مغلقة.");
        } else {
          showToast("تم السماح بالإشعارات بنجاح (أضف مفاتيح VAPID في أسرار Supabase لتفعيل الإشعارات في الخلفية).");
        }
        return true;
      } catch (err) {
        showToast("تعذر تفعيل الإشعارات: " + (err.message || err), true);
        return false;
      }
    }

    function sendRealWebPush({ schoolId = null, gradeId = null, audience = "students", targetUserId = null, title = "", body = "", actionRoute = "home" }) {
      if (!title) return;
      callPushEdgeFn({
        school_id: schoolId,
        grade_id: gradeId || null,
        audience,
        target_user_id: targetUserId || null,
        title,
        body,
        action_route: actionRoute,
      }).catch(() => {});
    }

    function startRealtimeNotifications() {
      if (_notifRealtimeChan) {
        try { sb.removeChannel(_notifRealtimeChan); } catch (_) {}
        _notifRealtimeChan = null;
      }
      const uid = STATE.session?.user?.id;
      if (!uid || typeof sb.channel !== "function") return;
      try {
        _notifRealtimeChan = sb.channel(`applix_notifs_${uid}`)
          .on("postgres_changes", { event: "INSERT", schema: "public", table: "user_notifications", filter: `user_id=eq.${uid}` }, (payload) => {
            const n = payload?.new;
            if (!n) return;
            STATE.notifCloudItems = [n, ...(STATE.notifCloudItems || []).filter((x) => x.id !== n.id)].slice(0, 50);
            updateTopAnnBell(_latestVisibleAnns);
            showToast(n.title || "إشعار جديد");
            if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
              try { new Notification(n.title || "APPLIX", { body: n.body || "", icon: "./icon.svg", dir: "rtl", lang: "ar" }); } catch (_) {}
            }
          })
          .subscribe();
      } catch (_) {}
    }

    function renderPushPromptBannerHtml() {
      if (!STATE.session || typeof Notification === "undefined") return "";
      if (Notification.permission === "granted") return "";
      if (sessionStorage.getItem("applix_push_dismissed") === "1") return "";
      const iosNeedsPwa = isIosDevice() && !isStandalonePwa();
      return `<section class="push-prompt-card reveal-up" id="pushPromptCard">
        <div style="flex:1;min-width:210px;">
          <strong style="font-size:.94rem;display:flex;align-items:center;gap:6px;color:var(--accent-teal);">${ICO.bell} تفعيل إشعارات الواجبات والاختبارات</strong>
          <div class="text-xs muted" style="margin-top:3px;">
            ${iosNeedsPwa
              ? "لتصلك الإشعارات على الآيفون: اضغط زر المشاركة في المتصفح ثم «إضافة إلى الشاشة الرئيسية» وافتح التطبيق منها."
              : "اسمح بالإشعارات لتصلك تنبيهات فورية على موبايلك فور نشر أي واجب أو اختبار أو إعلان جديد حتى والمنصة مغلقة."}
          </div>
        </div>
        <div class="row" style="gap:6px;flex-shrink:0;">
          ${!iosNeedsPwa ? `<button type="button" class="btn btn-teal btn-sm" id="enablePushNowBtn">${ICO.bell} السماح بالإشعارات</button>` : ""}
          <button type="button" class="btn btn-outline btn-sm" id="dismissPushBtn">لاحقًا</button>
        </div>
      </section>`;
    }

    function bindPushPromptBanner() {
      if ($("enablePushNowBtn")) {
        $("enablePushNowBtn").addEventListener("click", async () => {
          const btn = $("enablePushNowBtn");
          btn.disabled = true; btn.textContent = "جارٍ التفعيل...";
          const ok = await requestAndEnableWebPush();
          if (ok && $("pushPromptCard")) $("pushPromptCard").remove();
          else if (btn) { btn.disabled = false; btn.innerHTML = `${ICO.bell} السماح بالإشعارات`; }
        });
      }
      if ($("dismissPushBtn")) {
        $("dismissPushBtn").addEventListener("click", () => {
          try { sessionStorage.setItem("applix_push_dismissed", "1"); } catch (_) {}
          if ($("pushPromptCard")) $("pushPromptCard").remove();
        });
      }
    }

    function getStudentGradeId() {
      const fromProf = STATE.profileRecord?.grade_id;
      if (fromProf) return String(fromProf);
      const uid = STATE.session?.user?.id || "";
      try { return localStorage.getItem(`applix_stu_grade_${uid}`) || ""; } catch (_) { return ""; }
    }

    async function saveMyStudentGrade(gradeId) {
      const uid = STATE.session?.user?.id;
      if (!uid) return;
      const gVal = gradeId || null;
      try {
        if (gVal) localStorage.setItem(`applix_stu_grade_${uid}`, gVal);
        else localStorage.removeItem(`applix_stu_grade_${uid}`);
      } catch (_) {}
      if (STATE.profileRecord) STATE.profileRecord.grade_id = gVal;
      try {
        await sb.rpc("set_my_student_grade", { p_grade_id: gVal, p_specialization_id: null });
      } catch (_) {
        try { await sb.from("profiles").update({ grade_id: gVal }).eq("user_id", uid); } catch (_) {}
      }
      invalidateSchoolCaches();
    }


    function routeByRole() {
      if (!STATE.userRecord) return isSuperAdminRoute() ? "login" : "landing";
      if (isSuperAdminRoute() && !STATE.userRecord.is_super_admin) return "login";
      if (STATE.userRecord.is_super_admin) return "super_admin";
      if (STATE.userRecord.must_change_password === true) return "force_password_change";
      if (STATE.memberships.some((m) => m.role === "school_admin")) return "school_admin";
      if (STATE.memberships.some((m) => m.role === "assistant_admin")) return "assistant_portal";
      if (STATE.memberships.some((m) => m.role === "teacher")) return "teacher_portal";
      if (STATE.memberships.some((m) => m.role === "student")) return "student_portal";
      return "login";
    }

    const getActiveSchool = () => (STATE.route === "school_admin" && STATE.superManagedSchool) ? STATE.superManagedSchool : (STATE.memberships[0]?.schools || null);

    function updateCloudPill() {
      const dot = $("cloudStatusDot"), lbl = $("cloudStatusLabel");
      dot.className = "status-dot";
      if (!navigator.onLine) { dot.classList.add("err"); lbl.textContent = "غير متصل"; }
      else if (STATE.dbStatus.state === "connected") { dot.classList.add("ok"); lbl.textContent = "متصل"; }
      else if (STATE.dbStatus.state === "error") { dot.classList.add("err"); lbl.textContent = "تعذر الاتصال"; }
      else lbl.textContent = "جارٍ الفحص...";
    }

    const SUPER_TABS = [{ id: "overview", ar: "الرئيسية" }, { id: "schools", ar: "المدارس" }, { id: "global_news", ar: "إعلانات عامة" }, { id: "global_db", ar: "الحسابات" }, { id: "status", ar: "الحالة" }];
    const ADMIN_TABS = [{ id: "curriculum", ar: "المناهج" }, { id: "exams", ar: "الاختبارات" }, { id: "community", ar: "التميز" }, { id: "staff", ar: "الطاقم" }, { id: "students", ar: "الطلاب" }];
    const TEACHER_TABS = [{ id: "lessons", ar: "دروسي" }, { id: "exams", ar: "الاختبارات" }, { id: "assignments", ar: "الواجبات" }, { id: "community", ar: "التميز" }, { id: "timetable", ar: "جدولي" }];
    const STUDENT_TABS = [{ id: "home", ar: "الرئيسية" }, { id: "curriculum", ar: "المناهج" }, { id: "exams", ar: "الاختبارات" }, { id: "assignments", ar: "الواجبات" }, { id: "community", ar: "التميز" }];

    function getAssistantTabs() {
      const t = [];
      if (STATE.assistantPermissions.has("manage_content") || STATE.assistantPermissions.has("delete_files")) t.push({ id: "curriculum", ar: "المناهج" }, { id: "library", ar: "المكتبة" });
      if (STATE.assistantPermissions.has("view_students")) t.push({ id: "students", ar: "الطلاب" });
      t.push({ id: "exams", ar: "الدرجات" }, { id: "community", ar: "التميز" });
      if (STATE.assistantPermissions.has("manage_announcements")) t.push({ id: "announcements", ar: "الإعلانات" });
      return t;
    }

    function resetSubViews() { clearExamTimer(); STATE.activeExamBuilderId = null; STATE.activeExamResultsId = null; STATE.activeStudentAttempt = null; }

    async function syncChrome() {
      const ar = STATE.lang === "ar";
      document.documentElement.lang = STATE.lang; document.documentElement.dir = ar ? "rtl" : "ltr";
      document.documentElement.setAttribute("data-theme", STATE.theme);
      $("offlineBanner").hidden = navigator.onLine; updateCloudPill();
      $("toggleLangBtn").textContent = ar ? "English" : "العربية";
      $("toggleThemeBtn").textContent = STATE.theme === "dark" ? (ar ? "الوضع الفاتح" : "Light") : (ar ? "الوضع الداكن" : "Dark");
      $("logoutBtn").hidden = !STATE.session;

      const s = getActiveSchool(), box = $("headerBrandLogoBox");
      if (!box.innerHTML) box.innerHTML = DEFAULT_APPLIX_SVG;
      $("headerBrandTitle").textContent = "APPLIX";
      if (s && ["school_admin", "assistant_portal", "teacher_portal", "student_portal", "profile", "bulk_accounts", "ai_assistant"].includes(STATE.route)) {
        $("headerBrandSub").textContent = (s.name_ar || "مدارس التكنولوجيا التطبيقية").slice(0, 28);
      } else {
        $("headerBrandSub").textContent = "مدارس التكنولوجيا التطبيقية";
      }

      const profBtn = $("topProfileBtn");
      if (STATE.session && STATE.userRecord) {
        profBtn.hidden = false;
        const dispName = STATE.profileRecord?.full_name_en || STATE.profileRecord?.full_name_ar || STATE.userRecord.platform_code || "حسابي";
        $("topUserName").textContent = dispName;
        const initChar = dispName.trim().charAt(0).toUpperCase() || "A";
        const avUrl = resolveAvatarUrl(STATE.profileRecord?.avatar_path || "");
        if (avUrl) {
          $("topAvatarImg").src = avUrl;
          $("topAvatarImg").hidden = false;
          $("topAvatarFallback").hidden = true;
        } else {
          $("topAvatarImg").hidden = true;
          $("topAvatarFallback").textContent = initChar;
          $("topAvatarFallback").hidden = false;
        }
      } else {
        profBtn.hidden = true;
      }

      $("drawerUserHint").textContent = STATE.userRecord ? `${STATE.profileRecord?.full_name_ar || ""} (${STATE.userRecord.platform_code})` : "زائر";
      const showBottom = !STATE.activeStudentAttempt && (["super_admin", "school_admin", "teacher_portal", "student_portal"].includes(STATE.route) || (STATE.route === "assistant_portal" && getAssistantTabs().length > 0));
      $("bottomNav").hidden = !showBottom;
      const dKey = `${STATE.route}|${STATE.section}|${STATE.schoolTab}|${STATE.assistantTab}|${STATE.teacherTab}|${STATE.studentTab}|${STATE.userRecord?.id || ""}|${STATE.assistantPermissions.size}`;
      if (STATE._lastDrawerKey !== dKey) { STATE._lastDrawerKey = dKey; renderDrawerNav(); }
      const bKey = `${showBottom}|${STATE.route}|${STATE.section}|${STATE.schoolTab}|${STATE.assistantTab}|${STATE.teacherTab}|${STATE.studentTab}|${STATE.assistantPermissions.size}`;
      if (showBottom && STATE._lastBottomKey !== bKey) { STATE._lastBottomKey = bKey; renderBottomNav(); }
      updateTopAnnBell(_latestVisibleAnns);
    }

    function renderDrawerNav() {
      const items = [];
      if (STATE.userRecord?.is_super_admin) {
        SUPER_TABS.forEach((t) => items.push({ label: `Super Admin · ${t.ar}`, active: STATE.route === "super_admin" && STATE.section === t.id, action: () => { resetSubViews(); STATE.superManagedSchool = null; STATE.route = "super_admin"; STATE.section = t.id; } }));
        items.push({ label: "المساعد الذكي (APPLIX AI)", active: STATE.route === "ai_assistant", action: () => { resetSubViews(); STATE.route = "ai_assistant"; } });
        items.push({ label: "توليد الحسابات الجماعي (Excel/Word/PDF)", active: STATE.route === "bulk_accounts", action: () => { resetSubViews(); STATE.route = "bulk_accounts"; } });
        items.push({ label: "حسابي (الصورة والاسم وكلمة المرور)", active: STATE.route === "profile", action: () => { resetSubViews(); STATE.route = "profile"; } });
      } else if (STATE.memberships.some((m) => m.role === "school_admin")) {
        [...ADMIN_TABS, { id: "timetable", ar: "الجدول الدراسي" }, { id: "library", ar: "المكتبة الرقمية" }, { id: "announcements", ar: "الإعلانات" }].forEach((t) => items.push({ label: `مدير المدرسة · ${t.ar}`, active: STATE.route === "school_admin" && STATE.schoolTab === t.id, action: () => { resetSubViews(); STATE.route = "school_admin"; STATE.schoolTab = t.id; } }));
        items.push({ label: "تنبيه مبكر للطلاب المتعثرين", active: STATE.route === "early_warning", action: () => { resetSubViews(); STATE.riskReturnRoute = "school_admin"; STATE.route = "early_warning"; } });
        items.push({ label: "المساعد الذكي (APPLIX AI)", active: STATE.route === "ai_assistant", action: () => { resetSubViews(); STATE.route = "ai_assistant"; } });
        items.push({ label: "توليد الحسابات الجماعي (Excel/Word/PDF)", active: STATE.route === "bulk_accounts", action: () => { resetSubViews(); STATE.route = "bulk_accounts"; } });
        items.push({ label: "حسابي (الصورة والاسم وكلمة المرور)", active: STATE.route === "profile", action: () => { resetSubViews(); STATE.route = "profile"; } });
      } else if (STATE.memberships.some((m) => m.role === "assistant_admin")) {
        getAssistantTabs().forEach((t) => items.push({ label: `مساعد إداري · ${t.ar}`, active: STATE.route === "assistant_portal" && STATE.assistantTab === t.id, action: () => { resetSubViews(); STATE.route = "assistant_portal"; STATE.assistantTab = t.id; } }));
        items.push({ label: "المساعد الذكي (APPLIX AI)", active: STATE.route === "ai_assistant", action: () => { resetSubViews(); STATE.route = "ai_assistant"; } });
        items.push({ label: "حسابي (الصورة والاسم وكلمة المرور)", active: STATE.route === "profile", action: () => { resetSubViews(); STATE.route = "profile"; } });
      } else if (STATE.memberships.some((m) => m.role === "teacher")) {
        [...TEACHER_TABS, { id: "library", ar: "المكتبة الرقمية" }, { id: "announcements", ar: "إعلاناتي" }].forEach((t) => items.push({ label: `بوابة المدرس · ${t.ar}`, active: STATE.route === "teacher_portal" && STATE.teacherTab === t.id, action: () => { resetSubViews(); STATE.route = "teacher_portal"; STATE.teacherTab = t.id; } }));
        items.push({ label: "تنبيه مبكر للطلاب المتعثرين", active: STATE.route === "early_warning", action: () => { resetSubViews(); STATE.riskReturnRoute = "teacher_portal"; STATE.route = "early_warning"; } });
        items.push({ label: "المساعد الذكي (APPLIX AI)", active: STATE.route === "ai_assistant", action: () => { resetSubViews(); STATE.route = "ai_assistant"; } });
        items.push({ label: "حسابي (الصورة والاسم وكلمة المرور)", active: STATE.route === "profile", action: () => { resetSubViews(); STATE.route = "profile"; } });
      } else if (STATE.memberships.some((m) => m.role === "student")) {
        [...STUDENT_TABS, { id: "library", ar: "المكتبة الرقمية" }, { id: "timetable", ar: "الجدول الدراسي" }].forEach((t) => items.push({ label: `بوابة الطالب · ${t.ar}`, active: STATE.route === "student_portal" && STATE.studentTab === t.id, action: () => { resetSubViews(); STATE.route = "student_portal"; STATE.studentTab = t.id; STATE.studentSelectedGradeId = null; } }));
        items.push({ label: "ملف الإنجاز الرقمي (Portfolio PDF)", active: STATE.route === "portfolio", action: () => { resetSubViews(); STATE.portfolioTarget = null; STATE.route = "portfolio"; } });
        items.push({ label: "المعلم الذكي (APPLIX AI)", active: STATE.route === "ai_assistant", action: () => { resetSubViews(); STATE.route = "ai_assistant"; } });
        items.push({ label: "حسابي (الصورة والاسم وكلمة المرور)", active: STATE.route === "profile", action: () => { resetSubViews(); STATE.route = "profile"; } });
      } else {
        items.push({ label: "الصفحة التعريفية", active: STATE.route === "landing", action: () => { STATE.route = "landing"; } });
        items.push({ label: "تسجيل الدخول", active: STATE.route === "login", action: () => { STATE.route = "login"; } });
      }
      $("drawerNav").innerHTML = items.map((it, i) => `<button class="nav-link ${it.active ? "active" : ""}" data-dnav="${i}">${esc(it.label)}</button>`).join("");
      $("drawerNav").querySelectorAll("[data-dnav]").forEach((b) => b.addEventListener("click", () => { items[Number(b.getAttribute("data-dnav"))].action(); closeDrawer(); render(); }));
    }

    function renderBottomNav() {
      const tabIco = {
        overview: ICO.home, schools: ICO.school, global_news: ICO.bell, global_db: ICO.users, status: ICO.activity,
        curriculum: ICO.book, exams: ICO.clipboard, community: ICO.trophy, staff: ICO.users, students: ICO.user,
        lessons: ICO.layers, assignments: ICO.check, timetable: ICO.calendar, library: ICO.book, announcements: ICO.bell,
      };
      let tabs = [], cur = "";
      if (STATE.route === "super_admin") { tabs = SUPER_TABS; cur = STATE.section; }
      else if (STATE.route === "school_admin") { tabs = ADMIN_TABS; cur = STATE.schoolTab; }
      else if (STATE.route === "assistant_portal") { tabs = getAssistantTabs(); cur = STATE.assistantTab; }
      else if (STATE.route === "teacher_portal") { tabs = TEACHER_TABS; cur = STATE.teacherTab; }
      else if (STATE.route === "student_portal") { tabs = STUDENT_TABS; cur = STATE.studentTab; }
      $("bottomNav").innerHTML = tabs.map((t) => `<button type="button" class="bottom-tab ${cur === t.id ? "active" : ""}" data-btab="${t.id}">${tabIco[t.id] || ICO.spark}<span>${t.ar}</span></button>`).join("");
      $("bottomNav").querySelectorAll("[data-btab]").forEach((b) => b.addEventListener("click", () => {
        resetSubViews(); const v = b.getAttribute("data-btab");
        if (STATE.route === "super_admin") { STATE.superManagedSchool = null; STATE.section = v; }
        else if (STATE.route === "school_admin") STATE.schoolTab = v;
        else if (STATE.route === "assistant_portal") STATE.assistantTab = v;
        else if (STATE.route === "teacher_portal") STATE.teacherTab = v;
        else if (STATE.route === "student_portal") { STATE.studentTab = v; STATE.studentSelectedGradeId = null; }
        render();
      }));
    }

    // =========================================================================
    // 0. الصفحة التعريفية الاحترافية (Landing Page)
    // =========================================================================


    // =========================================================================
    // 0A. محرك الشخصية التفاعلية «AX» — رفيق المذاكرة والاختبارات على طريقة دوولينجو
    // =========================================================================
    try { STATE.apploMuted = localStorage.getItem("applix_applo_muted") === "1"; } catch (_) {}
    try { STATE.axDockHidden = localStorage.getItem("applix_ax_dock_hidden") === "1"; } catch (_) {}
    let _apploAudioCtx = null;
    const _apploLastPick = {};
    let _axDockTimer = null;

    const AX_MOOD_POSE = {
      idle: "start",
      start: "start",
      cheer: "cheer",
      encourage: "cheer",
      proud: "proud",
      study: "study",
      think: "think",
      urgent: "think",
      streak: "streak",
      sad: "sad",
      love: "love",
    };

    const APPLO_LINES = {
      landing_intro: [
        "أهلًا بيك في APPLIX! أنا AX، رفيقك التفاعلي في المذاكرة والاختبارات. اضغط على أي زر تحت وجرّب ردود أفعالي!",
      ],
      start_exam: [
        "جاهز يا بطل؟ خُد نفس عميق وركّز، وأنا (AX) معاك سؤال بسؤال لحد خط النهاية!",
        "سمّي الله وابدأ بهدوء! كل سؤال له حل سهل لو قرأته للآخر.",
        "يلا بينا! نظّم وقتك، وابدأ بالأسئلة السهلة عشان تجمع ثقة ودرجات بسرعة."
      ],
      saved_answer: [
        "تمام! إجابة محفوظة تلقائيًا — كمّل بنفس التركيز ده!",
        "حلو جدًا، خطوة كمان لقدام! يلا على السؤال اللي بعده.",
        "أمان يا بطل، اتسجّلت إجابتك — خليك واثق في نفسك!",
        "ممتاز إنك بتجاوب بالهدوء ده — عاش!"
      ],
      milestone_25: [
        "خلصت ربع الاختبار بالفعل! إيقاعك ممتاز جدًا، كمّل على كده."
      ],
      milestone_50: [
        "نص الطريق خلص خلاص! فاضل نص سهل إن شاء الله — عاش!"
      ],
      milestone_75: [
        "قرّبت جدًا من خط النهاية! ركّز في الأسئلة الباقية وهتقفلها بإذن الله."
      ],
      last_question: [
        "ده آخر سؤال! راجع إجاباتك بسرعة لو معاك وقت، وبعدين اضغط تسليم بثقة."
      ],
      jump_skip: [
        "عادي تعدّي سؤال وترجعله بعدين — المهم ما تضيّعش وقتك عليه!"
      ],
      urgent_2m: [
        "تنبيه سريع: باقي أقل من دقيقتين! لو فيه أسئلة فاضية، راجعها دلوقتي بهدوء."
      ],
      urgent_1m: [
        "باقي أقل من دقيقة واحدة! اختار إجابات الأسئلة المتبقية عشان ما يضيعش عليك أي سؤال."
      ],
      finish_perfect: [
        "الدرجة النهائية! أداء أسطوري بكل معنى الكلمة — AX فخور بيك جدًا!"
      ],
      finish_high: [
        "عاش جدًا يا بطل! نتيجة ممتازة وتفرّح — بص على المراجعة عشان تقفّل 100% المرة الجاية."
      ],
      finish_mid: [
        "مجهود كويس! عندك أساس حلو، والمراجعة اللي تحت هتخلّيك أقوى بكتير في الامتحان الجاي."
      ],
      finish_low: [
        "ولا تزعل أبدًا، كلنا بنتعلّم من الأخطاء! افتح التفسير تحت وافهم الفكرة واحدة واحدة وهتعوّضها بسهولة."
      ],
      quiz_start: [
        "تحدّي جديد! اختار الإجابة الصح وAX هيشجّعك مع كل خطوة."
      ],
      quiz_correct: [
        "عاش! إجابة صح من أول مرة!",
        "يا سلام عليك! دماغك شغّالة زي الفل!",
        "صح يا بطل! كمّل بنفس الفورمة دي!",
        "ممتاز! المعلومة ثبتت خلاص."
      ],
      quiz_streak: [
        "يا جامد! إجابات صح ورا بعض — لبست النظارة عشانك!",
        "متتالية نارية! كمّل عشان تكسر رقمك القياسي!",
        "تركيز عالي جدًا! ولا غلطة في آخر أسئلة!"
      ],
      quiz_wrong: [
        "ولا يهمك خالص! اقرأ التفسير السريع ده وهتلقطها فورًا.",
        "قريب جدًا! الغلطة هنا بتثبّت الصح في دماغك عشان ما تغلطش في الامتحان.",
        "بسيطة! ركّز في المعلومة اللي تحت وكمّل السؤال اللي بعده."
      ],
      tap_cheer: [
        "أنت قدّها وقدود! استمر خطوة بخطوة وهتوصل للقمة.",
        "كل 10 دقايق مذاكرة النهارده بتوفّر عليك توتر بكرة!",
        "اشرب بق مية، افرد ضهرك، ويلا نكسر الدنيا في المذاكرة!",
        "ماتنساش تحافظ على سلسلتك اليومية عشان ما أزعلش زي بومة دوولينجو!",
        "جرّب تسأل المعلم الذكي يعملك اختبار سريع على آخر درس!"
      ],
      home_welcome: [
        "جاهز نتعلّم حاجة جديدة النهارده؟ اختار اختبارًا أو اسأل المعلم الذكي!",
        "خطوة صغيرة كل يوم بتعمل فرق كبير في درجاتك وسلسلتك اليومية — يلا نبدأ!"
      ],
      assignment_done: [
        "عاش يا بطل! سلّمت الواجب بنجاح — AX بيبعتلك قلب كبير وفخور بيك جدًا!",
        "ممتاز! واجب كمان خلص في ميعاده — كسبت +20 XP النهارده!"
      ],
      cert_claimed: [
        "ألف مبروك يا متفوق! شهادتك جاهزة للتحميل والطباعة — تستاهلها عن جدارة!",
      ],
      cert_downloaded: [
        "شهادتك اتحفظت! شاركها مع أهلك وصحابك — إنجاز يفرّح بجد!",
      ],
      study_tip: [
        "نصيحة AX: ذاكر 25 دقيقة بتركيز وخذ راحة 5 دقايق — هتفتكر ضعف المعلومات!",
        "لو فيه درس واقف معاك، افتحه مع المعلم الذكي وهيحوّلهولك ملخص وكروت مراجعة!"
      ]
    };

    function pickApploLine(key) {
      const list = APPLO_LINES[key] || APPLO_LINES.tap_cheer;
      if (list.length === 1) return list[0];
      let idx = Math.floor(Math.random() * list.length);
      if (idx === _apploLastPick[key]) idx = (idx + 1) % list.length;
      _apploLastPick[key] = idx;
      return list[idx];
    }

    function getAxLocalDay(offsetDays = 0) {
      const d = new Date();
      d.setDate(d.getDate() + offsetDays);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    function getAxStreakKey() {
      const uid = STATE.session?.user?.id || "guest";
      return `applix_ax_streak_${uid}`;
    }

    function defaultAxQuests() {
      return { aiStudy: 0, practice: 0, xpClaimed: false, studyClaimed: false, practiceClaimed: false, chestClaimed: false };
    }

    function loadAxStreak() {
      const today = getAxLocalDay(0);
      const def = {
        days: 0, best: 0, lastDate: "", todayXp: 0, totalXp: 0, xpDate: today,
        brokenFrom: 0, goalHitDate: "",
        freezeCount: 1, lastFreezeDate: "",
        questsDate: today, quests: defaultAxQuests(),
      };
      try {
        const raw = localStorage.getItem(getAxStreakKey());
        if (!raw) return def;
        const parsed = JSON.parse(raw);
        const s = { ...def, ...(parsed && typeof parsed === "object" ? parsed : {}) };
        s.totalXp = Math.max(Number(s.totalXp) || 0, Number(s.todayXp) || 0);
        s.freezeCount = Math.max(0, Math.min(3, typeof s.freezeCount === "number" ? s.freezeCount : 1));
        if (s.xpDate !== today) { s.todayXp = 0; s.xpDate = today; }
        if (s.questsDate !== today || !s.quests || typeof s.quests !== "object") {
          s.questsDate = today;
          s.quests = defaultAxQuests();
        } else {
          s.quests = { ...defaultAxQuests(), ...s.quests };
        }
        return s;
      } catch (_) { return def; }
    }

    function saveAxStreak(s) {
      try { localStorage.setItem(getAxStreakKey(), JSON.stringify(s)); } catch (_) {}
    }

    function getAxDailyQuestsList(s = loadAxStreak()) {
      const q = s.quests || defaultAxQuests();
      const xpVal = Math.min(50, Number(s.todayXp) || 0);
      const stVal = Math.min(1, Number(q.aiStudy) || 0);
      const prVal = Math.min(1, Number(q.practice) || 0);
      return [
        {
          key: "xp",
          title: "هدف الـ XP اليومي",
          desc: "اجمع 50 XP من أي نشاط داخل المنصة",
          progress: xpVal, target: 50, rewardXp: 15,
          completed: xpVal >= 50, claimed: Boolean(q.xpClaimed),
          actionLabel: "اسأل المعلم الذكي", actionRoute: "ai",
        },
        {
          key: "study",
          title: "جلسة مذاكرة ذكية",
          desc: "اسأل المعلم الذكي أو افتح درسًا من المناهج",
          progress: stVal, target: 1, rewardXp: 15,
          completed: stVal >= 1, claimed: Boolean(q.studyClaimed),
          actionLabel: "افتح المعلم الذكي", actionRoute: "ai",
        },
        {
          key: "practice",
          title: "تحدّي وتطبيق عملي",
          desc: "حل اختبارًا أو اختبار AI تفاعلي أو سلّم واجبًا",
          progress: prVal, target: 1, rewardXp: 20,
          completed: prVal >= 1, claimed: Boolean(q.practiceClaimed),
          actionLabel: "الاختبارات", actionRoute: "exams",
        },
      ];
    }

    let _axCloudSyncTimer = null;
    async function syncAxProgressToCloud(explicitSchoolId = null) {
      const uid = STATE.session?.user?.id;
      const stuMem = STATE.memberships?.find((m) => m.role === "student");
      const schoolId = explicitSchoolId || stuMem?.school_id;
      if (!uid || !schoolId) return null;
      const local = loadAxStreak();
      try {
        let res = await sb.rpc("sync_my_ax_progress", {
          p_school_id: schoolId,
          p_streak_days: Number(local.days) || 0,
          p_best_streak: Number(local.best) || 0,
          p_last_checkin_date: local.lastDate || null,
          p_today_xp: Number(local.todayXp) || 0,
          p_total_xp: Number(local.totalXp) || 0,
          p_xp_date: local.xpDate || getAxLocalDay(0),
          p_goal_hit_date: local.goalHitDate || null,
          p_freeze_count: Number(local.freezeCount ?? 1),
          p_last_freeze_date: local.lastFreezeDate || null,
          p_daily_quests: local.quests || defaultAxQuests(),
          p_quests_date: local.questsDate || getAxLocalDay(0),
        });
        if (res.error && /function|signature|parameter|PGRST202/i.test(String(res.error.message || "") + String(res.error.code || ""))) {
          res = await sb.rpc("sync_my_ax_progress", {
            p_school_id: schoolId,
            p_streak_days: Number(local.days) || 0,
            p_best_streak: Number(local.best) || 0,
            p_last_checkin_date: local.lastDate || null,
            p_today_xp: Number(local.todayXp) || 0,
            p_total_xp: Number(local.totalXp) || 0,
            p_xp_date: local.xpDate || getAxLocalDay(0),
            p_goal_hit_date: local.goalHitDate || null,
          });
        }
        const data = res?.data;
        if (res?.error || !data || typeof data !== "object") return null;
        const today = getAxLocalDay(0);
        const cloudQuests = (data.questsDate === today && data.dailyQuests && typeof data.dailyQuests === "object") ? data.dailyQuests : {};
        const mergedQuests = {
          aiStudy: Math.max(Number(local.quests?.aiStudy) || 0, Number(cloudQuests.aiStudy) || 0),
          practice: Math.max(Number(local.quests?.practice) || 0, Number(cloudQuests.practice) || 0),
          xpClaimed: Boolean(local.quests?.xpClaimed || cloudQuests.xpClaimed),
          studyClaimed: Boolean(local.quests?.studyClaimed || cloudQuests.studyClaimed),
          practiceClaimed: Boolean(local.quests?.practiceClaimed || cloudQuests.practiceClaimed),
          chestClaimed: Boolean(local.quests?.chestClaimed || cloudQuests.chestClaimed),
        };
        const merged = {
          ...local,
          days: Math.max(Number(data.days) || 0, Number(local.days) || 0),
          best: Math.max(Number(data.best) || 0, Number(local.best) || 0),
          lastDate: data.lastDate || local.lastDate || "",
          todayXp: (data.xpDate === today) ? Math.max(Number(data.todayXp) || 0, Number(local.todayXp) || 0) : (Number(local.todayXp) || 0),
          totalXp: Math.max(Number(data.totalXp) || 0, Number(local.totalXp) || 0),
          xpDate: today,
          goalHitDate: data.goalHitDate || local.goalHitDate || "",
          freezeCount: typeof data.freezeCount === "number" ? data.freezeCount : local.freezeCount,
          lastFreezeDate: data.lastFreezeDate || local.lastFreezeDate || "",
          questsDate: today,
          quests: mergedQuests,
        };
        saveAxStreak(merged);
        syncAxDock();
        return merged;
      } catch (_) {
        return null;
      }
    }

    function scheduleAxCloudSync() {
      if (_axCloudSyncTimer) clearTimeout(_axCloudSyncTimer);
      _axCloudSyncTimer = setTimeout(() => {
        _axCloudSyncTimer = null;
        syncAxProgressToCloud().catch(() => {});
      }, 600);
    }

    function touchAxDailyCheckin() {
      const today = getAxLocalDay(0);
      const yesterday = getAxLocalDay(-1);
      const twoDaysAgo = getAxLocalDay(-2);
      const s = loadAxStreak();
      let event = "same";
      if (s.lastDate !== today) {
        if (s.lastDate === yesterday) {
          s.days = (Number(s.days) || 0) + 1;
          s.brokenFrom = 0;
          event = "incremented";
        } else if (s.lastDate === twoDaysAgo && Number(s.days) >= 1 && Number(s.freezeCount) > 0) {
          // Streak Freeze automatically saves the streak when missing 1 day!
          s.freezeCount = Math.max(0, Number(s.freezeCount) - 1);
          s.lastFreezeDate = today;
          s.days = (Number(s.days) || 0) + 1;
          s.brokenFrom = 0;
          event = "frozen_saved";
          pushInAppNotification({
            kind: "quest",
            title: "تم الحفاظ على سلسلتك اليومية",
            body: `تم الحفاظ على سلسلتك المتتالية (${s.days} يوم).`,
            actionRoute: "home",
          }).catch(() => {});
        } else if (s.lastDate && Number(s.days) >= 2) {
          s.brokenFrom = Number(s.days) || 0;
          s.days = 1;
          event = "broken";
        } else {
          s.days = 1;
          s.brokenFrom = 0;
          event = "started";
        }
        s.best = Math.max(Number(s.best) || 0, s.days);
        s.lastDate = today;
        s.todayXp = (Number(s.todayXp) || 0) + 10;
        s.totalXp = (Number(s.totalXp) || 0) + 10;
        s.xpDate = today;
        saveAxStreak(s);
        scheduleAxCloudSync();
      }
      return { streak: s, event };
    }

    function recordAxQuestProgress(kind = "study") {
      if (!STATE.session || !STATE.memberships?.some((m) => m.role === "student")) return;
      const s = loadAxStreak();
      const q = s.quests || defaultAxQuests();
      let newlyDone = "";
      if (kind === "study") {
        if ((Number(q.aiStudy) || 0) < 1) newlyDone = "جلسة مذاكرة ذكية";
        q.aiStudy = (Number(q.aiStudy) || 0) + 1;
      } else if (kind === "practice") {
        if ((Number(q.practice) || 0) < 1) newlyDone = "تحدّي وتطبيق عملي";
        q.practice = (Number(q.practice) || 0) + 1;
      }
      s.quests = q;
      s.questsDate = getAxLocalDay(0);
      saveAxStreak(s);
      scheduleAxCloudSync();
      syncAxDock();
      if (newlyDone) {
        showAxDockBubble("cheer", `عاش! أتممت مهمة «${newlyDone}» — افتح الرئيسية لاستلام الجائزة!`, 6000);
      }
    }

    function claimAxQuestReward(questKey) {
      const s = loadAxStreak();
      const list = getAxDailyQuestsList(s);
      const item = list.find((x) => x.key === questKey);
      if (!item || !item.completed || item.claimed) return false;
      if (questKey === "xp") s.quests.xpClaimed = true;
      else if (questKey === "study") s.quests.studyClaimed = true;
      else if (questKey === "practice") s.quests.practiceClaimed = true;
      saveAxStreak(s);
      playApploSfx("streak");
      fireApploConfetti(42);
      awardAxXp(item.rewardXp, "cheer", `مبروك! استلمت +${item.rewardXp} XP مكافأة مهمة «${item.title}»!`);
      return true;
    }

    function claimAxDailyChest() {
      const s = loadAxStreak();
      const list = getAxDailyQuestsList(s);
      const allDone = list.every((q) => q.completed);
      if (!allDone || s.quests?.chestClaimed) return false;
      s.quests.xpClaimed = true;
      s.quests.studyClaimed = true;
      s.quests.practiceClaimed = true;
      s.quests.chestClaimed = true;
      const gotFreeze = s.freezeCount < 3;
      if (gotFreeze) s.freezeCount = Math.min(3, Number(s.freezeCount) + 1);
      saveAxStreak(s);
      playApploSfx("finish");
      fireApploConfetti(110);
      awardAxXp(30, "proud", gotFreeze
        ? "فتحت صندوق المهام اليومي! كسبت +30 XP وتجميد سلسلة مجاني!"
        : "فتحت صندوق المهام اليومي! كسبت +30 XP (رصيد التجميدات ممتلئ 3/3)!");
      pushInAppNotification({
        kind: "quest",
        title: "فتحت صندوق مهام AX اليومي!",
        body: gotFreeze ? "أتممت جميع المهام اليومية وحصلت على +30 XP وتجميد سلسلة مجاني." : "أتممت جميع المهام اليومية وحصلت على +30 XP.",
        actionRoute: "home",
      }).catch(() => {});
      return true;
    }

    function buyAxStreakFreeze() {
      const s = loadAxStreak();
      if (Number(s.freezeCount) >= 3) {
        showToast("لديك بالفعل الحد الأقصى من تجميدات السلسلة (3/3).");
        return false;
      }
      if (Number(s.totalXp) < 100) {
        showToast(`تحتاج إلى 100 XP لشراء تجميد سلسلة (رصيدك الحالي: ${s.totalXp} XP).`, true);
        return false;
      }
      s.totalXp = Math.max(0, Number(s.totalXp) - 100);
      s.freezeCount = Math.min(3, Number(s.freezeCount) + 1);
      saveAxStreak(s);
      scheduleAxCloudSync();
      syncAxDock("cheer");
      playApploSfx("love");
      fireApploConfetti(38);
      showToast(`تم تفعيل تجميد سلسلة جديد! رصيدك الآن: ${s.freezeCount}/3`);
      return true;
    }

    function awardAxXp(amount = 5, announceMood = null, announceText = "") {
      const today = getAxLocalDay(0);
      const inc = Math.max(1, Number(amount) || 5);
      const s = loadAxStreak();
      if (!s.lastDate) { s.days = 1; s.best = Math.max(1, s.best); s.lastDate = today; }
      s.todayXp = (Number(s.todayXp) || 0) + inc;
      s.totalXp = Math.max(Number(s.totalXp) || 0, 0) + inc;
      s.xpDate = today;
      const justHitGoal = s.todayXp >= 50 && s.goalHitDate !== today;
      if (justHitGoal) s.goalHitDate = today;
      saveAxStreak(s);
      scheduleAxCloudSync();
      syncAxDock();
      spawnAxXpFloat(`+${inc} XP`);
      if (justHitGoal) {
        playApploSfx("finish");
        fireApploConfetti(75);
        showAxDockBubble("streak", `عاش يا أسطورة! حققت هدف اليوم (${s.todayXp}/50 XP) وحافظت على سلسلة ${s.days} يوم!`, 7000);
      } else if (announceMood && announceText) {
        showAxDockBubble(announceMood, announceText, 6200);
      }
      return s;
    }

    function spawnAxXpFloat(label = "+10 XP") {
      const trig = document.getElementById("axDockTrigger");
      if (!trig) return;
      const el = document.createElement("span");
      el.className = "ax-xp-float";
      el.textContent = label;
      trig.appendChild(el);
      setTimeout(() => el.remove(), 1500);
    }

    function playApploSfx(type = "tap") {
      if (STATE.apploMuted) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!_apploAudioCtx) _apploAudioCtx = new AC();
        if (_apploAudioCtx.state === "suspended") _apploAudioCtx.resume();
        const now = _apploAudioCtx.currentTime;
        const tone = (freq, start, dur, vol = 0.08, wave = "sine") => {
          const osc = _apploAudioCtx.createOscillator();
          const gain = _apploAudioCtx.createGain();
          osc.type = wave;
          osc.frequency.setValueAtTime(freq, now + start);
          gain.gain.setValueAtTime(0.0001, now + start);
          gain.gain.exponentialRampToValueAtTime(vol, now + start + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
          osc.connect(gain); gain.connect(_apploAudioCtx.destination);
          osc.start(now + start); osc.stop(now + start + dur + 0.02);
        };
        if (type === "tap") { tone(520, 0, 0.09, 0.055, "triangle"); tone(680, 0.05, 0.08, 0.04, "sine"); }
        else if (type === "correct") { tone(523.25, 0, 0.14, 0.08, "triangle"); tone(659.25, 0.1, 0.22, 0.09, "sine"); }
        else if (type === "streak") { tone(523.25, 0, 0.12, 0.08, "triangle"); tone(659.25, 0.09, 0.14, 0.08, "triangle"); tone(783.99, 0.18, 0.26, 0.1, "sine"); }
        else if (type === "love") { tone(587.33, 0, 0.12, 0.07, "sine"); tone(783.99, 0.09, 0.14, 0.075, "sine"); tone(987.77, 0.18, 0.24, 0.08, "triangle"); }
        else if (type === "wrong") { tone(290, 0, 0.14, 0.055, "sine"); tone(235, 0.11, 0.2, 0.045, "sine"); }
        else if (type === "urgent") { tone(740, 0, 0.09, 0.045, "square"); tone(740, 0.13, 0.09, 0.045, "square"); }
        else if (type === "finish") {
          tone(523.25, 0, 0.16, 0.09, "triangle");
          tone(659.25, 0.11, 0.16, 0.09, "triangle");
          tone(783.99, 0.22, 0.18, 0.09, "triangle");
          tone(1046.5, 0.34, 0.42, 0.11, "sine");
        }
      } catch (_) {}
    }

    function fireApploConfetti(power = 75) {
      if (typeof fireExamCelebration === "function") return fireExamCelebration(power);
    }

    function getApploSvg(mood = "idle", size = 62) {
      const m = mood || "idle";
      const pose = AX_MOOD_POSE[m] || "start";
      return `<span class="ax-avatar-wrap ax-mood-${esc(m)}" style="--ax-sz:${Number(size) || 62}px;" aria-hidden="true"><span class="ax-sprite ax-pose-${esc(pose)}"></span></span>`;
    }

    function getAxMoodLabel(mood = "idle") {
      if (mood === "streak") return "AX · نار!";
      if (mood === "proud") return "AX · فخور بيك!";
      if (mood === "urgent") return "AX · الوقت!";
      if (mood === "study") return "AX · وقت المذاكرة";
      if (mood === "sad") return "AX · معاك دايمًا";
      if (mood === "love") return "AX · عاش يا بطل!";
      if (mood === "think") return "AX · ركّز معايا";
      return "AX · رفيقك التفاعلي";
    }

    function renderApploBarHtml({ id = "apploCoachBar", mood = "idle", text = "", streak = 0, dailyDays = 0, dailyXp = null, compact = false, showTools = true }) {
      const sz = compact ? 58 : 74;
      const lbl = getAxMoodLabel(mood);
      return `<div class="applo-bar mood-${esc(mood)} ${STATE.apploCollapsed && compact ? "collapsed" : ""}" id="${esc(id)}" data-applo-mood="${esc(mood)}" data-compact="${compact ? "1" : "0"}">
        <button type="button" class="applo-avatar-btn" data-applo-tap="${esc(id)}" title="اضغط على AX للتشجيع">${getApploSvg(mood, sz)}</button>
        <div class="applo-bubble-wrap">
          <div class="applo-bubble" id="${esc(id)}Text">${esc(text)}</div>
          <div class="applo-meta-row">
            <span class="applo-name-tag">${ICO.spark} ${lbl}</span>
            ${streak >= 2 ? `<span class="applo-streak-pill">${ICO.flame} ${streak} صح ورا بعض</span>` : ""}
            ${dailyDays >= 1 ? `<span class="applo-streak-pill">${ICO.flame} سلسلة ${dailyDays} ${dailyDays === 1 ? "يوم" : "أيام"}</span>` : ""}
            ${dailyXp !== null ? `<span class="ax-xp-pill mono">اليوم: ${Math.min(999, Number(dailyXp) || 0)}/50 XP</span>` : ""}
          </div>
        </div>
        ${showTools ? `<div class="applo-tools">
          <button type="button" class="applo-mini-btn" data-applo-mute="${esc(id)}" title="${STATE.apploMuted ? "تشغيل الصوت" : "كتم الصوت"}">${STATE.apploMuted ? ICO.volOff : ICO.volOn}</button>
          ${compact ? `<button type="button" class="applo-mini-btn" data-applo-fold="${esc(id)}" title="${STATE.apploCollapsed ? "إظهار رسالة AX" : "تصغير AX"}">${STATE.apploCollapsed ? "+" : "—"}</button>` : ""}
        </div>` : ""}
      </div>`;
    }

    function bindApploBar(id = "apploCoachBar", customTapFn = null) {
      const bar = $(id);
      if (!bar) return;
      const tapBtn = bar.querySelector(`[data-applo-tap="${id}"]`);
      const muteBtn = bar.querySelector(`[data-applo-mute="${id}"]`);
      const foldBtn = bar.querySelector(`[data-applo-fold="${id}"]`);
      if (tapBtn) {
        tapBtn.addEventListener("click", () => {
          const av = tapBtn.querySelector(".ax-avatar-wrap");
          if (av) {
            av.classList.remove("ax-pop-now");
            void av.offsetWidth;
            av.classList.add("ax-pop-now");
          }
          playApploSfx("tap");
          if (typeof customTapFn === "function") customTapFn();
          else {
            const moods = ["cheer", "love", "study", "start", "streak"];
            const pickM = moods[Math.floor(Math.random() * moods.length)];
            updateApploBar(id, pickM, pickApploLine("tap_cheer"));
          }
        });
      }
      if (muteBtn) {
        muteBtn.addEventListener("click", () => {
          STATE.apploMuted = !STATE.apploMuted;
          try { localStorage.setItem("applix_applo_muted", STATE.apploMuted ? "1" : "0"); } catch (_) {}
          muteBtn.innerHTML = STATE.apploMuted ? ICO.volOff : ICO.volOn;
          muteBtn.title = STATE.apploMuted ? "تشغيل الصوت" : "كتم الصوت";
          if (!STATE.apploMuted) playApploSfx("tap");
          showToast(STATE.apploMuted ? "تم كتم أصوات AX." : "تم تشغيل أصوات AX.");
        });
      }
      if (foldBtn) {
        foldBtn.addEventListener("click", () => {
          STATE.apploCollapsed = !STATE.apploCollapsed;
          bar.classList.toggle("collapsed", STATE.apploCollapsed);
          foldBtn.textContent = STATE.apploCollapsed ? "+" : "—";
        });
      }
    }

    function updateApploBar(id, mood, text, streak = null) {
      const bar = $(id);
      if (!bar) return;
      bar.className = `applo-bar mood-${mood} ${STATE.apploCollapsed && bar.dataset.compact === "1" ? "collapsed" : ""}`;
      bar.setAttribute("data-applo-mood", mood);
      const tapBtn = bar.querySelector(`[data-applo-tap="${id}"]`);
      if (tapBtn) {
        tapBtn.innerHTML = getApploSvg(mood, bar.dataset.compact === "1" ? 58 : 74);
        const av = tapBtn.querySelector(".ax-avatar-wrap");
        if (av) av.classList.add("ax-pop-now");
      }
      const txtEl = $(`${id}Text`);
      if (txtEl && typeof text === "string") {
        txtEl.textContent = text;
        txtEl.style.animation = "none";
        void txtEl.offsetWidth;
        txtEl.style.animation = "";
      }
      const tag = bar.querySelector(".applo-name-tag");
      if (tag) tag.innerHTML = `${ICO.spark} ${getAxMoodLabel(mood)}`;
      if (streak !== null) {
        const row = bar.querySelector(".applo-meta-row");
        if (row) {
          const oldPill = row.querySelector("[data-quiz-streak-pill]");
          if (oldPill) oldPill.remove();
          if (streak >= 2) row.insertAdjacentHTML("beforeend", `<span class="applo-streak-pill" data-quiz-streak-pill="1">${ICO.flame} ${streak} صح ورا بعض</span>`);
        }
      }
    }

    // Floating Corner AX Companion Dock (Duolingo Pet)
    function ensureAxDock() {
      let dock = document.getElementById("axFloatingDock");
      if (dock) return dock;
      dock = document.createElement("div");
      dock.id = "axFloatingDock";
      dock.className = "ax-dock";
      dock.hidden = true;
      document.body.appendChild(dock);
      return dock;
    }

    function shouldShowAxDock() {
      return false;
    }

    function syncAxDock(forceMood = null) {
      const dock = ensureAxDock();
      if (!shouldShowAxDock()) {
        dock.hidden = true;
        return;
      }
      dock.hidden = false;
      const s = loadAxStreak();
      const days = Math.max(1, Number(s.days) || 1);
      const mood = forceMood || (s.brokenFrom >= 2 ? "sad" : days >= 3 ? "streak" : "start");
      if (STATE.axDockHidden) {
        dock.innerHTML = `<button type="button" class="ax-dock-mini-pill" id="axDockRestoreBtn" title="إظهار رفيقك AX">${ICO.spark} AX · ${ICO.flame} ${days}</button>`;
        const rb = document.getElementById("axDockRestoreBtn");
        if (rb) rb.addEventListener("click", () => {
          STATE.axDockHidden = false;
          try { localStorage.setItem("applix_ax_dock_hidden", "0"); } catch (_) {}
          playApploSfx("tap");
          syncAxDock("cheer");
          showAxDockBubble("cheer", "رجعتلك تاني يا بطل! يلا نكمّل مذاكرة!", 4500);
        });
        return;
      }
      const existingBubble = document.getElementById("axDockBubble");
      const bubbleHtml = existingBubble ? existingBubble.outerHTML : "";
      dock.innerHTML = `${bubbleHtml}
        <button type="button" class="ax-dock-trigger" id="axDockTrigger" title="اضغط على AX للتشجيع ومتابعة سلسلتك">
          ${getApploSvg(mood, 58)}
          <span class="ax-dock-streak-badge">${ICO.flame} ${days}</span>
        </button>`;
      const trig = document.getElementById("axDockTrigger");
      if (trig) {
        trig.addEventListener("click", () => {
          const av = trig.querySelector(".ax-avatar-wrap");
          if (av) { av.classList.remove("ax-pop-now"); void av.offsetWidth; av.classList.add("ax-pop-now"); }
          playApploSfx("tap");
          const cur = loadAxStreak();
          const leftXp = Math.max(0, 50 - (Number(cur.todayXp) || 0));
          const tips = [
            pickApploLine("tap_cheer"),
            pickApploLine("study_tip"),
            leftXp > 0
              ? `سلسلتك دلوقتي ${Math.max(1, cur.days)} يوم! فاضلك ${leftXp} XP بس وتقفل هدف النهارده!`
              : `أسطورة! قفّلت هدف اليوم (${cur.todayXp} XP) وسلسلتك ${Math.max(1, cur.days)} يوم متتالي!`,
          ];
          const moods = leftXp === 0 ? ["streak", "proud", "love"] : ["cheer", "study", "love", "start"];
          const m = moods[Math.floor(Math.random() * moods.length)];
          const msg = tips[Math.floor(Math.random() * tips.length)];
          showAxDockBubble(m, msg, 6000);
        });
      }
      bindAxDockBubbleButtons();
    }

    function bindAxDockBubbleButtons() {
      const closeBtn = document.getElementById("axDockCloseBtn");
      const muteBtn = document.getElementById("axDockMuteBtn");
      const hideBtn = document.getElementById("axDockHideBtn");
      if (closeBtn) closeBtn.onclick = () => { const b = document.getElementById("axDockBubble"); if (b) b.remove(); };
      if (muteBtn) muteBtn.onclick = () => {
        STATE.apploMuted = !STATE.apploMuted;
        try { localStorage.setItem("applix_applo_muted", STATE.apploMuted ? "1" : "0"); } catch (_) {}
        muteBtn.innerHTML = STATE.apploMuted ? ICO.volOff : ICO.volOn;
        if (!STATE.apploMuted) playApploSfx("tap");
        showToast(STATE.apploMuted ? "تم كتم أصوات AX." : "تم تشغيل أصوات AX.");
      };
      if (hideBtn) hideBtn.onclick = () => {
        STATE.axDockHidden = true;
        try { localStorage.setItem("applix_ax_dock_hidden", "1"); } catch (_) {}
        syncAxDock();
        showToast("تم تصغير AX للتركيز — اضغط على الزر الصغير لإظهاره في أي وقت.");
      };
    }

    function showAxDockBubble(mood = "cheer", text = "", autoMs = 6000) {
      if (!shouldShowAxDock()) return;
      if (STATE.axDockHidden) return;
      const dock = ensureAxDock();
      syncAxDock(mood);
      const old = document.getElementById("axDockBubble");
      if (old) old.remove();
      const s = loadAxStreak();
      const pct = Math.min(100, Math.round(((Number(s.todayXp) || 0) / 50) * 100));
      const bubble = document.createElement("div");
      bubble.id = "axDockBubble";
      bubble.className = "ax-dock-bubble";
      bubble.innerHTML = `
        <div class="ax-dock-bubble-head">
          <span class="applo-name-tag">${ICO.spark} ${getAxMoodLabel(mood)}</span>
          <div class="ax-dock-bubble-actions">
            <button type="button" class="ax-dock-icon-btn" id="axDockMuteBtn" title="${STATE.apploMuted ? "تشغيل الصوت" : "كتم الصوت"}">${STATE.apploMuted ? ICO.volOff : ICO.volOn}</button>
            <button type="button" class="ax-dock-icon-btn" id="axDockHideBtn" title="تصغير AX للتركيز">—</button>
            <button type="button" class="ax-dock-icon-btn" id="axDockCloseBtn" title="إغلاق">×</button>
          </div>
        </div>
        <div>${esc(text)}</div>
        <div class="ax-dock-xp-bar" title="تقدم هدف اليوم: ${s.todayXp}/50 XP"><div class="ax-dock-xp-fill" style="width:${pct}%;"></div></div>
        <div class="row-between" style="margin-top:4px;font-size:.69rem;color:var(--text-secondary);gap:6px;flex-wrap:wrap;">
          <span>${ICO.flame} سلسلة: <strong>${Math.max(1, s.days)}</strong></span>
          <span>تجميد: <strong>${Number(s.freezeCount ?? 1)}/3</strong></span>
          <span class="mono">${s.todayXp}/50 XP</span>
        </div>`;
      dock.insertBefore(bubble, dock.firstChild);
      bindAxDockBubbleButtons();
      if (_axDockTimer) clearTimeout(_axDockTimer);
      if (autoMs > 0) {
        _axDockTimer = setTimeout(() => {
          const b = document.getElementById("axDockBubble");
          if (b) b.remove();
        }, autoMs);
      }
    }


    function renderLanding() {
      $("mainView").innerHTML = `
        <section class="landing-hero-v2 reveal-up">
          <div class="ax-orbit-stage-v2">
            <div class="orbit-ring"></div>
            <div class="orbit-ring-inner"></div>
            <div class="ax-core">${DEFAULT_APPLIX_SVG.replace('width="24" height="24"', 'width="58" height="58"')}</div>
          </div>
          <h1 class="hero-title-v2">منصة <span class="gradient-text-v2 en-font">APPLIX</span> التعليمية</h1>
          <p class="hero-desc">
            بيئة تعليمية متكاملة لمدارس التكنولوجيا التطبيقية تجمع المناهج، الاختبارات الآمنة، الواجبات، والمعلم الذكي في مكان واحد.
          </p>
          <div class="hero-cta">
            <button type="button" class="btn btn-primary" id="landingGoLoginBtn">${ICO.bolt} دخول بوابة المدارس</button>
          </div>
        </section>

        <div class="landing-features-grid reveal-up" style="animation-delay:.06s;">
          <article class="landing-mini-card">
            <div class="bento-ico" style="width:42px;height:42px;flex-shrink:0;">${ICO.book}</div>
            <div>
              <h3>المناهج والمكتبة</h3>
              <p>الدروس والكتب والجدول الدراسي منظمة حسب الصف والتخصص.</p>
            </div>
          </article>
          <article class="landing-mini-card">
            <div class="bento-ico blue" style="width:42px;height:42px;flex-shrink:0;">${ICO.shield}</div>
            <div>
              <h3>اختبارات آمنة</h3>
              <p>تصحيح تلقائي محمي على السيرفر مع مراجعة الأخطاء والتفسير.</p>
            </div>
          </article>
          <article class="landing-mini-card">
            <div class="bento-ico violet" style="width:42px;height:42px;flex-shrink:0;">${ICO.spark}</div>
            <div>
              <h3>المعلم الذكي APPLIX AI</h3>
              <p>شرح مبسّط، تلخيص، بطاقات مراجعة، واختبارات تدريبية فورية.</p>
            </div>
          </article>
          <article class="landing-mini-card">
            <div class="bento-ico gold" style="width:42px;height:42px;flex-shrink:0;">${ICO.trophy}</div>
            <div>
              <h3>التميز والشهادات</h3>
              <p>نقاط تقدير ولوحة شرف وشهادات موثّقة وملف إنجاز رقمي.</p>
            </div>
          </article>
        </div>`;

      $("landingGoLoginBtn").addEventListener("click", () => { STATE.route = "login"; render(); });
    }

    // =========================================================================
    // 1. تسجيل الدخول (بوابة المدارس + بوابة السوبر أدمن مع دعم 2FA)
    // =========================================================================
    function renderLogin() {
      const isSuper = isSuperAdminRoute();
      $("mainView").innerHTML = `<div class="auth-box reveal-up"><section class="card auth-spotlight ${isSuper ? "card-gold" : ""} stack" style="${isSuper ? "" : "border-color:var(--accent-teal-border);"}">
        <div style="text-align:center;"><div class="auth-emblem-mini">${DEFAULT_APPLIX_SVG.replace('width="24" height="24"', 'width="36" height="36"')}</div>
          <span class="chip ${isSuper ? "chip-warn" : "chip-teal"}" style="margin-bottom:8px;">${isSuper ? "بوابة السوبر أدمن الخاصة" : "بوابة المدارس (طلاب / مدرسون / إدارة)"}</span>
          <h1 style="margin:0;font-size:1.45rem;font-weight:900;">تسجيل الدخول — APPLIX</h1>
          <div class="text-xs muted">${isSuper ? "أدخل البريد الإداري وكلمة المرور" : "أدخل الـ ID وكلمة المرور للدخول مباشرة إلى مدرستك"}</div>
        </div>
        <form id="loginForm" class="stack">
          <div class="field" style="margin:0;"><label class="field-label">${isSuper ? "بريد السوبر أدمن" : "الرقم التعريفي (ID)"}</label><input id="loginIdentifier" class="input mono" type="${isSuper ? "email" : "text"}" required placeholder="${isSuper ? "admin@example.com" : "STU-001 أو TCH-001 أو ADM-001"}" autocomplete="username" /></div>
          <div class="field" style="margin:0;"><label class="field-label">كلمة المرور</label>${passwordFieldHtml("loginPass", "أدخل كلمة المرور")}</div>
          <div id="mfaChallengeWrap" class="field" style="margin:0;" hidden><label class="field-label">رمز التحقق 2FA (6 أرقام)</label><input id="mfaCode" class="input mono" type="text" inputmode="numeric" maxlength="6" placeholder="000000" /></div>
          <div id="loginFeedback" hidden></div>
          <button type="submit" class="btn ${isSuper ? "btn-gold" : "btn-primary"} btn-block" id="loginSubmitBtn">دخول</button>
        </form>
        ${!isSuper ? `<div style="text-align:center;"><button type="button" class="btn btn-outline btn-sm" id="backLandingBtn">← الصفحة التعريفية</button></div>` : ""}
      </section></div>`;
      bindPasswordToggles();
      if ($("backLandingBtn")) $("backLandingBtn").addEventListener("click", () => { STATE.route = "landing"; render(); });

      $("loginForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fb = $("loginFeedback"), btn = $("loginSubmitBtn"); btn.disabled = true; fb.hidden = true;
        try {
          if (STATE.pendingMfaFactorId) {
            const code = $("mfaCode").value.trim();
            if (!/^\d{6}$/.test(code)) throw new Error("أدخل رمزًا مكونًا من 6 أرقام.");
            const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: STATE.pendingMfaFactorId, code });
            if (error) throw error;
            STATE.pendingMfaFactorId = null;
          } else {
            const rawId = $("loginIdentifier").value.trim();
            const email = (isSuper || rawId.includes("@")) ? rawId.toLowerCase() : idToInternalEmail(rawId);
            const { error } = await sb.auth.signInWithPassword({ email, password: $("loginPass").value });
            if (error) throw new Error(isSuper ? "البريد أو كلمة المرور غير صحيحة." : "الـ ID أو كلمة المرور غير صحيحة.");
            const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
            if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
              const { data: f } = await sb.auth.mfa.listFactors();
              const totp = f?.totp?.find((x) => x.status === "verified");
              if (totp) { STATE.pendingMfaFactorId = totp.id; $("mfaChallengeWrap").hidden = false; fb.className = "notice"; fb.textContent = "أدخل رمز التحقق 2FA من Google Authenticator."; fb.hidden = false; btn.disabled = false; return; }
            }
          }
          clearAppCaches(); resetSubViews(); await loadAuthenticatedContext();
          if (!STATE.userRecord || STATE.userRecord.global_status !== "active") { await sb.auth.signOut(); throw new Error("هذا الحساب غير مفعّل."); }
          if (isSuper && !STATE.userRecord.is_super_admin) { await sb.auth.signOut(); throw new Error("هذا الحساب لا يملك صلاحية السوبر أدمن."); }
          const mySch = STATE.memberships[0]?.schools;
          if (!STATE.userRecord.is_super_admin && mySch && mySch.status !== "active") { await sb.auth.signOut(); throw new Error("تم إيقاف هذه المدرسة مؤقتًا."); }
          STATE.route = routeByRole(); STATE.section = "overview"; STATE.schoolTab = "curriculum"; STATE.teacherTab = "lessons"; STATE.studentTab = "home";
          if (STATE.route === "assistant_portal") STATE.assistantTab = getAssistantTabs()[0]?.id || "none";
          render();
        } catch (err) { fb.className = "notice notice-danger"; fb.textContent = err.message || String(err); fb.hidden = false; }
        finally { btn.disabled = false; }
      });
    }

    // =========================================================================
    // 1B. صفحة «حسابي» الموحّدة لجميع الأدوار (طالب / مدرس / مساعد / مدير / سوبر أدمن)
    // =========================================================================
    function compressImageToBlob(file, maxSize = 512, forceJpeg = false) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement("canvas");
            let w = img.width, h = img.height;
            if (w > h && w > maxSize) { h = Math.round((h * maxSize) / w); w = maxSize; }
            else if (h >= w && h > maxSize) { w = Math.round((w * maxSize) / h); h = maxSize; }
            canvas.width = w; canvas.height = h;
            canvas.getContext("2d").drawImage(img, 0, 0, w, h);
            const useWebp = !forceJpeg && supportsWebpEncode();
            const mime = useWebp ? "image/webp" : "image/jpeg";
            const ext = useWebp ? "webp" : "jpg";
            const quality = useWebp ? 0.82 : 0.84;
            const dataUrl = canvas.toDataURL(mime, quality);
            canvas.toBlob((blob) => resolve({ blob, dataUrl, mime, ext }), mime, quality);
          };
          img.onerror = reject;
          img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    function renderUnifiedProfile() {
      if (!STATE.session || !STATE.userRecord) { STATE.route = "login"; return render(); }
      const p = STATE.profileRecord || {};
      const avUrl = STATE.pendingAvatarDataUrl || resolveAvatarUrl(p.avatar_path || "");
      const dispName = p.full_name_en || p.full_name_ar || STATE.userRecord.platform_code || "A";
      const initChar = dispName.trim().charAt(0).toUpperCase() || "A";
      const myRoleKey = STATE.userRecord.is_super_admin ? "super_admin" : (STATE.memberships[0]?.role || "student");

      $("mainView").innerHTML = `
        <div class="row-between" style="margin-bottom:14px;">
          <button type="button" class="btn btn-outline btn-sm" id="profBackBtn">← العودة للوحة الرئيسية</button>
          <span class="chip chip-teal">${esc(ROLE_LABELS[myRoleKey] || myRoleKey)} · <span class="mono">${esc(STATE.userRecord.platform_code)}</span></span>
        </div>
        <div class="grid-2">
          <section class="card stack">
            <span class="chip chip-teal" style="width:fit-content;">البيانات الشخصية والصورة</span>
            <h2 style="margin:0;font-size:1.2rem;font-weight:900;">تحديث صورتك واسمك</h2>
            <div class="profile-avatar-box">
              <img decoding="async" id="profAvImg" class="profile-avatar-preview" src="${esc(avUrl)}" alt="الصورة الشخصية" ${avUrl ? "" : "hidden"} />
              <div id="profAvFb" class="profile-avatar-preview" style="display:${avUrl ? "none" : "grid"};place-items:center;background:linear-gradient(135deg,#18d2bd,#2563eb);color:#061121;font-size:2.4rem;font-weight:900;">${esc(initChar)}</div>
              <label class="btn btn-outline btn-sm" for="profAvFile" style="cursor:pointer;">${ICO.camera} اختيار صورة شخصية جديدة<input type="file" id="profAvFile" accept="image/*" hidden /></label>
              <small class="text-xs muted">يتم ضغط الصورة تلقائيًا لرفع سريع على الموبايل</small>
            </div>
            <form id="profInfoForm" class="stack">
              <div class="field" style="margin:0;"><label class="field-label" for="profNameAr">الاسم بالعربية</label><input class="input" id="profNameAr" type="text" required value="${esc(p.full_name_ar || "")}" placeholder="الاسم الكامل بالعربية" /></div>
              <div class="field" style="margin:0;"><label class="field-label" for="profNameEn">الاسم بالإنجليزية (English Name)</label><input class="input en-font" id="profNameEn" type="text" dir="ltr" value="${esc(p.full_name_en || "")}" placeholder="e.g. Youssef Mohamed" /></div>
              <button type="submit" class="btn btn-teal btn-block" id="saveProfBtn">${ICO.save} حفظ الصورة والبيانات</button>
            </form>
          </section>

          <section class="card stack">
            <span class="chip chip-warn" style="width:fit-content;">الأمان وكلمة المرور</span>
            <h2 style="margin:0;font-size:1.2rem;font-weight:900;">تغيير كلمة المرور</h2>
            <div class="text-xs muted">متاح لجميع الحسابات (طالب، مدرس، مساعد، مدير مدرسة، سوبر أدمن) لتأمين حسابك في أي وقت.</div>
            <form id="profPassForm" class="stack">
              <div class="field" style="margin:0;">
                <label class="field-label" for="newPassInp">كلمة المرور الجديدة</label>
                ${passwordFieldHtml("newPassInp", "6 أحرف أو أرقام على الأقل", true, 6)}
                <div class="strength-meter"><div class="strength-bar" id="passStrBar"></div></div>
                <small id="passStrTxt" class="text-xs muted">قوة كلمة المرور</small>
              </div>
              <div class="field" style="margin:0;">
                <label class="field-label" for="confPassInp">تأكيد كلمة المرور الجديدة</label>
                ${passwordFieldHtml("confPassInp", "أعد كتابة كلمة المرور الجديدة", true, 6)}
              </div>
              <button type="submit" class="btn btn-gold btn-block" id="savePassBtn">${ICO.lock} تحديث كلمة المرور الآن</button>
            </form>
          </section>
        </div>`;

      bindPasswordToggles();
      $("profBackBtn").addEventListener("click", () => { STATE.pendingAvatarFile = null; STATE.pendingAvatarDataUrl = ""; STATE.route = routeByRole(); render(); });

      $("profAvFile").addEventListener("change", async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        try {
          STATE.pendingAvatarFile = f;
          const { dataUrl } = await compressImageToBlob(f, 512);
          STATE.pendingAvatarDataUrl = dataUrl;
          $("profAvImg").src = dataUrl; $("profAvImg").hidden = false; $("profAvFb").style.display = "none";
        } catch (err) { showToast("تعذر معالجة الصورة: " + err.message, true); }
      });

      $("profInfoForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = $("saveProfBtn"), origHtml = btn.innerHTML;
        btn.disabled = true; btn.textContent = "جارٍ الحفظ...";
        try {
          const uid = STATE.session.user.id;
          const nameAr = $("profNameAr").value.trim();
          const nameEn = $("profNameEn").value.trim();
          let avatarPath = p.avatar_path || null;

          if (STATE.pendingAvatarFile) {
            const { blob, mime, ext } = await compressImageToBlob(STATE.pendingAvatarFile, 512);
            const path = `${uid}/avatar-${Date.now()}.${ext}`;
            const { error: upErr } = await sb.storage.from(AVATAR_BUCKET).upload(path, blob, { upsert: true, contentType: mime });
            if (upErr) throw upErr;
            avatarPath = path;
          }

          const payload = { user_id: uid, full_name_ar: nameAr, full_name_en: nameEn || null };
          if (avatarPath) payload.avatar_path = avatarPath;

          const { error: dbErr } = await sb.from("profiles").upsert(payload, { onConflict: "user_id" });
          if (dbErr) throw dbErr;

          STATE.profileRecord = { ...(STATE.profileRecord || {}), ...payload };
          STATE.pendingAvatarFile = null; STATE.pendingAvatarDataUrl = "";
          invalidateSchoolCaches();
          await syncChrome();
          showToast("تم تحديث صورتك وبياناتك الشخصية بنجاح.");
        } catch (err) {
          showToast("خطأ أثناء حفظ البيانات: " + (err.message || err), true);
        } finally {
          btn.disabled = false; btn.innerHTML = origHtml;
        }
      });

      $("newPassInp").addEventListener("input", (e) => {
        const val = e.target.value;
        let score = 0;
        if (val.length >= 6) score += 25;
        if (val.length >= 10) score += 25;
        if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 25;
        if (/[0-9]/.test(val) && /[^A-Za-z0-9]/.test(val)) score += 25;
        const bar = $("passStrBar"), txt = $("passStrTxt");
        bar.style.width = `${score}%`;
        if (!val) { bar.style.background = "transparent"; txt.textContent = "قوة كلمة المرور"; }
        else if (score <= 25) { bar.style.background = "#ef4444"; txt.textContent = "ضعيفة — أضف أرقامًا وحروفًا إضافية"; }
        else if (score <= 50) { bar.style.background = "#f59e0b"; txt.textContent = "متوسطة"; }
        else { bar.style.background = "#10b981"; txt.textContent = "قوية وممتازة"; }
      });

      $("profPassForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const p1 = $("newPassInp").value, p2 = $("confPassInp").value;
        if (p1.length < 6) return showToast("كلمة المرور يجب أن تكون 6 أحرف على الأقل.", true);
        if (p1 !== p2) return showToast("كلمتا المرور غير متطابقتين.", true);
        const btn = $("savePassBtn"), origHtml = btn.innerHTML;
        btn.disabled = true; btn.textContent = "جارٍ التحديث...";
        try {
          const { error } = await sb.auth.updateUser({ password: p1 });
          if (error) throw error;
          $("profPassForm").reset(); $("passStrBar").style.width = "0%"; $("passStrTxt").textContent = "قوة كلمة المرور";
          showToast("تم تغيير كلمة المرور بنجاح.");
        } catch (err) {
          showToast("تعذر تغيير كلمة المرور: " + (err.message || err), true);
        } finally {
          btn.disabled = false; btn.innerHTML = origHtml;
        }
      });
    }

    // =========================================================================
    // 1B-2. إجبار تغيير كلمة المرور الافتراضية في أول دخول (Force Password Change)
    // =========================================================================
    function renderForcePasswordChangeView() {
      if (!STATE.session || !STATE.userRecord) { STATE.route = "login"; return render(); }
      const p = STATE.profileRecord || {};
      const code = STATE.userRecord.platform_code || "";
      $("mainView").innerHTML = `
        <div class="force-pw-box reveal-up">
          <section class="card card-gold auth-spotlight stack">
            <div style="text-align:center;">
              <div class="auth-emblem-mini" style="border-color:rgba(245,158,11,.6);color:#fbbf24;">${ICO.lock}</div>
              <span class="chip chip-warn" style="margin-bottom:8px;">خطوة أمان إلزامية في أول دخول</span>
              <h1 style="margin:0;font-size:1.38rem;font-weight:900;">غيّر كلمة المرور الافتراضية</h1>
              <div class="text-xs muted" style="margin-top:4px;">
                مرحبًا <strong>${esc(p.full_name_ar || code)}</strong> (<span class="mono">${esc(code)}</span>) — لأن كلمة المرور الأولية قد تكون مطبوعة في كشف المدرسة، يرجى تعيين كلمة مرور سرية خاصة بك الآن لحماية درجاتك وحسابك.
              </div>
            </div>
            <form id="forcePwForm" class="stack">
              <div class="field" style="margin:0;">
                <label class="field-label" for="fpNewPass">كلمة المرور الجديدة الخاصة بك</label>
                ${passwordFieldHtml("fpNewPass", "6 أحرف أو أرقام على الأقل", true, 6)}
                <div class="strength-meter"><div class="strength-bar" id="fpStrBar"></div></div>
                <small id="fpStrTxt" class="text-xs muted">اختر كلمة مرور سهلة التذكر لك وصعبة التخمين على الآخرين</small>
              </div>
              <div class="field" style="margin:0;">
                <label class="field-label" for="fpConfPass">تأكيد كلمة المرور الجديدة</label>
                ${passwordFieldHtml("fpConfPass", "أعد كتابة كلمة المرور الجديدة", true, 6)}
              </div>
              <div id="fpFeedback" hidden></div>
              <button type="submit" class="btn btn-gold btn-block" id="fpSaveBtn">${ICO.shield} حفظ كلمة المرور السرية والدخول</button>
            </form>
            <div style="text-align:center;">
              <button type="button" class="btn btn-outline btn-sm" id="fpLogoutBtn">تسجيل الخروج</button>
            </div>
          </section>
        </div>`;

      bindPasswordToggles();
      $("fpLogoutBtn").addEventListener("click", () => $("logoutBtn").click());
      $("fpNewPass").addEventListener("input", (e) => {
        const val = e.target.value;
        let score = 0;
        if (val.length >= 6) score += 25;
        if (val.length >= 10) score += 25;
        if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 25;
        if (/[0-9]/.test(val) && /[^A-Za-z0-9]/.test(val)) score += 25;
        const bar = $("fpStrBar"), txt = $("fpStrTxt");
        bar.style.width = `${score}%`;
        if (!val) { bar.style.background = "transparent"; txt.textContent = "اختر كلمة مرور قوية"; }
        else if (score <= 25) { bar.style.background = "#ef4444"; txt.textContent = "ضعيفة — أضف أرقامًا أو حروفًا إضافية"; }
        else if (score <= 50) { bar.style.background = "#f59e0b"; txt.textContent = "متوسطة"; }
        else { bar.style.background = "#10b981"; txt.textContent = "قوية وممتازة ✓"; }
      });

      $("forcePwForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fb = $("fpFeedback"), btn = $("fpSaveBtn");
        const p1 = $("fpNewPass").value, p2 = $("fpConfPass").value;
        fb.hidden = true;
        if (p1.length < 6) { fb.className = "notice notice-danger"; fb.textContent = "كلمة المرور يجب أن تكون 6 أحرف أو أرقام على الأقل."; fb.hidden = false; return; }
        if (p1 !== p2) { fb.className = "notice notice-danger"; fb.textContent = "كلمتا المرور غير متطابقتين."; fb.hidden = false; return; }
        if (code && p1.trim().toLowerCase() === code.trim().toLowerCase()) {
          fb.className = "notice notice-danger"; fb.textContent = "لا يمكن استخدام الرقم التعريفي (ID) ككلمة مرور — اختر كلمة مرور مختلفة."; fb.hidden = false; return;
        }
        btn.disabled = true; btn.textContent = "جارٍ تأمين حسابك...";
        try {
          const { error: uErr } = await sb.auth.updateUser({ password: p1 });
          if (uErr) throw uErr;
          const { error: rpcErr } = await sb.rpc("clear_my_must_change_password");
          if (rpcErr && !/could not find|does not exist|PGRST202/i.test(String(rpcErr.message || "") + String(rpcErr.code || ""))) {
            throw rpcErr;
          }
          STATE.userRecord.must_change_password = false;
          showToast("تم تأمين حسابك بكلمة المرور الجديدة بنجاح! أهلًا بك في APPLIX.");
          STATE.route = routeByRole();
          if (STATE.route === "assistant_portal") STATE.assistantTab = getAssistantTabs()[0]?.id || "none";
          render();
        } catch (err) {
          fb.className = "notice notice-danger";
          fb.textContent = err.message || "تعذر تحديث كلمة المرور.";
          fb.hidden = false;
          btn.disabled = false; btn.innerHTML = `${ICO.shield} حفظ كلمة المرور السرية والدخول`;
        }
      });
    }

    // =========================================================================
    // 1C. أداة توليد الحسابات الجماعي (استيراد وتصدير Excel / Word / PDF)
    // =========================================================================
    function generateStrongPassword(len = 8) {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#";
      let pass = ""; const arr = new Uint32Array(len);
      window.crypto.getRandomValues(arr);
      for (let i = 0; i < len; i++) pass += chars[arr[i] % chars.length];
      return pass;
    }

    function cleanExtractedLines(rawEntries) {
      const headerKeywords = /^(م|#|الاسم|اسم الطالب|الرقم القومي|name|student|id|national)$/i;
      const result = [], seen = new Set();
      rawEntries.forEach((entry) => {
        let name = String(entry.name || "").replace(/\s+/g, " ").trim();
        let nid = String(entry.national_id || "").replace(/\D/g, "").trim();
        if (!nid) {
          const m = name.match(/\b\d{14}\b/);
          if (m) { nid = m[0]; name = name.replace(m[0], "").replace(/[-|،,]+/g, " ").trim(); }
        }
        name = name.replace(/^\d+[\s\-\.\)]+/, "").trim();
        if (!name || name.length < 3 || headerKeywords.test(name)) return;
        const key = `${name}|${nid}`;
        if (seen.has(key)) return;
        seen.add(key);
        result.push({ name, national_id: nid, login_id: "", password: "", status: "جاهز" });
      });
      return result;
    }

    function crc32(bytes) {
      let crc = 0xffffffff;
      for (let i = 0; i < bytes.length; i++) {
        crc ^= bytes[i];
        for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
      }
      return (crc ^ 0xffffffff) >>> 0;
    }

    function buildDocxZipBlob(filesMap) {
      const enc = new TextEncoder(), localParts = [], centralParts = []; let offset = 0;
      for (const [name, content] of Object.entries(filesMap)) {
        const nameBytes = enc.encode(name), dataBytes = typeof content === "string" ? enc.encode(content) : content, crc = crc32(dataBytes);
        const lh = new ArrayBuffer(30 + nameBytes.length), lv = new DataView(lh);
        lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(8, 0, true);
        lv.setUint32(14, crc, true); lv.setUint32(18, dataBytes.length, true); lv.setUint32(22, dataBytes.length, true); lv.setUint16(26, nameBytes.length, true);
        new Uint8Array(lh, 30).set(nameBytes); localParts.push(new Uint8Array(lh), dataBytes);
        const ch = new ArrayBuffer(46 + nameBytes.length), cv = new DataView(ch);
        cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
        cv.setUint32(16, crc, true); cv.setUint32(20, dataBytes.length, true); cv.setUint32(24, dataBytes.length, true); cv.setUint16(28, nameBytes.length, true); cv.setUint32(42, offset, true);
        new Uint8Array(ch, 46).set(nameBytes); centralParts.push(new Uint8Array(ch));
        offset += 30 + nameBytes.length + dataBytes.length;
      }
      const centralSize = centralParts.reduce((a, b) => a + b.length, 0);
      const eocd = new ArrayBuffer(22), ev = new DataView(eocd);
      ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, centralParts.length, true); ev.setUint16(10, centralParts.length, true); ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true);
      return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    }

    async function renderBulkAccountsView() {
      const isSuper = Boolean(STATE.userRecord?.is_super_admin);
      const adminMem = STATE.memberships.find((m) => m.role === "school_admin");
      if (!isSuper && !adminMem) { STATE.route = routeByRole(); return render(); }
      if (isSuper && !STATE.schools.length) await probeAndLoadSchools();

      const targetSchoolId = isSuper ? (STATE.bulkSchoolId || STATE.superManagedSchool?.id || STATE.schools[0]?.id || "") : adminMem.school_id;
      STATE.bulkSchoolId = targetSchoolId;
      const getSelectedSchoolName = () => {
        if (!isSuper) return adminMem.schools?.name_ar || "المدرسة";
        return STATE.schools.find((s) => s.id === STATE.bulkSchoolId)?.name_ar || "منصة APPLIX";
      };

      const renderRows = () => {
        $("bulkCnt").textContent = STATE.bulkRows.length;
        if (!STATE.bulkRows.length) {
          $("bulkTbody").innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;" class="muted">ارفع ملف Excel أو Word أو PDF (أو اضغط «تحميل كشف أسماء تجريبي») لتوليد الحسابات فورًا.</td></tr>`;
          return;
        }
        $("bulkTbody").innerHTML = STATE.bulkRows.map((r, i) => `
          <tr>
            <td>${i + 1}</td>
            <td><strong>${esc(r.name)}</strong></td>
            <td class="mono">${esc(r.national_id || "—")}</td>
            <td><span class="code-chip">${esc(r.login_id)}</span></td>
            <td><span class="code-chip" style="border-color:var(--accent-teal-border);color:var(--accent-teal);">${esc(r.password)}</span></td>
            <td><span class="chip ${r.status === "تم الإنشاء" ? "chip-ok" : r.status.startsWith("تعذر") ? "chip-danger" : "chip-teal"}">${esc(r.status)}</span></td>
          </tr>`).join("");
      };

      const assignCreds = () => {
        const prefix = ($("bulkPrefix").value.trim() || "STU-").toUpperCase();
        const startNum = Math.max(1, parseInt($("bulkStart").value, 10) || 1);
        const role = $("bulkRole").value;
        STATE.bulkRows = STATE.bulkRows.map((row, idx) => ({
          ...row, role,
          login_id: `${prefix}${String(startNum + idx).padStart(3, "0")}`,
          password: row.password || generateStrongPassword(8),
          status: row.status === "تم الإنشاء" ? row.status : "جاهز",
        }));
        renderRows();
      };

      $("mainView").innerHTML = `
        <div class="row-between" style="margin-bottom:14px;">
          <button type="button" class="btn btn-outline btn-sm" id="bulkBackBtn">← العودة للوحة الرئيسية</button>
          <span class="chip chip-teal">الاستيراد والتوليد التلقائي للحسابات</span>
        </div>
        <section class="card stack">
          <div class="row-between">
            <div><h1 style="margin:0;font-size:1.3rem;font-weight:900;">رفع كشف الأسماء وتوليد الـ ID وكلمات المرور</h1><div class="text-xs muted">يدعم الاستيراد والتصدير بثلاث صيغ: Excel و Word و PDF</div></div>
            <button type="button" class="btn btn-outline btn-sm" id="bulkSampleBtn">تحميل كشف أسماء تجريبي</button>
          </div>

          ${isSuper ? `<div class="field" style="margin:0;"><label class="field-label" for="bulkSchoolSel">اختر المدرسة المستهدفة</label><select class="input" id="bulkSchoolSel">${STATE.schools.map((s) => `<option value="${esc(s.id)}" ${s.id === targetSchoolId ? "selected" : ""}>${esc(s.name_ar)}</option>`).join("")}</select></div>` : `<div class="notice">المدرسة المستهدفة: <strong>${esc(adminMem.schools?.name_ar || "")}</strong></div>`}

          <div class="grid-3">
            <label class="dropzone" for="bulkExcelIn"><input type="file" id="bulkExcelIn" accept=".xlsx,.xls,.csv" /><span class="drop-ico">${ICO.sheet}</span><span class="drop-title">رفع ملف Excel</span><span class="drop-sub">يدعم .xlsx و .xls و .csv</span></label>
            <label class="dropzone" for="bulkWordIn"><input type="file" id="bulkWordIn" accept=".docx" /><span class="drop-ico">${ICO.doc}</span><span class="drop-title">رفع ملف Word</span><span class="drop-sub">يدعم جداول وقوائم .docx</span></label>
            <label class="dropzone" for="bulkPdfIn"><input type="file" id="bulkPdfIn" accept=".pdf" /><span class="drop-ico">${ICO.pdf}</span><span class="drop-title">رفع ملف PDF</span><span class="drop-sub">استخراج تلقائي من PDF نصّي</span></label>
          </div>

          <div class="grid-3">
            <div class="field" style="margin:0;"><label class="field-label" for="bulkRole">نوع الحسابات</label><select class="input" id="bulkRole"><option value="student">طالب (بادئة STU)</option><option value="teacher">مدرس (بادئة TCH)</option>${isSuper ? `<option value="school_admin">مدير مدرسة (بادئة ADM)</option>` : ""}</select></div>
            <div class="field" style="margin:0;"><label class="field-label" for="bulkPrefix">بادئة الـ ID</label><input class="input mono" id="bulkPrefix" value="STU-2026-" /></div>
            <div class="field" style="margin:0;"><label class="field-label" for="bulkStart">بداية الترقيم</label><input class="input mono" id="bulkStart" type="number" min="1" value="1" /></div>
          </div>

          <div class="row" style="flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-teal btn-sm" id="bulkRegenBtn">${ICO.key} توليد / تحديث الـ IDs وكلمات المرور</button>
            <button type="button" class="btn btn-primary btn-sm" id="bulkCommitBtn">${ICO.cloud} إنشاء الحسابات فعليًا في Supabase</button>
            <button type="button" class="btn btn-danger btn-sm" id="bulkClearBtn">${ICO.trash} مسح الجدول</button>
          </div>

          <div id="bulkProgBox" class="progress-box" hidden>
            <div class="row-between text-xs"><span id="bulkProgLbl">جارٍ إنشاء الحسابات...</span><strong class="mono" id="bulkProgPct">0%</strong></div>
            <div class="progress-track"><div class="progress-fill" id="bulkProgFill"></div></div>
          </div>

          <div class="row-between" style="padding-top:12px;border-top:1px solid var(--border-subtle);">
            <strong style="font-size:.9rem;">تصدير كشف بيانات الدخول (<span id="bulkCnt">0</span> حساب):</strong>
            <div class="row" style="flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-gold btn-sm" id="expPdfBtn">${ICO.download} تصدير PDF (بطاقات للطباعة)</button>
              <button type="button" class="btn btn-teal btn-sm" id="expXlsBtn">${ICO.download} تصدير Excel (.xlsx)</button>
              <button type="button" class="btn btn-outline btn-sm" id="expDocBtn">${ICO.download} تصدير Word (.docx)</button>
            </div>
          </div>

          <div class="table-wrap"><table><thead><tr><th>#</th><th>الاسم</th><th>الرقم القومي</th><th>الرقم التعريفي (ID)</th><th>كلمة المرور</th><th>الحالة</th></tr></thead><tbody id="bulkTbody"></tbody></table></div>
        </section>`;

      renderRows();
      $("bulkBackBtn").addEventListener("click", () => { STATE.route = routeByRole(); render(); });
      if ($("bulkSchoolSel")) $("bulkSchoolSel").addEventListener("change", (e) => { STATE.bulkSchoolId = e.target.value; });
      $("bulkRole").addEventListener("change", (e) => {
        const m = { student: "STU-2026-", teacher: "TCH-2026-", school_admin: "ADM-2026-" };
        $("bulkPrefix").value = m[e.target.value] || "STU-2026-";
        if (STATE.bulkRows.length) assignCreds();
      });

      $("bulkExcelIn").addEventListener("change", async (e) => {
        const f = e.target.files?.[0]; if (!f) return; e.target.value = "";
        try {
          await loadLib("xlsx");
          const wb = XLSX.read(await f.arrayBuffer(), { type: "array" });
          const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" });
          const raw = rows.map((cols) => {
            const ne = cols.map((c) => String(c).trim()).filter(Boolean);
            if (!ne.length) return { name: "" };
            let name = ne[0], nid = "";
            if (/^\d{1,4}$/.test(name) && ne[1]) { name = ne[1]; nid = ne[2] || ""; } else { nid = ne[1] || ""; }
            return { name, national_id: nid };
          });
          STATE.bulkRows = cleanExtractedLines(raw); assignCreds();
          showToast(`تم استخراج ${STATE.bulkRows.length} اسم من ملف Excel بنجاح.`);
        } catch (err) { showToast("خطأ في قراءة Excel: " + err.message, true); }
      });

      $("bulkWordIn").addEventListener("change", async (e) => {
        const f = e.target.files?.[0]; if (!f) return; e.target.value = "";
        try {
          await loadLib("mammoth");
          const res = await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() });
          const lines = res.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
          STATE.bulkRows = cleanExtractedLines(lines.map((line) => ({ name: line }))); assignCreds();
          showToast(`تم استخراج ${STATE.bulkRows.length} اسم من ملف Word بنجاح.`);
        } catch (err) { showToast("خطأ في قراءة Word: " + err.message, true); }
      });

      $("bulkPdfIn").addEventListener("change", async (e) => {
        const f = e.target.files?.[0]; if (!f) return; e.target.value = "";
        try {
          await loadLib("pdfjs");
          const pdf = await window.pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
          const lines = [];
          for (let p = 1; p <= pdf.numPages; p++) {
            const page = await pdf.getPage(p), content = await page.getTextContent(), byY = new Map();
            content.items.forEach((it) => { const y = Math.round(it.transform[5] / 4) * 4; if (!byY.has(y)) byY.set(y, []); byY.get(y).push(it.str); });
            Array.from(byY.keys()).sort((a, b) => b - a).forEach((y) => { const l = byY.get(y).join(" ").trim(); if (l) lines.push(l); });
          }
          STATE.bulkRows = cleanExtractedLines(lines.map((line) => ({ name: line }))); assignCreds();
          showToast(STATE.bulkRows.length ? `تم استخراج ${STATE.bulkRows.length} اسم من ملف PDF.` : "تأكد أن الـ PDF نصّي وليس صورة ممسوحة ضوئيًا.", !STATE.bulkRows.length);
        } catch (err) { showToast("خطأ في قراءة PDF: " + err.message, true); }
      });

      $("bulkSampleBtn").addEventListener("click", () => {
        STATE.bulkRows = cleanExtractedLines([
          { name: "أحمد محمود السيد", national_id: "30905121400231" },
          { name: "سلمى خالد إبراهيم", national_id: "30908211401142" },
          { name: "يوسف طارق عبد الله", national_id: "30902151400895" },
          { name: "مريم أشرف حسن", national_id: "30911031400516" },
          { name: "عمر وليد مصطفى", national_id: "30904181400729" },
        ]);
        assignCreds(); showToast("تم تحميل كشف تجريبي وتوليد 5 حسابات.");
      });

      $("bulkRegenBtn").addEventListener("click", () => {
        if (!STATE.bulkRows.length) return showToast("ارفع ملفًا أو حمّل الكشف التجريبي أولًا.", true);
        STATE.bulkRows.forEach((r) => { r.password = generateStrongPassword(8); });
        assignCreds(); showToast("تم تحديث الـ IDs وكلمات المرور.");
      });

      $("bulkClearBtn").addEventListener("click", () => { STATE.bulkRows = []; $("bulkProgBox").hidden = true; renderRows(); });

      $("bulkCommitBtn").addEventListener("click", async () => {
        if (!STATE.bulkRows.length) return showToast("لا توجد حسابات في الجدول.", true);
        if (!STATE.bulkSchoolId) return showToast("اختر المدرسة أولًا.", true);
        const btn = $("bulkCommitBtn"), origHtml = btn.innerHTML;
        btn.disabled = true; $("bulkProgBox").hidden = false;
        const total = STATE.bulkRows.length;
        for (let i = 0; i < total; i++) {
          const r = STATE.bulkRows[i];
          const pct = Math.round(((i + 1) / total) * 100);
          $("bulkProgLbl").textContent = `جارٍ إنشاء (${i + 1} / ${total}): ${r.name}`;
          $("bulkProgPct").textContent = `${pct}%`; $("bulkProgFill").style.width = `${pct}%`;
          if (r.status === "تم الإنشاء") continue;
          try {
            const rt = r.role || $("bulkRole").value;
            const act = rt === "teacher" ? "create_teacher" : rt === "school_admin" ? "create_school_admin" : "create_student";
            await callManageAccounts({ action: act, school_id: STATE.bulkSchoolId, full_name_ar: r.name, platform_code: r.login_id, password: r.password });
            r.status = "تم الإنشاء";
          } catch (err) {
            r.status = `تعذر: ${err.message || "خطأ"}`;
          }
          renderRows();
        }
        invalidateSchoolCaches(); btn.disabled = false; btn.innerHTML = origHtml;
        showToast("اكتملت عملية إنشاء الحسابات، يمكنك الآن تصدير الكشف.");
      });

      $("expXlsBtn").addEventListener("click", async () => {
        if (!STATE.bulkRows.length) return showToast("الجدول فارغ.", true);
        await loadLib("xlsx");
        const ws = XLSX.utils.json_to_sheet(STATE.bulkRows.map((r, i) => ({ "#": i + 1, "الاسم": r.name, "الرقم القومي": r.national_id || "", "الرقم التعريفي (ID)": r.login_id, "كلمة المرور": r.password, "الدور": ROLE_LABELS[r.role] || "طالب" })));
        ws["!cols"] = [{ wch: 6 }, { wch: 30 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 14 }];
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "APPLIX");
        XLSX.writeFile(wb, `APPLIX-Accounts-${Date.now()}.xlsx`);
        showToast("تم تحميل ملف Excel (.xlsx) بنجاح.");
      });

      $("expPdfBtn").addEventListener("click", async () => {
        if (!STATE.bulkRows.length) return showToast("الجدول فارغ.", true);
        const schName = getSelectedSchoolName();
        const cardsHtml = STATE.bulkRows.map((r, i) => `
          <div style="border:1.5px solid #cbd5e1;border-right:5px solid #0ea59a;border-radius:10px;padding:10px 12px;background:#f8fafc;page-break-inside:avoid;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;font-size:11px;color:#475569;margin-bottom:4px;"><strong>APPLIX — بطاقة دخول #${i + 1}</strong><span>${esc(ROLE_LABELS[r.role] || "طالب")}</span></div>
            <div style="font-size:14px;font-weight:800;color:#0f172a;margin-bottom:6px;">${esc(r.name)}</div>
            <div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;background:#ffffff;border:1px solid #e2e8f0;border-radius:6px;padding:6px 8px;">
              <div>ID: <strong style="font-family:monospace;color:#1d4ed8;direction:ltr;display:inline-block;">${esc(r.login_id)}</strong></div>
              <div>كلمة المرور: <strong style="font-family:monospace;color:#0f766e;direction:ltr;display:inline-block;">${esc(r.password)}</strong></div>
            </div>
          </div>`).join("");
        const docHtml = `<div dir="rtl" style="font-family:'Cairo',sans-serif;background:#ffffff;color:#0f172a;padding:16px;width:100%;">
          <div style="border-bottom:2px solid #0ea59a;padding-bottom:10px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
            <div><h2 style="margin:0;color:#061121;font-size:18px;">كشف بطاقات الدخول — منصة APPLIX</h2><div style="font-size:12px;color:#475569;">${esc(schName)}</div></div>
            <div style="font-size:12px;color:#0f172a;font-weight:700;">العدد: ${STATE.bulkRows.length}</div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">${cardsHtml}</div>
        </div>`;
        showToast("جارٍ تجهيز ملف PDF بالبطاقات...");
        try {
          await loadLib("html2pdf");
          await html2pdf().set({
            margin: 8, filename: `APPLIX-Cards-${Date.now()}.pdf`,
            image: { type: "jpeg", quality: 0.96 },
            html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
            jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          }).from(docHtml, "string").save();
          showToast("تم تحميل ملف PDF بنجاح.");
        } catch (err) { showToast("تعذر إنشاء PDF: " + (err.message || err), true); }
      });

      $("expDocBtn").addEventListener("click", () => {
        if (!STATE.bulkRows.length) return showToast("الجدول فارغ.", true);
        const xmlEsc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        const cell = (t, hdr) => `<w:tc><w:tcPr>${hdr ? '<w:shd w:val="clear" w:fill="0B243B"/>' : ""}<w:tcBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/></w:tcBorders></w:tcPr><w:p><w:pPr><w:bidi/><w:jc w:val="right"/></w:pPr><w:r><w:rPr><w:rtl/>${hdr ? '<w:color w:val="FFFFFF"/><w:b/>' : '<w:color w:val="111827"/>'}<w:sz w:val="22"/></w:rPr><w:t>${xmlEsc(t)}</w:t></w:r></w:p></w:tc>`;
        const hRow = `<w:tr>${["#", "الاسم", "الرقم القومي", "الرقم التعريفي (ID)", "كلمة المرور"].map((h) => cell(h, true)).join("")}</w:tr>`;
        const dRows = STATE.bulkRows.map((r, i) => `<w:tr>${[i + 1, r.name, r.national_id || "—", r.login_id, r.password].map((v) => cell(v, false)).join("")}</w:tr>`).join("");
        const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:pPr><w:bidi/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rtl/><w:b/><w:sz w:val="32"/><w:color w:val="061121"/></w:rPr><w:t>كشف حسابات الدخول — منصة APPLIX</w:t></w:r></w:p><w:p><w:pPr><w:bidi/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rtl/><w:sz w:val="22"/><w:color w:val="475569"/></w:rPr><w:t>${xmlEsc(getSelectedSchoolName())}</w:t></w:r></w:p><w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="9500" w:type="dxa"/></w:tblPr>${hRow}${dRows}</w:tbl><w:sectPr><w:bidi/></w:sectPr></w:body></w:document>`;
        const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
        const rl = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(buildDocxZipBlob({ "[Content_Types].xml": ct, "_rels/.rels": rl, "word/document.xml": docXml }));
        a.download = `APPLIX-Accounts-${Date.now()}.docx`; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
        showToast("تم تحميل ملف Word (.docx) بنجاح.");
      });
    }

    // =========================================================================
    // 1D. الدفعة الثانية: المساعد الذكي (APPLIX AI) للطلاب والمدرسين والإدارة
    // =========================================================================
    async function callApplixAI(payload) {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) throw new Error("انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى.");
      let res;
      try {
        res = await fetch(`${SUPABASE_URL}/functions/v1/${AI_FUNCTION_NAME}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify(payload),
        });
      } catch (_) {
        throw new Error("انقطع الاتصال بالخادم أو استغرق الطلب وقتًا طويلًا — تأكد من الإنترنت وأعد المحاولة.");
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error("دالة المساعد الذكي (applix-ai) غير مرفوعة بعد في Supabase Edge Functions.");
        }
        throw new Error(data.error || `تعذر الاتصال بالمساعد الذكي (${res.status})`);
      }
      if (typeof data.remaining === "number") {
        STATE.aiQuota = { remaining: data.remaining, limit: data.limit || data.remaining };
      }
      return data;
    }

    function formatAiTextHtml(raw) {
      const text = String(raw || "").replace(/\r\n/g, "\n");
      const parts = text.split(/```([\s\S]*?)```/g);
      let out = "";
      const inlineFmt = (s) => {
        let h = esc(s);
        h = h.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
        h = h.replace(/`([^`]+)`/g, '<span class="code-chip">$1</span>');
        return h;
      };
      for (let i = 0; i < parts.length; i++) {
        if (i % 2 === 1) {
          const codeBody = parts[i].replace(/^[a-zA-Z0-9_+-]+\n/, "");
          out += `<pre><code>${esc(codeBody.trim())}</code></pre>`;
          continue;
        }
        const lines = parts[i].split("\n");
        let inUl = false, inOl = false, idx = 0;
        const closeLists = () => {
          if (inUl) { out += "</ul>"; inUl = false; }
          if (inOl) { out += "</ol>"; inOl = false; }
        };
        while (idx < lines.length) {
          const t = lines[idx].trim();
          if (!t) { closeLists(); idx++; continue; }

          // Markdown Table detection
          if (t.includes("|") && idx + 1 < lines.length && /^\|?[\s:\-|\u2014]+\|?$/.test(lines[idx + 1].trim()) && lines[idx + 1].includes("-")) {
            closeLists();
            const splitRow = (r) => r.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
            const headers = splitRow(t);
            idx += 2;
            const rows = [];
            while (idx < lines.length && lines[idx].trim().includes("|")) {
              rows.push(splitRow(lines[idx]));
              idx++;
            }
            out += `<div class="ai-tbl-wrap"><table><thead><tr>${headers.map((h) => `<th>${inlineFmt(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${headers.map((_, ci) => `<td>${inlineFmt(r[ci] || "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
            continue;
          }

          if (/^>\s*/.test(t)) {
            closeLists();
            const qLines = [];
            while (idx < lines.length && /^>\s*/.test(lines[idx].trim())) {
              qLines.push(inlineFmt(lines[idx].trim().replace(/^>\s*/, "")));
              idx++;
            }
            out += `<blockquote>${qLines.join("<br/>")}</blockquote>`;
            continue;
          }
          if (/^#{1,3}\s+/.test(t)) {
            closeLists();
            out += `<h4>${inlineFmt(t.replace(/^#{1,3}\s+/, ""))}</h4>`;
          } else if (/^[-*•]\s+/.test(t)) {
            if (inOl) { out += "</ol>"; inOl = false; }
            if (!inUl) { out += "<ul>"; inUl = true; }
            out += `<li>${inlineFmt(t.replace(/^[-*•]\s+/, ""))}</li>`;
          } else if (/^\d+[\.\)]\s+/.test(t)) {
            if (inUl) { out += "</ul>"; inUl = false; }
            if (!inOl) { out += "<ol>"; inOl = true; }
            out += `<li>${inlineFmt(t.replace(/^\d+[\.\)]\s+/, ""))}</li>`;
          } else {
            closeLists();
            out += `<p>${inlineFmt(t)}</p>`;
          }
          idx++;
        }
        closeLists();
      }
      return out || `<p>${esc(text)}</p>`;
    }

    function readFileAsBase64(file) {
      return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => {
          const res = String(r.result || "");
          resolve({ dataUrl: res, base64: res.split(",")[1] || "" });
        };
        r.onerror = () => reject(new Error("تعذر قراءة الملف."));
        r.readAsDataURL(file);
      });
    }

    async function prepareAiAttachment(file, onProgress = null) {
      const name = file.name || "ملف";
      const ext = name.split(".").pop().toLowerCase();
      const mime = guessMimeType(name, file.type);
      STATE.aiLoadedPdf = null;

      // 1) Images -> Compress to max 1280px JPEG for crisp fast vision analysis
      if (mime.startsWith("image/") || ["png", "jpg", "jpeg", "webp"].includes(ext)) {
        if (onProgress) onProgress(90, "جارٍ ضغط الصورة وتجهيزها...");
        const { dataUrl } = await compressImageToBlob(file, 1280, true);
        return {
          name, size: file.size, kind: "image", mime_type: "image/jpeg",
          previewUrl: dataUrl, base64: dataUrl.split(",")[1] || "", extracted_text: null,
        };
      }

      // 2) PDF -> Direct native Gemini PDF if <= 3.5MB; if larger -> pdf.js text extraction OR scanned page-image rendering!
      if (ext === "pdf" || mime === "application/pdf") {
        if (file.size <= 3.5 * 1024 * 1024) {
          if (onProgress) onProgress(92, "جارٍ تجهيز ملف الـ PDF...");
          const { base64 } = await readFileAsBase64(file);
          return {
            name, size: file.size, kind: "pdf", mime_type: "application/pdf",
            previewUrl: "", base64, extracted_text: null,
          };
        }
        if (onProgress) onProgress(86, "الكتاب كبير — جارٍ تحميل قارئ الـ PDF الذكي...");
        if (!window.pdfjsLib) await loadLib("pdfjs");
        if (!window.pdfjsLib) throw new Error("تعذر تحميل قارئ PDF، تحقق من الإنترنت.");
        const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
        STATE.aiLoadedPdf = { doc: pdf, name, size: file.size, numPages: pdf.numPages, currentPage: 1 };

        const chunks = [];
        const maxP = Math.min(pdf.numPages, 25);
        for (let p = 1; p <= maxP; p++) {
          if (onProgress) onProgress(86 + Math.round((p / maxP) * 10), `جارٍ قراءة صفحات الملف (${p}/${maxP})...`);
          const page = await pdf.getPage(p);
          const content = await page.getTextContent();
          const line = content.items.map((it) => it.str).join(" ").trim();
          if (line) chunks.push(`[صفحة ${p}]\n${line}`);
        }
        const txt = chunks.join("\n\n").trim();
        // Ignore scanner watermarks (CamScanner, Adobe Scan, page numbers, URLs) so scanned books use AI Vision!
        const meaningfulTxt = txt
          .replace(/\[صفحة\s*\d+\]/g, "")
          .replace(/scanned\s*(by|with)?\s*camscanner/gi, "")
          .replace(/camscanner|adobe\s*scan|tapscanner|vflat|cs\s*camscanner/gi, "")
          .replace(/https?:\/\/\S+/gi, "")
          .replace(/[\d\s\-_•.,:;()\[\]\/\\]+/g, "");

        if (meaningfulTxt.length < 120) {
          if (onProgress) onProgress(97, "الكتاب مصوّر (Scan) — جارٍ تجهيز الصفحة الأولى بالرؤية الذكية...");
          return await renderPdfPageAsAttachment(pdf, 1, name, file.size);
        }

        return {
          name, baseName: name, size: file.size, kind: "pdf_text", mime_type: "text/plain",
          previewUrl: "", base64: null, extracted_text: txt.slice(0, 18000),
          pdfPage: 1, pdfTotalPages: pdf.numPages,
        };
      }

      // 3) Word (.docx) -> Extract text via mammoth
      if (ext === "docx") {
        if (onProgress) onProgress(88, "جارٍ قراءة مستند Word...");
        if (!window.mammoth) await loadLib("mammoth");
        if (!window.mammoth) throw new Error("مكتبة قراءة Word غير جاهزة.");
        const res = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        const txt = String(res.value || "").trim();
        if (!txt) throw new Error("لم يتم العثور على نص داخل ملف Word.");
        return {
          name, size: file.size, kind: "doc", mime_type: "text/plain",
          previewUrl: "", base64: null, extracted_text: txt.slice(0, 18000),
        };
      }

      // 4) Plain text / CSV / Code files
      if (["txt", "csv", "md", "json", "py", "js", "html", "css"].includes(ext) || mime.startsWith("text/")) {
        const txt = (await file.text()).trim();
        if (!txt) throw new Error("الملف النصي فارغ.");
        return {
          name, size: file.size, kind: "text", mime_type: "text/plain",
          previewUrl: "", base64: null, extracted_text: txt.slice(0, 18000),
        };
      }

      throw new Error("الصيغ المدعومة: الصور (JPG/PNG/WEBP)، ملفات PDF، مستندات Word (.docx)، والملفات النصية.");
    }

    // =========================================================================
    // محرك البودكاست المصري (ElevenLabs) + البطاقات + ورقة الامتحان + الاختبار التفاعلي
    // =========================================================================
    function stopAllStudioMedia() {
      document.querySelectorAll("audio.podcast-audio-el").forEach((a) => {
        try { a.pause(); a.currentTime = 0; } catch (_) {}
      });
    }

    function pcmBase64ToWavBlobUrl(base64, mimeType = "") {
      if (!base64) return "";
      const binStr = atob(String(base64).replace(/^data:[^;]+;base64,/, "").trim());
      const len = binStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);

      const lower = String(mimeType || "").toLowerCase();
      if (/audio\/(wav|mpeg|mp3|ogg|mp4|webm|aac)/i.test(lower)) {
        return trackBlobUrl(URL.createObjectURL(new Blob([bytes], { type: mimeType.split(";")[0] || "audio/mpeg" })));
      }

      const rateMatch = lower.match(/rate=(\d+)/);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
      const numChannels = 1, bitsPerSample = 16;
      const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
      const blockAlign = numChannels * (bitsPerSample / 8);

      const header = new ArrayBuffer(44);
      const dv = new DataView(header);
      const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) dv.setUint8(off + i, str.charCodeAt(i)); };
      writeStr(0, "RIFF");
      dv.setUint32(4, 36 + bytes.byteLength, true);
      writeStr(8, "WAVE");
      writeStr(12, "fmt ");
      dv.setUint32(16, 16, true);
      dv.setUint16(20, 1, true);
      dv.setUint16(22, numChannels, true);
      dv.setUint32(24, sampleRate, true);
      dv.setUint32(28, byteRate, true);
      dv.setUint16(32, blockAlign, true);
      dv.setUint16(34, bitsPerSample, true);
      writeStr(36, "data");
      dv.setUint32(40, bytes.byteLength, true);

      return trackBlobUrl(URL.createObjectURL(new Blob([header, bytes], { type: "audio/wav" })));
    }

    function renderPodcastCardHtml(msg, msgIdx) {
      const podcast = msg.podcast || {};
      const turns = podcast.turns || [];
      const hasAudio = Boolean(msg.audioUrl);
      const isMp3 = String(msg.audioMime || "").includes("mpeg") || msg.ttsProvider === "elevenlabs";
      const dlExt = isMp3 ? "mp3" : "wav";
      const provBadge = hasAudio ? (msg.ttsProvider === "elevenlabs" ? "صوت مصري (ElevenLabs) ✓" : "صوت جاهز (Gemini) ✓") : "النص الحواري محفوظ";
      return `<div class="ai-studio-card" data-podcast-idx="${msgIdx}">
        <div class="studio-head">
          <span class="studio-badge">${ICO.mic} بودكاست APPLIX المصري</span>
          <span class="chip ${hasAudio ? "chip-ok" : "chip-warn"}">${esc(provBadge)}</span>
        </div>
        <div>
          <strong style="font-size:1rem;">${esc(podcast.title || "حلقة بودكاست تعليمي")}</strong>
          ${podcast.summary ? `<div class="text-xs muted" style="margin-top:3px;">${esc(podcast.summary)}</div>` : ""}
        </div>
        ${hasAudio ? `
        <div class="podcast-audio-box">
          <audio class="podcast-audio-el" id="podAudio_${msgIdx}" controls preload="metadata" src="${esc(msg.audioUrl)}"></audio>
          <div class="row-between" style="gap:6px;">
            <button type="button" class="btn btn-outline btn-sm mono" data-pod-speed="${msgIdx}">السرعة: 1x</button>
            <a class="btn btn-teal btn-sm" href="${esc(msg.audioUrl)}" download="APPLIX-Podcast-${msgIdx + 1}.${dlExt}" style="text-decoration:none;">${ICO.download} تحميل الحلقة (.${dlExt})</a>
          </div>
          ${msg.fallbackReason ? `<div class="text-xs muted" style="font-size:.7rem;">تم التحوّل تلقائيًا لصوت Gemini بسبب: ${esc(msg.fallbackReason)}</div>` : ""}
        </div>` : `
        <div class="podcast-audio-box">
          ${msg.audioLoading
            ? `<div class="row" style="justify-content:space-between;"><span class="text-xs" style="color:var(--accent-teal);font-weight:800;">جارٍ تسجيل الصوت المصري الآن...</span><div class="ai-typing"><span></span><span></span><span></span></div></div>`
            : `${msg.audioError ? `<div class="text-xs" style="color:#fca5a5;">ملاحظة الصوت: ${esc(msg.audioError)}</div>` : `<div class="text-xs muted">تم تحميل نص الحلقة من السجل — اضغط لتوليد الصوت المصري للاستماع أو التحميل.</div>`}
               <button type="button" class="btn btn-teal btn-sm" data-pod-regen="${msgIdx}">${ICO.mic} توليد الصوت المصري الآن</button>`}
        </div>`}
        <details>
          <summary class="text-xs" style="cursor:pointer;font-weight:800;color:var(--accent-teal);">عرض النص الحواري للحلقة (${turns.length} فقرات)</summary>
          <div class="podcast-transcript">
            ${turns.map((t) => `<div class="podcast-turn ${t.speaker === "host" ? "host" : "expert"}">
              <strong style="color:${t.speaker === "host" ? "#60b2ff" : "var(--accent-teal)"};">${esc(t.speaker_name || (t.speaker === "host" ? "سارة" : "أ. طارق"))}:</strong>
              <span>${esc(t.text)}</span>
            </div>`).join("")}
          </div>
        </details>
      </div>`;
    }

    function renderInteractiveQuizCardHtml(msg, msgIdx) {
      const quiz = msg.quiz || {};
      const qs = Array.isArray(quiz.questions) ? quiz.questions : [];
      if (!msg.quizAnswers) msg.quizAnswers = {};
      if (!Array.isArray(msg.quizOrder)) msg.quizOrder = [];
      const ansCount = Object.keys(msg.quizAnswers).length;
      let correctCount = 0;
      const wrongQs = [];
      qs.forEach((q, qi) => {
        if (msg.quizAnswers[qi] === q.correct_index) correctCount += 1;
        else if (typeof msg.quizAnswers[qi] === "number") wrongQs.push({ q, chosen: msg.quizAnswers[qi] });
      });
      let streak = 0;
      for (let k = msg.quizOrder.length - 1; k >= 0; k--) {
        const qi = msg.quizOrder[k];
        if (msg.quizAnswers[qi] === qs[qi]?.correct_index) streak++;
        else break;
      }
      const done = qs.length > 0 && ansCount === qs.length;
      const pctDone = qs.length ? Math.round((correctCount / qs.length) * 100) : 0;
      let apploMood = "think", apploText = msg.apploNote || pickApploLine("quiz_start");
      if (done) {
        if (pctDone === 100) { apploMood = "proud"; apploText = pickApploLine("finish_perfect"); }
        else if (pctDone >= 75) { apploMood = "cheer"; apploText = pickApploLine("finish_high"); }
        else if (pctDone >= 50) { apploMood = "encourage"; apploText = pickApploLine("finish_mid"); }
        else { apploMood = "encourage"; apploText = pickApploLine("finish_low"); }
      } else if (ansCount > 0) {
        const lastQi = msg.quizOrder[msg.quizOrder.length - 1];
        const lastRight = msg.quizAnswers[lastQi] === qs[lastQi]?.correct_index;
        if (lastRight && streak >= 3) { apploMood = "streak"; }
        else if (lastRight) { apploMood = "cheer"; }
        else { apploMood = "encourage"; }
      }

      return `<div class="ai-studio-card" data-aiquiz-idx="${msgIdx}">
        <div class="studio-head">
          <span class="studio-badge">${ICO.clipboard} اختبار تفاعلي فوري — APPLIX AI</span>
          <div class="row" style="gap:6px;">
            ${streak >= 2 ? `<span class="applo-streak-pill">${ICO.flame} ${streak}</span>` : ""}
            <span class="chip ${done ? (correctCount >= Math.ceil(qs.length / 2) ? "chip-ok" : "chip-danger") : "chip-teal"} mono">${correctCount} / ${qs.length}</span>
          </div>
        </div>
        <strong style="font-size:1rem;">${esc(quiz.title || "اختبار مراجعة تفاعلي")}</strong>
        ${renderApploBarHtml({ id: `quizApplo_${msgIdx}`, mood: apploMood, text: apploText, streak, compact: true, showTools: true })}
        <div class="stack" style="gap:10px;">
          ${qs.map((q, qi) => {
            const chosen = msg.quizAnswers[qi];
            const isAnswered = typeof chosen === "number";
            return `<div class="ai-quiz-q">
              <div class="row-between">
                <strong style="font-size:.9rem;">س${qi + 1}: ${esc(q.question_text)}</strong>
                <span class="chip ${q.question_type === "tf" ? "chip-warn" : "chip-blue"}" style="font-size:.68rem;">${q.question_type === "tf" ? "صح وخطأ" : "اختياري"}</span>
              </div>
              <div class="ai-quiz-opts">
                ${(q.options || []).map((opt, oi) => {
                  let cls = "";
                  if (isAnswered) {
                    if (oi === q.correct_index) cls = "correct";
                    else if (oi === chosen) cls = "wrong";
                  }
                  return `<button type="button" class="ai-quiz-opt ${cls}" data-aiq-pick="${msgIdx}:${qi}:${oi}" ${isAnswered ? "disabled" : ""}>${isAnswered && oi === q.correct_index ? "✓ " : isAnswered && oi === chosen ? "× " : ""}${esc(opt)}</button>`;
                }).join("")}
              </div>
              ${isAnswered && q.explanation ? `<div class="ai-quiz-exp"><strong>التفسير:</strong> ${esc(q.explanation)}</div>` : ""}
            </div>`;
          }).join("")}
        </div>
        ${done ? `<div class="notice ${wrongQs.length ? "notice-warn" : "notice-ok"}">
          <div class="row-between">
            <strong>${wrongQs.length ? `جبت ${correctCount} من ${qs.length} — عندك ${wrongQs.length} سؤال محتاجين مراجعة` : `ممتاز! جبت الدرجة النهائية ${correctCount}/${qs.length} بدون ولا غلطة!`}</strong>
            ${wrongQs.length ? `<button type="button" class="btn btn-teal btn-sm" data-aiq-explain-wrong="${msgIdx}">${ICO.spark} اشرح لي الأسئلة اللي غلطت فيها</button>` : ""}
          </div>
        </div>` : ""}
        <div class="row-between" style="gap:8px;padding-top:4px;">
          <span class="text-xs muted">${done ? "اكتمل التدريب!" : `أجبت ${ansCount} من ${qs.length} أسئلة`}</span>
          <div class="row" style="gap:6px;">
            ${ansCount > 0 ? `<button type="button" class="btn btn-outline btn-sm" data-aiq-reset="${msgIdx}">إعادة المحاولة</button>` : ""}
            <button type="button" class="btn btn-outline btn-sm" data-aiq-copy="${msgIdx}">${ICO.copy} نسخ الأسئلة</button>
          </div>
        </div>
      </div>`;
    }

    function renderFlashcardsCardHtml(msg, msgIdx) {
      const fc = msg.flashcards || {};
      const cards = Array.isArray(fc.cards) ? fc.cards : [];
      if (!cards.length) return "";
      if (!msg.fcState) msg.fcState = { idx: 0, flipped: false, known: {} };
      const st = msg.fcState;
      const idx = Math.max(0, Math.min(cards.length - 1, st.idx || 0));
      st.idx = idx;
      const card = cards[idx];
      const knownCnt = Object.values(st.known || {}).filter(Boolean).length;

      return `<div class="ai-studio-card" data-aifc-idx="${msgIdx}">
        <div class="studio-head">
          <span class="studio-badge">${ICO.layers} بطاقات المراجعة الذكية</span>
          <span class="chip chip-ok mono">فهمت ${knownCnt} / ${cards.length}</span>
        </div>
        <div class="row-between">
          <strong style="font-size:.98rem;">${esc(fc.title || "بطاقات المراجعة")}</strong>
          <span class="chip chip-teal mono">${idx + 1} / ${cards.length}</span>
        </div>
        <div class="fc-card-box ${st.flipped ? "flipped" : ""}" data-fc-flip="${msgIdx}">
          <span class="chip ${st.flipped ? "chip-warn" : "chip-blue"}">${st.flipped ? "الإجابة" : "السؤال / المصطلح — اضغط لقلب البطاقة"}</span>
          <div style="font-size:1.05rem;font-weight:800;line-height:1.7;">${esc(st.flipped ? card.back : card.front)}</div>
          ${!st.flipped && card.hint ? `<div class="text-xs muted">تلميح: ${esc(card.hint)}</div>` : ""}
        </div>
        <div class="row-between" style="gap:6px;flex-wrap:wrap;">
          <div class="row" style="gap:6px;">
            <button type="button" class="btn btn-outline btn-sm" data-fc-nav="${msgIdx}:-1" ${idx === 0 ? "disabled" : ""}>← السابق</button>
            <button type="button" class="btn btn-outline btn-sm" data-fc-nav="${msgIdx}:1" ${idx === cards.length - 1 ? "disabled" : ""}>التالي →</button>
          </div>
          <div class="row" style="gap:6px;">
            <button type="button" class="btn btn-sm ${st.known[idx] ? "btn-teal" : "btn-outline"}" data-fc-mark="${msgIdx}:1">${ICO.check} فهمتها</button>
            <button type="button" class="btn btn-sm ${st.known[idx] === false ? "btn-warn" : "btn-outline"}" data-fc-mark="${msgIdx}:0">أراجعها تاني</button>
          </div>
        </div>
      </div>`;
    }

    function renderCheatSheetCardHtml(msg, msgIdx) {
      const sh = msg.sheet || {};
      const concepts = Array.isArray(sh.concepts) ? sh.concepts : [];
      const formulas = Array.isArray(sh.formulas) ? sh.formulas : [];
      const traps = Array.isArray(sh.traps) ? sh.traps : [];
      const qa = Array.isArray(sh.quick_qa) ? sh.quick_qa : [];
      return `<div class="ai-studio-card" data-aics-idx="${msgIdx}">
        <div class="studio-head">
          <span class="studio-badge">${ICO.book} ورقة ليلة الامتحان — APPLIX</span>
          <button type="button" class="btn btn-gold btn-sm" data-cs-pdf="${msgIdx}">${ICO.download} تحميل PDF</button>
        </div>
        <strong style="font-size:1.04rem;">${esc(sh.title || "ورقة مراجعة مركزة")}</strong>
        ${sh.summary ? `<div class="notice">${esc(sh.summary)}</div>` : ""}
        ${concepts.length ? `<div class="cs-block"><strong style="color:var(--accent-teal);font-size:.86rem;">أهم المصطلحات والتعريفات</strong>${concepts.map((c) => `<div style="font-size:.84rem;"><strong>${esc(c.term)}:</strong> <span class="muted">${esc(c.def)}</span></div>`).join("")}</div>` : ""}
        ${formulas.length ? `<div class="cs-block"><strong style="color:#60b2ff;font-size:.86rem;">القوانين والقواعد الأساسية</strong>${formulas.map((f) => `<div class="cs-formula"><strong style="font-size:.85rem;">${esc(f.name)}:</strong> <span class="mono" style="color:var(--accent-teal);font-weight:800;">${esc(f.expr)}</span>${f.use ? `<div class="text-xs muted">${esc(f.use)}</div>` : ""}</div>`).join("")}</div>` : ""}
        ${traps.length ? `<div class="cs-block"><strong style="color:#fca5a5;font-size:.86rem;">أشهر أخطاء الامتحان (تجنّبها)</strong>${traps.map((t) => `<div class="cs-trap">• ${esc(t)}</div>`).join("")}</div>` : ""}
        ${qa.length ? `<div class="cs-block"><strong style="color:#fbbf24;font-size:.86rem;">أسئلة امتحان متوقعة</strong>${qa.map((x, i) => `<div style="font-size:.84rem;padding:4px 0;border-bottom:1px solid var(--border-subtle);"><strong>س${i + 1}: ${esc(x.q)}</strong><div class="muted">ج: ${esc(x.a)}</div></div>`).join("")}</div>` : ""}
      </div>`;
    }

    function bindAiStudioWidgets(onRefreshFeed, onQuickSend) {
      // 1) Podcast Controls
      document.querySelectorAll("[data-podcast-idx]").forEach((card) => {
        const idx = Number(card.getAttribute("data-podcast-idx"));
        const msg = STATE.aiMessages[idx];
        const audio = $(`podAudio_${idx}`);
        const spdBtn = card.querySelector(`[data-pod-speed="${idx}"]`);
        const regenBtn = card.querySelector(`[data-pod-regen="${idx}"]`);

        if (audio && spdBtn) {
          const speeds = [1, 1.25, 1.5];
          let si = 0;
          audio.addEventListener("play", () => {
            document.querySelectorAll("audio.podcast-audio-el").forEach((other) => { if (other !== audio) other.pause(); });
          });
          spdBtn.addEventListener("click", () => {
            si = (si + 1) % speeds.length;
            audio.playbackRate = speeds[si];
            spdBtn.textContent = `السرعة: ${speeds[si]}x`;
          });
        }

        if (regenBtn && msg?.podcast?.turns?.length) {
          regenBtn.addEventListener("click", async () => {
            regenBtn.disabled = true;
            regenBtn.textContent = "جارٍ تسجيل الصوت المصري...";
            try {
              const res = await callApplixAI({
                mode: "synthesize_podcast_audio",
                subject_name: msg.subject || STATE.aiSubject,
                turns: msg.podcast.turns,
              });
              if (!res.audio_base64) throw new Error("تعذر استلام الصوت من الخادم.");
              msg.audioUrl = pcmBase64ToWavBlobUrl(res.audio_base64, res.audio_mime);
              msg.audioMime = res.audio_mime || "";
              msg.ttsProvider = res.tts_provider || "";
              msg.fallbackReason = res.fallback_reason || "";
              msg.audioError = null;
              if (STATE.aiQuota.remaining !== null && $("aiQuotaChip")) {
                $("aiQuotaChip").textContent = `${STATE.aiQuota.remaining}/${STATE.aiQuota.limit}`;
              }
              if (typeof onRefreshFeed === "function") onRefreshFeed();
              showToast("تم توليد الصوت المصري للحلقة بنجاح.");
            } catch (err) {
              msg.audioError = err.message || "تعذر توليد الصوت.";
              showToast(msg.audioError, true);
              regenBtn.disabled = false;
              regenBtn.innerHTML = `${ICO.mic} إعادة المحاولة`;
            }
          });
        }
      });

      // 2) Interactive AI Quiz Controls + Applo Coach Reactions
      document.querySelectorAll("[data-aiquiz-idx]").forEach((el) => {
        const mIdx = Number(el.getAttribute("data-aiquiz-idx"));
        bindApploBar(`quizApplo_${mIdx}`);
      });

      document.querySelectorAll("[data-aiq-pick]").forEach((btn) => btn.addEventListener("click", () => {
        const [mIdx, qIdx, oIdx] = btn.getAttribute("data-aiq-pick").split(":").map(Number);
        const msg = STATE.aiMessages[mIdx];
        if (!msg?.quiz) return;
        if (!msg.quizAnswers) msg.quizAnswers = {};
        if (!Array.isArray(msg.quizOrder)) msg.quizOrder = [];
        if (typeof msg.quizAnswers[qIdx] === "number") return;
        msg.quizAnswers[qIdx] = oIdx;
        msg.quizOrder.push(qIdx);
        const qs = msg.quiz.questions || [];
        const isRight = oIdx === qs[qIdx]?.correct_index;
        let streak = 0;
        for (let k = msg.quizOrder.length - 1; k >= 0; k--) {
          const qi = msg.quizOrder[k];
          if (msg.quizAnswers[qi] === qs[qi]?.correct_index) streak++;
          else break;
        }
        const done = Object.keys(msg.quizAnswers).length === qs.length;
        if (done) {
          const cor = qs.filter((q, i) => msg.quizAnswers[i] === q.correct_index).length;
          const pct = Math.round((cor / Math.max(1, qs.length)) * 100);
          playApploSfx(pct >= 50 ? "finish" : "wrong");
          if (pct >= 75) fireApploConfetti(pct === 100 ? 90 : 48);
          // AI practice quiz is for learning — no XP awarded
        } else if (isRight) {
          if (streak >= 3) { playApploSfx("streak"); fireApploConfetti(22); msg.apploNote = pickApploLine("quiz_streak"); }
          else { playApploSfx("correct"); msg.apploNote = pickApploLine("quiz_correct"); }
        } else {
          playApploSfx("wrong");
          msg.apploNote = pickApploLine("quiz_wrong");
        }
        if (typeof onRefreshFeed === "function") onRefreshFeed();
      }));

      document.querySelectorAll("[data-aiq-reset]").forEach((btn) => btn.addEventListener("click", () => {
        const mIdx = Number(btn.getAttribute("data-aiq-reset"));
        const msg = STATE.aiMessages[mIdx];
        if (!msg) return;
        msg.quizAnswers = {};
        msg.quizOrder = [];
        msg.apploNote = pickApploLine("quiz_start");
        playApploSfx("tap");
        if (typeof onRefreshFeed === "function") onRefreshFeed();
      }));

      document.querySelectorAll("[data-aiq-explain-wrong]").forEach((btn) => btn.addEventListener("click", () => {
        const mIdx = Number(btn.getAttribute("data-aiq-explain-wrong"));
        const msg = STATE.aiMessages[mIdx];
        if (!msg?.quiz?.questions || typeof onQuickSend !== "function") return;
        const wrongs = [];
        msg.quiz.questions.forEach((q, qi) => {
          const ch = msg.quizAnswers?.[qi];
          if (typeof ch === "number" && ch !== q.correct_index) {
            wrongs.push(`- السؤال: ${q.question_text} (أنا اخترت: ${q.options[ch] || "—"}، والصح: ${q.options[q.correct_index] || "—"})`);
          }
        });
        if (!wrongs.length) return;
        onQuickSend(`اشرح لي ببساطة ليه غلطت في الأسئلة دي وإزاي أفهم الصح فيها:\n${wrongs.join("\n")}`, "explain");
      }));

      document.querySelectorAll("[data-aiq-copy]").forEach((btn) => btn.addEventListener("click", async () => {
        const mIdx = Number(btn.getAttribute("data-aiq-copy"));
        const quiz = STATE.aiMessages[mIdx]?.quiz;
        if (!quiz?.questions?.length) return;
        const txt = quiz.questions.map((q, i) =>
          `س${i + 1}: ${q.question_text}\n` +
          q.options.map((o, oi) => `  - ${o}${oi === q.correct_index ? " (صحيح)" : ""}`).join("\n")
        ).join("\n\n");
        try { await navigator.clipboard.writeText(txt); showToast("تم نسخ الأسئلة والإجابات."); }
        catch { showToast("تعذر النسخ.", true); }
      }));

      // 3) Interactive Flashcards Controls
      document.querySelectorAll("[data-fc-flip]").forEach((box) => box.addEventListener("click", () => {
        const mIdx = Number(box.getAttribute("data-fc-flip"));
        const msg = STATE.aiMessages[mIdx];
        if (!msg?.fcState) return;
        msg.fcState.flipped = !msg.fcState.flipped;
        if (typeof onRefreshFeed === "function") onRefreshFeed();
      }));
      document.querySelectorAll("[data-fc-nav]").forEach((b) => b.addEventListener("click", () => {
        const [mIdx, delta] = b.getAttribute("data-fc-nav").split(":").map(Number);
        const msg = STATE.aiMessages[mIdx];
        if (!msg?.fcState || !msg.flashcards?.cards?.length) return;
        msg.fcState.idx = Math.max(0, Math.min(msg.flashcards.cards.length - 1, (msg.fcState.idx || 0) + delta));
        msg.fcState.flipped = false;
        if (typeof onRefreshFeed === "function") onRefreshFeed();
      }));
      document.querySelectorAll("[data-fc-mark]").forEach((b) => b.addEventListener("click", () => {
        const [mIdx, val] = b.getAttribute("data-fc-mark").split(":").map(Number);
        const msg = STATE.aiMessages[mIdx];
        if (!msg?.fcState || !msg.flashcards?.cards?.length) return;
        msg.fcState.known[msg.fcState.idx] = val === 1;
        if (msg.fcState.idx < msg.flashcards.cards.length - 1) {
          msg.fcState.idx += 1;
          msg.fcState.flipped = false;
        }
        if (typeof onRefreshFeed === "function") onRefreshFeed();
      }));

      // 4) Exam-Night Cheat Sheet PDF Export
      document.querySelectorAll("[data-cs-pdf]").forEach((b) => b.addEventListener("click", async () => {
        const mIdx = Number(b.getAttribute("data-cs-pdf"));
        const sh = STATE.aiMessages[mIdx]?.sheet;
        if (!sh) return;
        b.disabled = true; b.textContent = "جارٍ تجهيز PDF...";
        try {
          await loadLib("html2pdf");
          const pdfHtml = `<div dir="rtl" style="font-family:'Cairo',sans-serif;background:#ffffff;color:#0f172a;padding:18px;line-height:1.7;">
            <div style="border-bottom:2.5px solid #0d9488;padding-bottom:8px;margin-bottom:12px;">
              <h2 style="margin:0;color:#061121;font-size:19px;">${esc(sh.title || "ورقة ليلة الامتحان — APPLIX")}</h2>
              <div style="font-size:12px;color:#475569;">منصة APPLIX · ${esc(sh.subject || "")}</div>
            </div>
            ${sh.summary ? `<div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;padding:10px;margin-bottom:12px;font-size:13px;">${esc(sh.summary)}</div>` : ""}
            ${sh.concepts?.length ? `<h3 style="color:#0f766e;margin:10px 0 6px;font-size:15px;">أهم المصطلحات</h3>${sh.concepts.map((c) => `<div style="margin-bottom:5px;font-size:13px;"><strong>${esc(c.term)}:</strong> ${esc(c.def)}</div>`).join("")}` : ""}
            ${sh.formulas?.length ? `<h3 style="color:#1d4ed8;margin:12px 0 6px;font-size:15px;">القوانين والقواعد</h3>${sh.formulas.map((f) => `<div style="background:#eff6ff;border-radius:6px;padding:7px 9px;margin-bottom:6px;font-size:13px;"><strong>${esc(f.name)}:</strong> <span style="font-family:monospace;color:#0f766e;">${esc(f.expr)}</span>${f.use ? ` — ${esc(f.use)}` : ""}</div>`).join("")}` : ""}
            ${sh.traps?.length ? `<h3 style="color:#b91c1c;margin:12px 0 6px;font-size:15px;">أخطاء شائعة في الامتحان</h3>${sh.traps.map((t) => `<div style="margin-bottom:4px;font-size:13px;">• ${esc(t)}</div>`).join("")}` : ""}
            ${sh.quick_qa?.length ? `<h3 style="color:#b45309;margin:12px 0 6px;font-size:15px;">أسئلة امتحان متوقعة</h3>${sh.quick_qa.map((x, i) => `<div style="margin-bottom:7px;font-size:13px;"><strong>س${i + 1}: ${esc(x.q)}</strong><br/>ج: ${esc(x.a)}</div>`).join("")}` : ""}
          </div>`;
          await html2pdf().set({
            margin: 8, filename: `APPLIX-CheatSheet-${Date.now()}.pdf`,
            image: { type: "jpeg", quality: 0.96 },
            html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
            jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          }).from(pdfHtml, "string").save();
          showToast("تم تحميل ورقة ليلة الامتحان PDF بنجاح.");
        } catch (err) {
          showToast("تعذر إنشاء PDF: " + (err.message || err), true);
        } finally {
          b.disabled = false; b.innerHTML = `${ICO.download} تحميل PDF`;
        }
      }));
    }

    async function renderAiAssistantView() {
      if (!STATE.session || !STATE.userRecord) { STATE.route = "login"; return render(); }
      stopAllStudioMedia();
      const uid = STATE.session.user.id;
      const isStudent = !STATE.userRecord.is_super_admin && !STATE.memberships.some((m) => ["school_admin", "assistant_admin", "teacher"].includes(m.role));
      const school = getActiveSchool();
      const sid = school?.id || null;

      $("mainView").innerHTML = `<div class="ai-app"><div class="ai-feed">${skeletonHtml(3, false)}</div></div>`;

      let subjects = [];
      if (sid) {
        try { const cur = await loadCurriculum(sid); subjects = cur.subjects || []; } catch (_) {}
      }

      if (STATE.aiLoadedUserId !== uid) {
        STATE.aiLoadedUserId = uid;
        STATE.aiMode = isStudent ? "explain" : "lesson_plan";
        try {
          const { data: hist, error: hErr } = await sb
            .from("ai_chat_history")
            .select("id, role_msg, mode, subject_name, content, created_at")
            .eq("user_id", uid)
            .order("created_at", { ascending: true })
            .limit(30);
          if (!hErr && Array.isArray(hist)) {
            STATE.aiMessages = hist.map((m) => {
              let parsedStudio = null;
              if (m.role_msg === "assistant" && typeof m.content === "string" && m.content.startsWith("__APPLIX_STUDIO__:")) {
                try { parsedStudio = JSON.parse(m.content.slice("__APPLIX_STUDIO__:".length)); } catch (_) {}
              }
              return {
                role: m.role_msg,
                text: parsedStudio ? (parsedStudio.reply || "") : m.content,
                podcast: parsedStudio?.podcast || null,
                quiz: parsedStudio?.quiz || null,
                flashcards: parsedStudio?.flashcards || null,
                sheet: parsedStudio?.sheet || null,
                audioUrl: "",
                audioMime: "",
                ttsProvider: "",
                audioError: null,
                subject: m.subject_name || "عام",
                createdAt: m.created_at,
              };
            });
          }
        } catch (_) {}
      }

      const modeList = isStudent
        ? [
            { id: "explain", label: "شرح مبسّط" },
            { id: "summarize", label: "تلخيص سريع" },
            { id: "interactive_quiz", label: "اختبار تفاعلي", studio: true },
            { id: "flashcards", label: "بطاقات مراجعة", studio: true },
            { id: "cheat_sheet", label: "ورقة ليلة الامتحان", studio: true },
            { id: "podcast", label: "بودكاست مصري", studio: true },
            { id: "solve_hint", label: "توجيه للحل" },
          ]
        : [
            { id: "lesson_plan", label: "خطة درس" },
            { id: "activities", label: "أنشطة عملية" },
            { id: "interactive_quiz", label: "توليد أسئلة", studio: true },
            { id: "flashcards", label: "بطاقات مراجعة", studio: true },
            { id: "cheat_sheet", label: "ورقة مراجعة", studio: true },
            { id: "podcast", label: "بودكاست مصري", studio: true },
            { id: "simplify", label: "تبسيط مفهوم" },
            { id: "announcement", label: "صياغة إعلان" },
          ];

      if (!modeList.some((m) => m.id === STATE.aiMode)) STATE.aiMode = modeList[0].id;
      const getModeLabel = () => modeList.find((m) => m.id === STATE.aiMode)?.label || "";
      const toneLabels = { egyptian: "مصري مبسّط", fusha: "فصحى", exam: "ليلة الامتحان" };

      const quickPrompts = isStudent
        ? [
            { text: "اشرح لي الفرق بين التيار المتردد والمستمر في جدول مقارنة ومثال عملي", mode: "explain" },
            { text: "اعمل لي بطاقات مراجعة لأهم قواعد السلامة المهنية في الورش", mode: "flashcards" },
            { text: "ولّد لي اختبارًا تفاعليًا من 5 أسئلة عن أساسيات البرمجة", mode: "interactive_quiz" },
            { text: "اعمل لي بودكاست مصري ممتع عن الطاقة المتجددة", mode: "podcast" },
          ]
        : [
            { text: "اعدّ خطة درس تفاعلي 45 دقيقة مع جدول زمني وتقييم ختامي", mode: "lesson_plan" },
            { text: "جهّز ورقة ليلة الامتحان لدرس دوائر التحكم المنطقي PLC", mode: "cheat_sheet" },
            { text: "ولّد 5 أسئلة اختيار من متعدد وصح وخطأ عن أساسيات الشبكات", mode: "interactive_quiz" },
            { text: "اعمل لي بودكاست مصري تعريفي للطلاب عن الأمن السيبراني", mode: "podcast" },
          ];

      const renderFeedHtml = () => {
        if (!STATE.aiMessages.length) {
          return `<div class="ai-empty">
            <div class="ai-empty-orb">${ICO.spark}</div>
            <h2>${isStudent ? "المعلم الذكي — APPLIX AI" : "مساعد المدرس والإدارة — APPLIX AI"}</h2>
            <p>${isStudent ? "شرح بالمصري المبسّط، جداول مقارنة، بطاقات مراجعة، ورقة ليلة الامتحان PDF، اختبارات تفاعلية، وبودكاست بصوت مصري واضح." : "حضّر دروسك، أعدّ أوراق المراجعة والبطاقات والأسئلة التفاعلية، وحوّل أي PDF لبودكاست مصري بضغطة زر."}</p>
            <div class="ai-suggest-grid">
              ${quickPrompts.map((p, i) => `<button type="button" class="ai-suggest-card" data-aiquick="${i}">${ICO.spark}<span>${esc(p.text)}</span></button>`).join("")}
            </div>
          </div>`;
        }
        const lastIdx = STATE.aiMessages.length - 1;
        return STATE.aiMessages.map((m, idx) => {
          const isUser = m.role === "user";
          if (!isUser && m.podcast) {
            return `<div class="ai-row assistant">
              <div class="ai-bot-av">${ICO.mic}</div>
              <div class="ai-msg-col" style="max-width:95%;width:100%;">
                ${renderPodcastCardHtml(m, idx)}
                <div class="ai-msg-meta"><span>APPLIX AI Podcast</span>${m.subject ? `<span>· ${esc(m.subject)}</span>` : ""}</div>
              </div>
            </div>`;
          }
          if (!isUser && m.quiz) {
            return `<div class="ai-row assistant">
              <div class="ai-bot-av">${ICO.clipboard}</div>
              <div class="ai-msg-col" style="max-width:95%;width:100%;">
                ${renderInteractiveQuizCardHtml(m, idx)}
                <div class="ai-msg-meta"><span>APPLIX AI Quiz</span>${m.subject ? `<span>· ${esc(m.subject)}</span>` : ""}</div>
              </div>
            </div>`;
          }
          if (!isUser && m.flashcards) {
            return `<div class="ai-row assistant">
              <div class="ai-bot-av">${ICO.layers}</div>
              <div class="ai-msg-col" style="max-width:95%;width:100%;">
                ${renderFlashcardsCardHtml(m, idx)}
                <div class="ai-msg-meta"><span>APPLIX Flashcards</span>${m.subject ? `<span>· ${esc(m.subject)}</span>` : ""}</div>
              </div>
            </div>`;
          }
          if (!isUser && m.sheet) {
            return `<div class="ai-row assistant">
              <div class="ai-bot-av">${ICO.book}</div>
              <div class="ai-msg-col" style="max-width:95%;width:100%;">
                ${renderCheatSheetCardHtml(m, idx)}
                <div class="ai-msg-meta"><span>APPLIX Cheat Sheet</span>${m.subject ? `<span>· ${esc(m.subject)}</span>` : ""}</div>
              </div>
            </div>`;
          }
          const attHtml = m.attPreview
            ? `<img loading="lazy" decoding="async" class="ai-att-thumb" src="${esc(m.attPreview)}" alt="صورة مرفقة" />`
            : m.attName
            ? `<div class="ai-att-badge">${ICO.file} <span>${esc(m.attName)}</span></div>`
            : "";
          const followUpsHtml = (!isUser && idx === lastIdx) ? `<div class="ai-followup-row">
            <button type="button" class="ai-followup-chip" data-aifu="example">ادّيني مثال أبسط</button>
            <button type="button" class="ai-followup-chip" data-aifu="quiz">اختبرني في النقطة دي</button>
            <button type="button" class="ai-followup-chip" data-aifu="short">لخّصها في 5 سطور</button>
            <button type="button" class="ai-followup-chip" data-aifu="regen">إعادة الصياغة</button>
          </div>` : "";
          return `<div class="ai-row ${isUser ? "user" : "assistant"}">
            ${!isUser ? `<div class="ai-bot-av">${ICO.spark}</div>` : ""}
            <div class="ai-msg-col">
              <div class="ai-bubble">${attHtml}${isUser ? `<p>${esc(m.text).replace(/\n/g, "<br/>")}</p>` : formatAiTextHtml(m.text)}</div>
              <div class="ai-msg-meta">
                <span>${isUser ? "أنت" : "APPLIX AI"}</span>
                ${m.subject ? `<span>· ${esc(m.subject)}</span>` : ""}
                ${!isUser ? `<button type="button" class="ai-copy-btn" data-copy-ai="${idx}">${ICO.copy} نسخ</button>` : ""}
              </div>
              ${followUpsHtml}
            </div>
          </div>`;
        }).join("");
      };

      const renderPendingFileHtml = () => {
        const lf = STATE.aiLoadingFile;
        if (lf) {
          return `<div class="ai-pending-file">
            <div class="ai-pending-row">
              <div class="row" style="min-width:0;gap:9px;">
                <div class="ai-bot-av" style="width:36px;height:36px;">${ICO.file}</div>
                <div style="min-width:0;">
                  <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:58vw;">${esc(lf.name)}</div>
                  <div class="text-xs muted">${esc(lf.status || "جارٍ تجهيز الملف...")}</div>
                </div>
              </div>
              <div class="row" style="gap:6px;">
                <span class="chip chip-teal mono" style="padding:2px 7px;font-size:.72rem;">${lf.pct || 0}%</span>
                <button type="button" class="ai-icon-act" id="aiCancelLoadBtn" aria-label="إلغاء">×</button>
              </div>
            </div>
            <div class="progress-track" style="height:6px;"><div class="progress-fill" style="width:${lf.pct || 5}%;"></div></div>
          </div>`;
        }

        const parts = [];
        if (STATE.aiMode === "interactive_quiz") {
          parts.push(`<div class="ai-quiz-opts-bar">
            <span>إعدادات الأسئلة:</span>
            <select id="aiQCountSel">${[3, 5, 8, 10].map((n) => `<option value="${n}" ${STATE.aiQuizCount === n ? "selected" : ""}>${n} أسئلة</option>`).join("")}</select>
            <select id="aiQDiffSel">
              <option value="easy" ${STATE.aiQuizDiff === "easy" ? "selected" : ""}>سهل</option>
              <option value="medium" ${STATE.aiQuizDiff === "medium" ? "selected" : ""}>متوسط</option>
              <option value="hard" ${STATE.aiQuizDiff === "hard" ? "selected" : ""}>متقدم</option>
            </select>
          </div>`);
        }

        const pf = STATE.aiPendingFile;
        const book = STATE.aiLoadedPdf;
        if (book && book.numPages > 1 && !pf) {
          parts.push(`<div class="ai-book-bar">
            <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:45vw;">${ICO.book} ${esc(book.name)} (${book.numPages} ص)</span>
            <div class="row" style="gap:5px;">
              <input type="number" id="aiBookPageNum" min="1" max="${book.numPages}" value="${book.currentPage || 1}" />
              <button type="button" class="btn btn-teal btn-sm" id="aiBookLoadBtn" style="min-height:28px;padding:0 9px;font-size:.73rem;">إرفاق صفحة</button>
              <button type="button" class="ai-icon-act" id="aiBookCloseBtn" style="width:28px;height:28px;" title="إغلاق الكتاب">×</button>
            </div>
          </div>`);
        }

        if (pf) {
          const hasPager = Boolean(book && pf.pdfTotalPages > 1);
          parts.push(`<div class="ai-pending-file">
            <div class="ai-pending-row">
              <div class="row" style="min-width:0;gap:9px;">
                ${pf.previewUrl ? `<img loading="lazy" decoding="async" src="${esc(pf.previewUrl)}" alt="معاينة" />` : `<div class="ai-bot-av" style="width:36px;height:36px;">${ICO.file}</div>`}
                <div style="min-width:0;">
                  <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:58vw;">${esc(pf.name)}</div>
                  <div class="text-xs muted">${esc(formatBytes(pf.size))} · ${pf.kind === "pdf_page" ? "صورة صفحة واضحة بالرؤية الذكية" : "جاهز للسؤال عنه"}</div>
                </div>
              </div>
              <button type="button" class="ai-icon-act" id="aiRemoveFileBtn" aria-label="إزالة الملف">×</button>
            </div>
            ${hasPager ? `<div class="ai-pdf-pager">
              <span>تغيير الصفحة (1 – ${pf.pdfTotalPages}):</span>
              <button type="button" class="btn btn-outline btn-sm" id="aiPdfPrevBtn" style="min-height:28px;padding:0 8px;">السابق</button>
              <input type="number" id="aiPdfPageNum" min="1" max="${pf.pdfTotalPages}" value="${pf.pdfPage || 1}" />
              <button type="button" class="btn btn-outline btn-sm" id="aiPdfNextBtn" style="min-height:28px;padding:0 8px;">التالي</button>
              <button type="button" class="btn btn-teal btn-sm" id="aiLoadPdfPageBtn" style="min-height:28px;padding:0 10px;font-size:.74rem;">قراءة</button>
            </div>` : ""}
          </div>`);
        }
        return parts.join("");
      };

      const quotaText = STATE.aiQuota.remaining !== null
        ? `${STATE.aiQuota.remaining}/${STATE.aiQuota.limit}`
        : (isStudent ? "30/يوم" : "AI");

      const getPlaceholder = () =>
        STATE.aiMode === "podcast" ? "اكتب اسم الدرس لعمل بودكاست بصوت مصري واضح..."
        : STATE.aiMode === "interactive_quiz" ? "اكتب اسم الدرس (أو أرفق PDF) لتوليد أسئلة تفاعلية..."
        : STATE.aiMode === "flashcards" ? "اكتب اسم الدرس لعمل بطاقات مراجعة سريعة..."
        : STATE.aiMode === "cheat_sheet" ? "اكتب اسم الدرس لتجهيز ورقة ليلة الامتحان PDF..."
        : "اسأل في الدرس أو أرفق ملفًا...";

      const modeIco = (id) =>
        id === "podcast" ? ICO.mic + " "
        : id === "interactive_quiz" ? ICO.clipboard + " "
        : id === "flashcards" ? ICO.layers + " "
        : id === "cheat_sheet" ? ICO.book + " " : "";

      $("mainView").innerHTML = `
        <div class="ai-app">
          <div class="ai-topbar">
            <div class="ai-title-wrap">
              <button type="button" class="ai-icon-act" id="aiBackBtn" title="العودة للمنصة">${ICO.back}</button>
              <div class="ai-logo-badge">${ICO.spark}</div>
              <div class="ai-title-meta">
                <strong>APPLIX AI</strong>
                <button type="button" class="ai-ctx-pill" id="aiCtxToggle">
                  <span id="aiCtxLabel">${esc(STATE.aiSubject)} · ${esc(getModeLabel())} ▾</span>
                </button>
              </div>
            </div>
            <div class="ai-top-actions">
              <button type="button" class="ai-icon-act ${STATE.aiSettingsOpen ? "active" : ""}" id="aiSettingsBtn" title="إعدادات المادة والأسلوب">${ICO.sliders}</button>
              <button type="button" class="ai-icon-act" id="aiClearBtn" title="محادثة جديدة">${ICO.trash}</button>
              <button type="button" class="ai-icon-act" id="aiMenuBtn" title="القائمة">${ICO.menu}</button>
            </div>
          </div>

          <div class="ai-settings-drawer" id="aiSettingsDrawer" ${STATE.aiSettingsOpen ? "" : "hidden"}>
            <div class="row-between" style="gap:8px;flex-wrap:wrap;">
              <span class="text-xs muted">الرصيد اليومي المتبقي: <strong class="mono" id="aiQuotaChip" style="color:var(--accent-teal);">${esc(quotaText)}</strong></span>
              ${!isStudent ? `<button type="button" class="btn btn-gold btn-sm" id="aiGoExamsBtn" style="min-height:32px;padding:0 10px;font-size:.76rem;">إدارة الاختبارات</button>` : ""}
            </div>
            <div class="grid-3" style="gap:10px;">
              <div class="field" style="margin:0;">
                <label class="field-label text-xs" for="aiSubSel">المادة الدراسية</label>
                <select class="input" id="aiSubSel" style="min-height:38px;">
                  <option value="عام" ${STATE.aiSubject === "عام" ? "selected" : ""}>عام / مهارات تقنية</option>
                  ${subjects.map((s) => `<option value="${esc(s.name_ar)}" ${STATE.aiSubject === s.name_ar ? "selected" : ""}>${esc(s.name_ar)}</option>`).join("")}
                </select>
              </div>
              <div class="field" style="margin:0;">
                <label class="field-label text-xs">أسلوب الشرح واللهجة</label>
                <div class="ai-tone-row">
                  ${Object.entries(toneLabels).map(([tk, tl]) => `<button type="button" class="btn btn-sm ${STATE.aiTone === tk ? "btn-teal" : "btn-outline"}" data-aitone="${tk}" style="flex:1;min-height:36px;padding:0 8px;font-size:.76rem;">${tl}</button>`).join("")}
                </div>
              </div>
              <div class="field" style="margin:0;">
                <label class="field-label text-xs">جودة وعمق الإجابة</label>
                <div class="ai-tone-row">
                  ${Object.entries({ quick: "مختصر", balanced: "متوازن", deep: "معمّق " }).map(([dk, dl]) => `<button type="button" class="btn btn-sm ${STATE.aiDepth === dk ? "btn-teal" : "btn-outline"}" data-aidepth="${dk}" style="flex:1;min-height:36px;padding:0 8px;font-size:.76rem;">${dl}</button>`).join("")}
                </div>
              </div>
            </div>
          </div>

          <div class="ai-feed" id="aiChatBox">${renderFeedHtml()}</div>

          <div class="ai-composer-wrap">
            <div class="ai-composer-inner">
              <div class="ai-quick-modes">
                ${modeList.map((m) => `<button type="button" class="ai-mode-pill ${m.studio ? "studio" : ""} ${STATE.aiMode === m.id ? "active" : ""}" data-aimode="${m.id}">${modeIco(m.id)}${esc(m.label)}</button>`).join("")}
              </div>
              <div id="aiPendingWrap">${renderPendingFileHtml()}</div>
              <form id="aiForm" class="ai-pill-bar">
                <input type="file" id="aiFileInput" accept="image/*,.pdf,.docx,.txt,.csv,.md,.json,.py,.js,.html,.css" hidden />
                <button type="button" class="ai-attach-btn" id="aiAttachBtn" title="إرفاق صورة أو PDF أو Word">${ICO.paperclip}</button>
                <textarea id="aiInput" class="ai-pill-input" rows="1" placeholder="${esc(getPlaceholder())}"></textarea>
                <button type="button" class="ai-mic-btn" id="aiMicBtn" title="تحدث بصوتك (الميكروفون)">${ICO.mic}</button>
                <button type="submit" class="ai-send-circle" id="aiSendBtn" aria-label="إرسال">${ICO.send}</button>
              </form>
            </div>
          </div>
        </div>`;

      const chatBox = $("aiChatBox");
      const inp = $("aiInput");
      chatBox.scrollTop = chatBox.scrollHeight;
      if (STATE.aiDraftPrompt) {
        inp.value = STATE.aiDraftPrompt;
        STATE.aiDraftPrompt = "";
        inp.style.height = "auto";
        inp.style.height = Math.min(128, inp.scrollHeight) + "px";
        setTimeout(() => inp.focus(), 120);
      } else if (STATE.aiPendingFile) {
        setTimeout(() => inp.focus(), 120);
      }

      const updateCtxLabel = () => {
        if ($("aiCtxLabel")) $("aiCtxLabel").textContent = `${STATE.aiSubject} · ${getModeLabel()} ▾`;
        if (inp) inp.placeholder = getPlaceholder();
      };

      const triggerQuickSend = (promptTxt, forceMode = null) => {
        if (forceMode) {
          STATE.aiMode = forceMode;
          document.querySelectorAll("[data-aimode]").forEach((x) => x.classList.toggle("active", x.getAttribute("data-aimode") === STATE.aiMode));
          updateCtxLabel();
          syncPendingWrap();
        }
        inp.value = promptTxt;
        $("aiForm").requestSubmit();
      };

      const refreshFeed = () => {
        const prevScroll = chatBox.scrollTop;
        chatBox.innerHTML = renderFeedHtml();
        bindFeedEvents();
        chatBox.scrollTop = prevScroll;
      };

      const bindFeedEvents = () => {
        document.querySelectorAll("[data-copy-ai]").forEach((b) => b.addEventListener("click", async () => {
          const msg = STATE.aiMessages[Number(b.getAttribute("data-copy-ai"))];
          if (!msg) return;
          try { await navigator.clipboard.writeText(msg.text); showToast("تم نسخ الإجابة بنجاح."); }
          catch { showToast("تعذر النسخ التلقائي.", true); }
        }));
        document.querySelectorAll("[data-aiquick]").forEach((b) => b.addEventListener("click", () => {
          const qp = quickPrompts[Number(b.getAttribute("data-aiquick"))];
          if (!qp) return;
          STATE.aiMode = qp.mode;
          document.querySelectorAll("[data-aimode]").forEach((x) => x.classList.toggle("active", x.getAttribute("data-aimode") === STATE.aiMode));
          updateCtxLabel();
          syncPendingWrap();
          inp.value = qp.text;
          inp.style.height = "auto";
          inp.style.height = Math.min(128, inp.scrollHeight) + "px";
          inp.focus();
        }));
        document.querySelectorAll("[data-aifu]").forEach((b) => b.addEventListener("click", () => {
          const act = b.getAttribute("data-aifu");
          if (act === "example") triggerQuickSend("ادّيني مثال عملي أبسط وأوضح على النقطة اللي فاتت", "explain");
          else if (act === "quiz") triggerQuickSend("اختبرني في النقطة اللي شرحتها دلوقتي", "interactive_quiz");
          else if (act === "short") triggerQuickSend("لخّص الشرح اللي فات في 5 سطور مركزة جدًا للامتحان", "summarize");
          else if (act === "regen") {
            const lastUser = [...STATE.aiMessages].reverse().find((x) => x.role === "user");
            if (lastUser?.text) triggerQuickSend(lastUser.text, STATE.aiMode);
          }
        }));
        bindAiStudioWidgets(refreshFeed, triggerQuickSend);
      };
      bindFeedEvents();

      const loadBookPage = async (pNum) => {
        const pdfMeta = STATE.aiLoadedPdf;
        if (!pdfMeta) return;
        const safeP = Math.max(1, Math.min(pdfMeta.numPages, Number(pNum) || 1));
        pdfMeta.currentPage = safeP;
        try {
          STATE.aiPendingFile = await renderPdfPageAsAttachment(pdfMeta.doc, safeP, pdfMeta.name, pdfMeta.size);
          syncPendingWrap();
          showToast(`تم تجهيز صفحة ${safeP} من الكتاب بالرؤية الذكية.`);
        } catch (err) {
          showToast(err.message || "تعذر قراءة الصفحة.", true);
        }
      };

      const syncPendingWrap = () => {
        const wrap = $("aiPendingWrap");
        if (!wrap) return;
        wrap.innerHTML = renderPendingFileHtml();
        if ($("aiQCountSel")) $("aiQCountSel").addEventListener("change", (e) => { STATE.aiQuizCount = Number(e.target.value) || 5; });
        if ($("aiQDiffSel")) $("aiQDiffSel").addEventListener("change", (e) => { STATE.aiQuizDiff = e.target.value || "medium"; });
        if ($("aiCancelLoadBtn")) $("aiCancelLoadBtn").addEventListener("click", () => {
          if (_aiFileAbortCtrl) { try { _aiFileAbortCtrl.abort(); } catch (_) {} _aiFileAbortCtrl = null; }
          STATE.aiLoadingFile = null;
          syncPendingWrap();
          showToast("تم إلغاء تحميل الملف.");
        });
        if ($("aiRemoveFileBtn")) $("aiRemoveFileBtn").addEventListener("click", () => {
          STATE.aiPendingFile = null;
          syncPendingWrap();
        });
        if ($("aiBookCloseBtn")) $("aiBookCloseBtn").addEventListener("click", () => {
          STATE.aiLoadedPdf = null;
          syncPendingWrap();
        });
        if ($("aiBookLoadBtn")) $("aiBookLoadBtn").addEventListener("click", () => loadBookPage($("aiBookPageNum")?.value));
        if ($("aiLoadPdfPageBtn")) $("aiLoadPdfPageBtn").addEventListener("click", () => loadBookPage($("aiPdfPageNum")?.value));
        if ($("aiPdfPrevBtn")) $("aiPdfPrevBtn").addEventListener("click", () => loadBookPage((STATE.aiPendingFile?.pdfPage || 1) - 1));
        if ($("aiPdfNextBtn")) $("aiPdfNextBtn").addEventListener("click", () => loadBookPage((STATE.aiPendingFile?.pdfPage || 1) + 1));
      };
      _aiPendingRefreshHook = syncPendingWrap;
      syncPendingWrap();

      const toggleSettings = () => {
        STATE.aiSettingsOpen = !STATE.aiSettingsOpen;
        $("aiSettingsDrawer").hidden = !STATE.aiSettingsOpen;
        $("aiSettingsBtn").classList.toggle("active", STATE.aiSettingsOpen);
      };
      $("aiSettingsBtn").addEventListener("click", toggleSettings);
      $("aiCtxToggle").addEventListener("click", toggleSettings);
      $("aiMenuBtn").addEventListener("click", openDrawer);

      $("aiBackBtn").addEventListener("click", () => { stopAllStudioMedia(); stopAiVoiceRecognition(); _aiPendingRefreshHook = null; STATE.route = routeByRole(); render(); });
      if ($("aiGoExamsBtn")) $("aiGoExamsBtn").addEventListener("click", () => {
        stopAllStudioMedia();
        if (STATE.userRecord.is_super_admin) { STATE.route = "super_admin"; STATE.section = "schools"; showToast("اختر المدرسة ← إدارة المدرسة ← الاختبارات."); }
        else if (STATE.memberships.some((m) => m.role === "school_admin")) { STATE.route = "school_admin"; STATE.schoolTab = "exams"; }
        else if (STATE.memberships.some((m) => m.role === "teacher")) { STATE.route = "teacher_portal"; STATE.teacherTab = "exams"; }
        render();
      });

      $("aiSubSel").addEventListener("change", (e) => { STATE.aiSubject = e.target.value; updateCtxLabel(); });
      document.querySelectorAll("[data-aitone]").forEach((b) => b.addEventListener("click", () => {
        STATE.aiTone = b.getAttribute("data-aitone");
        document.querySelectorAll("[data-aitone]").forEach((x) => {
          const on = x.getAttribute("data-aitone") === STATE.aiTone;
          x.classList.toggle("btn-teal", on);
          x.classList.toggle("btn-outline", !on);
        });
        updateCtxLabel();
      }));
      document.querySelectorAll("[data-aidepth]").forEach((b) => b.addEventListener("click", () => {
        STATE.aiDepth = b.getAttribute("data-aidepth");
        document.querySelectorAll("[data-aidepth]").forEach((x) => {
          const on = x.getAttribute("data-aidepth") === STATE.aiDepth;
          x.classList.toggle("btn-teal", on);
          x.classList.toggle("btn-outline", !on);
        });
        updateCtxLabel();
      }));
      document.querySelectorAll("[data-aimode]").forEach((b) => b.addEventListener("click", () => {
        STATE.aiMode = b.getAttribute("data-aimode");
        document.querySelectorAll("[data-aimode]").forEach((x) => x.classList.toggle("active", x.getAttribute("data-aimode") === STATE.aiMode));
        updateCtxLabel();
        syncPendingWrap();
      }));

      inp.addEventListener("input", () => {
        inp.style.height = "auto";
        inp.style.height = Math.min(128, inp.scrollHeight) + "px";
      });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey && window.innerWidth >= 720) {
          e.preventDefault();
          $("aiForm").requestSubmit();
        }
      });

      $("aiAttachBtn").addEventListener("click", () => $("aiFileInput").click());

      // Voice Input (Speech-to-Text) Microphone in APPLIX AI
      if ($("aiMicBtn")) {
        const micBtn = $("aiMicBtn");
        micBtn.addEventListener("click", () => {
          if (ACTIVE_AI_SPEECH) {
            stopAiVoiceRecognition();
            showToast("تم إيقاف التسجيل الصوتي.");
            return;
          }
          const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SpeechRec) {
            showToast("المتصفح الحالي لا يدعم الإملاء الصوتي — جرّب فتح المنصة من Google Chrome أو Safari.", true);
            return;
          }
          try {
            const rec = new SpeechRec();
            rec.lang = STATE.aiVoiceLang || "ar-EG";
            rec.continuous = false;
            rec.interimResults = true;
            const baseText = inp.value.trim();
            let finalText = "";
            ACTIVE_AI_SPEECH = rec;
            micBtn.classList.add("recording");
            showToast("تحدث الآن... جارٍ تحويل صوتك إلى نص.");

            rec.onresult = (ev) => {
              let interim = "";
              finalText = "";
              for (let i = 0; i < ev.results.length; i++) {
                const tr = ev.results[i][0]?.transcript || "";
                if (ev.results[i].isFinal) finalText += tr + " ";
                else interim += tr;
              }
              const combined = [baseText, (finalText + interim).trim()].filter(Boolean).join(" ");
              inp.value = combined;
              inp.style.height = "auto";
              inp.style.height = Math.min(128, inp.scrollHeight) + "px";
            };
            rec.onerror = (ev) => {
              stopAiVoiceRecognition();
              if (ev.error === "not-allowed") showToast("يرجى السماح بصلاحية الميكروفون من إعدادات المتصفح.", true);
              else if (ev.error !== "no-speech" && ev.error !== "aborted") showToast("تعذر التعرف على الصوت، حاول مرة أخرى.", true);
            };
            rec.onend = () => {
              ACTIVE_AI_SPEECH = null;
              micBtn.classList.remove("recording");
              inp.focus();
            };
            rec.start();
          } catch (err) {
            stopAiVoiceRecognition();
            showToast("تعذر تشغيل الميكروفون: " + (err.message || err), true);
          }
        });
      }
      $("aiFileInput").addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        const attBtn = $("aiAttachBtn");
        attBtn.disabled = true;
        try {
          STATE.aiLoadingFile = { name: file.name, pct: 20, status: "جارٍ قراءة وتجهيز الملف..." };
          syncPendingWrap();
          STATE.aiPendingFile = await prepareAiAttachment(file, (pct, status) => {
            if (STATE.aiLoadingFile) { STATE.aiLoadingFile.pct = pct; STATE.aiLoadingFile.status = status; syncPendingWrap(); }
          });
          STATE.aiLoadingFile = null;
          syncPendingWrap();
          showToast(`تم إرفاق: ${file.name}`);
          inp.focus();
        } catch (err) {
          STATE.aiLoadingFile = null;
          syncPendingWrap();
          showToast(err.message || "تعذر قراءة الملف المرفق.", true);
        } finally {
          attBtn.disabled = false;
        }
      });

      $("aiClearBtn").addEventListener("click", async () => {
        if (!STATE.aiMessages.length && !STATE.aiPendingFile && !STATE.aiLoadedPdf) return;
        if (!confirm("بدء محادثة جديدة ومسح السجل الحالي؟")) return;
        stopAllStudioMedia();
        revokeTrackedBlobUrls();
        STATE.aiMessages = [];
        STATE.aiPendingFile = null;
        STATE.aiLoadedPdf = null;
        try { await sb.from("ai_chat_history").delete().eq("user_id", uid); } catch (_) {}
        syncPendingWrap();
        chatBox.innerHTML = renderFeedHtml();
        bindFeedEvents();
        showToast("تم بدء محادثة جديدة.");
      });

      $("aiForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        stopAiVoiceRecognition();
        if (STATE.aiLoadingFile) {
          showToast("انتظر ثوانٍ حتى يكتمل تجهيز الملف المرفق أولًا...");
          return;
        }
        const text = inp.value.trim();
        const att = STATE.aiPendingFile;
        if (!text && !att) return;

        const btn = $("aiSendBtn");
        btn.disabled = true;
        inp.value = "";
        inp.style.height = "42px";
        STATE.aiPendingFile = null;
        syncPendingWrap();

        const m = STATE.aiMode;
        const modeMap = {
          podcast: "generate_podcast",
          interactive_quiz: "generate_interactive_quiz",
          flashcards: "generate_flashcards",
          cheat_sheet: "generate_cheat_sheet",
        };
        const apiMode = modeMap[m] || (isStudent ? "student_tutor" : "teacher_assistant");

        const displayText = text || (
          m === "podcast" ? "حوّل هذا الملف إلى بودكاست بصوت مصري واضح."
          : m === "interactive_quiz" ? "ولّد لي اختبارًا تفاعليًا من هذا الملف."
          : m === "flashcards" ? "حوّل هذا الملف لبطاقات مراجعة سريعة."
          : m === "cheat_sheet" ? "جهّز ورقة ليلة الامتحان من هذا الملف."
          : "اشرح لي هذا الملف المرفق."
        );
        const userMsg = {
          role: "user",
          text: displayText,
          subject: STATE.aiSubject,
          attName: att?.name || "",
          attPreview: att?.previewUrl || "",
          createdAt: new Date().toISOString(),
        };
        STATE.aiMessages.push(userMsg);
        const loadingHint =
          m === "podcast" ? "جارٍ كتابة الحوار المصري وتسجيل الصوت الطبيعي..."
          : m === "interactive_quiz" ? "جارٍ توليد الأسئلة التفاعلية والتفسيرات..."
          : m === "flashcards" ? "جارٍ إعداد بطاقات المراجعة الذكية..."
          : m === "cheat_sheet" ? "جارٍ تجهيز ورقة ليلة الامتحان..."
          : "";
        chatBox.innerHTML = renderFeedHtml() + `<div class="ai-row assistant"><div class="ai-bot-av">${ICO.spark}</div><div class="ai-msg-col"><div class="ai-bubble">${loadingHint ? `<div class="text-xs muted" style="margin-bottom:6px;">${loadingHint}</div>` : ""}<div class="ai-typing"><span></span><span></span><span></span></div></div></div></div>`;
        chatBox.scrollTop = chatBox.scrollHeight;

        try {
          const histPayload = STATE.aiMessages.slice(-11, -1).map((x) => ({ role: x.role, text: x.text }));
          const reqPayload = {
            mode: apiMode,
            sub_mode: m,
            tone: STATE.aiTone,
            depth: STATE.aiDepth,
            count: STATE.aiQuizCount,
            difficulty: STATE.aiQuizDiff,
            subject_name: STATE.aiSubject,
            school_name: school?.name_ar || "منصة APPLIX",
            message: text,
            history: histPayload,
            ...(m === "podcast" ? { skip_audio: true } : {}),
          };
          if (att) {
            reqPayload.attachment = {
              name: att.name,
              mime_type: att.mime_type,
              base64: att.base64,
              extracted_text: att.extracted_text,
            };
          }

          const data = await callApplixAI(reqPayload);
          const audioUrl = data.audio_base64 ? pcmBase64ToWavBlobUrl(data.audio_base64, data.audio_mime) : "";
          const needsAudioStep = Boolean(data.podcast && !audioUrl && !data.audio_error);
          const aiMsg = {
            role: "assistant",
            text: data.reply || "",
            podcast: data.podcast || null,
            quiz: data.quiz || null,
            flashcards: data.flashcards || null,
            sheet: data.sheet || null,
            quizAnswers: {},
            audioUrl,
            audioMime: data.audio_mime || "",
            ttsProvider: data.tts_provider || "",
            audioError: data.audio_error || null,
            audioLoading: needsAudioStep,
            subject: STATE.aiSubject,
            createdAt: new Date().toISOString(),
          };
          STATE.aiMessages.push(aiMsg);
          chatBox.innerHTML = renderFeedHtml();
          bindFeedEvents();
          chatBox.scrollTop = chatBox.scrollHeight;

          // Step 2 for Podcast: synthesize Egyptian audio in a separate fast request so it never times out
          if (needsAudioStep && aiMsg.podcast?.turns?.length) {
            callApplixAI({
              mode: "synthesize_podcast_audio",
              subject_name: STATE.aiSubject,
              turns: aiMsg.podcast.turns,
            }).then((aRes) => {
              aiMsg.audioLoading = false;
              if (aRes.audio_base64) {
                aiMsg.audioUrl = pcmBase64ToWavBlobUrl(aRes.audio_base64, aRes.audio_mime);
                aiMsg.audioMime = aRes.audio_mime || "";
                aiMsg.ttsProvider = aRes.tts_provider || "";
                aiMsg.fallbackReason = aRes.fallback_reason || "";
                aiMsg.audioError = null;
                showToast(aRes.fallback_reason ? "تم التحوّل تلقائيًا لصوت Gemini — الحلقة جاهزة!" : "تم تسجيل حلقة البودكاست بالصوت المصري ✓");
              } else {
                aiMsg.audioError = aRes.audio_error || "تعذر استلام الصوت.";
              }
              if (STATE.aiQuota.remaining !== null && $("aiQuotaChip")) {
                $("aiQuotaChip").textContent = `${STATE.aiQuota.remaining}/${STATE.aiQuota.limit}`;
              }
              if ($("aiChatBox")) refreshFeed();
            }).catch((aErr) => {
              aiMsg.audioLoading = false;
              aiMsg.audioError = aErr.message || "تعذر توليد الصوت المصري.";
              if ($("aiChatBox")) refreshFeed();
            });
          }

          if (STATE.aiQuota.remaining !== null && $("aiQuotaChip")) {
            $("aiQuotaChip").textContent = `${STATE.aiQuota.remaining}/${STATE.aiQuota.limit}`;
          }

          const storedUserText = att ? `[مرفق: ${att.name}]\n${displayText}` : displayText;
          const storedAiText = (aiMsg.podcast || aiMsg.quiz || aiMsg.flashcards || aiMsg.sheet)
            ? `__APPLIX_STUDIO__:${JSON.stringify({ reply: aiMsg.text, podcast: aiMsg.podcast, quiz: aiMsg.quiz, flashcards: aiMsg.flashcards, sheet: aiMsg.sheet })}`
            : aiMsg.text;
          try {
            await sb.from("ai_chat_history").insert([
              { user_id: uid, school_id: sid, role_msg: "user", mode: m, subject_name: STATE.aiSubject, content: storedUserText },
              { user_id: uid, school_id: sid, role_msg: "assistant", mode: m, subject_name: STATE.aiSubject, content: storedAiText },
            ]);
          } catch (_) {}
        } catch (err) {
          STATE.aiMessages.pop();
          STATE.aiPendingFile = att;
          syncPendingWrap();
          inp.value = text;
          chatBox.innerHTML = renderFeedHtml();
          bindFeedEvents();
          showToast(err.message || "تعذر الاتصال بالمساعد الذكي.", true);
        } finally {
          btn.disabled = false;
        }
      });
    }

    // =========================================================================
    // 2. دوال الكاش المشترك
    // =========================================================================
    async function loadCurriculum(schoolId) {
      const c = CACHE.curriculum;
      if (c.schoolId === schoolId && Date.now() - c.loadedAt <= CACHE_TTL_MS) return c;
      return dedup(`cur:${schoolId}`, async () => {
        const [gR, spR, suR, uR, lR] = await Promise.all([
          sb.from("grades").select("id, name_ar, sort_order").eq("school_id", schoolId).order("sort_order").order("created_at").limit(60),
          sb.from("specializations").select("id, grade_id, name_ar").eq("school_id", schoolId).order("created_at").limit(120),
          sb.from("subjects").select("id, grade_id, specialization_id, name_ar, sort_order").eq("school_id", schoolId).order("sort_order").order("created_at").limit(300),
          sb.from("units").select("id, subject_id, title, sort_order").eq("school_id", schoolId).order("sort_order").order("created_at").limit(500),
          sb.from("lessons").select("id, grade_id, subject_id, unit_id, title, category, description, file_path, file_name, file_type, cover_path, is_featured, downloads_count, created_by").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(400),
        ]);
        return Object.assign(c, { schoolId, grades: gR.data || [], specs: spR.data || [], subjects: suR.data || [], units: uR.data || [], lessons: lR.data || [], loadedAt: Date.now() });
      });
    }
    async function loadLibrary(schoolId) {
      const c = CACHE.library;
      if (c.schoolId === schoolId && Date.now() - c.loadedAt <= CACHE_TTL_MS) return c;
      return dedup(`lib:${schoolId}`, async () => {
        const { data } = await sb.from("digital_library").select("id, title, description, grade_id, specialization_id, subject_id, tags, is_visible, downloads_count, created_at, file_id, file_metadata(id, object_key, original_filename, mime_type, size_bytes)").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(300);
        return Object.assign(c, { schoolId, items: data || [], loadedAt: Date.now() });
      });
    }
    async function loadTimetables(schoolId) {
      const c = CACHE.timetables;
      if (c.schoolId === schoolId && Date.now() - c.loadedAt <= CACHE_TTL_MS) return c;
      return dedup(`tt:${schoolId}`, async () => {
        const { data } = await sb.from("timetables").select("id, grade_id, specialization_id, subject_id, teacher_membership_id, day_of_week, start_time, end_time, room_label").eq("school_id", schoolId).order("start_time").limit(350);
        return Object.assign(c, { schoolId, list: data || [], loadedAt: Date.now() });
      });
    }


    // =========================================================================
    // 2B. محرك الاحتفالية (Confetti + نجوم متطايرة) ومولّد شهادات التقدير التلقائي
    // =========================================================================
    const CERT_TEMPLATE_SRC = "./certificate-template.png";
    const CERT_TEMPLATE_FALLBACK_SRC = "./certificate-template.jpg";

    function resolveCertPhotoUrl(userId, cacheBust = 0) {
      if (!userId) return "";
      const { data: pub } = sb.storage.from(AVATAR_BUCKET).getPublicUrl(`${userId}/cert-photo.jpg`);
      const base = pub?.publicUrl || "";
      if (!base) return "";
      return cacheBust ? `${base}${base.includes("?") ? "&" : "?"}v=${cacheBust}` : base;
    }

    function getLocalCertPhoto(userId) {
      if (!userId) return "";
      try { return localStorage.getItem(`applix_cert_photo_${userId}`) || ""; } catch (_) { return ""; }
    }

    function setLocalCertPhoto(userId, dataUrl) {
      if (!userId) return;
      try {
        if (dataUrl) localStorage.setItem(`applix_cert_photo_${userId}`, dataUrl);
        else localStorage.removeItem(`applix_cert_photo_${userId}`);
      } catch (_) {}
    }

    async function loadBestCertPhoto({ preferredUrl = "", photoPath = "", studentUserId = "", avatarPath = "", cacheBust = 0 } = {}) {
      const candidates = [];
      if (preferredUrl) candidates.push(preferredUrl);
      if (photoPath) {
        const pUrl = resolveAvatarUrl(photoPath);
        if (pUrl) candidates.push(pUrl);
      }
      if (studentUserId) {
        const storageUrl = resolveCertPhotoUrl(studentUserId, cacheBust || STATE.certPhotoCacheBust || 0);
        if (storageUrl) candidates.push(storageUrl);
        const localUrl = getLocalCertPhoto(studentUserId);
        if (localUrl) candidates.push(localUrl);
      }
      if (avatarPath) {
        const avUrl = resolveAvatarUrl(avatarPath);
        if (avUrl) candidates.push(avUrl);
      }
      for (const src of candidates) {
        const img = await loadCertImageSafe(src);
        if (img && img.naturalWidth > 0) return img;
      }
      return null;
    }

    function fireExamCelebration(power = 110) {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      try {
        const cv = document.createElement("canvas");
        cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:220;";
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = Math.round(window.innerWidth * dpr);
        cv.height = Math.round(window.innerHeight * dpr);
        document.body.appendChild(cv);
        const ctx = cv.getContext("2d");
        ctx.scale(dpr, dpr);
        const W = window.innerWidth, H = window.innerHeight;
        const colors = ["#fbbf24", "#18d2bd", "#1a8cff", "#10b981", "#f472b6", "#a78bfa", "#fde68a", "#ffffff"];
        const pieces = [];
        const spawnBurst = (ox, oy, count, spreadX, upMin, upMax) => {
          for (let i = 0; i < count; i++) {
            const shapePick = Math.random();
            pieces.push({
              x: ox + (Math.random() - 0.5) * 30,
              y: oy + (Math.random() - 0.5) * 20,
              vx: (Math.random() - 0.5) * spreadX,
              vy: -(upMin + Math.random() * (upMax - upMin)),
              g: 0.19 + Math.random() * 0.12,
              drag: 0.992,
              s: 6 + Math.random() * 7,
              r: Math.random() * Math.PI * 2,
              vr: (Math.random() - 0.5) * 0.24,
              wobble: Math.random() * Math.PI * 2,
              vw: 0.08 + Math.random() * 0.08,
              c: colors[Math.floor(Math.random() * colors.length)],
              shape: shapePick < 0.28 ? "star" : shapePick < 0.55 ? "circle" : "ribbon",
              a: 1,
            });
          }
        };
        const half = Math.max(30, Math.round(power * 0.45));
        spawnBurst(W * 0.5, H * 0.34, Math.round(power * 0.55), 14, 7, 14);
        spawnBurst(W * 0.08, H * 0.62, half, 12, 10, 17);
        spawnBurst(W * 0.92, H * 0.62, half, 12, 10, 17);
        pieces.slice(Math.round(power * 0.55), Math.round(power * 0.55) + half).forEach((p) => { p.vx = Math.abs(p.vx) + 2.5; });
        pieces.slice(Math.round(power * 0.55) + half).forEach((p) => { p.vx = -Math.abs(p.vx) - 2.5; });

        const drawStar = (x, y, rad, rot, fill) => {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.fillStyle = fill;
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const a1 = (k * 2 * Math.PI) / 5 - Math.PI / 2;
            const a2 = a1 + Math.PI / 5;
            ctx.lineTo(Math.cos(a1) * rad, Math.sin(a1) * rad);
            ctx.lineTo(Math.cos(a2) * rad * 0.46, Math.sin(a2) * rad * 0.46);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };

        let frame = 0;
        const tick = () => {
          frame++;
          ctx.clearRect(0, 0, W, H);
          let alive = 0;
          for (const p of pieces) {
            p.vx *= p.drag;
            p.vy += p.g;
            p.wobble += p.vw;
            p.x += p.vx + Math.sin(p.wobble) * 0.7;
            p.y += p.vy;
            p.r += p.vr;
            if (frame > 105) p.a = Math.max(0, p.a - 0.018);
            if (p.a > 0 && p.y < H + 40) {
              alive++;
              ctx.save();
              ctx.globalAlpha = p.a;
              if (p.shape === "star") {
                drawStar(p.x, p.y, p.s * 0.85, p.r, p.c);
              } else if (p.shape === "circle") {
                ctx.fillStyle = p.c;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.s * 0.42, 0, Math.PI * 2);
                ctx.fill();
              } else {
                ctx.translate(p.x, p.y);
                ctx.rotate(p.r);
                ctx.fillStyle = p.c;
                ctx.fillRect(-p.s * 0.55, -p.s * 0.28, p.s * 1.1, p.s * 0.56);
              }
              ctx.restore();
            }
          }
          if (alive > 0 && frame < 210) requestAnimationFrame(tick);
          else cv.remove();
        };
        requestAnimationFrame(tick);
      } catch (_) {}
    }

    async function loadCertImageSafe(src) {
      if (!src) return null;
      const loadUrl = (url, useCors) => new Promise((resolve, reject) => {
        const im = new Image();
        if (useCors) im.crossOrigin = "anonymous";
        im.onload = () => resolve(im);
        im.onerror = reject;
        im.src = url;
      });
      if (src.startsWith("data:") || src.startsWith("blob:")) {
        return loadUrl(src, false).catch(() => null);
      }
      try {
        const res = await fetch(src, { mode: "cors" });
        if (res.ok) {
          const blob = await res.blob();
          const objUrl = URL.createObjectURL(blob);
          try {
            const im = await loadUrl(objUrl, false);
            URL.revokeObjectURL(objUrl);
            return im;
          } catch (_) {
            URL.revokeObjectURL(objUrl);
          }
        }
      } catch (_) {}
      return loadUrl(src, true).catch(() => null);
    }

    function formatCertDateEn(dateVal) {
      try {
        const d = dateVal ? new Date(dateVal) : new Date();
        if (Number.isNaN(d.getTime())) return new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
        return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
      } catch (_) {
        return "";
      }
    }

    async function renderCertificateToCanvas(canvas, { studentNameEn, school, issuedAt, studentUserId = "", studentAvatarPath = "", studentPhotoUrl = "", studentPhotoPath = "", serialCode = "", cacheBust = 0 }) {
      if (!canvas) return;
      const W = 1536, H = 1024;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");

      if (document.fonts && document.fonts.ready) {
        try {
          await Promise.race([
            Promise.all([
              document.fonts.ready,
              document.fonts.load('700 60px "Playfair Display"').catch(() => {}),
              document.fonts.load('700 22px "Cinzel"').catch(() => {}),
              document.fonts.load('700 20px "Plus Jakarta Sans"').catch(() => {}),
            ]),
            new Promise((r) => setTimeout(r, 1400)),
          ]);
        } catch (_) {}
      }

      const schoolNameEn = String(school?.name_en || school?.name_ar || "Applied Technology School").trim();
      const logoShape = (school?.logo_shape || "circle") === "square" ? "square" : "circle";
      const stuName = String(studentNameEn || "Student Name").trim();

      // Load template, student photo, and school logo concurrently
      const [tplImgPrimary, photoImg, logoImg] = await Promise.all([
        loadCertImageSafe(CERT_TEMPLATE_SRC),
        loadBestCertPhoto({ preferredUrl: studentPhotoUrl, photoPath: studentPhotoPath, studentUserId, avatarPath: studentAvatarPath, cacheBust }),
        (async () => {
          if (!school?.logo_path) return null;
          const logoUrl = await resolveSchoolLogoUrl(school.logo_path);
          return logoUrl ? loadCertImageSafe(logoUrl) : null;
        })(),
      ]);
      const tplImg = tplImgPrimary || (await loadCertImageSafe(CERT_TEMPLATE_FALLBACK_SRC));

      // Clear canvas with clean white base
      ctx.fillStyle = "#f4f6fa";
      ctx.fillRect(0, 0, W, H);

      // 1) Draw Student Photo BEHIND the transparent hexagonal window of certificate-template.png
      // Transparent cutout bbox is x=[39..502], y=[150..724]
      const px = 32, py = 144, pw = 478, ph = 588;
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      if (photoImg && photoImg.naturalWidth > 0) {
        const ratio = Math.max(pw / photoImg.naturalWidth, ph / photoImg.naturalHeight);
        const dw = photoImg.naturalWidth * ratio;
        const dh = photoImg.naturalHeight * ratio;
        const dx = px + (pw - dw) / 2;
        // Portrait-friendly vertical bias (26%) so face & head stay nicely framed
        const dy = py + (ph - dh) * 0.26;
        ctx.drawImage(photoImg, dx, dy, dw, dh);
      } else {
        const pg = ctx.createLinearGradient(px, py, px + pw, py + ph);
        pg.addColorStop(0, "#0b2447");
        pg.addColorStop(0.55, "#113763");
        pg.addColorStop(1, "#0d2b4e");
        ctx.fillStyle = pg;
        ctx.fillRect(px, py, pw, ph);
        // Subtle stylized student silhouette placeholder
        ctx.fillStyle = "rgba(245, 215, 127, 0.22)";
        ctx.beginPath();
        ctx.arc(px + pw / 2, py + ph * 0.36, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px + pw / 2, py + ph * 0.84, 145, Math.PI * 1.15, Math.PI * 1.85);
        ctx.fill();
        const initials = stuName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "AX";
        ctx.fillStyle = "#f5d77f";
        ctx.font = '800 58px "Cinzel", "Plus Jakarta Sans", serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(initials, px + pw / 2, py + ph * 0.37);
      }
      ctx.restore();

      // 2) Draw the transparent-window Certificate Template OVER the student photo
      if (tplImg) {
        ctx.drawImage(tplImg, 0, 0, W, H);
      } else {
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, "#081c38");
        grad.addColorStop(1, "#0d2e57");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      // 3) School Logo inside the top-right gold ring (center: 1355.5, 142.5, inner radius: 103)
      const cx = 1355.5, cy = 142.5, rInner = 102;
      ctx.save();
      if (logoImg && logoImg.naturalWidth > 0) {
        if (logoShape === "square") {
          const box = 148, rad = 18;
          const x0 = cx - box / 2, y0 = cy - box / 2;
          ctx.beginPath();
          ctx.moveTo(x0 + rad, y0);
          ctx.arcTo(x0 + box, y0, x0 + box, y0 + box, rad);
          ctx.arcTo(x0 + box, y0 + box, x0, y0 + box, rad);
          ctx.arcTo(x0, y0 + box, x0, y0, rad);
          ctx.arcTo(x0, y0, x0 + box, y0, rad);
          ctx.closePath();
          ctx.clip();
          const ratio = Math.min(box / logoImg.naturalWidth, box / logoImg.naturalHeight);
          const dw = logoImg.naturalWidth * ratio, dh = logoImg.naturalHeight * ratio;
          ctx.drawImage(logoImg, cx - dw / 2, cy - dh / 2, dw, dh);
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          const ratio = Math.min((rInner * 2) / logoImg.naturalWidth, (rInner * 2) / logoImg.naturalHeight);
          const dw = logoImg.naturalWidth * ratio, dh = logoImg.naturalHeight * ratio;
          ctx.drawImage(logoImg, cx - dw / 2, cy - dh / 2, dw, dh);
        }
      } else {
        const g = ctx.createLinearGradient(cx - 90, cy - 90, cx + 90, cy + 90);
        g.addColorStop(0, "#0a254d");
        g.addColorStop(1, "#104c6b");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 96, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f5d77f";
        ctx.font = '800 42px "Cinzel", Georgia, serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const initials = schoolNameEn.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "ATS";
        ctx.fillText(initials, cx, cy + 2);
      }
      ctx.restore();

      // 4) Student Full Name in English centered inside the gold ribbon (center: 987, 598)
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const stMaxW = 875;
      let stSize = 66;
      const stFont = (sz) => `700 ${sz}px "Playfair Display", "Cinzel", Georgia, "Cairo", serif`;
      ctx.font = stFont(stSize);
      while (ctx.measureText(stuName).width > stMaxW && stSize > 28) {
        stSize -= 2;
        ctx.font = stFont(stSize);
      }
      ctx.shadowColor = "rgba(180, 132, 42, 0.25)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = "#091e42";
      ctx.fillText(stuName, 987, 598, stMaxW);
      ctx.restore();

      // 5) Date above the Date underline (x: 680..897, mid: 788.5, line y: 955)
      const dateStr = formatCertDateEn(issuedAt);
      ctx.save();
      ctx.fillStyle = "#0b2247";
      ctx.font = '700 23px "Playfair Display", "Plus Jakarta Sans", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(dateStr, 788.5, 946, 206);
      ctx.restore();

      // 6) School Name above the School underline (x: 1170..1370, mid: 1270, line y: 955)
      ctx.save();
      ctx.fillStyle = "#0b2247";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const schMaxW = 198;
      let schSize = 21;
      const schFont = (sz) => `700 ${sz}px "Plus Jakarta Sans", "Playfair Display", "Cairo", sans-serif`;
      ctx.font = schFont(schSize);
      while (ctx.measureText(schoolNameEn).width > schMaxW && schSize > 14) {
        schSize -= 1;
        ctx.font = schFont(schSize);
      }
      if (ctx.measureText(schoolNameEn).width <= schMaxW) {
        ctx.fillText(schoolNameEn, 1270, 946, schMaxW);
      } else {
        const words = schoolNameEn.split(/\s+/).filter(Boolean);
        if (words.length >= 2) {
          const mid = Math.ceil(words.length / 2);
          const l1 = words.slice(0, mid).join(" ");
          const l2 = words.slice(mid).join(" ");
          ctx.font = schFont(14);
          ctx.fillText(l1, 1270, 929, schMaxW);
          ctx.fillText(l2, 1270, 948, schMaxW);
        } else {
          ctx.fillText(schoolNameEn, 1270, 946, schMaxW);
        }
      }
      ctx.restore();

      // 7) Subtle Verifiable Serial Code at bottom center if available
      if (serialCode) {
        ctx.save();
        ctx.fillStyle = "rgba(11, 34, 71, 0.72)";
        ctx.font = '600 15px "IBM Plex Mono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`ID: ${serialCode}`, 954, 1004);
        ctx.restore();
      }
    }

    function downloadCertificatePng(canvas, nameBase = "APPLIX-Certificate") {
      try {
        const safe = String(nameBase || "Certificate").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 40) || "Certificate";
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = `APPLIX-Certificate-${safe}.png`;
        a.click();
        showToast("تم تحميل شهادة التقدير كصورة عالية الدقة (PNG).");
      } catch (err) {
        showToast("تعذر تحميل الصورة: " + (err.message || err), true);
      }
    }

    async function downloadCertificatePdf(canvas, nameBase = "APPLIX-Certificate") {
      try {
        showToast("جارٍ تجهيز شهادة التقدير للطباعة (PDF)...");
        await loadLib("html2pdf");
        const safe = String(nameBase || "Certificate").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 40) || "Certificate";
        const dataUrl = canvas.toDataURL("image/jpeg", 0.96);
        const wrap = `<div style="margin:0;padding:0;width:297mm;height:198mm;overflow:hidden;background:#071526;"><img src="${dataUrl}" style="width:297mm;height:198mm;display:block;" /></div>`;
        await html2pdf().set({
          margin: 0,
          filename: `APPLIX-Certificate-${safe}.pdf`,
          image: { type: "jpeg", quality: 0.97 },
          html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
          jsPDF: { unit: "mm", format: [297, 198], orientation: "landscape" },
        }).from(wrap, "string").save();
        showToast("تم تحميل شهادة التقدير بصيغة PDF بنجاح.");
      } catch (err) {
        showToast("تعذر تصدير PDF: " + (err.message || err), true);
      }
    }

    function openCertificatePreviewModal({ studentNameEn, school, issuedAt, studentUserId = "", studentAvatarPath = "", studentPhotoUrl = "", studentPhotoPath = "", serialCode = "", subtitle = "" }) {
      const modal = $("certPreviewModal");
      if (!modal) return;
      const closeM = () => { modal.hidden = true; modal.innerHTML = ""; document.removeEventListener("keydown", onKey); };
      const onKey = (ev) => { if (ev.key === "Escape") closeM(); };
      document.addEventListener("keydown", onKey);
      modal.hidden = false;
      modal.innerHTML = `
        <div class="cert-modal-card">
          <div class="row-between">
            <div>
              <strong style="font-size:1.05rem;">شهادة التقدير — ${esc(studentNameEn)}</strong>
              ${subtitle ? `<div class="text-xs muted">${esc(subtitle)}</div>` : ""}
            </div>
            <button type="button" class="ai-icon-act" id="certModClose" aria-label="إغلاق">×</button>
          </div>
          <div class="cert-canvas-wrap"><canvas id="certModCanvas" class="cert-canvas"></canvas></div>
          <div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-teal btn-sm" id="certModPng">${ICO.download} تحميل صورة (PNG)</button>
            <button type="button" class="btn btn-gold btn-sm" id="certModPdf">${ICO.download} تحميل للطباعة (PDF)</button>
          </div>
        </div>`;
      modal.onclick = (ev) => { if (ev.target === modal) closeM(); };
      $("certModClose").addEventListener("click", closeM);
      const cv = $("certModCanvas");
      renderCertificateToCanvas(cv, { studentNameEn, school, issuedAt, studentUserId, studentAvatarPath, studentPhotoUrl, studentPhotoPath, serialCode });
      $("certModPng").addEventListener("click", () => downloadCertificatePng(cv, studentNameEn));
      $("certModPdf").addEventListener("click", () => downloadCertificatePdf(cv, studentNameEn));
    }

    // =========================================================================
    // 3. المرحلة 6: التميز والمجتمع (لوحة الشرف + شهادات التقدير + الشارات + معرض المشروعات + تقييم المدرسين)
    // =========================================================================
    async function renderCommunityHub(schoolId, school, opts = {}) {
      const { role = "student", isSuperManaging = false } = opts;
      const isAdmin = role === "school_admin";
      const isAssistant = role === "assistant_admin";
      const isStudent = role === "student";
      const canGradeProjects = isAdmin || isAssistant;
      const canViewCerts = isStudent || isAdmin || isAssistant;
      const uid = STATE.session.user.id;

      const subTabs = [
        { id: "leaderboard", label: "لوحة الشرف" },
      ];
      if (canViewCerts) subTabs.push({ id: "certificates", label: "شهادات التقدير" });
      subTabs.push({ id: "badges", label: "الشارات" });
      subTabs.push({ id: "projects", label: "معرض المشروعات" });
      if (isStudent || isAdmin) subTabs.push({ id: "evaluations", label: "تقييم المدرسين" });
      if (!subTabs.some((t) => t.id === STATE.communitySubTab)) STATE.communitySubTab = "leaderboard";

      $("mainView").innerHTML = skeletonHtml(3, false);

      const headerHtml = `
        ${isSuperManaging ? `<div style="margin-bottom:10px;"><button type="button" class="btn btn-outline btn-sm" id="backSuperBtn">← السوبر أدمن</button></div>` : ""}
        <div class="section-head" style="margin-top:4px;">
          <div><h1 style="margin:0;font-size:1.3rem;font-weight:900;">التميز والمجتمع</h1><div class="text-xs muted">${esc(school?.name_ar || "")}</div></div>
        </div>
        <div class="row" style="margin-bottom:16px;flex-wrap:wrap;gap:6px;">
          ${subTabs.map((t) => `<button type="button" class="btn btn-sm ${STATE.communitySubTab === t.id ? "btn-primary" : "btn-outline"}" data-comtab="${t.id}">${t.label}</button>`).join("")}
        </div>`;

      const bindTabs = () => {
        if ($("backSuperBtn")) $("backSuperBtn").addEventListener("click", () => { STATE.superManagedSchool = null; STATE.route = "super_admin"; STATE.section = "schools"; render(); });
        document.querySelectorAll("[data-comtab]").forEach((b) => b.addEventListener("click", () => { STATE.communitySubTab = b.getAttribute("data-comtab"); renderCommunityHub(schoolId, school, opts); }));
      };

      // 1) لوحة الشرف والنقاط
      if (STATE.communitySubTab === "leaderboard") {
        const [lbRes, txRes, thRes, sumRes] = await Promise.all([
          sb.from("school_leaderboards_view").select("*").eq("school_id", schoolId).order("school_rank", { ascending: true }).limit(50),
          isStudent ? sb.from("points_transactions").select("points_delta, source_ref, created_at").eq("student_user_id", uid).order("created_at", { ascending: false }).limit(20) : Promise.resolve({ data: [] }),
          sb.rpc("get_school_certificate_settings", { p_school_id: schoolId }).then((r) => r).catch(() => ({ data: 50 })),
          isStudent ? sb.rpc("get_school_certificates_v2_summary", { p_school_id: schoolId }).then((r) => r).catch(() => ({ data: null })) : Promise.resolve({ data: null }),
        ]);
        const board = lbRes.data || [], myTx = txRes.data || [];
        const certTh = Number(thRes?.data) || 50;
        const me = isStudent ? board.find((r) => r.student_user_id === uid) : null;
        const sumRow = isStudent && Array.isArray(sumRes?.data) ? sumRes.data.find((x) => x.student_user_id === uid) : null;
        const myPts = Number(sumRow?.total_points ?? me?.total_points ?? 0);
        const myAvail = Number(sumRow?.available_points ?? myPts);
        const myCertsCnt = Number(sumRow?.certs_count ?? 0);
        const canClaimNow = myAvail >= certTh;
        const pctToCert = Math.min(100, Math.round((myAvail / Math.max(1, certTh)) * 100));
        const srcLbl = (ref) => {
          if (!ref) return "نشاط تعليمي";
          if (ref.startsWith("exam:")) return "اختبار رسمي (حتى 10 نقاط)";
          if (ref.startsWith("submission:")) return "تقييم واجب من المدرس (حتى 10 نقاط)";
          if (ref.startsWith("project:")) return "تقييم مشروع من الإدارة (حتى 10 نقاط)";
          return ref;
        };

        $("mainView").innerHTML = `${headerHtml}
          ${isStudent ? `
          <div class="stats-grid" style="margin-bottom:14px;">
            <div class="stat-card"><div><div class="stat-val" style="color:var(--accent-teal);">${myPts}</div><div class="stat-lbl">إجمالي نقاط التميز</div></div></div>
            <div class="stat-card"><div><div class="stat-val">#${me?.school_rank ?? "—"}</div><div class="stat-lbl">ترتيبي بالمدرسة</div></div></div>
            <div class="stat-card"><div><div class="stat-val" style="color:#fbbf24;">${myCertsCnt}</div><div class="stat-lbl">الشهادات المقفولة</div></div></div>
            <div class="stat-card"><div><div class="stat-val">${myAvail}/${certTh}</div><div class="stat-lbl">رصيد الشهادة القادمة</div></div></div>
          </div>
          <section class="card ${canClaimNow ? "card-gold" : ""} stack" style="margin-bottom:14px;">
            <div class="row-between">
              <strong>${canClaimNow ? `مبروك! جاهز لإصدار شهادة التقدير رقم #${myCertsCnt + 1}!` : `تقدمك نحو شهادة التقدير رقم #${myCertsCnt + 1}`}</strong>
              <span class="chip ${canClaimNow ? "chip-ok" : "chip-teal"} mono">${myAvail} / ${certTh} نقطة</span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${pctToCert}%;"></div></div>
            <div class="row-between" style="flex-wrap:wrap;gap:8px;">
              <span class="text-xs muted">${canClaimNow ? `عند الإصدار تُخصم ${certTh} نقطة من رصيد التقدم وتُحفظ شهادتك للأبد في ملف الإنجاز بقيمة ${certTh} نقطة.` : `يتبقى لك ${Math.max(0, certTh - myAvail)} نقطة لإصدار شهادة جديدة (شهاداتك الحالية محفوظة في رصيدك الكلي).`}</span>
              <div class="row" style="gap:6px;">
                <button type="button" class="btn ${canClaimNow ? "btn-gold" : "btn-outline"} btn-sm" id="lbGoCertBtn">${ICO.award} ${canClaimNow ? "إصدار الشهادة الآن" : "شهاداتي"}</button>
                <button type="button" class="btn btn-teal btn-sm" id="lbGoPortBtn">${ICO.doc} ملف الإنجاز</button>
              </div>
            </div>
          </section>` : ""}
          <section class="card stack" style="margin-bottom:16px;">
            <div class="row-between"><strong>أوائل المدرسة</strong><span class="chip chip-teal">إجمالي النقاط (يشمل قيمة الشهادات)</span></div>
            ${board.length === 0 ? `<div class="text-xs muted">لم تُحتسَب نقاط بعد. تُحتسب النقاط من الاختبارات الرسمية وتقييمات المدرسين للواجبات وتقييم الإدارة للمشروعات.</div>` : `
            <div class="stack" style="gap:8px;">
              ${board.map((r) => `
                <div class="slot-card" style="${r.student_user_id === uid ? "border-color:var(--accent-teal);" : ""}">
                  <div class="row">
                    <div class="rank-medal ${r.school_rank <= 3 ? `rank-${r.school_rank}` : ""}">${r.school_rank}</div>
                    <div>
                      <strong>${esc(r.full_name_ar || "طالب")}</strong>
                      ${r.student_user_id === uid ? ` <span class="chip chip-teal">أنت</span>` : ""}
                    </div>
                  </div>
                  <div class="row" style="gap:6px;">
                    <span class="chip chip-ok mono">${r.total_points} نقطة</span>
                    ${!isStudent ? `<button type="button" class="btn btn-outline btn-sm" data-lb-port="${esc(r.student_user_id)}">${ICO.doc} الإنجاز</button>` : ""}
                  </div>
                </div>`).join("")}
            </div>`}
          </section>
          ${isStudent && myTx.length ? `
          <section class="card stack">
            <strong>سجل نقاطي الأخير</strong>
            <div class="table-wrap"><table><thead><tr><th>النشاط</th><th>النقاط</th><th>التاريخ</th></tr></thead><tbody>
              ${myTx.map((t) => `<tr><td>${esc(srcLbl(t.source_ref))}</td><td><span class="chip ${Number(t.points_delta) >= 0 ? "chip-ok" : "chip-danger"} mono">${Number(t.points_delta) >= 0 ? "+" : ""}${t.points_delta}</span></td><td class="text-xs muted">${new Date(t.created_at).toLocaleDateString("ar-EG")}</td></tr>`).join("")}
            </tbody></table></div>
          </section>` : ""}`;
        bindTabs();
        if ($("lbGoCertBtn")) $("lbGoCertBtn").addEventListener("click", () => { STATE.communitySubTab = "certificates"; renderCommunityHub(schoolId, school, opts); });
        if ($("lbGoPortBtn")) $("lbGoPortBtn").addEventListener("click", () => { STATE.portfolioTarget = null; STATE.route = "portfolio"; render(); });
        document.querySelectorAll("[data-lb-port]").forEach((b) => b.addEventListener("click", () => {
          STATE.portfolioTarget = { schoolId, school, studentUserId: b.getAttribute("data-lb-port"), returnRoute: STATE.route };
          STATE.route = "portfolio";
          render();
        }));
        return;
      }

      // 1B) شهادات التقدير المقفولة بخصم النقاط (تُصدر مرة واحدة + تحفظ قيمتها في الإجمالي وملف الإنجاز)
      if (STATE.communitySubTab === "certificates" && canViewCerts) {
        const [thRes, v2SumRes, v2ListRes, stuDirMap] = await Promise.all([
          sb.rpc("get_school_certificate_settings", { p_school_id: schoolId }).then((r) => r).catch(() => ({ data: 50 })),
          sb.rpc("get_school_certificates_v2_summary", { p_school_id: schoolId }).then((r) => r).catch((e) => ({ data: null, error: e })),
          sb.rpc("get_student_certificates_list", { p_school_id: schoolId, p_student_user_id: isStudent ? uid : null }).then((r) => r).catch((e) => ({ data: null, error: e })),
          isStudent ? Promise.resolve(new Map()) : loadSchoolStudentsMap(schoolId),
        ]);
        const threshold = Number(thRes?.data) || 50;
        const v2Ready = !v2SumRes?.error && Array.isArray(v2SumRes?.data);
        let rows = v2Ready ? v2SumRes.data : [];
        let certsList = (!v2ListRes?.error && Array.isArray(v2ListRes?.data)) ? v2ListRes.data : [];

        // Graceful fallback if Phase 2 SQL hasn't been executed yet
        if (!v2Ready) {
          const oldRes = await sb.rpc("get_school_certificates_overview", { p_school_id: schoolId }).then((r) => r).catch(() => ({ data: [] }));
          const oldRows = Array.isArray(oldRes?.data) ? oldRes.data : [];
          rows = oldRows.map((r) => ({
            student_user_id: r.student_user_id,
            platform_code: r.platform_code,
            full_name_ar: r.full_name_ar,
            full_name_en: r.full_name_en,
            avatar_path: "",
            total_points: Number(r.total_points || 0),
            redeemed_points: r.cert_id ? threshold : 0,
            available_points: r.cert_id ? Math.max(0, Number(r.total_points || 0) - threshold) : Number(r.total_points || 0),
            threshold_points: threshold,
            can_claim_now: !r.cert_id && Number(r.total_points || 0) >= threshold,
            certs_count: r.cert_id ? 1 : 0,
            latest_cert_id: r.cert_id,
            latest_serial_code: r.cert_id ? `AX-${String(r.cert_id).slice(0, 6).toUpperCase()}` : "",
            latest_cert_name_en: r.cert_name_en || "",
            latest_photo_path: "",
            latest_issued_at: r.issued_at,
          }));
          certsList = oldRows.filter((r) => r.cert_id && (!isStudent || r.student_user_id === uid)).map((r) => ({
            cert_id: r.cert_id,
            student_user_id: r.student_user_id,
            platform_code: r.platform_code || "—",
            full_name_ar: r.full_name_ar || "طالب",
            student_name_en: r.cert_name_en || r.full_name_en || "Student",
            cert_number: 1,
            serial_code: `AX-${String(r.cert_id).slice(0, 6).toUpperCase()}`,
            points_cost: threshold,
            photo_path: "",
            is_locked: true,
            issued_at: r.issued_at,
          }));
        }

        if (isStudent) {
          const mine = rows.find((r) => r.student_user_id === uid) || {
            total_points: 0, redeemed_points: 0, available_points: 0,
            threshold_points: threshold, can_claim_now: false, certs_count: 0,
          };
          const totalPts = Number(mine.total_points || 0);
          const redeemedPts = Number(mine.redeemed_points || 0);
          const availPts = Number(mine.available_points || 0);
          const certsCount = Number(mine.certs_count || certsList.length || 0);
          const canClaim = Boolean(mine.can_claim_now) || availPts >= threshold;
          const pct = Math.min(100, Math.round((availPts / Math.max(1, threshold)) * 100));
          const nextNum = certsCount + 1;
          const prefillName = STATE.profileRecord?.full_name_en || "";
          const myAvatarPath = STATE.profileRecord?.avatar_path || "";
          const initialThumbUrl = STATE.pendingCertPhotoDataUrl || resolveAvatarUrl(myAvatarPath) || "";

          const remCertPts = Math.max(0, threshold - availPts);
          const certAxMood = canClaim ? "proud" : certsCount > 0 ? "cheer" : "study";
          const certAxText = canClaim
            ? `مبروك يا بطل! رصيدك المتاح وصل ${availPts}/${threshold} نقطة — اصدر الشهادة رقم #${nextNum} الآن (تُصدر وتُقفل مرة واحدة فقط!).`
            : certsCount > 0
              ? `معاك ${certsCount} شهادة محفوظة في ملف الإنجاز بقيمة ${redeemedPts} نقطة! فاضلك ${remCertPts} نقطة جديدة للشهادة رقم #${nextNum}!`
              : `فاضلك ${remCertPts} نقطة بس وتستلم أول شهادة تقدير مقفولة باسمك وصورتك!`;

          $("mainView").innerHTML = `${headerHtml}
            ${renderApploBarHtml({ id: "certApplo", mood: certAxMood, text: certAxText, compact: true, showTools: true })}
            ${!v2Ready ? `<div class="notice notice-warn" style="margin-bottom:12px;">ملاحظة للإدارة: شغّل ملف <strong>supabase-phase2-ready.sql</strong> في Supabase لتفعيل نظام الشهادة المقفولة بخصم النقاط بالكامل.</div>` : ""}

            <section class="card ${canClaim ? "card-gold" : ""} stack" style="margin-bottom:16px;">
              <div class="row-between">
                <div>
                  <span class="chip ${canClaim ? "chip-ok" : "chip-teal"}">${canClaim ? `جاهز لإصدار الشهادة #${nextNum} ✓` : `التقدم نحو الشهادة #${nextNum}`}</span>
                  <h2 style="margin:6px 0 2px;font-size:1.22rem;font-weight:900;">نظام شهادات التقدير المقفولة — APPLIX</h2>
                </div>
                <button type="button" class="btn btn-teal btn-sm" id="stuGoPortfolioFromCert">${ICO.doc} ملف الإنجاز PDF</button>
              </div>

              <div class="cert-points-grid">
                <div class="cert-pt-card">
                  <strong style="color:${canClaim ? "#fbbf24" : "var(--accent-teal)"};" class="mono">${availPts} / ${threshold}</strong>
                  <span>رصيد الشهادة القادمة (#${nextNum})</span>
                </div>
                <div class="cert-pt-card">
                  <strong style="color:var(--status-ok);" class="mono">${certsCount} شهادة</strong>
                  <span>محفوظة بقيمة ${redeemedPts} نقطة في ملفك</span>
                </div>
                <div class="cert-pt-card">
                  <strong class="mono">${totalPts} نقطة</strong>
                  <span>إجمالي نقاط التميز الكلي</span>
                </div>
              </div>

              <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>

              ${!canClaim ? `
                <div class="notice">
                  تحتاج إلى جمع <strong>${remCertPts} نقطة إضافية</strong> لإصدار الشهادة رقم <strong>#${nextNum}</strong>.<br/>
                  <span class="text-xs muted">عند إصدار كل شهادة، تُخصم ${threshold} نقطة من رصيد الشهادة القادمة وتبدأ من الصفر للشهادة التالية — بينما تبقى الشهادة محفوظة للأبد في ملف الإنجاز وتُحسب قيمتها في مجموع نقاطك ولوحة الشرف.</span>
                </div>` : `
                <div class="celeb-banner" style="text-align:center;">
                  <div class="celeb-banner-title">مبروك! استحققت شهادة التقدير رقم #${nextNum}</div>
                  <div class="text-xs">تُصدر الشهادة <strong>مرة واحدة فقط وتُقفل نهائيًا</strong> (لا يمكن تعديل الاسم أو الصورة بعد الإصدار)، وتُخصم ${threshold} نقطة من رصيد الشهادة القادمة مع بقائها محفوظة داخل شهادتك.</div>
                </div>
                <form id="claimCertF" class="stack">
                  <div class="field" style="margin:0;">
                    <label class="field-label" for="certNameEnIn">الاسم بالإنجليزية على الشهادة (تأكد من الهجاء — لا يمكن التعديل بعد الإصدار) *</label>
                    <input id="certNameEnIn" class="input en-font" type="text" dir="ltr" required minlength="2" maxlength="90" value="${esc(prefillName)}" placeholder="e.g. Youssef Mohamed Ahmed" />
                  </div>
                  <div class="field" style="margin:0;">
                    <label class="field-label">صورتك على الشهادة (تُثبّت نهائيًا داخل الإطار الذهبي)</label>
                    <div class="cert-photo-picker">
                      <div class="cert-photo-thumb-wrap">
                        <img id="certPhotoThumb" src="${esc(initialThumbUrl)}" alt="صورة الشهادة" ${initialThumbUrl ? "" : "hidden"} />
                        <span id="certPhotoThumbFb" style="color:#fbbf24;display:${initialThumbUrl ? "none" : "grid"};place-items:center;">${ICO.camera}</span>
                      </div>
                      <div style="flex:1;min-width:190px;display:flex;flex-direction:column;gap:6px;">
                        <div class="row" style="flex-wrap:wrap;gap:8px;">
                          <label class="btn btn-teal btn-sm" for="certPhotoIn" style="cursor:pointer;">${ICO.camera} اختيار صورة الشهادة<input type="file" id="certPhotoIn" accept="image/*" hidden /></label>
                          <button type="button" class="btn btn-outline btn-sm" id="prevDraftCertBtn">${ICO.eye} معاينة قبل القفل</button>
                        </div>
                        <small class="text-xs muted" id="certPhotoHint">تأكد من معاينة الشهادة قبل الضغط على «إصدار وقفل الشهادة» لأنها لن تقبل التعديل بعدها.</small>
                      </div>
                    </div>
                  </div>
                  <div id="claimCertMsg" hidden></div>
                  <button type="submit" class="btn btn-gold btn-block" id="claimCertBtn">${ICO.lock} إصدار وقفل الشهادة رقم #${nextNum} نهائيًا (خصم ${threshold} نقطة)</button>
                </form>`}
            </section>

            <section class="card stack">
              <div class="row-between">
                <strong>${ICO.award} شهاداتي المقفولة المحفوظة (${certsList.length})</strong>
                <span class="chip chip-ok">غير قابلة للتعديل · موثّقة برقم تسلسلي</span>
              </div>
              ${certsList.length === 0 ? `<div class="text-xs muted">لم تصدر أي شهادة بعد — اجمع ${threshold} نقطة وستظهر شهادتك الأولى هنا وفي ملف الإنجاز.</div>` : `
              <div class="grid-2">
                ${certsList.map((ct, i) => `
                  <article class="locked-cert-card">
                    <div class="row-between">
                      <span class="cert-serial-chip">${ICO.lock} ${esc(ct.serial_code || `CERT-#${ct.cert_number || i + 1}`)}</span>
                      <span class="chip chip-ok mono">+${ct.points_cost || threshold} نقطة محفوظة</span>
                    </div>
                    <div>
                      <div class="text-xs muted">شهادة التقدير رقم #${ct.cert_number || (certsList.length - i)}</div>
                      <strong class="en-font" style="font-size:1.06rem;display:block;margin-top:2px;">${esc(ct.student_name_en)}</strong>
                      <div class="text-xs muted" style="margin-top:3px;">تاريخ الإصدار: ${esc(formatCertDateEn(ct.issued_at))}</div>
                    </div>
                    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:auto;">
                      <button type="button" class="btn btn-gold btn-sm" style="flex:1;" data-open-mycert="${i}">${ICO.download} عرض / تحميل (PNG & PDF)</button>
                    </div>
                  </article>`).join("")}
              </div>`}
            </section>`;

          bindTabs();
          bindApploBar("certApplo");
          if ($("stuGoPortfolioFromCert")) $("stuGoPortfolioFromCert").addEventListener("click", () => { STATE.portfolioTarget = null; STATE.route = "portfolio"; render(); });

          document.querySelectorAll("[data-open-mycert]").forEach((b) => b.addEventListener("click", () => {
            const ct = certsList[Number(b.getAttribute("data-open-mycert"))];
            if (!ct) return;
            openCertificatePreviewModal({
              studentNameEn: ct.student_name_en,
              school,
              issuedAt: ct.issued_at,
              studentUserId: uid,
              studentAvatarPath: myAvatarPath,
              studentPhotoPath: ct.photo_path || "",
              serialCode: ct.serial_code || "",
              subtitle: `شهادة رقم #${ct.cert_number || 1} · مقفولة وموثّقة (${ct.serial_code || ""}) · +${ct.points_cost || threshold} نقطة`,
            });
          }));

          if ($("certPhotoIn")) {
            $("certPhotoIn").addEventListener("change", async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const { blob, dataUrl } = await compressImageToBlob(f, 900, true);
                STATE.pendingCertPhotoFile = blob;
                STATE.pendingCertPhotoDataUrl = dataUrl;
                if ($("certPhotoThumb")) { $("certPhotoThumb").src = dataUrl; $("certPhotoThumb").hidden = false; }
                if ($("certPhotoThumbFb")) $("certPhotoThumbFb").style.display = "none";
                if ($("certPhotoHint")) $("certPhotoHint").textContent = "تم تجهيز الصورة — اضغط «معاينة قبل القفل» للتأكد من شكلها النهائي قبل الإصدار.";
                showToast("تم اختيار الصورة بنجاح — يمكنك معاينتها قبل الإصدار النهائي.");
              } catch (err) {
                showToast("تعذر معالجة الصورة: " + (err.message || err), true);
              }
            });
          }

          if ($("prevDraftCertBtn")) {
            $("prevDraftCertBtn").addEventListener("click", () => {
              const nm = $("certNameEnIn")?.value.trim() || prefillName || "Student Name";
              openCertificatePreviewModal({
                studentNameEn: nm,
                school,
                issuedAt: new Date().toISOString(),
                studentUserId: uid,
                studentAvatarPath: myAvatarPath,
                studentPhotoUrl: STATE.pendingCertPhotoDataUrl || "",
                serialCode: "PREVIEW",
                subtitle: "معاينة مبدئية قبل القفل — راجع الاسم والصورة جيدًا قبل الإصدار",
              });
            });
          }

          if ($("claimCertF")) {
            $("claimCertF").addEventListener("submit", async (e) => {
              e.preventDefault();
              const msg = $("claimCertMsg"), btn = $("claimCertBtn");
              const rawName = $("certNameEnIn").value.trim().replace(/\s+/g, " ");
              if (!/^[A-Za-z][A-Za-z\s.'-]{1,89}$/.test(rawName)) {
                msg.className = "notice notice-danger";
                msg.textContent = "يرجى كتابة الاسم بالحروف الإنجليزية فقط (مثال: Youssef Mohamed Ahmed).";
                msg.hidden = false;
                return;
              }
              if (!confirm(`تأكيد نهائي قبل القفل:\nسيتم إصدار الشهادة رقم #${nextNum} باسم «${rawName}» وقفلها نهائيًا بدون إمكانية تعديل، وسيُخصم ${threshold} نقطة من رصيد الشهادة القادمة (وتبقى محفوظة في رصيدك الكلي وملف الإنجاز).\nهل أنت متأكد من صحة الاسم والصورة؟`)) {
                return;
              }
              btn.disabled = true; btn.textContent = "جارٍ تثبيت الصورة وقفل الشهادة..."; msg.hidden = true;
              try {
                let frozenPhotoPath = myAvatarPath || null;
                if (STATE.pendingCertPhotoFile) {
                  const uniquePath = `${uid}/cert-${Date.now()}.jpg`;
                  const { error: upErr } = await sb.storage.from(AVATAR_BUCKET).upload(uniquePath, STATE.pendingCertPhotoFile, { upsert: true, contentType: "image/jpeg", cacheControl: "31536000" });
                  if (!upErr) {
                    frozenPhotoPath = uniquePath;
                    // Also mirror to legacy cert-photo.jpg for compatibility
                    sb.storage.from(AVATAR_BUCKET).upload(`${uid}/cert-photo.jpg`, STATE.pendingCertPhotoFile, { upsert: true, contentType: "image/jpeg" }).catch(() => {});
                  } else {
                    setLocalCertPhoto(uid, STATE.pendingCertPhotoDataUrl);
                  }
                  STATE.pendingCertPhotoFile = null;
                  STATE.pendingCertPhotoDataUrl = "";
                }

                const rpcCall = v2Ready
                  ? sb.rpc("issue_locked_student_certificate", { p_school_id: schoolId, p_student_name_en: rawName, p_photo_path: frozenPhotoPath })
                  : sb.rpc("claim_student_certificate", { p_school_id: schoolId, p_student_name_en: rawName });
                const { error } = await rpcCall;
                if (error) throw error;
                if (STATE.profileRecord && !STATE.profileRecord.full_name_en) STATE.profileRecord.full_name_en = rawName;
                STATE.studentStatsCache.loadedAt = 0;
                fireExamCelebration(135);
                playApploSfx("finish");
                awardAxXp(30, "proud", pickApploLine("cert_claimed"));
                showToast(`مبروك! تم إصدار وقفل الشهادة رقم #${nextNum} بنجاح وحفظها في ملف الإنجاز.`);
                renderCommunityHub(schoolId, school, opts);
              } catch (err) {
                msg.className = "notice notice-danger";
                msg.textContent = err.message || "تعذر إصدار الشهادة.";
                msg.hidden = false;
                btn.disabled = false; btn.innerHTML = `${ICO.lock} إصدار وقفل الشهادة رقم #${nextNum} نهائيًا (خصم ${threshold} نقطة)`;
              }
            });
          }
          return;
        }

        // ================= عرض المدير والمساعد الإداري للشهادات =================
        const readyCount = rows.filter((r) => r.can_claim_now).length;
        const totalIssuedCount = certsList.length;
        const studentsWithCerts = rows.filter((r) => Number(r.certs_count || 0) > 0).length;

        $("mainView").innerHTML = `${headerHtml}
          ${!v2Ready ? `<div class="notice notice-warn" style="margin-bottom:12px;">شغّل ملف <strong>supabase-phase2-ready.sql</strong> في Supabase لتفعيل الشهادات المقفولة وسجل الشهادات التسلسلي.</div>` : ""}
          <section class="card card-gold stack" style="margin-bottom:16px;">
            <div class="row-between">
              <div>
                <span class="chip chip-warn">إعدادات شهادة التقدير المقفولة</span>
                <h2 style="margin:6px 0 2px;font-size:1.2rem;font-weight:900;">تحديد عدد النقاط المطلوب لكل شهادة</h2>
                <div class="text-xs muted">تُصدر الشهادة للطالب مرة واحدة وتُقفل برقم تسلسلي، وتُخصم نقاطها من عدّاد الشهادة التالية بينما تبقى قيمتها محفوظة في رصيده الكلي وملف الإنجاز.</div>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="admPrevCertBtn">${ICO.eye} معاينة نموذج المدرسة</button>
            </div>
            ${isAdmin ? `
            <form id="certThForm" class="row" style="flex-wrap:wrap;gap:10px;">
              <div style="flex:1;min-width:190px;">
                <input id="certThIn" class="input mono" type="number" min="1" max="10000" required value="${threshold}" placeholder="مثال: 50" />
              </div>
              <button type="submit" class="btn btn-gold" id="certThBtn">${ICO.save} حفظ الحد (${threshold} نقطة)</button>
            </form>
            <div id="certThMsg" hidden></div>` : `<div class="notice">الحد الحالي المعتمد لكل شهادة: <strong class="mono">${threshold} نقطة</strong></div>`}
            <div class="text-xs muted">اسم المدرسة على الشهادة: <strong class="en-font" style="color:var(--accent-teal);">${esc(school?.name_en || school?.name_ar || "—")}</strong></div>
          </section>

          <div class="stats-grid" style="margin-bottom:14px;">
            <div class="stat-card"><div><div class="stat-val" style="color:#fbbf24;">${threshold}</div><div class="stat-lbl">نقاط كل شهادة</div></div></div>
            <div class="stat-card"><div><div class="stat-val" style="color:var(--status-ok);">${totalIssuedCount}</div><div class="stat-lbl">شهادات مقفولة صادرة</div></div></div>
            <div class="stat-card"><div><div class="stat-val" style="color:var(--accent-teal);">${studentsWithCerts}</div><div class="stat-lbl">طلاب حصلوا على شهادات</div></div></div>
            <div class="stat-card"><div><div class="stat-val">${readyCount}</div><div class="stat-lbl">جاهزون لإصدار شهادة</div></div></div>
          </div>

          <section class="card stack" style="margin-bottom:16px;">
            <strong>سجل الشهادات الصادرة والمقفولة بالمدرسة (${totalIssuedCount})</strong>
            ${totalIssuedCount === 0 ? `<div class="text-xs muted">لم يصدر أي طالب شهادة تقدير بعد.</div>` : `
            <div class="table-wrap"><table><thead><tr><th>الرقم التسلسلي</th><th>الطالب</th><th>الاسم على الشهادة (EN)</th><th>القيمة</th><th>تاريخ الإصدار</th><th>معاينة</th></tr></thead><tbody>
              ${certsList.map((ct, i) => `<tr>
                <td><span class="cert-serial-chip">${esc(ct.serial_code || `#${ct.cert_number || 1}`)}</span></td>
                <td><strong>${esc(ct.full_name_ar || "طالب")}</strong> <span class="text-xs muted mono">${esc(ct.platform_code || "")}</span></td>
                <td class="en-font">${esc(ct.student_name_en)}</td>
                <td><span class="chip chip-ok mono">+${ct.points_cost || threshold}</span></td>
                <td class="text-xs muted">${esc(formatCertDateEn(ct.issued_at))}</td>
                <td><button type="button" class="btn btn-teal btn-sm" data-adm-cert-item="${i}">${ICO.award} عرض / PDF</button></td>
              </tr>`).join("")}
            </tbody></table></div>`}
          </section>

          <section class="card stack">
            <strong>رصيد الطلاب للشهادات (${rows.length})</strong>
            ${rows.length === 0 ? `<div class="text-xs muted">لا يوجد طلاب في المدرسة بعد.</div>` : `
            <div class="table-wrap"><table><thead><tr><th>ID</th><th>الطالب</th><th>إجمالي النقاط</th><th>المتاح للشهادة القادمة</th><th>الشهادات</th><th>ملف الإنجاز</th></tr></thead><tbody>
              ${rows.slice(0, 80).map((r) => `<tr>
                <td class="mono"><span class="code-chip">${esc(r.platform_code || "—")}</span></td>
                <td><strong>${esc(r.full_name_ar || "طالب")}</strong></td>
                <td><span class="chip chip-teal mono">${r.total_points} نقطة</span></td>
                <td><span class="chip ${r.can_claim_now ? "chip-warn" : ""} mono">${r.available_points} / ${threshold}</span></td>
                <td><span class="chip ${Number(r.certs_count || 0) > 0 ? "chip-ok" : ""} mono">${r.certs_count || 0} شهادة</span></td>
                <td><button type="button" class="btn btn-outline btn-sm" data-adm-port="${esc(r.student_user_id)}">${ICO.doc} ملف الإنجاز</button></td>
              </tr>`).join("")}
            </tbody></table></div>`}
          </section>`;

        bindTabs();
        if ($("admPrevCertBtn")) {
          $("admPrevCertBtn").addEventListener("click", () => openCertificatePreviewModal({
            studentNameEn: "Youssef Mohamed Ahmed",
            school,
            issuedAt: new Date().toISOString(),
            serialCode: "AX-2027-SAMPLE",
            subtitle: "معاينة تجريبية لشكل شهادة مدرستك بالشعار ومكان صورة الطالب",
          }));
        }
        document.querySelectorAll("[data-adm-cert-item]").forEach((b) => b.addEventListener("click", () => {
          const ct = certsList[Number(b.getAttribute("data-adm-cert-item"))];
          if (!ct) return;
          const stInfo = stuDirMap.get(ct.student_user_id) || {};
          openCertificatePreviewModal({
            studentNameEn: ct.student_name_en,
            school,
            issuedAt: ct.issued_at || new Date().toISOString(),
            studentUserId: ct.student_user_id || "",
            studentAvatarPath: stInfo.avatar_path || "",
            studentPhotoPath: ct.photo_path || "",
            serialCode: ct.serial_code || "",
            subtitle: `${ct.full_name_ar || ""} · ${ct.platform_code || ""} · ${ct.serial_code || ""}`,
          });
        }));
        document.querySelectorAll("[data-adm-port]").forEach((b) => b.addEventListener("click", () => {
          STATE.portfolioTarget = { schoolId, school, studentUserId: b.getAttribute("data-adm-port"), returnRoute: STATE.route };
          STATE.route = "portfolio";
          render();
        }));
        if (isAdmin && $("certThForm")) {
          $("certThForm").addEventListener("submit", async (e) => {
            e.preventDefault();
            const btn = $("certThBtn"), msg = $("certThMsg");
            const val = parseInt($("certThIn").value, 10);
            btn.disabled = true; btn.textContent = "جارٍ الحفظ..."; msg.hidden = true;
            try {
              const { error } = await sb.rpc("set_school_certificate_threshold", { p_school_id: schoolId, p_threshold: val });
              if (error) throw error;
              showToast(`تم حفظ شرط شهادة التقدير: ${val} نقطة.`);
              renderCommunityHub(schoolId, school, opts);
            } catch (err) {
              msg.className = "notice notice-danger"; msg.textContent = err.message || "تعذر الحفظ."; msg.hidden = false;
              btn.disabled = false; btn.innerHTML = `${ICO.save} حفظ الحد`;
            }
          });
        }
        return;
      }

      // 2) الشارات
      if (STATE.communitySubTab === "badges") {
        const [bRes, sbRes, stuRes] = await Promise.all([
          sb.from("badges").select("*").eq("school_id", schoolId).order("created_at", { ascending: false }),
          sb.from("student_badges").select("*, badges(title_ar, description_ar, icon_key)").eq("school_id", schoolId).order("awarded_at", { ascending: false }),
          sb.from("school_memberships").select("user_id, users(platform_code, profiles(full_name_ar))").eq("school_id", schoolId).eq("role", "student").eq("membership_status", "active"),
        ]);
        const badges = bRes.data || [], awarded = sbRes.data || [], students = stuRes.data || [];
        const myBadges = isStudent ? awarded.filter((x) => x.student_user_id === uid) : awarded;

        $("mainView").innerHTML = `${headerHtml}
          ${isAdmin ? `
          <div class="grid-2" style="margin-bottom:16px;">
            <section class="card stack" style="border-color:var(--accent-teal-border);">
              <strong>إنشاء شارة تميز جديدة</strong>
              <form id="createBadgeF" class="stack">
                <input id="bgTitle" class="input" required placeholder="اسم الشارة (مثال: نجم الابتكار)" />
                <input id="bgDesc" class="input" placeholder="وصف قصير (اختياري)" />
                <select id="bgIcon" class="input">${BADGE_ICON_OPTS.map((ic) => `<option value="${ic.key}">${ic.label}</option>`).join("")}</select>
                <div id="bgMsg" hidden></div>
                <button type="submit" class="btn btn-primary btn-sm">إنشاء الشارة</button>
              </form>
            </section>
            <section class="card stack">
              <strong>منح شارة لطالب</strong>
              <form id="awardBadgeF" class="stack">
                <select id="awBadge" class="input" required ${badges.length ? "" : "disabled"}>${badges.length ? badges.map((b) => `<option value="${esc(b.id)}">${esc(b.title_ar)}</option>`).join("") : `<option value="">أنشئ شارة أولًا</option>`}</select>
                <select id="awStu" class="input" required ${students.length ? "" : "disabled"}>${students.length ? students.map((s) => `<option value="${esc(s.user_id)}">${esc(s.users?.profiles?.full_name_ar || "")} (${esc(s.users?.platform_code || "")})</option>`).join("") : `<option value="">لا يوجد طلاب</option>`}</select>
                <input id="awNote" class="input" placeholder="سبب التكريم (اختياري)" />
                <div id="awMsg" hidden></div>
                <button type="submit" class="btn btn-teal btn-sm" ${badges.length && students.length ? "" : "disabled"}>منح الشارة للطالب</button>
              </form>
            </section>
          </div>` : ""}

          ${isStudent ? `
          <section class="card stack" style="margin-bottom:16px;border-color:var(--accent-teal-border);">
            <strong>شاراتي المكتسبة (${myBadges.length})</strong>
            ${myBadges.length === 0 ? `<div class="text-xs muted">لم تحصل على شارات بعد — استمر في التميز والمشاركة!</div>` : `<div class="row" style="flex-wrap:wrap;gap:10px;">
              ${myBadges.map((a) => `<div class="badge-pill"><span class="feature-ico" style="width:36px;height:36px;">${renderBadgeIcon(a.badges?.icon_key)}</span><div><div>${esc(a.badges?.title_ar || "شارة")}</div>${a.note ? `<div class="text-xs muted">${esc(a.note)}</div>` : ""}</div></div>`).join("")}
            </div>`}
          </section>` : ""}

          <section class="card stack">
            <strong>${isStudent ? "أحدث التكريمات في المدرسة" : `الشارات الممنوحة (${awarded.length})`}</strong>
            ${awarded.length === 0 ? `<div class="text-xs muted">لا توجد شارات ممنوحة بعد.</div>` : `<div class="stack" style="gap:8px;">
              ${awarded.slice(0, 30).map((a) => {
                const st = students.find((x) => x.user_id === a.student_user_id);
                return `<div class="slot-card">
                  <div class="row"><span class="feature-ico" style="width:36px;height:36px;">${renderBadgeIcon(a.badges?.icon_key)}</span><div><strong>${esc(a.badges?.title_ar || "")}</strong> — ${esc(st?.users?.profiles?.full_name_ar || "طالب")}${a.note ? `<div class="text-xs muted">${esc(a.note)}</div>` : ""}</div></div>
                  <div class="row" style="gap:6px;"><span class="text-xs muted">${new Date(a.awarded_at).toLocaleDateString("ar-EG")}</span>${isAdmin ? `<button type="button" class="btn btn-danger btn-sm" data-del-aw="${esc(a.id)}">سحب</button>` : ""}</div>
                </div>`;
              }).join("")}
            </div>`}
          </section>`;

        bindTabs();
        if (isAdmin && $("createBadgeF")) {
          $("createBadgeF").addEventListener("submit", async (e) => {
            e.preventDefault();
            const { error } = await sb.from("badges").insert({
              school_id: schoolId, badge_type: "teacher_awarded", title_ar: $("bgTitle").value.trim(),
              description_ar: $("bgDesc").value.trim() || null, icon_key: $("bgIcon").value,
            });
            if (error) { $("bgMsg").className = "notice notice-danger"; $("bgMsg").textContent = error.message; $("bgMsg").hidden = false; return; }
            renderCommunityHub(schoolId, school, opts);
          });
          $("awardBadgeF").addEventListener("submit", async (e) => {
            e.preventDefault();
            const { error } = await sb.from("student_badges").insert({
              school_id: schoolId, badge_id: $("awBadge").value, student_user_id: $("awStu").value,
              awarded_by: uid, note: $("awNote").value.trim() || null,
            });
            if (error) { $("awMsg").className = "notice notice-danger"; $("awMsg").textContent = error.message; $("awMsg").hidden = false; return; }
            renderCommunityHub(schoolId, school, opts);
          });
          document.querySelectorAll("[data-del-aw]").forEach((b) => b.addEventListener("click", async () => { if (!confirm("متأكد إنك عايز تحذف؟ مش هتقدر ترجّعه.")) return; await must(sb.from("student_badges").delete().eq("id", b.getAttribute("data-del-aw"))); renderCommunityHub(schoolId, school, opts); }));
        }
        return;
      }

      // 3) معرض مشروعات الطلاب (تقييم النقاط حتى 10 نقاط بيد المدير والمساعد الإداري)
      if (STATE.communitySubTab === "projects") {
        const [pRes, stuMap] = await Promise.all([
          sb.from("student_projects").select("*").eq("school_id", schoolId).order("created_at", { ascending: false }),
          loadSchoolStudentsMap(schoolId),
        ]);
        const projects = pRes.data || [];
        const allFids = [...new Set(projects.flatMap((p) => Array.isArray(p.media_file_ids) ? p.media_file_ids : []))];
        const fmRes = allFids.length ? await sb.from("file_metadata").select("id, object_key, original_filename, mime_type").in("id", allFids) : { data: [] };
        const fmMap = new Map((fmRes.data || []).map((f) => [f.id, f]));
        const pendingCnt = projects.filter((p) => p.awarded_points === null || p.awarded_points === undefined).length;

        $("mainView").innerHTML = `${headerHtml}
          ${isStudent ? `
          <section class="card stack" style="margin-bottom:16px;border-color:var(--accent-teal-border);">
            <strong>نشر مشروع تطبيقي في المعرض (يُقيّم بواسطة المدير أو المساعد الإداري — حتى 10 نقاط)</strong>
            <form id="addProjF" class="stack">
              <input id="prTitle" class="input" required placeholder="عنوان المشروع *" />
              <textarea id="prDesc" class="input" required placeholder="اشرح فكرة المشروع والأدوات المستخدمة..."></textarea>
              <input id="prFile" type="file" accept="${ACCEPTED_EXT}" hidden />
              <div class="upload-zone" id="prDrop"><div class="text-xs muted" id="prDropTxt">أرفق صورة أو PDF أو فيديو للمشروع (اختياري)</div><span class="upload-zone-btn">اختيار ملف / صورة</span></div>
              <div id="prProg" class="progress-box" hidden><div class="row-between text-xs"><span id="prPSt">جارٍ الرفع...</span><strong class="mono" id="prPPct">0%</strong></div><div class="progress-track"><div class="progress-fill" id="prPFill"></div></div></div>
              <div id="prMsg" hidden></div>
              <button type="submit" class="btn btn-primary" id="prBtn">نشر المشروع في المعرض</button>
            </form>
          </section>` : ""}

          ${canGradeProjects ? `
          <div class="notice" style="margin-bottom:14px;">
            <div class="row-between">
              <span><strong>تقييم مشروعات الطلاب:</strong> يمكنك تحديد نقاط كل مشروع من <strong>0 إلى 10 نقاط</strong> وتُضاف فورًا لرصيد الطالب.</span>
              <span class="chip ${pendingCnt ? "chip-warn" : "chip-ok"}">${pendingCnt ? `${pendingCnt} بانتظار التقييم` : "تم تقييم الكل ✓"}</span>
            </div>
          </div>` : ""}

          <div class="grid-2">
            ${projects.length === 0 ? `<div class="notice" style="grid-column:1 / -1;">لا توجد مشروعات منشورة في المعرض بعد.</div>` : projects.map((p) => {
              const st = stuMap.get(p.student_user_id) || {};
              const fids = Array.isArray(p.media_file_ids) ? p.media_file_ids : [];
              const firstFm = fids.length ? fmMap.get(fids[0]) : null;
              const isImg = firstFm && fileTypeKey(firstFm.original_filename, firstFm.mime_type) === "image";
              const canDel = isAdmin || p.student_user_id === uid;
              const hasPts = p.awarded_points !== null && p.awarded_points !== undefined;
              const curPts = hasPts ? Number(p.awarded_points) : 10;
              return `<div class="file-card">
                ${isImg ? `<img loading="lazy" decoding="async" class="file-cover" data-cover-path="${esc(firstFm.object_key)}" hidden alt="صورة المشروع" />` : ""}
                <div class="file-card-body">
                  <div class="row-between">
                    <span class="chip chip-teal">${esc(st.full_name_ar || "طالب")}${st.platform_code ? ` · ${esc(st.platform_code)}` : ""}</span>
                    <div class="row" style="gap:4px;flex-wrap:wrap;">
                      <span class="chip ${hasPts ? "chip-ok" : "chip-warn"} mono">${hasPts ? `+${curPts} / 10 نقاط` : "بانتظار التقييم"}</span>
                      ${!p.is_published ? `<span class="chip chip-danger">مخفي</span>` : ""}
                    </div>
                  </div>
                  <strong style="font-size:1.05rem;">${esc(p.title)}</strong>
                  ${p.description ? `<div class="text-xs muted">${esc(p.description)}</div>` : ""}
                  <div class="row-between" style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border-subtle);">
                    ${firstFm ? `<div class="row" style="gap:6px;"><button type="button" class="btn btn-outline btn-sm" data-preview-path="${esc(firstFm.object_key)}" data-preview-name="${esc(firstFm.original_filename)}" data-preview-mime="${esc(firstFm.mime_type || "")}">${ICO.eye} عرض</button><button type="button" class="btn btn-primary btn-sm" data-dl-kind="other" data-dl-path="${esc(firstFm.object_key)}" data-dl-name="${esc(firstFm.original_filename)}">⬇ ${esc(fileTypeLabel(firstFm.original_filename, firstFm.mime_type))}</button></div>` : `<span class="text-xs muted">${new Date(p.created_at).toLocaleDateString("ar-EG")}</span>`}
                    <div class="row" style="gap:6px;">
                      ${isAdmin ? `<button type="button" class="btn btn-outline btn-sm" data-tog-pr="${esc(p.id)}" data-next-pub="${!p.is_published}">${p.is_published ? "إخفاء" : "إظهار"}</button>` : ""}
                      ${canDel ? `<button type="button" class="btn btn-danger btn-sm" data-del-pr="${esc(p.id)}">حذف</button>` : ""}
                    </div>
                  </div>
                  ${canGradeProjects ? `
                  <form class="proj-grade-form" data-pgid="${esc(p.id)}">
                    <span class="text-xs" style="font-weight:800;color:var(--accent-teal);">النقاط (0–10):</span>
                    <select class="input pg-pts" style="width:115px;min-height:36px;">
                      ${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((n) => `<option value="${n}" ${curPts === n ? "selected" : ""}>${n} / 10</option>`).join("")}
                    </select>
                    <button type="submit" class="btn btn-teal btn-sm pg-btn">${hasPts ? "تعديل النقاط" : "اعتماد النقاط"}</button>
                  </form>` : ""}
                </div>
              </div>`;
            }).join("")}
          </div>`;

        bindTabs(); bindDownloadButtons(); hydrateSignedImages();
        if (isStudent && $("addProjF")) {
          $("prDrop").addEventListener("click", () => $("prFile").click());
          $("prFile").addEventListener("change", () => { const f = $("prFile").files[0]; if (f) { $("prDrop").classList.add("has-file"); $("prDropTxt").textContent = `${f.name} (${formatBytes(f.size)})`; } });
          $("addProjF").addEventListener("submit", async (e) => {
            e.preventDefault();
            const btn = $("prBtn"), msg = $("prMsg"); btn.disabled = true; msg.hidden = true;
            try {
              const mediaIds = [], file = $("prFile").files[0];
              if (file) {
                $("prProg").hidden = false;
                const objPath = `${schoolId}/projects/${uid}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${(file.name.split(".").pop() || "bin").replace(/[^a-zA-Z0-9]/g, "")}`;
                const { mimeType } = await uploadFileResumable({ file, objectPath: objPath, onStatus: (t) => { $("prPSt").textContent = t; }, onProgress: (p) => { $("prPFill").style.width = `${p}%`; $("prPPct").textContent = `${p}%`; } });
                const { data: fm, error: fmE } = await sb.from("file_metadata").insert({
                  school_id: schoolId, storage_provider: "supabase", bucket: "applix-files", object_key: objPath,
                  original_filename: file.name, mime_type: mimeType, size_bytes: file.size, owner_context: "student_project", uploaded_by: uid, is_deleted: false,
                }).select("id").single();
                if (fmE) throw fmE;
                mediaIds.push(fm.id);
              }
              const { error } = await sb.from("student_projects").insert({
                school_id: schoolId, student_user_id: uid, title: $("prTitle").value.trim(),
                description: $("prDesc").value.trim() || null, media_file_ids: mediaIds, is_published: true,
              });
              if (error) throw error;
              showToast("تم نشر المشروع بنجاح وسيظهر للمدير والمساعد لتحديد النقاط.");
              renderCommunityHub(schoolId, school, opts);
            } catch (err) { msg.className = "notice notice-danger"; msg.textContent = err.message; msg.hidden = false; btn.disabled = false; }
          });
        }
        if (canGradeProjects) {
          document.querySelectorAll(".proj-grade-form").forEach((f) => f.addEventListener("submit", async (e) => {
            e.preventDefault();
            const pid = f.getAttribute("data-pgid"), pts = parseInt(f.querySelector(".pg-pts").value, 10), btn = f.querySelector(".pg-btn");
            btn.disabled = true; btn.textContent = "جارٍ الحفظ...";
            try {
              const { error } = await sb.rpc("grade_student_project", { p_project_id: pid, p_points: pts });
              if (error) throw error;
              CACHE.studentsDir.loadedAt = 0;
              showToast(`تم منح ${pts} نقطة للمشروع بنجاح.`);
              renderCommunityHub(schoolId, school, opts);
            } catch (err) {
              showToast(err.message || "تعذر حفظ نقاط المشروع.", true);
              btn.disabled = false; btn.textContent = "اعتماد النقاط";
            }
          }));
        }
        document.querySelectorAll("[data-tog-pr]").forEach((b) => b.addEventListener("click", async () => { await must(sb.from("student_projects").update({ is_published: b.getAttribute("data-next-pub") === "true" }).eq("id", b.getAttribute("data-tog-pr"))); renderCommunityHub(schoolId, school, opts); }));
        document.querySelectorAll("[data-del-pr]").forEach((b) => b.addEventListener("click", async () => { if (!confirm("حذف هذا المشروع؟")) return; await must(sb.from("student_projects").delete().eq("id", b.getAttribute("data-del-pr"))); renderCommunityHub(schoolId, school, opts); }));
        return;
      }

      // 4) تقييم المدرسين
      const [tRes, evRes] = await Promise.all([
        sb.from("school_memberships").select("id, users(platform_code, profiles(full_name_ar))").eq("school_id", schoolId).eq("role", "teacher").eq("membership_status", "active"),
        isAdmin
          ? sb.from("teacher_evaluations").select("*").eq("school_id", schoolId).order("created_at", { ascending: false })
          : sb.from("teacher_evaluations").select("*").eq("school_id", schoolId).eq("student_user_id", uid),
      ]);
      const teachers = tRes.data || [], evals = evRes.data || [];

      if (isStudent) {
        $("mainView").innerHTML = `${headerHtml}
          <section class="card stack">
            <strong>تقييم مدرسي المدرسة (سري لمدير المدرسة فقط)</strong>
            ${teachers.length === 0 ? `<div class="text-xs muted">لا يوجد مدرسون مسجلون في المدرسة حاليًا.</div>` : teachers.map((t) => {
              const prev = evals.find((e) => e.teacher_membership_id === t.id);
              const r = prev?.ratings || {};
              return `<form class="notice stack eval-form" data-etid="${esc(t.id)}" style="background:var(--bg-elevated);border-color:var(--border-subtle);">
                <div class="row-between"><strong>أ. ${esc(t.users?.profiles?.full_name_ar || "مدرس")}</strong>${prev ? `<span class="chip chip-ok">تم التقييم ✓</span>` : `<span class="chip chip-warn">غير مقيّم</span>`}</div>
                <div class="grid-3">
                  <div class="field" style="margin:0;"><label class="field-label text-xs">جودة الشرح (1-5)</label><select class="input ev-exp">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${(r.explanation || 5) == n ? "selected" : ""}>${n} من 5</option>`).join("")}</select></div>
                  <div class="field" style="margin:0;"><label class="field-label text-xs">التفاعل والمساعدة</label><select class="input ev-int">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${(r.interaction || 5) == n ? "selected" : ""}>${n} من 5</option>`).join("")}</select></div>
                  <div class="field" style="margin:0;"><label class="field-label text-xs">الالتزام والانضباط</label><select class="input ev-com">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${(r.commitment || 5) == n ? "selected" : ""}>${n} من 5</option>`).join("")}</select></div>
                </div>
                <input class="input ev-cmt" value="${esc(prev?.comment || "")}" placeholder="ملاحظة أو اقتراح بنّاء (اختياري)..." />
                <button type="submit" class="btn btn-teal btn-sm">${prev ? "تحديث التقييم" : "إرسال التقييم"}</button>
              </form>`;
            }).join("")}
          </section>`;
        bindTabs();
        document.querySelectorAll(".eval-form").forEach((f) => f.addEventListener("submit", async (e) => {
          e.preventDefault();
          const btn = f.querySelector("button[type=submit]"); btn.disabled = true;
          const { error } = await sb.from("teacher_evaluations").upsert({
            school_id: schoolId, teacher_membership_id: f.getAttribute("data-etid"), student_user_id: uid,
            ratings: { explanation: Number(f.querySelector(".ev-exp").value), interaction: Number(f.querySelector(".ev-int").value), commitment: Number(f.querySelector(".ev-com").value) },
            comment: f.querySelector(".ev-cmt").value.trim() || null,
          }, { onConflict: "school_id,teacher_membership_id,student_user_id" });
          if (error) { showToast(error.message, true); btn.disabled = false; return; }
          renderCommunityHub(schoolId, school, opts);
        }));
      } else {
        $("mainView").innerHTML = `${headerHtml}
          <section class="card stack">
            <strong>تقرير تقييمات المدرسين (${evals.length} تقييم)</strong>
            ${teachers.length === 0 ? `<div class="text-xs muted">لا يوجد مدرسون مسجلون بعد.</div>` : teachers.map((t) => {
              const tEvs = evals.filter((e) => e.teacher_membership_id === t.id);
              const avg = (k) => tEvs.length ? (tEvs.reduce((s, e) => s + Number(e.ratings?.[k] || 0), 0) / tEvs.length).toFixed(1) : "—";
              const comments = tEvs.map((e) => e.comment).filter(Boolean);
              return `<div class="notice stack" style="background:var(--bg-elevated);border-color:var(--border-subtle);">
                <div class="row-between"><strong>أ. ${esc(t.users?.profiles?.full_name_ar || "مدرس")} <span class="mono text-xs muted">${esc(t.users?.platform_code || "")}</span></strong><span class="chip chip-teal">${tEvs.length} تقييم</span></div>
                <div class="row" style="flex-wrap:wrap;gap:8px;">
                  <span class="chip chip-ok">الشرح: ${avg("explanation")}</span>
                  <span class="chip chip-blue">التفاعل: ${avg("interaction")}</span>
                  <span class="chip chip-warn">الالتزام: ${avg("commitment")}</span>
                </div>
                ${comments.length ? `<details><summary class="text-xs" style="cursor:pointer;font-weight:700;color:var(--accent-teal);">ملاحظات الطلاب (${comments.length})</summary><div class="stack" style="margin-top:8px;gap:6px;">${comments.map((c) => `<div class="text-xs muted">• ${esc(c)}</div>`).join("")}</div></details>` : ""}
              </div>`;
            }).join("")}
          </section>`;
        bindTabs();
      }
    }

    // =========================================================================
    // 4. نظام الاختبارات (المرحلة 5)
    // =========================================================================
    async function prepareExamFileAttachments(file, onStatus) {
      const name = file.name || "exam.pdf";
      const ext = name.split(".").pop().toLowerCase();
      const mime = guessMimeType(name, file.type);

      // 1) Image
      if (mime.startsWith("image/") || ["png", "jpg", "jpeg", "webp"].includes(ext)) {
        const { dataUrl } = await compressImageToBlob(file, 1400, true);
        return [{ name, mime_type: "image/jpeg", base64: dataUrl.split(",")[1] || "" }];
      }

      // 2) PDF <= 3.5MB -> send natively to Gemini Vision PDF
      if (ext === "pdf" || mime === "application/pdf") {
        if (file.size <= 3.5 * 1024 * 1024) {
          const { base64 } = await readFileAsBase64(file);
          return [{ name, mime_type: "application/pdf", base64 }];
        }
        // Larger PDF: try text extraction; if scanned (CamScanner), render up to 4 pages as crisp JPEGs!
        if (onStatus) onStatus("ملف الامتحان كبير — جارٍ قراءة الصفحات...");
        if (!window.pdfjsLib) await loadLib("pdfjs");
        const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
        const chunks = [];
        const maxP = Math.min(pdf.numPages, 15);
        for (let p = 1; p <= maxP; p++) {
          const page = await pdf.getPage(p);
          const content = await page.getTextContent();
          chunks.push(content.items.map((it) => it.str).join(" "));
        }
        const txt = chunks.join("\n").trim();
        const meaningful = txt.replace(/scanned\s*(by|with)?\s*camscanner/gi, "").replace(/camscanner/gi, "").replace(/[\d\s\-_•.,:;()\[\]\/\\]+/g, "");
        if (meaningful.length >= 120) {
          return [{ name, mime_type: "text/plain", extracted_text: txt.slice(0, 18000) }];
        }
        const imgs = [];
        const pagesToScan = Math.min(pdf.numPages, 4);
        for (let p = 1; p <= pagesToScan; p++) {
          if (onStatus) onStatus(`جارٍ تحويل صفحة ${p} من ${pagesToScan} بالرؤية الذكية...`);
          const att = await renderPdfPageAsAttachment(pdf, p, name, file.size);
          imgs.push({ name: att.name, mime_type: "image/jpeg", base64: att.base64 });
        }
        return imgs;
      }

      // 3) Word (.docx)
      if (ext === "docx") {
        if (!window.mammoth) await loadLib("mammoth");
        const res = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        const txt = String(res.value || "").trim();
        if (!txt) throw new Error("لم يتم العثور على نص داخل ملف Word.");
        return [{ name, mime_type: "text/plain", extracted_text: txt.slice(0, 18000) }];
      }

      throw new Error("الصيغ المدعومة لتحويل الامتحان: PDF، صور الامتحان (JPG/PNG)، أو Word (.docx).");
    }

    async function uploadQuestionImage(schoolId, scopeKey, file) {
      const { blob, mime, ext } = await compressImageToBlob(file, 1280, true);
      const objPath = `${schoolId}/exam-images/${scopeKey}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${ext}`;
      const { error } = await sb.storage.from("applix-files").upload(objPath, blob, { upsert: true, contentType: mime, cacheControl: "31536000" });
      if (error) throw error;
      return objPath;
    }

    function openQuestionImageLightbox(srcUrl, caption = "صورة السؤال") {
      const modal = $("filePreviewModal");
      if (!modal || !srcUrl) return;
      modal.hidden = false;
      modal.innerHTML = `
        <div class="preview-topbar">
          <div class="row" style="min-width:0;gap:8px;">
            <button type="button" class="ai-icon-act" id="qImgLbClose" title="إغلاق">×</button>
            <div class="preview-title">${esc(caption)}</div>
          </div>
        </div>
        <div class="preview-stage" style="justify-content:center;">
          <img src="${esc(srcUrl)}" class="preview-media" alt="${esc(caption)}" />
        </div>`;
      const closeLb = () => { modal.hidden = true; modal.innerHTML = ""; };
      $("qImgLbClose").addEventListener("click", closeLb);
      modal.onclick = (ev) => { if (ev.target === modal) closeLb(); };
    }

    const DIFF_LABELS = { easy: "سهل", medium: "متوسط", hard: "متقدم" };

    async function renderExamQuestionBuilder(schoolId, school, examId, opts) {
      $("mainView").innerHTML = skeletonHtml(3, false);
      const [exRes, qRes, bankRes, cur] = await Promise.all([
        sb.from("exams").select("*").eq("id", examId).single(),
        sb.from("exam_questions").select("*, exam_options(*)").eq("exam_id", examId).eq("is_active", true).order("sort_order").order("id"),
        sb.from("question_bank").select("*").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(300).then((r) => r).catch(() => ({ data: null, error: true })),
        loadCurriculum(schoolId),
      ]);
      const exam = exRes.data; if (!exam) { STATE.activeExamBuilderId = null; return render(); }
      const questions = qRes.data || [], totalMarks = questions.reduce((s, q) => s + Number(q.marks || 0), 0), isOfficial = exam.exam_type === "official";
      const bankReady = !bankRes?.error && Array.isArray(bankRes?.data);
      const allBank = bankReady ? bankRes.data : [];
      const subBank = exam.subject_id ? allBank.filter((b) => b.subject_id === exam.subject_id) : allBank;
      const existingTexts = new Set(questions.map((q) => String(q.question_text || "").trim().toLowerCase()));
      const subName = cur.subjects.find((s) => s.id === exam.subject_id)?.name_ar || "المادة";
      let pendingManualImgFile = null;

      $("mainView").innerHTML = `
        <div class="row-between" style="margin-bottom:14px;">
          <button type="button" class="btn btn-outline btn-sm" id="backExL">← قائمة الاختبارات</button>
          <span class="chip ${exam.status === "published" ? "chip-ok" : exam.status === "cancelled" ? "chip-danger" : "chip-warn"}">${esc(EXAM_STATUS_LABELS[exam.status] || exam.status)}</span>
        </div>
        <section class="card stack" style="margin-bottom:16px;border-color:var(--accent-teal-border);">
          <div class="row-between">
            <div><span class="chip ${isOfficial ? "chip-warn" : "chip-blue"}">${isOfficial ? "اختبار رسمي محمي (مراقبة خروج الشاشة)" : "اختبار تدريبي"}</span><h1 style="margin:6px 0 2px;font-size:1.3rem;">${esc(exam.title)}</h1><div class="text-xs muted">${esc(subName)} · ${exam.duration_minutes} د · ${exam.max_attempts} محاولة · ${questions.length} سؤال · ${totalMarks} درجة</div></div>
            <div class="row" style="gap:6px;flex-wrap:wrap;">
              ${exam.status !== "published" ? `<button type="button" class="btn btn-teal btn-sm" id="pubExBtn">${isOfficial ? "اعتماد ونشر" : "نشر"}</button>` : `<button type="button" class="btn btn-danger btn-sm" id="canExBtn">إلغاء النشر</button>`}
              <button type="button" class="btn btn-outline btn-sm" id="vResB">${ICO.activity} النتائج والتحليل</button>
            </div>
          </div>
          <div id="exPubMsg" hidden></div>
        </section>

        <section class="card card-gold stack" style="margin-bottom:16px;">
          <div class="row-between">
            <strong style="color:#fbbf24;display:flex;align-items:center;gap:8px;">${ICO.spark} تحويل امتحان PDF / صورة / Word إلى اختبار تفاعلي تلقائيًا</strong>
            <span class="chip chip-teal">اختياري + صح وخطأ + حل تلقائي</span>
          </div>
          <div class="text-xs muted">ارفع ملف الامتحان وسيتولى APPLIX AI استخراج الأسئلة وحلّها تلقائيًا لتراجعها وتعدّلها وتعتمدها بضغطة زر — وتظهر للطالب سؤالًا بسؤال.</div>
          <form id="aiPdfExamForm" class="stack">
            <input id="aiPdfExamFile" type="file" accept=".pdf,.docx,image/*" hidden />
            <div class="upload-zone" id="aiPdfExamDrop">
              <div class="text-xs muted" id="aiPdfExamDropTxt">اضغط لاختيار ملف الامتحان (PDF / صورة ورقة الامتحان / Word)</div>
              <span class="upload-zone-btn">${ICO.upload} اختيار ملف الامتحان</span>
            </div>
            <input id="aiPdfExamNotes" class="input" placeholder="ملاحظة اختيارية للمحرك (مثال: استخرج أول 15 سؤال فقط أو اجعل كل سؤال بدرجتين)" />
            <div id="aiPdfExamFeedback" hidden></div>
            <button type="submit" class="btn btn-gold" id="aiPdfExamBtn">${ICO.spark} تحويل الامتحان إلى نموذج تفاعلي الآن</button>
          </form>
        </section>

        <div id="aiMcqPreviewBox" class="card stack" style="margin-bottom:16px;border-color:var(--accent-teal);" hidden></div>

        <details class="card stack" style="margin-bottom:16px;border-color:rgba(124,92,255,.42);" id="bankPullPanel">
          <summary style="font-weight:900;cursor:pointer;color:#c4b5fd;display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="display:inline-flex;align-items:center;gap:8px;">${ICO.layers} السحب من بنك أسئلة «${esc(subName)}» (${subBank.length} سؤال متاح)</span>
            <span class="chip chip-teal mono">بنك المدرسة: ${allBank.length}</span>
          </summary>
          <div class="stack" style="margin-top:12px;">
            ${!bankReady ? `<div class="notice notice-warn">شغّل ملف <strong>phase3-1-images-bank.sql</strong> في Supabase لتفعيل بنك الأسئلة والصور داخل الأسئلة.</div>` : `
            <div class="row-between" style="flex-wrap:wrap;gap:8px;">
              <div class="row" style="gap:6px;flex-wrap:wrap;flex:1;">
                <input id="bpSearch" class="input" type="search" style="max-width:220px;min-height:36px;" placeholder="بحث في بنك الأسئلة..." />
                <select id="bpScope" class="input" style="max-width:170px;min-height:36px;">
                  <option value="sub">أسئلة نفس المادة (${subBank.length})</option>
                  <option value="all">كل مواد المدرسة (${allBank.length})</option>
                </select>
                <select id="bpDiff" class="input" style="max-width:120px;min-height:36px;">
                  <option value="all">كل المستويات</option>
                  <option value="easy">سهل</option>
                  <option value="medium">متوسط</option>
                  <option value="hard">متقدم</option>
                </select>
              </div>
              <div class="row" style="gap:6px;flex-wrap:wrap;">
                <input id="bpRandCnt" class="input mono" type="number" min="1" max="30" value="5" style="width:66px;min-height:36px;text-align:center;" />
                <button type="button" class="btn btn-teal btn-sm" id="bpRandPullBtn">${ICO.bolt} سحب عشوائي</button>
                <button type="button" class="btn btn-primary btn-sm" id="bpPullSelBtn">${ICO.check} إضافة المختار</button>
              </div>
            </div>
            <div id="bpListWrap" class="stack" style="max-height:340px;overflow-y:auto;"></div>`}
          </div>
        </details>

        <details class="card stack" style="margin-bottom:16px;border-color:var(--accent-teal-border);" id="aiMcqPanel">
          <summary style="font-weight:900;cursor:pointer;color:var(--accent-teal);display:flex;align-items:center;gap:8px;">${ICO.spark} أو توليد أسئلة جديدة من موضوع درس (APPLIX AI)</summary>
          <form id="aiMcqForm" class="stack" style="margin-top:12px;">
            <textarea id="aiMcqTopic" class="input" required placeholder="اكتب عنوان الدرس أو الصق فقرة من المذكرة لتوليد أسئلة اختيار من متعدد منها..."></textarea>
            <div class="grid-3">
              <div class="field" style="margin:0;"><label class="field-label text-xs" for="aiMcqCount">عدد الأسئلة</label><select id="aiMcqCount" class="input"><option value="3">3 أسئلة</option><option value="5" selected>5 أسئلة</option><option value="8">8 أسئلة</option><option value="10">10 أسئلة</option></select></div>
              <div class="field" style="margin:0;"><label class="field-label text-xs" for="aiMcqDiff">مستوى الصعوبة</label><select id="aiMcqDiff" class="input"><option value="easy">سهل</option><option value="medium" selected>متوسط</option><option value="hard">متقدم</option></select></div>
              <div class="field" style="margin:0;"><label class="field-label text-xs" for="aiMcqLang">لغة الأسئلة</label><select id="aiMcqLang" class="input"><option value="ar" selected>العربية</option><option value="en">English</option></select></div>
            </div>
            <div id="aiMcqFeedback" hidden></div>
            <button type="submit" class="btn btn-teal" id="aiMcqGenBtn">${ICO.spark} توليد الأسئلة بالذكاء الاصطناعي</button>
          </form>
        </details>

        <details class="card stack" style="margin-bottom:16px;">
          <summary style="font-weight:800;cursor:pointer;">إضافة سؤال يدويًا (اختياري أو صح وخطأ + إرفاق صورة)</summary>
          <form id="addQF" class="stack" style="margin-top:12px;">
            <div class="grid-3">
              <select id="qTypeSel" class="input"><option value="mcq">اختيار من متعدد (MCQ)</option><option value="tf">صح وخطأ (True/False)</option></select>
              <input id="qText" class="input" required placeholder="نص السؤال *" />
              <input id="qMarks" class="input mono" type="number" min="0.5" step="0.5" value="1" required />
            </div>
            <div class="qimg-picker-row">
              <img id="qManImgPrev" class="exam-q-img-thumb" hidden alt="معاينة صورة السؤال" />
              <label class="btn btn-outline btn-sm" for="qManImgIn" style="cursor:pointer;">${ICO.camera} إرفاق صورة للسؤال (دائرة / رسم / كود)<input type="file" id="qManImgIn" accept="image/*" hidden /></label>
              <button type="button" class="btn btn-danger btn-sm" id="qManImgClr" hidden>إزالة الصورة</button>
              <span class="text-xs muted" id="qManImgLbl">اختياري — تظهر للطالب بوضوح فوق الاختيارات</span>
            </div>
            <div class="grid-2" id="qOptsGrid">
              <input id="opt0" class="input" required placeholder="أ *" />
              <input id="opt1" class="input" required placeholder="ب *" />
              <input id="opt2" class="input" placeholder="ج (اختياري)" />
              <input id="opt3" class="input" placeholder="د (اختياري)" />
            </div>
            <div class="row-between" style="flex-wrap:wrap;gap:8px;">
              <select id="qCor" class="input" style="flex:1;min-width:190px;"><option value="0">الإجابة الصحيحة: أ</option><option value="1">الإجابة الصحيحة: ب</option><option value="2">الإجابة الصحيحة: ج</option><option value="3">الإجابة الصحيحة: د</option></select>
              ${bankReady ? `<label class="checkbox-row"><input type="checkbox" id="qSaveBankChk" checked /> حفظ نسخة في بنك الأسئلة</label>` : ""}
            </div>
            <div id="qMsg" hidden></div>
            <button type="submit" class="btn btn-primary" id="addQB">حفظ السؤال</button>
          </form>
        </details>

        <section class="card stack">
          <div class="row-between">
            <strong>الأسئلة المعتمدة في الاختبار (${questions.length})</strong>
            ${questions.length && bankReady ? `<button type="button" class="btn btn-outline btn-sm" id="saveAllToBankBtn">${ICO.layers} حفظ كل الأسئلة في البنك</button>` : ""}
          </div>
          <input type="file" id="qInlineImgIn" accept="image/*" hidden />
          ${questions.map((q, i) => {
            const sortedOpts = (q.exam_options || []).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
            return `<div class="notice stack" style="background:var(--bg-elevated);border-color:var(--border-subtle);">
              <div class="row-between">
                <strong style="flex:1;min-width:180px;">س${i + 1}: ${esc(q.question_text)} <span class="chip chip-teal">${q.marks} د</span></strong>
                <div class="row" style="gap:5px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-outline btn-sm" data-qimg="${esc(q.id)}" title="إرفاق أو تغيير صورة السؤال">${ICO.camera} ${q.image_path ? "تغيير الصورة" : "إضافة صورة"}</button>
                  ${bankReady ? `<button type="button" class="btn btn-outline btn-sm" data-q2bank="${i}" title="حفظ نسخة في بنك الأسئلة">${ICO.layers} للبنك</button>` : ""}
                  <button type="button" class="btn btn-danger btn-sm" data-dq="${esc(q.id)}">حذف</button>
                </div>
              </div>
              ${q.image_path ? `<div class="exam-q-img-wrap" data-qimg-zoom="1"><img loading="lazy" decoding="async" data-cover-path="${esc(q.image_path)}" hidden alt="صورة السؤال" /><span class="text-xs muted">اضغط لتكبير الصورة</span></div>` : ""}
              <div class="grid-2" style="gap:6px;">${sortedOpts.map((o) => `<div class="chip ${o.is_correct ? "chip-ok" : ""}" style="justify-content:flex-start;border-radius:9px;">${o.is_correct ? "✓ " : "• "}${esc(o.option_text)}</div>`).join("")}</div>
            </div>`;
          }).join("") || `<div class="text-xs muted">لا توجد أسئلة بعد — ارفع ملف امتحان PDF، أو اسحب من بنك الأسئلة، أو أضف أسئلة يدويًا.</div>`}
        </section>`;

      hydrateSignedImages();
      document.querySelectorAll("[data-qimg-zoom]").forEach((box) => box.addEventListener("click", () => {
        const im = box.querySelector("img");
        if (im?.src) openQuestionImageLightbox(im.src, "صورة السؤال");
      }));

      $("backExL").addEventListener("click", () => { STATE.activeExamBuilderId = null; STATE.aiGeneratedMcqs = []; render(); });

      // Manual Question Image Picker
      if ($("qManImgIn")) {
        $("qManImgIn").addEventListener("change", async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            pendingManualImgFile = f;
            const { dataUrl } = await compressImageToBlob(f, 800, true);
            $("qManImgPrev").src = dataUrl; $("qManImgPrev").hidden = false;
            $("qManImgClr").hidden = false;
            $("qManImgLbl").textContent = `${f.name} — جاهز للحفظ مع السؤال`;
          } catch (err) { showToast("تعذر قراءة الصورة: " + err.message, true); }
        });
        $("qManImgClr").addEventListener("click", () => {
          pendingManualImgFile = null;
          $("qManImgIn").value = "";
          $("qManImgPrev").hidden = true;
          $("qManImgClr").hidden = true;
          $("qManImgLbl").textContent = "اختياري — تظهر للطالب بوضوح فوق الاختيارات";
        });
      }

      // Inline attach/update image for existing question
      let inlineTargetQId = null;
      document.querySelectorAll("[data-qimg]").forEach((b) => b.addEventListener("click", () => {
        inlineTargetQId = b.getAttribute("data-qimg");
        $("qInlineImgIn").value = "";
        $("qInlineImgIn").click();
      }));
      if ($("qInlineImgIn")) {
        $("qInlineImgIn").addEventListener("change", async (e) => {
          const f = e.target.files?.[0];
          if (!f || !inlineTargetQId) return;
          showToast("جارٍ رفع صورة السؤال...");
          try {
            const imgPath = await uploadQuestionImage(schoolId, examId, f);
            const { error } = await sb.from("exam_questions").update({ image_path: imgPath }).eq("id", inlineTargetQId);
            if (error) {
              if (/column|image_path/i.test(String(error.message || ""))) throw new Error("شغّل ملف phase3-1-images-bank.sql أولًا في Supabase لتفعيل الصور داخل الأسئلة.");
              throw error;
            }
            showToast("تم حفظ صورة السؤال بنجاح.");
            renderExamQuestionBuilder(schoolId, school, examId, opts);
          } catch (err) { showToast(err.message || "تعذر رفع الصورة.", true); }
        });
      }

      // Save question(s) into Subject Question Bank
      const saveQuestionsToBank = async (qItems) => {
        const rows = qItems.map((q) => {
          const sOpts = (q.exam_options || []).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
          const optsArr = sOpts.map((o) => o.option_text);
          const corIdx = Math.max(0, sOpts.findIndex((o) => o.is_correct));
          return {
            school_id: schoolId,
            subject_id: exam.subject_id || null,
            grade_id: exam.grade_id || null,
            question_text: q.question_text,
            question_type: optsArr.length <= 2 ? "tf" : "mcq",
            options: optsArr,
            correct_index: corIdx,
            marks: Number(q.marks) || 1,
            difficulty: "medium",
            image_path: q.image_path || null,
            created_by: STATE.session.user.id,
          };
        }).filter((r) => r.question_text && r.options.length >= 2);
        if (!rows.length) return showToast("لا توجد أسئلة صالحة للحفظ.", true);
        const { error } = await sb.from("question_bank").insert(rows);
        if (error) throw error;
        showToast(`تم حفظ ${rows.length} سؤال في بنك الأسئلة بنجاح.`);
        renderExamQuestionBuilder(schoolId, school, examId, opts);
      };

      document.querySelectorAll("[data-q2bank]").forEach((b) => b.addEventListener("click", async () => {
        const q = questions[Number(b.getAttribute("data-q2bank"))];
        if (!q) return;
        b.disabled = true;
        try { await saveQuestionsToBank([q]); } catch (err) { showToast(err.message || "تعذر الحفظ في البنك.", true); b.disabled = false; }
      }));
      if ($("saveAllToBankBtn")) {
        $("saveAllToBankBtn").addEventListener("click", async () => {
          const btn = $("saveAllToBankBtn"); btn.disabled = true; btn.textContent = "جارٍ الحفظ...";
          try { await saveQuestionsToBank(questions); } catch (err) { showToast(err.message || "تعذر الحفظ في البنك.", true); btn.disabled = false; btn.innerHTML = `${ICO.layers} حفظ كل الأسئلة في البنك`; }
        });
      }

      // Bank Pull Panel logic
      if (bankReady && $("bpListWrap")) {
        const getBankFiltered = () => {
          const q = ($("bpSearch")?.value || "").trim().toLowerCase();
          const sc = $("bpScope")?.value || "sub";
          const df = $("bpDiff")?.value || "all";
          const base = sc === "sub" ? subBank : allBank;
          return base.filter((b) =>
            (df === "all" || (b.difficulty || "medium") === df) &&
            (!q || String(b.question_text || "").toLowerCase().includes(q))
          );
        };
        const renderBankList = () => {
          const list = getBankFiltered();
          if (!list.length) {
            $("bpListWrap").innerHTML = `<div class="text-xs muted" style="text-align:center;padding:14px;">لا توجد أسئلة في البنك مطابقة للفلتر. يمكنك إضافة أسئلة من تبويب «بنك الأسئلة» أو حفظ أسئلة أي اختبار هنا.</div>`;
            return;
          }
          $("bpListWrap").innerHTML = list.slice(0, 60).map((b) => {
            const already = existingTexts.has(String(b.question_text || "").trim().toLowerCase());
            const bOpts = Array.isArray(b.options) ? b.options : [];
            return `<label class="bank-q-card" style="cursor:pointer;${already ? "opacity:.6;" : ""}">
              <div class="row-between">
                <div class="row" style="gap:8px;min-width:0;">
                  <input type="checkbox" class="bp-chk" value="${esc(b.id)}" ${already ? "disabled" : ""} style="width:18px;height:18px;accent-color:var(--accent-teal);flex-shrink:0;" />
                  <strong style="font-size:.88rem;">${esc(b.question_text)}</strong>
                </div>
                <div class="row" style="gap:5px;flex-shrink:0;">
                  ${b.image_path ? `<span class="chip chip-teal">صورة</span>` : ""}
                  <span class="chip chip-blue">${esc(DIFF_LABELS[b.difficulty] || "متوسط")}</span>
                  <span class="chip">${b.marks || 1} د</span>
                  ${already ? `<span class="chip chip-ok">مضاف ✓</span>` : ""}
                </div>
              </div>
              <div class="text-xs muted">${bOpts.map((o, oi) => oi === b.correct_index ? `✓ ${esc(o)}` : esc(o)).join(" · ")}</div>
            </label>`;
          }).join("");
        };
        renderBankList();
        $("bpSearch").addEventListener("input", debounce(renderBankList, 160));
        $("bpScope").addEventListener("change", renderBankList);
        $("bpDiff").addEventListener("change", renderBankList);

        const importBankItemsToExam = async (items) => {
          if (!items.length) return showToast("اختر سؤالًا واحدًا على الأقل من البنك.", true);
          let orderBase = questions.length;
          for (const b of items) {
            const cleanOpts = (Array.isArray(b.options) ? b.options : []).map((t) => String(t || "").trim()).filter(Boolean);
            if (!b.question_text || cleanOpts.length < 2) continue;
            orderBase += 1;
            const qPayload = { exam_id: examId, question_text: b.question_text, marks: Number(b.marks) || 1, sort_order: orderBase, is_active: true };
            if (b.image_path) qPayload.image_path = b.image_path;
            const { data: qc, error: qE } = await sb.from("exam_questions").insert(qPayload).select("id").single();
            if (qE) throw qE;
            const safeCor = Math.min(cleanOpts.length - 1, Math.max(0, Number(b.correct_index) || 0));
            const { error: oE } = await sb.from("exam_options").insert(cleanOpts.map((t, oi) => ({ question_id: qc.id, option_text: t, is_correct: oi === safeCor, sort_order: oi + 1 })));
            if (oE) throw oE;
          }
          showToast(`تم سحب وإضافة ${items.length} سؤال من بنك الأسئلة إلى الاختبار بنجاح.`);
          renderExamQuestionBuilder(schoolId, school, examId, opts);
        };

        $("bpPullSelBtn").addEventListener("click", async () => {
          const ids = new Set(Array.from(document.querySelectorAll(".bp-chk:checked")).map((x) => x.value));
          const picked = allBank.filter((b) => ids.has(b.id));
          $("bpPullSelBtn").disabled = true;
          try { await importBankItemsToExam(picked); } catch (err) { showToast(err.message || "تعذر السحب.", true); $("bpPullSelBtn").disabled = false; }
        });

        $("bpRandPullBtn").addEventListener("click", async () => {
          const need = Math.max(1, Math.min(30, parseInt($("bpRandCnt").value, 10) || 5));
          const pool = getBankFiltered().filter((b) => !existingTexts.has(String(b.question_text || "").trim().toLowerCase()));
          if (!pool.length) return showToast("لا توجد أسئلة جديدة غير مضافة في البنك لهذا الفلتر.", true);
          const picked = shuffleArray(pool).slice(0, need);
          $("bpRandPullBtn").disabled = true;
          try { await importBankItemsToExam(picked); } catch (err) { showToast(err.message || "تعذر السحب العشوائي.", true); $("bpRandPullBtn").disabled = false; }
        });
      }

      // Toggle Manual MCQ vs True/False
      $("qTypeSel").addEventListener("change", () => {
        const isTf = $("qTypeSel").value === "tf";
        if (isTf) {
          $("opt0").value = "صح"; $("opt1").value = "خطأ"; $("opt2").value = ""; $("opt3").value = "";
          $("opt2").hidden = true; $("opt3").hidden = true;
          $("qCor").innerHTML = `<option value="0">الإجابة الصحيحة: صح</option><option value="1">الإجابة الصحيحة: خطأ</option>`;
        } else {
          $("opt0").value = ""; $("opt1").value = ""; $("opt2").hidden = false; $("opt3").hidden = false;
          $("qCor").innerHTML = `<option value="0">الإجابة الصحيحة: أ</option><option value="1">الإجابة الصحيحة: ب</option><option value="2">الإجابة الصحيحة: ج</option><option value="3">الإجابة الصحيحة: د</option>`;
        }
      });

      // Editable Preview & Import Box (shared for both PDF Exam Parser and Topic MCQ Generator)
      const renderAiMcqPreview = () => {
        const box = $("aiMcqPreviewBox");
        if (!STATE.aiGeneratedMcqs.length) { box.hidden = true; box.innerHTML = ""; return; }
        box.hidden = false;
        box.innerHTML = `
          <div class="row-between">
            <div>
              <strong>مراجعة وتعديل الأسئلة المستخرجة (${STATE.aiGeneratedMcqs.length} سؤال)</strong>
              <div class="text-xs muted">يمكنك تعديل نص أي سؤال أو تغيير الإجابة الصحيحة قبل الاعتماد والنشر</div>
            </div>
            <div class="row" style="gap:6px;">
              <button type="button" class="btn btn-outline btn-sm" id="aiMcqClearBtn">إلغاء</button>
              <button type="button" class="btn btn-primary btn-sm" id="aiMcqImportBtn">${ICO.check} اعتماد وإضافة المختار للاختبار</button>
            </div>
          </div>
          ${STATE.aiGeneratedMcqs.map((q, i) => `
            <div class="ai-mcq-item checked" data-ai-qcard="${i}">
              <div class="row-between">
                <label class="checkbox-row" style="padding:0;">
                  <input type="checkbox" class="ai-mcq-chk" value="${i}" checked />
                  <span class="chip ${q.question_type === "tf" ? "chip-warn" : "chip-blue"}">${q.question_type === "tf" ? "صح وخطأ" : "اختيار من متعدد"}</span>
                  <strong>سؤال ${i + 1}</strong>
                </label>
                <div class="row" style="gap:6px;">
                  <span class="text-xs muted">الدرجة:</span>
                  <input type="number" class="input mono ai-ed-marks" data-qi="${i}" min="0.5" step="0.5" value="${q.marks || 1}" style="width:72px;min-height:32px;padding:0 8px;" />
                </div>
              </div>
              <input type="text" class="input ai-ed-qtext" data-qi="${i}" value="${esc(q.question_text)}" />
              <div class="grid-2" style="gap:8px;">
                ${(q.options || []).map((opt, oi) => `
                  <div class="row" style="gap:6px;">
                    <input type="radio" name="ai_cor_${i}" class="ai-ed-cor" data-qi="${i}" value="${oi}" ${oi === q.correct_index ? "checked" : ""} title="تحديد كإجابة صحيحة" style="width:18px;height:18px;accent-color:var(--status-ok);flex-shrink:0;" />
                    <input type="text" class="input ai-ed-opt" data-qi="${i}" data-oi="${oi}" value="${esc(opt)}" style="min-height:36px;${oi === q.correct_index ? "border-color:var(--status-ok);" : ""}" />
                  </div>`).join("")}
              </div>
              ${q.explanation ? `<div class="text-xs muted">سبب الحل التلقائي: ${esc(q.explanation)}</div>` : ""}
            </div>`).join("")}`;

        $("aiMcqClearBtn").addEventListener("click", () => { STATE.aiGeneratedMcqs = []; renderAiMcqPreview(); });
        box.querySelectorAll(".ai-ed-qtext").forEach((el) => el.addEventListener("input", () => { STATE.aiGeneratedMcqs[Number(el.getAttribute("data-qi"))].question_text = el.value; }));
        box.querySelectorAll(".ai-ed-marks").forEach((el) => el.addEventListener("input", () => { STATE.aiGeneratedMcqs[Number(el.getAttribute("data-qi"))].marks = Math.max(0.5, Number(el.value) || 1); }));
        box.querySelectorAll(".ai-ed-opt").forEach((el) => el.addEventListener("input", () => { STATE.aiGeneratedMcqs[Number(el.getAttribute("data-qi"))].options[Number(el.getAttribute("data-oi"))] = el.value; }));
        box.querySelectorAll(".ai-ed-cor").forEach((el) => el.addEventListener("change", () => {
          const qi = Number(el.getAttribute("data-qi")), oi = Number(el.value);
          STATE.aiGeneratedMcqs[qi].correct_index = oi;
          box.querySelectorAll(`.ai-ed-opt[data-qi="${qi}"]`).forEach((oEl) => {
            oEl.style.borderColor = Number(oEl.getAttribute("data-oi")) === oi ? "var(--status-ok)" : "";
          });
        }));

        $("aiMcqImportBtn").addEventListener("click", async () => {
          const idxs = Array.from(document.querySelectorAll(".ai-mcq-chk:checked")).map((x) => Number(x.value));
          if (!idxs.length) return showToast("اختر سؤالًا واحدًا على الأقل.", true);
          const btn = $("aiMcqImportBtn"); btn.disabled = true; btn.textContent = "جارٍ حفظ الأسئلة...";
          try {
            let orderBase = questions.length;
            for (const idx of idxs) {
              const q = STATE.aiGeneratedMcqs[idx];
              const qTxt = String(q.question_text || "").trim();
              const cleanOpts = (q.options || []).map((t) => String(t || "").trim()).filter(Boolean);
              if (!qTxt || cleanOpts.length < 2) continue;
              orderBase += 1;
              const { data: qc, error: qE } = await sb.from("exam_questions").insert({
                exam_id: examId, question_text: qTxt, marks: Number(q.marks) || 1, sort_order: orderBase, is_active: true,
              }).select("id").single();
              if (qE) throw qE;
              const safeCor = Math.min(cleanOpts.length - 1, Math.max(0, Number(q.correct_index) || 0));
              const optRows = cleanOpts.map((t, oi) => ({
                question_id: qc.id, option_text: t, is_correct: oi === safeCor, sort_order: oi + 1,
              }));
              const { error: oE } = await sb.from("exam_options").insert(optRows);
              if (oE) throw oE;
            }
            STATE.aiGeneratedMcqs = [];
            showToast(`تم اعتماد وإضافة ${idxs.length} سؤال للاختبار بنجاح.`);
            renderExamQuestionBuilder(schoolId, school, examId, opts);
          } catch (err) {
            showToast("تعذر حفظ الأسئلة: " + (err.message || err), true);
            btn.disabled = false; btn.innerHTML = `${ICO.check} اعتماد وإضافة المختار للاختبار`;
          }
        });
      };
      renderAiMcqPreview();

      // PDF Exam File Upload & AI Parse
      $("aiPdfExamDrop").addEventListener("click", () => $("aiPdfExamFile").click());
      $("aiPdfExamFile").addEventListener("change", () => {
        const f = $("aiPdfExamFile").files?.[0];
        if (f) {
          $("aiPdfExamDrop").classList.add("has-file");
          $("aiPdfExamDropTxt").textContent = `${f.name} (${formatBytes(f.size)})`;
        }
      });

      $("aiPdfExamForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const file = $("aiPdfExamFile").files?.[0];
        const fb = $("aiPdfExamFeedback"), btn = $("aiPdfExamBtn"), origHtml = btn.innerHTML;
        if (!file) { fb.className = "notice notice-danger"; fb.textContent = "اختر ملف الامتحان (PDF أو صورة أو Word) أولًا."; fb.hidden = false; return; }
        btn.disabled = true; fb.hidden = true;
        btn.textContent = "جارٍ قراءة ملف الامتحان...";
        try {
          const attachments = await prepareExamFileAttachments(file, (st) => { btn.textContent = st; });
          btn.textContent = "جارٍ استخراج الأسئلة وحلّها بالذكاء الاصطناعي...";
          const data = await callApplixAI({
            mode: "parse_exam_file",
            subject_name: exam.title || "مادة دراسية",
            notes: $("aiPdfExamNotes").value.trim(),
            attachments,
          });
          STATE.aiGeneratedMcqs = data.questions || [];
          renderAiMcqPreview();
          $("aiMcqPreviewBox").scrollIntoView({ behavior: "smooth", block: "start" });
          showToast(`تم استخراج وحل ${STATE.aiGeneratedMcqs.length} سؤال من ملف الامتحان — راجعها ثم اضغط اعتماد.`);
        } catch (err) {
          fb.className = "notice notice-danger"; fb.textContent = err.message || String(err); fb.hidden = false;
        } finally {
          btn.disabled = false; btn.innerHTML = origHtml;
        }
      });

      $("aiMcqForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = $("aiMcqGenBtn"), fb = $("aiMcqFeedback"), origHtml = btn.innerHTML;
        btn.disabled = true; btn.textContent = "جارٍ توليد الأسئلة..."; fb.hidden = true;
        try {
          const data = await callApplixAI({
            mode: "generate_mcq",
            topic: $("aiMcqTopic").value.trim(),
            count: Number($("aiMcqCount").value) || 5,
            difficulty: $("aiMcqDiff").value,
            lang: $("aiMcqLang").value,
            subject_name: exam.title || "مادة تقنية",
          });
          STATE.aiGeneratedMcqs = data.questions || [];
          renderAiMcqPreview();
          $("aiMcqPreviewBox").scrollIntoView({ behavior: "smooth", block: "start" });
          showToast(`تم توليد ${STATE.aiGeneratedMcqs.length} أسئلة جاهزة للمراجعة.`);
        } catch (err) {
          fb.className = "notice notice-danger"; fb.textContent = err.message || String(err); fb.hidden = false;
        } finally {
          btn.disabled = false; btn.innerHTML = origHtml;
        }
      });

      $("vResB").addEventListener("click", () => { STATE.activeExamBuilderId = null; STATE.activeExamResultsId = examId; render(); });
      $("addQF").addEventListener("submit", async (e) => {
        e.preventDefault(); const btn = $("addQB"), msg = $("qMsg"); btn.disabled = true; btn.textContent = "جارٍ الحفظ..."; msg.hidden = true;
        try {
          const isTf = $("qTypeSel").value === "tf";
          const texts = isTf ? [$("opt0").value.trim(), $("opt1").value.trim()] : [0, 1, 2, 3].map((i) => $(`opt${i}`).value.trim());
          const cIdx = Number($("qCor").value);
          if (!texts[cIdx]) throw new Error("الاختيار الصحيح فارغ.");
          let imgPath = null;
          if (pendingManualImgFile) {
            btn.textContent = "جارٍ رفع صورة السؤال...";
            imgPath = await uploadQuestionImage(schoolId, examId, pendingManualImgFile);
          }
          const qPayload = { exam_id: examId, question_text: $("qText").value.trim(), marks: Number($("qMarks").value) || 1, sort_order: questions.length + 1, is_active: true };
          if (imgPath) qPayload.image_path = imgPath;
          let qIns = await sb.from("exam_questions").insert(qPayload).select("id").single();
          if (qIns.error && imgPath && /column|image_path/i.test(String(qIns.error.message || ""))) {
            delete qPayload.image_path;
            qIns = await sb.from("exam_questions").insert(qPayload).select("id").single();
            showToast("تم حفظ السؤال بدون الصورة (شغّل phase3-1-images-bank.sql لتفعيل الصور).", true);
          }
          if (qIns.error) throw qIns.error;
          const cleanOpts = texts.filter(Boolean);
          const { error: oE } = await sb.from("exam_options").insert(texts.map((t, i) => ({ question_id: qIns.data.id, option_text: t, is_correct: i === cIdx, sort_order: i + 1 })).filter((r) => r.option_text));
          if (oE) throw oE;
          if (bankReady && $("qSaveBankChk")?.checked) {
            sb.from("question_bank").insert({
              school_id: schoolId, subject_id: exam.subject_id || null, grade_id: exam.grade_id || null,
              question_text: $("qText").value.trim(), question_type: isTf ? "tf" : "mcq",
              options: cleanOpts, correct_index: Math.min(cleanOpts.length - 1, cIdx),
              marks: Number($("qMarks").value) || 1, difficulty: "medium",
              image_path: imgPath, created_by: STATE.session.user.id,
            }).catch(() => {});
          }
          renderExamQuestionBuilder(schoolId, school, examId, opts);
        } catch (err) { msg.className = "notice notice-danger"; msg.textContent = err.message; msg.hidden = false; btn.disabled = false; btn.textContent = "حفظ السؤال"; }
      });
      document.querySelectorAll("[data-dq]").forEach((b) => b.addEventListener("click", async () => { if (!confirm("متأكد إنك عايز تحذف؟ مش هتقدر ترجّعه.")) return; await must(sb.from("exam_questions").update({ is_active: false }).eq("id", b.getAttribute("data-dq"))); renderExamQuestionBuilder(schoolId, school, examId, opts); }));
      if ($("pubExBtn")) $("pubExBtn").addEventListener("click", async () => {
        const btn = $("pubExBtn"), msg = $("exPubMsg");
        const showPubErr = (txt) => {
          if (msg) { msg.className = "notice notice-danger"; msg.textContent = txt; msg.hidden = false; }
          showToast(txt, true);
        };
        if (!questions.length) {
          if (STATE.aiGeneratedMcqs.length) {
            showPubErr("اضغط أولًا زر «اعتماد وإضافة المختار للاختبار» لحفظ الأسئلة المستخرجة، ثم اضغط اعتماد ونشر.");
            $("aiMcqPreviewBox")?.scrollIntoView({ behavior: "smooth", block: "start" });
          } else {
            showPubErr("لا يمكن نشر اختبار بدون أسئلة — أضف سؤالًا واحدًا على الأقل أولًا.");
          }
          return;
        }
        const origTxt = btn.textContent;
        btn.disabled = true; btn.textContent = "جارٍ النشر...";
        if (msg) msg.hidden = true;
        try {
          const nowIso = new Date().toISOString();
          const p = { status: "published", updated_at: nowIso };
          if (isOfficial) { p.approved_by = STATE.session.user.id; p.approved_at = nowIso; }
          let res = await sb.from("exams").update(p).eq("id", examId).select("id, status").maybeSingle();
          if (res.error && /column|schema cache/i.test(String(res.error.message || ""))) {
            res = await sb.from("exams").update({ status: "published" }).eq("id", examId).select("id, status").maybeSingle();
          }
          if (res.error) throw res.error;
          if (!res.data) {
            throw new Error("رفضت سياسة الأمان (RLS) في Supabase تحديث حالة الاختبار. تواصل مع مسؤول المنصة.");
          }
          sendRealWebPush({
            schoolId,
            gradeId: exam.grade_id || null,
            audience: "students",
            title: `${isOfficial ? "اختبار رسمي جديد" : "اختبار تدريبي جديد"}: ${exam.title}`,
            body: `المادة: ${subName} — المدة: ${exam.duration_minutes} دقيقة. ادخل الآن لأداء الاختبار.`,
            actionRoute: "exams",
          });
          showToast("تم اعتماد ونشر الاختبار بنجاح وإرسال إشعار فوري للطلاب.");
          renderExamQuestionBuilder(schoolId, school, examId, opts);
        } catch (err) {
          showPubErr("تعذر نشر الاختبار: " + (err.message || err));
          btn.disabled = false; btn.textContent = origTxt;
        }
      });
      if ($("canExBtn")) $("canExBtn").addEventListener("click", async () => {
        if (!confirm("إلغاء نشر الاختبار؟")) return;
        const btn = $("canExBtn"), msg = $("exPubMsg");
        btn.disabled = true; btn.textContent = "جارٍ الإلغاء...";
        try {
          let res = await sb.from("exams").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", examId).select("id, status").maybeSingle();
          if (res.error && /column|schema cache/i.test(String(res.error.message || ""))) {
            res = await sb.from("exams").update({ status: "cancelled" }).eq("id", examId).select("id, status").maybeSingle();
          }
          if (res.error) throw res.error;
          if (!res.data) throw new Error("رفضت سياسة الأمان (RLS) تحديث حالة الاختبار.");
          showToast("تم إلغاء نشر الاختبار.");
          renderExamQuestionBuilder(schoolId, school, examId, opts);
        } catch (err) {
          if (msg) { msg.className = "notice notice-danger"; msg.textContent = "تعذر إلغاء النشر: " + (err.message || err); msg.hidden = false; }
          showToast(err.message || "تعذر إلغاء النشر.", true);
          btn.disabled = false; btn.textContent = "إلغاء النشر";
        }
      });
    }

    async function loadSchoolStudentsMap(schoolId, force = false) {
      const c = CACHE.studentsDir;
      if (!force && c.schoolId === schoolId && Date.now() - c.loadedAt <= CACHE_TTL_MS && c.map.size > 0) return c.map;
      const map = new Map();
      const upsertStu = (raw) => {
        if (!raw) return;
        const uid = raw.user_id || raw.student_user_id || raw.id;
        if (!uid) return;
        const prev = map.get(uid) || {};
        map.set(uid, {
          user_id: uid,
          platform_code: raw.platform_code || raw.users?.platform_code || prev.platform_code || "",
          full_name_ar: raw.full_name_ar || raw.users?.profiles?.full_name_ar || prev.full_name_ar || "",
          full_name_en: raw.full_name_en || raw.users?.profiles?.full_name_en || prev.full_name_en || "",
          avatar_path: raw.avatar_path || raw.users?.profiles?.avatar_path || prev.avatar_path || "",
          membership_status: raw.membership_status || prev.membership_status || "active",
          joined_at: raw.joined_at || prev.joined_at || null,
          total_points: typeof raw.total_points === "number" ? raw.total_points : (prev.total_points ?? null),
          school_rank: typeof raw.school_rank === "number" ? raw.school_rank : (prev.school_rank ?? null),
        });
      };

      const [rpcRes, lbRes] = await Promise.all([
        sb.rpc("get_school_students_directory", { p_school_id: schoolId }).then((r) => r).catch(() => ({ data: null, error: true })),
        sb.from("school_leaderboards_view").select("student_user_id, full_name_ar, total_points, school_rank").eq("school_id", schoolId).then((r) => r).catch(() => ({ data: [] })),
      ]);

      if (!rpcRes?.error && Array.isArray(rpcRes?.data) && rpcRes.data.length) {
        rpcRes.data.forEach(upsertStu);
      } else {
        let fetched = false;
        try {
          const accRes = await callManageAccounts({ action: "list_school_accounts", school_id: schoolId, roles: ["student"] });
          if (Array.isArray(accRes?.accounts) && accRes.accounts.length) {
            accRes.accounts.forEach(upsertStu);
            fetched = true;
          }
        } catch (_) {}
        if (!fetched) {
          const memRes = await sb.from("school_memberships")
            .select("user_id, membership_status, joined_at, users(platform_code, profiles(full_name_ar, full_name_en, avatar_path))")
            .eq("school_id", schoolId).eq("role", "student");
          (memRes.data || []).forEach(upsertStu);
        }
      }

      (lbRes?.data || []).forEach((lb) => {
        upsertStu({
          user_id: lb.student_user_id,
          full_name_ar: lb.full_name_ar,
          total_points: Number(lb.total_points ?? 0),
          school_rank: Number(lb.school_rank ?? 0) || null,
        });
      });

      Object.assign(c, { schoolId, map, loadedAt: Date.now() });
      return map;
    }

    async function loadSchoolExamResultsData(schoolId, examId = null) {
      const [rpcRes, stuMap] = await Promise.all([
        sb.rpc("get_school_exam_results", { p_school_id: schoolId, p_exam_id: examId || null }).then((r) => r).catch(() => ({ data: null, error: true })),
        loadSchoolStudentsMap(schoolId),
      ]);

      if (!rpcRes?.error && Array.isArray(rpcRes?.data)) {
        return rpcRes.data.map((r) => {
          const st = stuMap.get(r.student_user_id) || {};
          return {
            ...r,
            platform_code: r.platform_code || st.platform_code || "—",
            full_name_ar: r.full_name_ar || st.full_name_ar || "طالب",
            full_name_en: r.full_name_en || st.full_name_en || "",
            avatar_path: r.avatar_path || st.avatar_path || "",
            membership_status: r.membership_status || st.membership_status || "active",
            total_points: st.total_points ?? null,
            school_rank: st.school_rank ?? null,
          };
        });
      }

      // Fallback direct query
      let exQuery = sb.from("exams").select("id, title, exam_type, subject_id, grade_id, specialization_id").eq("school_id", schoolId);
      if (examId) exQuery = exQuery.eq("id", examId);
      const { data: exList } = await exQuery;
      const exMap = new Map((exList || []).map((e) => [e.id, e]));
      const exIds = [...exMap.keys()];
      if (!exIds.length) return [];

      const { data: resRows } = await sb.from("exam_results").select("*").in("exam_id", exIds).order("graded_at", { ascending: false });
      return (resRows || []).map((r) => {
        const ex = exMap.get(r.exam_id) || {};
        const st = stuMap.get(r.student_user_id) || {};
        return {
          result_id: r.id,
          exam_id: r.exam_id,
          exam_title: ex.title || "اختبار",
          exam_type: ex.exam_type || "official",
          subject_id: ex.subject_id || null,
          grade_id: ex.grade_id || null,
          specialization_id: ex.specialization_id || null,
          student_user_id: r.student_user_id,
          platform_code: st.platform_code || "—",
          full_name_ar: st.full_name_ar || "طالب",
          full_name_en: st.full_name_en || "",
          avatar_path: st.avatar_path || "",
          membership_status: st.membership_status || "active",
          total_points: st.total_points ?? null,
          school_rank: st.school_rank ?? null,
          raw_score: r.raw_score,
          max_score: r.max_score,
          percentage: r.percentage,
          is_released: r.is_released,
          graded_at: r.graded_at,
        };
      });
    }

    function openExamSubmitModal({ examTitle, total, answeredCount, unansweredIndexes, remainingText, onJumpToQuestion, onConfirmSubmit }) {
      const modal = $("examConfirmModal");
      if (!modal) { onConfirmSubmit(); return; }
      const left = Math.max(0, total - answeredCount);
      const hasWarn = left > 0;
      const closeModal = () => {
        modal.hidden = true;
        modal.innerHTML = "";
        document.removeEventListener("keydown", onKey);
      };
      const onKey = (ev) => { if (ev.key === "Escape") closeModal(); };
      document.addEventListener("keydown", onKey);

      modal.hidden = false;
      modal.innerHTML = `
        <div class="ex-confirm-card ${hasWarn ? "has-warn" : ""}">
          <div class="ex-confirm-orb">
            ${hasWarn
              ? `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
              : `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`}
          </div>
          <div>
            <h2 style="margin:0 0 4px;font-size:1.22rem;font-weight:900;">${hasWarn ? "تنبيه: توجد أسئلة بدون إجابة!" : "جاهز لتسليم الاختبار؟"}</h2>
            <div class="text-xs muted">${esc(examTitle)}</div>
          </div>

          <div class="ex-confirm-stats">
            <div class="ex-confirm-stat">
              <strong style="color:var(--status-ok);" class="mono">${answeredCount} / ${total}</strong>
              <span>تمت الإجابة</span>
            </div>
            <div class="ex-confirm-stat">
              <strong style="color:${hasWarn ? "var(--status-warn)" : "var(--status-ok)"};" class="mono">${left}</strong>
              <span>بدون إجابة</span>
            </div>
            <div class="ex-confirm-stat">
              <strong style="color:var(--accent-teal);" class="mono">${esc(remainingText || "--:--")}</strong>
              <span>الوقت المتبقي</span>
            </div>
          </div>

          ${hasWarn && unansweredIndexes.length ? `
            <div class="ex-unans-wrap">
              <div class="text-xs" style="font-weight:800;color:var(--status-warn);">الأسئلة التي لم تُجب عنها (اضغط على الرقم للرجوع للسؤال فورًا):</div>
              <div class="ex-unans-pills">
                ${unansweredIndexes.map((qi) => `<button type="button" class="ex-unans-pill" data-exjump="${qi}">س ${qi + 1}</button>`).join("")}
              </div>
            </div>` : `<div class="notice notice-ok" style="text-align:center;font-weight:700;">ممتاز! أجبت على جميع أسئلة الاختبار بنجاح.</div>`}

          <div class="text-xs muted">بعد التأكيد، سيتم حفظ إجاباتك وتصحيح الاختبار تلقائيًا ولن يمكنك التعديل بعدها.</div>

          <div class="ex-confirm-actions">
            <button type="button" class="btn btn-outline" id="exConfCancelBtn">العودة للمراجعة</button>
            <button type="button" class="btn ${hasWarn ? "btn-warn" : "btn-teal"}" id="exConfOkBtn">${ICO.check} تأكيد التسليم الآن</button>
          </div>
        </div>`;

      modal.onclick = (ev) => { if (ev.target === modal) closeModal(); };
      $("exConfCancelBtn").addEventListener("click", closeModal);
      $("exConfOkBtn").addEventListener("click", () => { closeModal(); onConfirmSubmit(); });
      modal.querySelectorAll("[data-exjump]").forEach((b) => b.addEventListener("click", () => {
        const qi = Number(b.getAttribute("data-exjump"));
        closeModal();
        if (typeof onJumpToQuestion === "function") onJumpToQuestion(qi);
      }));
    }

    async function renderExamResultsViewer(schoolId, school, examId) {
      $("mainView").innerHTML = skeletonHtml(3, false);
      const [exR, cur, rows, analR] = await Promise.all([
        sb.from("exams").select("*").eq("id", examId).maybeSingle(),
        loadCurriculum(schoolId),
        loadSchoolExamResultsData(schoolId, examId),
        sb.rpc("get_exam_question_analytics", { p_school_id: schoolId, p_exam_id: examId }).then((r) => r).catch(() => ({ data: null, error: true })),
      ]);
      const exam = exR.data || {};
      const subName = cur.subjects.find((s) => s.id === exam.subject_id)?.name_ar || "";
      const gradeName = cur.grades.find((g) => g.id === exam.grade_id)?.name_ar || "";
      const totalCnt = rows.length;
      const passCnt = rows.filter((r) => Number(r.percentage) >= 50).length;
      const passRate = totalCnt ? Math.round((passCnt / totalCnt) * 100) : 0;
      const avgPct = totalCnt ? (rows.reduce((s, r) => s + Number(r.percentage || 0), 0) / totalCnt).toFixed(1) : "0";
      const flaggedCnt = rows.filter((r) => Number(r.tab_switch_count || 0) > 0).length;
      const analytics = (!analR?.error && Array.isArray(analR?.data)) ? analR.data : [];
      const hardestQs = analytics.filter((q) => Number(q.total_answers || 0) > 0 && Number(q.wrong_answers || 0) > 0).slice(0, 5);

      const getFiltered = () => {
        const q = STATE.examResultsSearch.trim().toLowerCase();
        const flt = STATE.examResultsFilter;
        return rows.filter((r) => {
          if (flt === "pass" && Number(r.percentage) < 50) return false;
          if (flt === "fail" && Number(r.percentage) >= 50) return false;
          if (flt === "flagged" && Number(r.tab_switch_count || 0) <= 0) return false;
          if (!q) return true;
          return `${r.platform_code || ""} ${r.full_name_ar || ""} ${r.full_name_en || ""}`.toLowerCase().includes(q);
        });
      };

      const renderRowsHtml = () => {
        const list = getFiltered();
        if (!list.length) return `<tr><td colspan="7" class="muted" style="text-align:center;padding:20px;">لا توجد نتائج مطابقة للبحث.</td></tr>`;
        return list.map((r) => {
          const avUrl = resolveAvatarUrl(r.avatar_path || "");
          const initCh = (r.full_name_en || r.full_name_ar || "ط").trim().charAt(0).toUpperCase();
          const isAct = (r.membership_status || "active") === "active";
          const swCnt = Number(r.tab_switch_count || 0);
          return `<tr>
            <td class="mono"><span class="code-chip">${esc(r.platform_code || "—")}</span></td>
            <td>
              <div class="row" style="gap:8px;">
                ${avUrl ? `<img loading="lazy" decoding="async" src="${esc(avUrl)}" class="stu-av-mini" alt="" />` : `<span class="stu-av-mini">${esc(initCh)}</span>`}
                <div>
                  <strong>${esc(r.full_name_ar || "طالب")}</strong>
                  ${r.full_name_en ? `<div class="text-xs muted en-font">${esc(r.full_name_en)}</div>` : ""}
                </div>
              </div>
            </td>
            <td><span class="chip ${isAct ? "chip-ok" : "chip-danger"}">${isAct ? "نشط" : "موقوف"}</span></td>
            <td class="mono"><strong>${r.raw_score} / ${r.max_score}</strong></td>
            <td><span class="chip ${Number(r.percentage) >= 50 ? "chip-ok" : "chip-danger"} mono">${r.percentage}%</span></td>
            <td>${swCnt === 0 ? `<span class="proctor-pill">✓ منتظم</span>` : `<span class="proctor-pill ${swCnt >= 3 ? "danger" : "warn"}">خروج (${swCnt})</span>`}</td>
            <td class="text-xs muted">${r.graded_at ? new Date(r.graded_at).toLocaleString("ar-EG") : "—"}</td>
          </tr>`;
        }).join("");
      };

      $("mainView").innerHTML = `
        <div class="row-between" style="margin-bottom:12px;">
          <button type="button" class="btn btn-outline btn-sm" id="bkR">← قائمة الاختبارات</button>
          <div class="row" style="gap:6px;">
            ${totalCnt ? `<button type="button" class="btn btn-teal btn-sm" id="expExamXls">${ICO.download} تصدير Excel</button>` : ""}
            <span class="chip chip-teal">${totalCnt} نتيجة</span>
          </div>
        </div>
        <div style="margin-bottom:12px;">
          <span class="chip ${exam.exam_type === "official" ? "chip-warn" : "chip-blue"}">${exam.exam_type === "official" ? "اختبار رسمي" : "اختبار تدريبي"}</span>
          <h1 style="margin:6px 0 2px;font-size:1.3rem;">نتائج وتحليل: ${esc(exam.title || "")}</h1>
          ${subName || gradeName ? `<div class="text-xs muted">${esc(subName)}${gradeName ? " · " + esc(gradeName) : ""}</div>` : ""}
        </div>

        <div class="stats-grid" style="margin-bottom:14px;">
          <div class="stat-card"><div><div class="stat-val" style="color:var(--accent-teal);">${totalCnt}</div><div class="stat-lbl">عدد المختبرين</div></div></div>
          <div class="stat-card"><div><div class="stat-val" style="color:var(--status-ok);">${passRate}%</div><div class="stat-lbl">نسبة النجاح (${passCnt})</div></div></div>
          <div class="stat-card"><div><div class="stat-val">${avgPct}%</div><div class="stat-lbl">متوسط النسبة</div></div></div>
          <div class="stat-card"><div><div class="stat-val" style="color:${flaggedCnt ? "var(--status-warn)" : "var(--status-ok)"};">${flaggedCnt}</div><div class="stat-lbl">تنبيهات خروج شاشة</div></div></div>
        </div>

        ${hardestQs.length ? `
        <section class="card stack" style="margin-bottom:16px;border-color:rgba(245,158,11,.45);">
          <div class="row-between">
            <div>
              <span class="chip chip-warn">${ICO.activity} تحليل أصعب الأسئلة (أكثر الأسئلة خطأً)</span>
              <div class="text-xs muted" style="margin-top:4px;">الأسئلة التي أخطأ فيها أكبر عدد من الطلاب لإعادة شرحها في الحصة.</div>
            </div>
            <button type="button" class="btn btn-teal btn-sm" id="aiExplainHardestBtn">${ICO.spark} جهّز شرحًا لها بـ AI</button>
          </div>
          <div class="stack" style="gap:9px;">
            ${hardestQs.map((hq, idx) => `
              <div class="analytics-q-row">
                <div class="row-between">
                  <strong style="font-size:.9rem;">${idx + 1}. ${esc(hq.question_text)}</strong>
                  <span class="chip chip-danger mono">نسبة الخطأ: ${hq.wrong_rate}% (${hq.wrong_answers}/${hq.total_answers})</span>
                </div>
                <div class="analytics-bar-track"><div class="analytics-bar-fill" style="width:${Math.min(100, Number(hq.wrong_rate || 0))}%;"></div></div>
                <div class="row" style="gap:8px;flex-wrap:wrap;font-size:.78rem;">
                  ${hq.correct_option_text ? `<span class="chip chip-ok">✓ الإجابة الصحيحة: ${esc(hq.correct_option_text)}</span>` : ""}
                  ${hq.top_wrong_option ? `<span class="chip chip-warn">أكثر إجابة خاطئة اختاروها: ${esc(hq.top_wrong_option)} (${hq.top_wrong_count} طالب)</span>` : ""}
                </div>
              </div>`).join("")}
          </div>
        </section>` : ""}

        <section class="card stack">
          <div class="grid-2">
            <input id="exResQ" class="input" type="search" value="${esc(STATE.examResultsSearch)}" placeholder="ابحث باسم الطالب أو الـ ID..." />
            <select id="exResFlt" class="input">
              <option value="all" ${STATE.examResultsFilter === "all" ? "selected" : ""}>كل الطلاب (${totalCnt})</option>
              <option value="pass" ${STATE.examResultsFilter === "pass" ? "selected" : ""}>ناجح ≥ 50% (${passCnt})</option>
              <option value="fail" ${STATE.examResultsFilter === "fail" ? "selected" : ""}>أقل من 50% (${totalCnt - passCnt})</option>
              <option value="flagged" ${STATE.examResultsFilter === "flagged" ? "selected" : ""}>لديهم تنبيه خروج شاشة (${flaggedCnt})</option>
            </select>
          </div>
          ${totalCnt ? `<div class="table-wrap"><table><thead><tr><th>ID الطالب</th><th>بيانات الطالب</th><th>الحالة</th><th>الدرجة</th><th>النسبة</th><th>حماية الاختبار</th><th>تاريخ التصحيح</th></tr></thead><tbody id="exResTbody">${renderRowsHtml()}</tbody></table></div>` : `<div class="text-xs muted">لا توجد نتائج مسجّلة لهذا الاختبار بعد.</div>`}
        </section>`;

      $("bkR").addEventListener("click", () => { STATE.activeExamResultsId = null; render(); });
      if ($("aiExplainHardestBtn")) {
        $("aiExplainHardestBtn").addEventListener("click", () => {
          const summary = hardestQs.slice(0, 3).map((q, i) => `${i + 1}) ${q.question_text} (نسبة الخطأ ${q.wrong_rate}% — الإجابة الصحيحة: ${q.correct_option_text})`).join("\n");
          STATE.aiSubject = subName || exam.title || "عام";
          STATE.aiMode = "simplify";
          STATE.aiDraftPrompt = `دي أصعب الأسئلة اللي غلط فيها طلابي في اختبار «${exam.title}»، جهّز لي شرح مبسّط وأمثلة سريعة أشرحها لهم في الحصة:\n${summary}`;
          STATE.route = "ai_assistant";
          render();
        });
      }
      if ($("exResQ")) $("exResQ").addEventListener("input", debounce((e) => { STATE.examResultsSearch = e.target.value; $("exResTbody").innerHTML = renderRowsHtml(); }, 180));
      if ($("exResFlt")) $("exResFlt").addEventListener("change", (e) => { STATE.examResultsFilter = e.target.value; $("exResTbody").innerHTML = renderRowsHtml(); });
      if ($("expExamXls")) $("expExamXls").addEventListener("click", async () => {
        try {
          await loadLib("xlsx");
          const list = getFiltered();
          const ws = XLSX.utils.json_to_sheet(list.map((r, i) => ({
            "#": i + 1,
            "ID الطالب": r.platform_code || "—",
            "اسم الطالب بالعربي": r.full_name_ar || "طالب",
            "الاسم بالإنجليزي": r.full_name_en || "",
            "الدرجة": `${r.raw_score} / ${r.max_score}`,
            "النسبة المئوية": `${r.percentage}%`,
            "مرات الخروج من شاشة الامتحان": Number(r.tab_switch_count || 0),
            "تاريخ التصحيح": r.graded_at ? new Date(r.graded_at).toLocaleString("ar-EG") : "",
          })));
          ws["!cols"] = [{ wch: 6 }, { wch: 16 }, { wch: 28 }, { wch: 22 }, { wch: 14 }, { wch: 14 }, { wch: 22 }, { wch: 22 }];
          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, "ExamResults");
          XLSX.writeFile(wb, `APPLIX-Exam-Results-${Date.now()}.xlsx`);
          showToast("تم تصدير كشف الدرجات وتنبيهات الحماية إلى Excel بنجاح.");
        } catch (err) { showToast(err.message || "تعذر التصدير.", true); }
      });
    }

    async function renderStaffExamsManager(schoolId, school, opts) {
      const { mode = "official", isSuperManaging = false, teacherMembership = null } = opts;
      if (STATE.activeExamBuilderId && mode !== "results_only") return renderExamQuestionBuilder(schoolId, school, STATE.activeExamBuilderId, opts);
      if (STATE.activeExamResultsId) return renderExamResultsViewer(schoolId, school, STATE.activeExamResultsId);

      const isOfficial = mode === "official";
      const isResultsOnly = mode === "results_only";
      const isTeacherMode = mode === "practice";
      $("mainView").innerHTML = skeletonHtml(3, false);

      const [cur, exRes, taRes, allResults, bankRes] = await Promise.all([
        loadCurriculum(schoolId),
        sb.from("exams").select("*").eq("school_id", schoolId).order("created_at", { ascending: false }),
        teacherMembership ? sb.from("teacher_assignments").select("id, grade_id, subject_id, specialization_id").eq("teacher_membership_id", teacherMembership.id) : Promise.resolve({ data: [] }),
        loadSchoolExamResultsData(schoolId, null),
        isResultsOnly ? Promise.resolve({ data: [] }) : sb.from("question_bank").select("*").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(300).then((r) => r).catch(() => ({ data: null, error: true })),
      ]);
      const bankReady = !bankRes?.error && Array.isArray(bankRes?.data);
      const bankList = bankReady ? bankRes.data : [];

      const allSchoolExams = exRes.data || [];
      const myTA = taRes.data || [];
      const mySubIds = new Set(myTA.map((t) => t.subject_id));
      const myPracticeExams = isTeacherMode ? allSchoolExams.filter((ex) => ex.exam_type === "practice" && ex.created_by === STATE.session.user.id) : [];
      const teacherSchoolExams = isTeacherMode
        ? allSchoolExams.filter((ex) => !(ex.exam_type === "practice" && ex.created_by === STATE.session.user.id) && (!mySubIds.size || mySubIds.has(ex.subject_id) || ex.exam_type === "official"))
        : [];
      const visibleExams = isTeacherMode ? [...myPracticeExams, ...teacherSchoolExams] : allSchoolExams;
      const visibleExamIds = new Set(visibleExams.map((e) => e.id));
      const scopedResults = isTeacherMode ? allResults.filter((r) => visibleExamIds.has(r.exam_id)) : allResults;

      const countByExam = new Map();
      scopedResults.forEach((r) => countByExam.set(r.exam_id, (countByExam.get(r.exam_id) || 0) + 1));

      if (isResultsOnly && !["list", "all_grades"].includes(STATE.examsSubTab)) STATE.examsSubTab = "all_grades";
      const curSubTab = STATE.examsSubTab || (isResultsOnly ? "all_grades" : "list");
      const now = new Date(), p7 = new Date(now.getTime() + 604800000);

      const renderExamCard = (ex, allowEdit) => {
        const subName = cur.subjects.find((s) => s.id === ex.subject_id)?.name_ar || "";
        const gradeName = cur.grades.find((g) => g.id === ex.grade_id)?.name_ar || "";
        const resCnt = countByExam.get(ex.id) || 0;
        return `<div class="notice stack" style="background:var(--bg-elevated);border-color:var(--border-subtle);">
          <div class="row-between">
            <div>
              <span class="chip ${ex.exam_type === "official" ? "chip-warn" : "chip-blue"}">${ex.exam_type === "official" ? "رسمي" : "تدريبي"}</span>
              <strong style="margin-inline-start:6px;">${esc(ex.title)}</strong>
              <div class="text-xs muted">${esc(subName)}${gradeName ? " · " + esc(gradeName) : ""} · ${ex.duration_minutes} د · ${ex.max_attempts} محاولة</div>
            </div>
            <div class="row" style="gap:6px;">
              <span class="chip chip-teal">${resCnt} نتيجة</span>
              <span class="chip ${ex.status === "published" ? "chip-ok" : "chip-warn"}">${esc(EXAM_STATUS_LABELS[ex.status] || ex.status)}</span>
            </div>
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap;">
            ${allowEdit ? `<button type="button" class="btn btn-primary btn-sm" data-oex="${esc(ex.id)}">الأسئلة والإعدادات</button>` : ""}
            <button type="button" class="btn btn-teal btn-sm" data-rex="${esc(ex.id)}">${ICO.clipboard} عرض الدرجات (${resCnt})</button>
            ${allowEdit ? `<button type="button" class="btn btn-danger btn-sm" data-dex="${esc(ex.id)}">حذف</button>` : ""}
          </div>
        </div>`;
      };

      const renderAllGradesHtml = () => {
        const q = STATE.examResultsSearch.trim().toLowerCase();
        const exFlt = STATE.examGradesFilterExam || "all";
        const flt = scopedResults.filter((r) => {
          if (exFlt !== "all" && r.exam_id !== exFlt) return false;
          if (!q) return true;
          return `${r.platform_code || ""} ${r.full_name_ar || ""} ${r.full_name_en || ""} ${r.exam_title || ""}`.toLowerCase().includes(q);
        });
        const passCnt = flt.filter((r) => Number(r.percentage) >= 50).length;
        const avgPct = flt.length ? (flt.reduce((s, r) => s + Number(r.percentage || 0), 0) / flt.length).toFixed(1) : "0";
        return {
          flt,
          statsHtml: `<div class="stats-grid" style="margin-bottom:12px;">
            <div class="stat-card"><div><div class="stat-val" style="color:var(--accent-teal);">${flt.length}</div><div class="stat-lbl">إجمالي الدرجات</div></div></div>
            <div class="stat-card"><div><div class="stat-val" style="color:var(--status-ok);">${flt.length ? Math.round((passCnt / flt.length) * 100) : 0}%</div><div class="stat-lbl">نسبة النجاح (${passCnt})</div></div></div>
            <div class="stat-card"><div><div class="stat-val">${avgPct}%</div><div class="stat-lbl">متوسط الدرجات</div></div></div>
            <div class="stat-card"><div><div class="stat-val">${visibleExams.length}</div><div class="stat-lbl">عدد الاختبارات</div></div></div>
          </div>`,
          rowsHtml: flt.length ? flt.map((r) => {
            const avUrl = resolveAvatarUrl(r.avatar_path || "");
            const initCh = (r.full_name_en || r.full_name_ar || "ط").trim().charAt(0).toUpperCase();
            const subName = cur.subjects.find((s) => s.id === r.subject_id)?.name_ar || "";
            const gradeName = cur.grades.find((g) => g.id === r.grade_id)?.name_ar || "";
            return `<tr>
              <td class="mono"><span class="code-chip">${esc(r.platform_code || "—")}</span></td>
              <td>
                <div class="row" style="gap:8px;">
                  ${avUrl ? `<img loading="lazy" decoding="async" src="${esc(avUrl)}" class="stu-av-mini" alt="" />` : `<span class="stu-av-mini">${esc(initCh)}</span>`}
                  <div>
                    <strong>${esc(r.full_name_ar || "طالب")}</strong>
                    ${r.full_name_en ? `<div class="text-xs muted en-font">${esc(r.full_name_en)}</div>` : ""}
                  </div>
                </div>
              </td>
              <td>
                <strong>${esc(r.exam_title || "اختبار")}</strong>
                <div class="text-xs muted">${r.exam_type === "official" ? "رسمي" : "تدريبي"}${subName ? " · " + esc(subName) : ""}${gradeName ? " · " + esc(gradeName) : ""}</div>
              </td>
              <td class="mono"><strong>${r.raw_score} / ${r.max_score}</strong></td>
              <td><span class="chip ${Number(r.percentage) >= 50 ? "chip-ok" : "chip-danger"} mono">${r.percentage}%</span></td>
              <td class="text-xs muted">${r.graded_at ? new Date(r.graded_at).toLocaleString("ar-EG") : "—"}</td>
            </tr>`;
          }).join("") : `<tr><td colspan="6" class="muted" style="text-align:center;padding:20px;">لا توجد درجات مسجّلة مطابقة للبحث.</td></tr>`,
        };
      };

      const titleText = isResultsOnly ? "درجات اختبارات المدرسة" : isOfficial ? "الاختبارات الرسمية وكشف الدرجات" : "الاختبارات وكشف الدرجات";
      const allG = renderAllGradesHtml();

      $("mainView").innerHTML = `
        ${isSuperManaging ? `<div style="margin-bottom:10px;"><button type="button" class="btn btn-outline btn-sm" id="backSuperBtn">← السوبر أدمن</button></div>` : ""}
        <div class="section-head">
          <h1 style="margin:0;font-size:1.3rem;">${titleText}</h1>
          <span class="chip chip-teal">${visibleExams.length} اختبار · ${scopedResults.length} درجة</span>
        </div>

        <div class="row" style="margin-bottom:14px;flex-wrap:wrap;gap:6px;">
          <button type="button" class="btn btn-sm ${curSubTab === "list" ? "btn-primary" : "btn-outline"}" style="flex:1;min-width:130px;" data-exsub="list">${isResultsOnly ? `الاختبارات (${visibleExams.length})` : `إدارة الاختبارات (${visibleExams.length})`}</button>
          <button type="button" class="btn btn-sm ${curSubTab === "all_grades" ? "btn-primary" : "btn-outline"}" style="flex:1;min-width:130px;" data-exsub="all_grades">${ICO.clipboard} كشف الدرجات (${scopedResults.length})</button>
          ${!isResultsOnly ? `<button type="button" class="btn btn-sm ${curSubTab === "question_bank" ? "btn-primary" : "btn-outline"}" style="flex:1;min-width:130px;" data-exsub="question_bank">${ICO.layers} بنك الأسئلة (${bankList.length})</button>` : ""}
        </div>

        ${curSubTab === "question_bank" && !isResultsOnly ? `
          ${!bankReady ? `<div class="notice notice-warn">شغّل ملف <strong>phase3-1-images-bank.sql</strong> في Supabase SQL Editor لتفعيل بنك الأسئلة.</div>` : `
          <section class="card stack" style="margin-bottom:16px;border-color:var(--accent-teal-border);">
            <strong>${ICO.layers} إضافة سؤال جديد إلى بنك الأسئلة (مع صورة اختيارية)</strong>
            <form id="bankAddF" class="stack">
              <div class="grid-3">
                <select id="bkSub" class="input" required>${cur.subjects.map((s) => `<option value="${esc(s.id)}">${esc(s.name_ar)}</option>`).join("") || `<option value="">عام</option>`}</select>
                <select id="bkType" class="input"><option value="mcq">اختيار من متعدد (MCQ)</option><option value="tf">صح وخطأ (True/False)</option></select>
                <select id="bkDiff" class="input"><option value="easy">سهل</option><option value="medium" selected>متوسط</option><option value="hard">متقدم</option></select>
              </div>
              <div class="grid-2">
                <input id="bkTxt" class="input" required placeholder="نص السؤال *" />
                <input id="bkMarks" class="input mono" type="number" min="0.5" step="0.5" value="1" required placeholder="الدرجة" />
              </div>
              <div class="qimg-picker-row">
                <img id="bkImgPrev" class="exam-q-img-thumb" hidden alt="صورة السؤال" />
                <label class="btn btn-outline btn-sm" for="bkImgIn" style="cursor:pointer;">${ICO.camera} إرفاق صورة للسؤال<input type="file" id="bkImgIn" accept="image/*" hidden /></label>
                <button type="button" class="btn btn-danger btn-sm" id="bkImgClr" hidden>إزالة</button>
                <span class="text-xs muted" id="bkImgLbl">اختياري — مثالي للدوائر الكهربائية والرسومات والأكواد</span>
              </div>
              <div class="grid-2">
                <input id="bkOpt0" class="input" required placeholder="أ *" />
                <input id="bkOpt1" class="input" required placeholder="ب *" />
                <input id="bkOpt2" class="input" placeholder="ج (اختياري)" />
                <input id="bkOpt3" class="input" placeholder="د (اختياري)" />
              </div>
              <select id="bkCor" class="input"><option value="0">الإجابة الصحيحة: أ</option><option value="1">الإجابة الصحيحة: ب</option><option value="2">الإجابة الصحيحة: ج</option><option value="3">الإجابة الصحيحة: د</option></select>
              <button type="submit" class="btn btn-teal" id="bkAddBtn">${ICO.save} حفظ السؤال في البنك</button>
            </form>
          </section>
          <section class="card stack">
            <div class="grid-3">
              <input id="bkSearchIn" class="input" type="search" value="${esc(STATE.bankSearch)}" placeholder="ابحث في بنك الأسئلة..." />
              <select id="bkSubFlt" class="input">
                <option value="all">كل المواد (${bankList.length})</option>
                ${cur.subjects.map((s) => `<option value="${esc(s.id)}" ${STATE.bankSubjectFilter === s.id ? "selected" : ""}>${esc(s.name_ar)}</option>`).join("")}
              </select>
              <select id="bkDiffFlt" class="input">
                <option value="all" ${STATE.bankDiffFilter === "all" ? "selected" : ""}>كل المستويات</option>
                <option value="easy" ${STATE.bankDiffFilter === "easy" ? "selected" : ""}>سهل</option>
                <option value="medium" ${STATE.bankDiffFilter === "medium" ? "selected" : ""}>متوسط</option>
                <option value="hard" ${STATE.bankDiffFilter === "hard" ? "selected" : ""}>متقدم</option>
              </select>
            </div>
            <div id="bkCardsWrap" class="stack"></div>
          </section>`}
        ` : curSubTab === "all_grades" ? `
          <div id="allGradesStats">${allG.statsHtml}</div>
          <section class="card stack">
            <div class="grid-3">
              <input id="allGrQ" class="input" type="search" value="${esc(STATE.examResultsSearch)}" placeholder="ابحث باسم الطالب أو الـ ID أو الامتحان..." />
              <select id="allGrExSel" class="input">
                <option value="all">كل الاختبارات (${visibleExams.length})</option>
                ${visibleExams.map((ex) => `<option value="${esc(ex.id)}" ${STATE.examGradesFilterExam === ex.id ? "selected" : ""}>${esc(ex.title)} (${countByExam.get(ex.id) || 0})</option>`).join("")}
              </select>
              <button type="button" class="btn btn-teal btn-sm" id="expAllGradesXls" ${scopedResults.length ? "" : "disabled"}>${ICO.download} تصدير الكشف Excel</button>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>ID الطالب</th><th>بيانات الطالب</th><th>الاختبار</th><th>الدرجة</th><th>النسبة</th><th>تاريخ التصحيح</th></tr></thead>
                <tbody id="allGrTbody">${allG.rowsHtml}</tbody>
              </table>
            </div>
          </section>
        ` : `
          ${!isResultsOnly ? `
          <details class="admin-form-drawer" ${visibleExams.length === 0 ? "open" : ""}>
            <summary>
              <span>+ إنشاء ${isOfficial ? "اختبار رسمي جديد" : "اختبار تدريبي جديد"}</span>
              <span class="chip chip-teal">اضغط للفتح / الإغلاق</span>
            </summary>
            ${(!isOfficial && !myTA.length) ? `<div class="notice notice-warn">لم تُسنَد لك مواد بعد.</div>` : (isOfficial && !cur.subjects.length) ? `<div class="notice notice-warn">أضف مادة من المناهج أولًا.</div>` : `
            <form id="cExF" class="stack">
              <div class="field" style="margin:0;">
                <label class="field-label" for="exT">عنوان الاختبار *</label>
                <input id="exT" class="input" required placeholder="مثال: اختبار الشهر الأول في البرمجة" />
              </div>
              ${isOfficial ? `
              <div class="grid-3">
                <div class="field" style="margin:0;">
                  <label class="field-label" for="exG">الصف الدراسي *</label>
                  <select id="exG" class="input" required>${cur.grades.map((g) => `<option value="${esc(g.id)}">${esc(g.name_ar)}</option>`).join("")}</select>
                </div>
                <div class="field" style="margin:0;">
                  <label class="field-label" for="exSp">التخصص (اختياري)</label>
                  <select id="exSp" class="input"><option value="">عام لكل الصف</option>${cur.specs.map((sp) => `<option value="${esc(sp.id)}">${esc(sp.name_ar)}</option>`).join("")}</select>
                </div>
                <div class="field" style="margin:0;">
                  <label class="field-label" for="exSu">المادة الدراسية *</label>
                  <select id="exSu" class="input" required>${cur.subjects.map((s) => `<option value="${esc(s.id)}">${esc(s.name_ar)}</option>`).join("")}</select>
                </div>
              </div>` : `
              <div class="field" style="margin:0;">
                <label class="field-label" for="exTa">المادة والصف الدراسي *</label>
                <select id="exTa" class="input" required>${myTA.map((t, i) => `<option value="${i}">${esc(cur.subjects.find((x) => x.id === t.subject_id)?.name_ar)} — ${esc(cur.grades.find((x) => x.id === t.grade_id)?.name_ar)}</option>`).join("")}</select>
              </div>`}
              <div class="grid-2">
                <div class="field" style="margin:0;">
                  <label class="field-label" for="exSt">موعد فتح الاختبار *</label>
                  <input id="exSt" class="input mono" type="datetime-local" required value="${formatLocalDT(now)}" />
                </div>
                <div class="field" style="margin:0;">
                  <label class="field-label" for="exEn">موعد إغلاق الاختبار *</label>
                  <input id="exEn" class="input mono" type="datetime-local" required value="${formatLocalDT(p7)}" />
                </div>
              </div>
              <div class="grid-3">
                <div class="field" style="margin:0;">
                  <label class="field-label" for="exDur">مدة الاختبار (بالدقائق) *</label>
                  <input id="exDur" class="input mono" type="number" min="1" value="30" required placeholder="مثال: 30" />
                </div>
                <div class="field" style="margin:0;">
                  <label class="field-label" for="exMax">عدد المحاولات المسموحة *</label>
                  <input id="exMax" class="input mono" type="number" min="1" value="${isOfficial ? "1" : "3"}" required />
                </div>
                <div class="field" style="margin:0;">
                  <label class="field-label" for="${isOfficial ? "exRel" : "exRelAuto"}">موعد إعلان النتيجة</label>
                  ${isOfficial ? `<input id="exRel" class="input mono" type="datetime-local" /><span class="field-hint">اتركه فارغًا لظهور النتيجة فورًا</span>` : `<input id="exRelAuto" class="input" disabled value="تظهر النتيجة فورًا بعد التسليم" />`}
                </div>
              </div>
              <div id="exMsg" hidden></div>
              <button type="submit" class="btn btn-primary" id="exBtn">إنشاء وإضافة الأسئلة ←</button>
            </form>`}
          </details>` : ""}

          ${isTeacherMode ? `
            <section class="card stack" style="margin-bottom:14px;">
              <strong>اختباراتي التدريبية (${myPracticeExams.length})</strong>
              ${myPracticeExams.map((ex) => renderExamCard(ex, true)).join("") || `<div class="text-xs muted">لا توجد اختبارات تدريبية أنشأتها بعد.</div>`}
            </section>
            <section class="card stack">
              <strong>اختبارات المدرسة الرسمية لموادك — عرض الدرجات (${teacherSchoolExams.length})</strong>
              ${teacherSchoolExams.map((ex) => renderExamCard(ex, false)).join("") || `<div class="text-xs muted">لا توجد اختبارات مدرسة أخرى متاحة حاليًا.</div>`}
            </section>
          ` : `
            <section class="card stack">
              ${visibleExams.map((ex) => renderExamCard(ex, !isResultsOnly)).join("") || `<div class="text-xs muted">لا توجد اختبارات بعد.</div>`}
            </section>
          `}
        `}`;

      if ($("backSuperBtn")) $("backSuperBtn").addEventListener("click", () => { STATE.superManagedSchool = null; STATE.route = "super_admin"; STATE.section = "schools"; render(); });
      document.querySelectorAll("[data-exsub]").forEach((b) => b.addEventListener("click", () => { STATE.examsSubTab = b.getAttribute("data-exsub"); renderStaffExamsManager(schoolId, school, opts); }));

      if (curSubTab === "question_bank" && bankReady && $("bkCardsWrap")) {
        let pendingBkImg = null;
        const drawBankCards = () => {
          const q = STATE.bankSearch.trim().toLowerCase();
          const sf = STATE.bankSubjectFilter || "all";
          const df = STATE.bankDiffFilter || "all";
          const flt = bankList.filter((b) =>
            (sf === "all" || b.subject_id === sf) &&
            (df === "all" || (b.difficulty || "medium") === df) &&
            (!q || String(b.question_text || "").toLowerCase().includes(q))
          );
          if (!flt.length) {
            $("bkCardsWrap").innerHTML = `<div class="text-xs muted" style="text-align:center;padding:16px;">لا توجد أسئلة مطابقة في البنك بعد.</div>`;
            return;
          }
          $("bkCardsWrap").innerHTML = flt.slice(0, 60).map((b) => {
            const sNm = cur.subjects.find((s) => s.id === b.subject_id)?.name_ar || "عام";
            const bOpts = Array.isArray(b.options) ? b.options : [];
            const canDel = isOfficial || b.created_by === STATE.session.user.id;
            return `<div class="bank-q-card">
              <div class="row-between">
                <div class="row" style="gap:6px;flex-wrap:wrap;">
                  <span class="chip chip-teal">${esc(sNm)}</span>
                  <span class="chip chip-blue">${esc(DIFF_LABELS[b.difficulty] || "متوسط")}</span>
                  <span class="chip mono">${b.marks || 1} د</span>
                </div>
                ${canDel ? `<button type="button" class="btn btn-danger btn-sm" data-del-bk="${esc(b.id)}">حذف</button>` : ""}
              </div>
              <strong style="font-size:.94rem;">${esc(b.question_text)}</strong>
              ${b.image_path ? `<div class="exam-q-img-wrap" data-qimg-zoom="1"><img loading="lazy" decoding="async" data-cover-path="${esc(b.image_path)}" hidden alt="صورة السؤال" /></div>` : ""}
              <div class="grid-2" style="gap:6px;">${bOpts.map((o, oi) => `<div class="chip ${oi === b.correct_index ? "chip-ok" : ""}" style="justify-content:flex-start;border-radius:9px;">${oi === b.correct_index ? "✓ " : "• "}${esc(o)}</div>`).join("")}</div>
            </div>`;
          }).join("");
          hydrateSignedImages();
          $("bkCardsWrap").querySelectorAll("[data-qimg-zoom]").forEach((box) => box.addEventListener("click", () => {
            const im = box.querySelector("img");
            if (im?.src) openQuestionImageLightbox(im.src, "صورة السؤال");
          }));
          $("bkCardsWrap").querySelectorAll("[data-del-bk]").forEach((btn) => btn.addEventListener("click", async () => {
            if (!confirm("حذف السؤال من بنك الأسئلة؟")) return;
            await must(sb.from("question_bank").delete().eq("id", btn.getAttribute("data-del-bk")));
            showToast("تم حذف السؤال من البنك.");
            renderStaffExamsManager(schoolId, school, opts);
          }));
        };
        drawBankCards();
        $("bkSearchIn").addEventListener("input", debounce((e) => { STATE.bankSearch = e.target.value; drawBankCards(); }, 160));
        $("bkSubFlt").addEventListener("change", (e) => { STATE.bankSubjectFilter = e.target.value; drawBankCards(); });
        $("bkDiffFlt").addEventListener("change", (e) => { STATE.bankDiffFilter = e.target.value; drawBankCards(); });

        $("bkType").addEventListener("change", () => {
          const isTf = $("bkType").value === "tf";
          if (isTf) {
            $("bkOpt0").value = "صح"; $("bkOpt1").value = "خطأ"; $("bkOpt2").value = ""; $("bkOpt3").value = "";
            $("bkOpt2").hidden = true; $("bkOpt3").hidden = true;
            $("bkCor").innerHTML = `<option value="0">الإجابة الصحيحة: صح</option><option value="1">الإجابة الصحيحة: خطأ</option>`;
          } else {
            $("bkOpt0").value = ""; $("bkOpt1").value = ""; $("bkOpt2").hidden = false; $("bkOpt3").hidden = false;
            $("bkCor").innerHTML = `<option value="0">الإجابة الصحيحة: أ</option><option value="1">الإجابة الصحيحة: ب</option><option value="2">الإجابة الصحيحة: ج</option><option value="3">الإجابة الصحيحة: د</option>`;
          }
        });
        $("bkImgIn").addEventListener("change", async (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          try {
            pendingBkImg = f;
            const { dataUrl } = await compressImageToBlob(f, 800, true);
            $("bkImgPrev").src = dataUrl; $("bkImgPrev").hidden = false; $("bkImgClr").hidden = false;
            $("bkImgLbl").textContent = `${f.name} — جاهز للحفظ`;
          } catch (err) { showToast("تعذر قراءة الصورة.", true); }
        });
        $("bkImgClr").addEventListener("click", () => { pendingBkImg = null; $("bkImgIn").value = ""; $("bkImgPrev").hidden = true; $("bkImgClr").hidden = true; $("bkImgLbl").textContent = "اختياري"; });
        $("bankAddF").addEventListener("submit", async (e) => {
          e.preventDefault();
          const btn = $("bkAddBtn"); btn.disabled = true; btn.textContent = "جارٍ الحفظ...";
          try {
            const isTf = $("bkType").value === "tf";
            const rawOpts = isTf ? [$("bkOpt0").value.trim(), $("bkOpt1").value.trim()] : [0, 1, 2, 3].map((i) => $(`bkOpt${i}`).value.trim());
            const corIdx = Number($("bkCor").value);
            if (!rawOpts[corIdx]) throw new Error("الاختيار الصحيح فارغ.");
            const cleanOpts = rawOpts.filter(Boolean);
            let imgPath = null;
            if (pendingBkImg) imgPath = await uploadQuestionImage(schoolId, "bank", pendingBkImg);
            const subObj = cur.subjects.find((s) => s.id === $("bkSub").value);
            await must(sb.from("question_bank").insert({
              school_id: schoolId,
              subject_id: subObj?.id || null,
              grade_id: subObj?.grade_id || null,
              question_text: $("bkTxt").value.trim(),
              question_type: isTf ? "tf" : "mcq",
              options: cleanOpts,
              correct_index: Math.min(cleanOpts.length - 1, corIdx),
              marks: Number($("bkMarks").value) || 1,
              difficulty: $("bkDiff").value || "medium",
              image_path: imgPath,
              created_by: STATE.session.user.id,
            }));
            showToast("تمت إضافة السؤال إلى بنك الأسئلة بنجاح.");
            renderStaffExamsManager(schoolId, school, opts);
          } catch (err) {
            showToast(err.message || "تعذر حفظ السؤال.", true);
            btn.disabled = false; btn.innerHTML = `${ICO.save} حفظ السؤال في البنك`;
          }
        });
      }
      document.querySelectorAll("[data-oex]").forEach((b) => b.addEventListener("click", () => { STATE.activeExamBuilderId = b.getAttribute("data-oex"); render(); }));
      document.querySelectorAll("[data-rex]").forEach((b) => b.addEventListener("click", () => { STATE.activeExamResultsId = b.getAttribute("data-rex"); render(); }));
      document.querySelectorAll("[data-dex]").forEach((b) => b.addEventListener("click", async () => { if (!confirm("حذف الاختبار؟")) return; await must(sb.from("exams").delete().eq("id", b.getAttribute("data-dex"))); renderStaffExamsManager(schoolId, school, opts); }));

      const refreshAllGradesUi = () => {
        const g = renderAllGradesHtml();
        if ($("allGradesStats")) $("allGradesStats").innerHTML = g.statsHtml;
        if ($("allGrTbody")) $("allGrTbody").innerHTML = g.rowsHtml;
      };
      if ($("allGrQ")) $("allGrQ").addEventListener("input", debounce((e) => { STATE.examResultsSearch = e.target.value; refreshAllGradesUi(); }, 180));
      if ($("allGrExSel")) $("allGrExSel").addEventListener("change", (e) => { STATE.examGradesFilterExam = e.target.value; refreshAllGradesUi(); });
      if ($("expAllGradesXls")) $("expAllGradesXls").addEventListener("click", async () => {
        try {
          await loadLib("xlsx");
          const list = renderAllGradesHtml().flt;
          if (!list.length) return showToast("لا توجد درجات للتصدير.", true);
          const ws = XLSX.utils.json_to_sheet(list.map((r, i) => ({
            "#": i + 1,
            "ID الطالب": r.platform_code || "—",
            "اسم الطالب": r.full_name_ar || "طالب",
            "الاسم بالإنجليزي": r.full_name_en || "",
            "الاختبار": r.exam_title || "",
            "النوع": r.exam_type === "official" ? "رسمي" : "تدريبي",
            "الدرجة": `${r.raw_score} / ${r.max_score}`,
            "النسبة": `${r.percentage}%`,
            "تاريخ التصحيح": r.graded_at ? new Date(r.graded_at).toLocaleString("ar-EG") : "",
          })));
          ws["!cols"] = [{ wch: 6 }, { wch: 16 }, { wch: 26 }, { wch: 22 }, { wch: 28 }, { wch: 10 }, { wch: 13 }, { wch: 11 }, { wch: 22 }];
          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, "Grades");
          XLSX.writeFile(wb, `APPLIX-All-Grades-${Date.now()}.xlsx`);
          showToast("تم تصدير كشف الدرجات الشامل بنجاح.");
        } catch (err) { showToast(err.message || "تعذر التصدير.", true); }
      });

      if ($("cExF")) $("cExF").addEventListener("submit", async (e) => {
        e.preventDefault(); const btn = $("exBtn"), msg = $("exMsg"); btn.disabled = true; msg.hidden = true;
        try {
          const gId = isOfficial ? $("exG").value : myTA[Number($("exTa").value)].grade_id;
          const spId = isOfficial ? ($("exSp").value || null) : (myTA[Number($("exTa").value)].specialization_id || null);
          const suId = isOfficial ? $("exSu").value : myTA[Number($("exTa").value)].subject_id;
          const st = new Date($("exSt").value).toISOString(), en = new Date($("exEn").value).toISOString();
          if (new Date(en) <= new Date(st)) throw new Error("وقت الإغلاق يجب أن يكون بعد البداية.");
          const { data: c, error } = await sb.from("exams").insert({ school_id: schoolId, exam_type: isOfficial ? "official" : "practice", subject_id: suId, grade_id: gId, specialization_id: spId, title: $("exT").value.trim(), status: "draft", starts_at: st, ends_at: en, duration_minutes: Number($("exDur").value) || 30, max_attempts: Number($("exMax").value) || 1, results_release_at: isOfficial && $("exRel")?.value ? new Date($("exRel").value).toISOString() : null, created_by: STATE.session.user.id }).select("id").single();
          if (error) throw error;
          STATE.activeExamBuilderId = c.id; render();
        } catch (err) { msg.className = "notice notice-danger"; msg.textContent = err.message; msg.hidden = false; btn.disabled = false; }
      });
    }

    function getExamDraftKey(uid, attemptId) {
      return `applix_exam_draft_${uid}_${attemptId}`;
    }
    function loadExamDraft(uid, attemptId) {
      try {
        const raw = localStorage.getItem(getExamDraftKey(uid, attemptId));
        if (!raw) return { answers: {}, pending: {} };
        const p = JSON.parse(raw);
        return {
          answers: (p && typeof p.answers === "object" && p.answers) ? p.answers : {},
          pending: (p && typeof p.pending === "object" && p.pending) ? p.pending : {},
        };
      } catch (_) { return { answers: {}, pending: {} }; }
    }
    function saveExamDraft(uid, attemptId, answers, pending) {
      try {
        localStorage.setItem(getExamDraftKey(uid, attemptId), JSON.stringify({
          answers, pending, updatedAt: Date.now(),
        }));
      } catch (_) {}
    }
    function clearExamDraft(uid, attemptId) {
      try { localStorage.removeItem(getExamDraftKey(uid, attemptId)); } catch (_) {}
    }

    async function startOrResumeStudentExam(schoolId, exam) {
      $("mainView").innerHTML = `<div class="notice">جارٍ التحقق من توقيت السيرفر وتجهيز ورقة الاختبار الآمنة...</div>`;
      const uid = STATE.session.user.id;
      try {
        const [qRes, startRpc] = await Promise.all([
          sb.from("exam_questions").select("id, question_text, marks, sort_order, image_path").eq("exam_id", exam.id).eq("is_active", true).then((r) => r.error ? sb.from("exam_questions").select("id, question_text, marks, sort_order").eq("exam_id", exam.id).eq("is_active", true) : r),
          sb.rpc("start_exam_attempt", { p_exam_id: exam.id }).then((r) => r).catch((e) => ({ data: null, error: e })),
        ]);
        const questions = qRes.data || [];
        if (!questions.length) throw new Error("لا توجد أسئلة في هذا الاختبار.");
        const qIds = questions.map((q) => q.id);
        const { data: optsData, error: oE } = await sb.from("student_exam_options_view").select("id, question_id, option_text, sort_order").in("question_id", qIds);
        if (oE) throw oE;
        const allOptions = optsData || [];

        let attempt = null;
        let serverOffsetMs = 0;
        let graceSeconds = 180;
        let usesServerRpc = false;

        if (!startRpc?.error && startRpc?.data?.attempt) {
          attempt = startRpc.data.attempt;
          usesServerRpc = true;
          if (startRpc.data.server_now) {
            const srvMs = new Date(startRpc.data.server_now).getTime();
            if (!Number.isNaN(srvMs)) serverOffsetMs = srvMs - Date.now();
          }
          if (typeof startRpc.data.grace_seconds === "number") graceSeconds = startRpc.data.grace_seconds;
        } else {
          const msg = String(startRpc?.error?.message || "");
          const missingRpc = startRpc?.error?.code === "42883" || startRpc?.error?.code === "PGRST202" || /could not find the function|does not exist/i.test(msg);
          if (!missingRpc && msg) throw new Error(msg);
          const attRes = await sb.from("exam_attempts").select("*").eq("exam_id", exam.id).eq("student_user_id", uid).order("attempt_number", { ascending: false });
          const prev = attRes.data || [];
          attempt = prev.find((a) => a.status === "in_progress" && new Date(a.expires_at).getTime() + graceSeconds * 1000 > Date.now());
          if (!attempt) {
            if (prev.length >= (exam.max_attempts || 1)) throw new Error("استنفدت جميع المحاولات المسموحة.");
            const shQ = shuffleArray(qIds), optSnap = {};
            qIds.forEach((qid) => { optSnap[qid] = shuffleArray(allOptions.filter((o) => o.question_id === qid).map((o) => o.id)); });
            const now = Date.now(), exp = new Date(Math.min(now + (Number(exam.duration_minutes) || 30) * 60000, new Date(exam.ends_at).getTime())).toISOString();
            const { data: nA, error: aE } = await sb.from("exam_attempts").insert({
              school_id: schoolId, exam_id: exam.id, student_user_id: uid,
              attempt_number: prev.length + 1, exam_version_no: exam.version_no || 1,
              question_order_snapshot: shQ, option_order_snapshot: optSnap,
              started_at: new Date(now).toISOString(), expires_at: exp, status: "in_progress",
            }).select("*").single();
            if (aE) throw aE;
            attempt = nA;
          }
        }

        const { data: sAns } = await sb.from("exam_answers").select("question_id, selected_option_id").eq("attempt_id", attempt.id);
        const serverAnswers = {};
        (sAns || []).forEach((a) => { serverAnswers[a.question_id] = a.selected_option_id; });

        const localDraft = loadExamDraft(uid, attempt.id);
        const answers = { ...serverAnswers, ...localDraft.answers };
        const pending = { ...localDraft.pending };
        Object.entries(localDraft.answers).forEach(([qid, oid]) => {
          if (oid && serverAnswers[qid] !== oid) pending[qid] = oid;
        });
        saveExamDraft(uid, attempt.id, answers, pending);

        const qMap = new Map(questions.map((q) => [q.id, q])), oMap = new Map(allOptions.map((o) => [o.id, o]));
        const orderedQ = (Array.isArray(attempt.question_order_snapshot) ? attempt.question_order_snapshot : qIds).map((id) => qMap.get(id)).filter(Boolean);
        const optionsByQ = {};
        orderedQ.forEach((q) => {
          const s = attempt.option_order_snapshot?.[q.id];
          optionsByQ[q.id] = Array.isArray(s) && s.length ? s.map((id) => oMap.get(id)).filter(Boolean) : allOptions.filter((o) => o.question_id === q.id);
        });

        STATE.activeStudentAttempt = {
          exam, attempt, questions: orderedQ, optionsByQ, answers, pending,
          serverOffsetMs, graceSeconds, usesServerRpc,
        };
        render();
      } catch (err) {
        showToast(err.message || String(err), true);
        STATE.activeStudentAttempt = null;
        render();
      }
    }

    function renderActiveStudentExamRunner() {
      const st = STATE.activeStudentAttempt;
      const { exam, attempt, questions, optionsByQ, answers } = st;
      const uid = STATE.session.user.id;
      if (!st.pending || typeof st.pending !== "object") st.pending = {};
      if (typeof st.serverOffsetMs !== "number") st.serverOffsetMs = 0;
      if (typeof st.graceSeconds !== "number") st.graceSeconds = 180;
      if (typeof st.currentIdx !== "number") st.currentIdx = 0;
      if (!st.apploMood) st.apploMood = "idle";
      if (!st.apploMsg) st.apploMsg = pickApploLine("start_exam");
      if (!st.milestones) st.milestones = {};
      if (!st.urgentFlags) st.urgentFlags = {};
      if (typeof st.tabSwitchCount !== "number") st.tabSwitchCount = Number(attempt.tab_switch_count || 0);
      clearExamTimer();

      const total = questions.length;
      const cnt = () => Object.keys(answers).length;
      const pendingCount = () => Object.keys(st.pending).length;
      const serverNowMs = () => Date.now() + (Number(st.serverOffsetMs) || 0);
      const expMs = new Date(attempt.expires_at).getTime();
      const graceEndMs = expMs + (Number(st.graceSeconds) || 180) * 1000;
      const isTimeUp = () => serverNowMs() >= expMs;

      let busy = false;
      let syncingNow = false;
      let graceMode = false;
      let autoRetryAt = 0;

      const updateSyncBadge = (stateMode = null) => {
        const pill = $("exSyncPill");
        const hint = $("exSavedH");
        const pCnt = pendingCount();
        const mode = stateMode || (syncingNow ? "syncing" : pCnt === 0 ? "ok" : !navigator.onLine ? "offline" : "pending");
        if (pill) {
          pill.className = `sync-pill ${mode === "ok" ? "" : mode}`;
          pill.textContent = mode === "ok"
            ? "✓ محفوظ على السيرفر"
            : mode === "syncing"
            ? `جارٍ حفظ (${pCnt})...`
            : mode === "offline"
            ? `أوفلاين (${pCnt} على جهازك)`
            : `لم تُرسل (${pCnt}) · إعادة محاولة`;
        }
        if (hint) {
          hint.textContent = pCnt === 0
            ? `أجبت ${cnt()} من ${total} · كل إجاباتك محفوظة بأمان على السيرفر ✓`
            : `أجبت ${cnt()} من ${total} · ${pCnt} إجابة محفوظة محليًا على جهازك بانتظار المزامنة`;
        }
      };

      const syncPendingAnswers = async (forceToast = false) => {
        if (syncingNow) return pendingCount() === 0;
        const entries = Object.entries(st.pending).filter(([, oid]) => Boolean(oid));
        if (!entries.length) {
          updateSyncBadge("ok");
          return true;
        }
        if (!navigator.onLine) {
          updateSyncBadge("offline");
          if (forceToast) showToast(`لا يوجد إنترنت حاليًا — ${entries.length} إجابة محفوظة على جهازك وستُرسل فور عودة الشبكة.`, true);
          return false;
        }

        syncingNow = true;
        updateSyncBadge("syncing");
        const batchPayload = entries.map(([question_id, selected_option_id]) => ({ question_id, selected_option_id }));
        let ok = false;

        try {
          const rpcRes = await withTimeout(
            sb.rpc("sync_exam_answers_batch", { p_attempt_id: attempt.id, p_answers: batchPayload }),
            10000,
            "انتهت مهلة المزامنة"
          );
          if (!rpcRes.error && rpcRes.data) {
            if (rpcRes.data.server_now) {
              const sMs = new Date(rpcRes.data.server_now).getTime();
              if (!Number.isNaN(sMs)) st.serverOffsetMs = sMs - Date.now();
            }
            if (rpcRes.data.ok || rpcRes.data.already_submitted) {
              ok = true;
            } else if (rpcRes.data.expired) {
              showToast("انتهت مهلة المزامنة الإضافية على السيرفر.", true);
              ok = false;
            }
          } else {
            const msg = String(rpcRes?.error?.message || "");
            const missingRpc = rpcRes?.error?.code === "42883" || rpcRes?.error?.code === "PGRST202" || /could not find|does not exist/i.test(msg);
            if (missingRpc) {
              const rows = batchPayload.map((b) => ({ attempt_id: attempt.id, question_id: b.question_id, selected_option_id: b.selected_option_id, saved_at: new Date().toISOString() }));
              const upRes = await withTimeout(sb.from("exam_answers").upsert(rows, { onConflict: "attempt_id,question_id" }), 10000);
              if (!upRes.error) ok = true;
            }
          }

          if (ok) {
            entries.forEach(([qid, oid]) => {
              if (st.pending[qid] === oid) delete st.pending[qid];
            });
            saveExamDraft(uid, attempt.id, answers, st.pending);
          }
        } catch (_) {
          ok = false;
        } finally {
          syncingNow = false;
          updateSyncBadge();
        }
        return pendingCount() === 0;
      };

      const renderGraceRecoveryBanner = () => {
        const box = $("exGraceWrap");
        if (!box) return;
        const gRem = Math.max(0, Math.floor((graceEndMs - serverNowMs()) / 1000));
        const pCnt = pendingCount();
        if (!graceMode) { box.hidden = true; return; }
        box.hidden = false;
        box.innerHTML = `<div class="grace-banner">
          <div class="row-between" style="gap:8px;">
            <strong style="color:#fbbf24;">انتهى وقت الاختبار — وضع الحفاظ على إجاباتك (مهلة انقطاع الإنترنت)</strong>
            <span class="chip chip-warn mono">مهلة الإرسال: ${String(Math.floor(gRem / 60)).padStart(2, "0")}:${String(gRem % 60).padStart(2, "0")}</span>
          </div>
          <div class="text-xs">
            ${pCnt > 0
              ? `لديك <strong>${pCnt} إجابة محفوظة بأمان على جهازك</strong> لم تصل للسيرفر بعد بسبب ضعف أو انقطاع الإنترنت. بمجرد عودة الشبكة سيقوم النظام بإرسالها وتسليم الامتحان تلقائيًا بدون ضياع أي درجة.`
              : `جارٍ إتمام التسليم والتصحيح النهائي على السيرفر الآن...`}
          </div>
          <div class="row" style="gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-gold btn-sm" id="exGraceRetryBtn">${ICO.cloud} مزامنة الإجابات والتسليم الآن</button>
          </div>
        </div>`;
        if ($("exGraceRetryBtn")) {
          $("exGraceRetryBtn").addEventListener("click", () => submit(true));
        }
      };

      const submit = async (auto = false) => {
        if (busy) return;
        if (!auto) {
          const unansweredIndexes = questions.map((qq, qi) => (answers[qq.id] ? -1 : qi)).filter((qi) => qi >= 0);
          const remTxt = $("exCnt")?.textContent || "--:--";
          openExamSubmitModal({
            examTitle: exam.title || "اختبار",
            total,
            answeredCount: cnt(),
            unansweredIndexes,
            remainingText: remTxt,
            onJumpToQuestion: (qi) => { st.currentIdx = qi; drawStep(); },
            onConfirmSubmit: () => submit(true),
          });
          return;
        }

        busy = true;
        const subBtn = $("subExNow") || $("stepFinishBtn");
        if (subBtn) { subBtn.disabled = true; subBtn.textContent = "جارٍ مزامنة جميع الإجابات..."; }

        try {
          const allSynced = await syncPendingAnswers(true);
          const stillPending = pendingCount();
          const graceLeftMs = graceEndMs - serverNowMs();

          if (!allSynced && stillPending > 0) {
            if (!isTimeUp() || graceLeftMs > 5000) {
              busy = false;
              if (isTimeUp()) {
                graceMode = true;
                renderGraceRecoveryBanner();
                document.querySelectorAll("input[data-qid]").forEach((el) => { el.disabled = true; });
              }
              autoRetryAt = Date.now() + 4000;
              if ($("exSubFb")) {
                $("exSubFb").className = "notice notice-warn";
                $("exSubFb").innerHTML = `<strong>تم إيقاف التسليم مؤقتًا لحماية درجاتك:</strong> هناك <strong>${stillPending} إجابة</strong> محفوظة على جهازك ولم تصل للسيرفر بعد. عند عودة الإنترنت اضغط «مزامنة وتسليم الآن» أو انتظر المحاولة التلقائية.`;
                $("exSubFb").hidden = false;
              }
              if (subBtn) { subBtn.disabled = false; subBtn.textContent = `مزامنة وتسليم الآن (${stillPending} معلّقة)`; }
              return;
            }
          }

          if (subBtn) subBtn.textContent = "جارٍ التصحيح الآمن على السيرفر...";
          const { data, error } = await sb.rpc("submit_and_grade_exam_attempt", { p_attempt_id: attempt.id });
          if (error) throw error;

          clearExamDraft(uid, attempt.id);
          clearExamTimer();
          STATE.activeStudentAttempt = null; STATE.studentExamSubTab = "results";
          const pct = Number(data?.percentage || 0);
          const isOfficialExam = exam.exam_type === "official";
          const earnedPts = isOfficialExam ? Math.min(10, Math.max(0, Math.round((pct / 100) * 10))) : 0;
          STATE.studentStatsCache.loadedAt = 0;
          const resMood = !data?.is_released ? "proud" : pct === 100 ? "proud" : pct >= 80 ? "cheer" : "encourage";
          const resLine = !data?.is_released
            ? "عاش إنك خلّصت الاختبار! إجاباتك اتسلّمت بأمان، وهتظهر النتيجة ومراجعة الأخطاء في موعد الإعلان."
            : pct === 100 ? pickApploLine("finish_perfect")
            : pct >= 80 ? pickApploLine("finish_high")
            : pct >= 50 ? pickApploLine("finish_mid")
            : pickApploLine("finish_low");

          $("mainView").innerHTML = `
            <section class="card stack reveal-up" style="max-width:740px;margin:18px auto;text-align:center;border-color:var(--accent-teal-border);">
              <span class="chip chip-ok" style="margin-inline:auto;">تم حفظ جميع الإجابات والتصحيح ✓</span>
              <h1 style="margin:0;font-size:1.35rem;">${esc(exam.title)}</h1>
              ${renderApploBarHtml({ id: "examDoneApplo", mood: resMood, text: resLine, compact: false, showTools: true })}
              ${data?.is_released && pct >= 80 ? `
                <div class="celeb-banner">
                  <div class="celeb-banner-title">مبروك التفوق! أداء رائع جدًا</div>
                  <div class="text-xs">حققت ${pct}% في هذا الاختبار — استمر في هذا المستوى المشرّف!</div>
                </div>` : ""}
              ${data?.is_released
                ? `<div style="font-size:2.2rem;font-weight:900;color:var(--accent-teal);" class="mono">${data.raw_score}/${data.max_score} (${data.percentage}%)</div>
                   <div class="row" style="justify-content:center;flex-wrap:wrap;gap:6px;">
                     ${isOfficialExam
                       ? `<span class="chip chip-ok mono">نقاط الاختبار الرسمي: +${earnedPts} / 10 نقاط (تُحتسب أعلى درجة فقط)</span>`
                       : `<span class="chip chip-blue">اختبار تدريبي — النقاط تُحتسب على الاختبارات الرسمية فقط</span>`}
                   </div>
                   <div id="autoExamMistakesWrap" class="stack" style="margin-top:8px;text-align:start;">
                     <div class="notice">جارٍ تحليل إجاباتك وتجهيز الأخطاء والتفسير تلقائيًا...</div>
                     ${skeletonHtml(2, false)}
                   </div>`
                : `<div class="notice notice-warn">تم استلام إجاباتك بنجاح وستظهر النتيجة ومراجعة الأخطاء تلقائيًا في موعد إعلان النتيجة${isOfficialExam ? " (وتُحتسب نقاط الاختبار الرسمي حتى 10 نقاط)" : ""}.</div>`}
              <button type="button" class="btn btn-primary" id="doneExB">العودة لقائمة النتائج</button>
            </section>`;
          $("doneExB").addEventListener("click", () => render());
          bindApploBar("examDoneApplo");
          recordAxQuestProgress("practice");
          if (data?.is_released) {
            if (pct >= 80) { playApploSfx("finish"); fireExamCelebration(pct === 100 ? 140 : 105); awardAxXp(45); }
            else if (pct >= 50) { playApploSfx("correct"); awardAxXp(25); }
            else { playApploSfx("tap"); awardAxXp(15); }
          } else {
            playApploSfx("finish");
            awardAxXp(25);
          }
          syncChrome();
          syncAxDock();
          if (data?.is_released && $("autoExamMistakesWrap")) {
            loadAndRenderExamMistakes({ containerEl: $("autoExamMistakesWrap"), attemptId: attempt.id, examId: exam.id, examTitle: exam.title });
          }
        } catch (err) {
          busy = false;
          autoRetryAt = Date.now() + 6000;
          if (isTimeUp()) { graceMode = true; renderGraceRecoveryBanner(); }
          if ($("exSubFb")) { $("exSubFb").className = "notice notice-danger"; $("exSubFb").textContent = err.message || "تعذر التسليم — أعد المحاولة فور استقرار الإنترنت."; $("exSubFb").hidden = false; }
          if (subBtn) { subBtn.disabled = false; subBtn.textContent = "إعادة محاولة التسليم"; }
        }
      };

      const drawStep = () => {
        const idx = Math.max(0, Math.min(total - 1, st.currentIdx));
        st.currentIdx = idx;
        const q = questions[idx];
        const pct = Math.round(((idx + 1) / Math.max(1, total)) * 100);
        const isLast = idx === total - 1;
        const lockedByTime = graceMode || isTimeUp();

        $("mainView").innerHTML = `
          <div class="exam-timer-bar">
            <div style="min-width:0;">
              <div class="row" style="gap:6px;flex-wrap:wrap;">
                <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:44vw;">${esc(exam.title)}</strong>
                <span class="sync-pill" id="exSyncPill">✓ محفوظ على السيرفر</span>
                ${exam.exam_type === "official" || st.tabSwitchCount > 0 ? `<span class="proctor-pill ${st.tabSwitchCount >= 3 ? "danger" : st.tabSwitchCount > 0 ? "warn" : ""}" id="exProctorPill">${ICO.shield} ${st.tabSwitchCount > 0 ? `خروج: ${st.tabSwitchCount}` : "حماية مفعّلة"}</span>` : ""}
              </div>
              <div class="text-xs muted" id="exSavedH">أجبت ${cnt()} من ${total} · حفظ محلي وسحابي</div>
            </div>
            <div class="exam-timer-val mono" id="exCnt">--:--</div>
          </div>

          <div id="exGraceWrap" hidden></div>

          ${renderApploBarHtml({ id: "examCoachApplo", mood: st.apploMood, text: st.apploMsg, compact: true, showTools: true })}

          <div class="progress-track" style="height:8px;margin-bottom:10px;"><div class="progress-fill" style="width:${pct}%;"></div></div>

          <div class="exam-q-nav" id="examQNav">
            ${questions.map((qq, qi) => `<button type="button" class="exam-q-pill ${qi === idx ? "current" : answers[qq.id] ? "answered" : ""}" data-qjump="${qi}">${qi + 1}</button>`).join("")}
          </div>

          <section class="card exam-step-card reveal-up">
            <div class="row-between">
              <span class="chip chip-blue">سؤال ${idx + 1} من ${total}</span>
              <span class="chip chip-teal">${q.marks} درجة</span>
            </div>
            <div style="font-size:1.08rem;font-weight:800;line-height:1.7;">${esc(q.question_text)}</div>
            ${q.image_path ? `<div class="exam-q-img-wrap" id="activeQImgWrap"><img loading="lazy" decoding="async" data-cover-path="${esc(q.image_path)}" hidden alt="صورة السؤال" /><span class="text-xs muted">اضغط على الصورة للتكبير</span></div>` : ""}
            <div class="stack" style="gap:10px;margin-top:4px;">
              ${(optionsByQ[q.id] || []).map((o) => `
                <label class="mcq-option ${answers[q.id] === o.id ? "selected" : ""}" data-qw="${esc(q.id)}">
                  <input type="radio" name="q_${esc(q.id)}" value="${esc(o.id)}" data-qid="${esc(q.id)}" ${answers[q.id] === o.id ? "checked" : ""} ${lockedByTime ? "disabled" : ""} />
                  <span>${esc(o.option_text)}</span>
                </label>`).join("")}
            </div>
          </section>

          <div id="exSubFb" hidden style="margin-top:10px;"></div>

          <div class="exam-step-footer">
            <button type="button" class="btn btn-outline" id="stepPrevBtn" ${idx === 0 ? "disabled" : ""}>← السابق</button>
            <button type="button" class="btn btn-outline btn-sm" id="subExNow">إنهاء وتسليم (${cnt()}/${total})</button>
            ${isLast
              ? `<button type="button" class="btn btn-teal" id="stepFinishBtn">تسليم وتصحيح الآن ✓</button>`
              : `<button type="button" class="btn btn-primary" id="stepNextBtn">التالي ←</button>`}
          </div>`;

        updateSyncBadge();
        renderGraceRecoveryBanner();
        hydrateSignedImages();
        if ($("activeQImgWrap")) {
          $("activeQImgWrap").addEventListener("click", () => {
            const im = $("activeQImgWrap").querySelector("img");
            if (im?.src) openQuestionImageLightbox(im.src, `صورة السؤال ${idx + 1}`);
          });
        }
        bindApploBar("examCoachApplo", () => {
          const line = pickApploLine("tap_cheer");
          st.apploMood = "cheer"; st.apploMsg = line;
          updateApploBar("examCoachApplo", "cheer", line);
        });

        const curPill = $("examQNav")?.querySelector(".current");
        if (curPill) curPill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });

        document.querySelectorAll("[data-qjump]").forEach((b) => b.addEventListener("click", () => {
          const target = Number(b.getAttribute("data-qjump"));
          if (target !== idx && !answers[q.id]) {
            st.apploMood = "think";
            st.apploMsg = pickApploLine("jump_skip");
          } else if (target === total - 1) {
            st.apploMood = "cheer";
            st.apploMsg = pickApploLine("last_question");
          }
          st.currentIdx = target;
          drawStep();
        }));
        if ($("stepPrevBtn")) $("stepPrevBtn").addEventListener("click", () => { st.currentIdx = Math.max(0, idx - 1); drawStep(); });
        if ($("stepNextBtn")) $("stepNextBtn").addEventListener("click", () => {
          if (!answers[q.id]) { st.apploMood = "think"; st.apploMsg = pickApploLine("jump_skip"); }
          else if (idx + 1 === total - 1) { st.apploMood = "cheer"; st.apploMsg = pickApploLine("last_question"); }
          st.currentIdx = Math.min(total - 1, idx + 1);
          drawStep();
        });
        if ($("stepFinishBtn")) $("stepFinishBtn").addEventListener("click", () => submit(false));
        if ($("subExNow")) $("subExNow").addEventListener("click", () => submit(false));

        document.querySelectorAll("input[data-qid]").forEach((r) => r.addEventListener("change", async () => {
          if (graceMode || isTimeUp()) {
            showToast("انتهى وقت الإجابة — جارٍ مزامنة إجاباتك السابقة فقط.", true);
            return;
          }
          const qid = r.getAttribute("data-qid"), oid = r.value;
          const wasAnswered = Boolean(answers[qid]);
          answers[qid] = oid;
          st.pending[qid] = oid;
          saveExamDraft(uid, attempt.id, answers, st.pending);

          document.querySelectorAll(`[data-qw="${qid}"]`).forEach((l) => l.classList.toggle("selected", l.querySelector("input").value === oid));
          const answeredNow = cnt();
          const ratio = answeredNow / Math.max(1, total);
          if ($("subExNow")) $("subExNow").textContent = `إنهاء وتسليم (${answeredNow}/${total})`;

          if (!wasAnswered) {
            if (total >= 4 && ratio >= 0.75 && !st.milestones.m75) {
              st.milestones.m75 = true; st.apploMood = "streak"; st.apploMsg = pickApploLine("milestone_75");
              playApploSfx("streak");
            } else if (total >= 4 && ratio >= 0.5 && !st.milestones.m50) {
              st.milestones.m50 = true; st.apploMood = "cheer"; st.apploMsg = pickApploLine("milestone_50");
              playApploSfx("correct");
            } else if (total >= 4 && ratio >= 0.25 && !st.milestones.m25) {
              st.milestones.m25 = true; st.apploMood = "cheer"; st.apploMsg = pickApploLine("milestone_25");
              playApploSfx("correct");
            } else if (answeredNow === total) {
              st.apploMood = "proud"; st.apploMsg = "جاوبت كل الأسئلة! راجع سريع لو تحب، وبعدين سلّم بثقة!";
              playApploSfx("streak");
            } else {
              st.apploMood = "cheer"; st.apploMsg = pickApploLine("saved_answer");
              playApploSfx("tap");
            }
            updateApploBar("examCoachApplo", st.apploMood, st.apploMsg);
          }

          await syncPendingAnswers(false);
        }));
      };

      drawStep();
      if (pendingCount() > 0) syncPendingAnswers(false);

      let syncTickCounter = 0;
      const tick = () => {
        const nowSrv = serverNowMs();
        const s = Math.max(0, Math.floor((expMs - nowSrv) / 1000));
        const el = $("exCnt");
        if (el) {
          el.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
          el.classList.toggle("low", s <= 60);
        }
        if (s <= 120 && s > 60 && !st.urgentFlags.u2m) {
          st.urgentFlags.u2m = true;
          st.apploMood = "urgent"; st.apploMsg = pickApploLine("urgent_2m");
          updateApploBar("examCoachApplo", "urgent", st.apploMsg);
        }
        if (s <= 60 && s > 0 && !st.urgentFlags.u1m) {
          st.urgentFlags.u1m = true;
          st.apploMood = "urgent"; st.apploMsg = pickApploLine("urgent_1m");
          playApploSfx("urgent");
          updateApploBar("examCoachApplo", "urgent", st.apploMsg);
        }

        syncTickCounter += 1;
        if (syncTickCounter % 4 === 0 && pendingCount() > 0 && navigator.onLine && !syncingNow && !busy) {
          syncPendingAnswers(false).then((ok) => {
            if (ok && graceMode && !busy) submit(true);
          });
        }

        if (s <= 0) {
          if (!graceMode && pendingCount() > 0 && !navigator.onLine) {
            graceMode = true;
            document.querySelectorAll("input[data-qid]").forEach((inp) => { inp.disabled = true; });
          }
          if (graceMode) renderGraceRecoveryBanner();
          if (Date.now() >= autoRetryAt && !busy) submit(true);
        }
      };

      const onNetOnline = () => {
        if (STATE.activeStudentAttempt !== st) return;
        updateSyncBadge("syncing");
        syncPendingAnswers(false).then((ok) => {
          if (ok) {
            showToast("عاد الاتصال وتم حفظ جميع إجاباتك على السيرفر ✓");
            if ((graceMode || isTimeUp()) && !busy) submit(true);
          }
        });
      };
      const onNetOffline = () => {
        if (STATE.activeStudentAttempt !== st) return;
        updateSyncBadge("offline");
        showToast("انقطع الإنترنت — لا تقلق، إجاباتك تُحفظ تلقائيًا على جهازك وستُرسل فور عودة الشبكة.", true);
      };
      window.addEventListener("online", onNetOnline);
      window.addEventListener("offline", onNetOffline);
      ACTIVE_EXAM_SYNC_CLEANUP = () => {
        window.removeEventListener("online", onNetOnline);
        window.removeEventListener("offline", onNetOffline);
      };

      let lastSwitchAt = 0;
      const recordTabSwitch = (reason) => {
        if (busy || STATE.activeStudentAttempt !== st) return;
        const now = Date.now();
        if (now - lastSwitchAt < 2500) return;
        lastSwitchAt = now;
        st.tabSwitchCount = (Number(st.tabSwitchCount) || 0) + 1;
        const pill = $("exProctorPill");
        if (pill) {
          pill.className = `proctor-pill ${st.tabSwitchCount >= 3 ? "danger" : "warn"}`;
          pill.innerHTML = `${ICO.shield} خروج: ${st.tabSwitchCount}`;
        }
        st.apploMood = "urgent";
        st.apploMsg = `تنبيه حماية الاختبار: تم تسجيل خروجك من شاشة الامتحان (${st.tabSwitchCount} مرة) ويظهر ذلك للمدرس في التقرير!`;
        updateApploBar("examCoachApplo", "urgent", st.apploMsg);
        playApploSfx("urgent");
        showToast(`تنبيه حماية الاختبار: تم رصد خروج من شاشة الامتحان (${st.tabSwitchCount}).`, true);
        sb.rpc("log_exam_tab_switch", { p_attempt_id: attempt.id, p_reason: reason }).then((r) => {
          if (!r.error && typeof r.data === "number" && r.data > st.tabSwitchCount) {
            st.tabSwitchCount = r.data;
          }
        }).catch(() => {});
      };
      const onVis = () => { if (document.hidden) recordTabSwitch("tab_hidden"); };
      const onBlur = () => { if (document.activeElement?.tagName !== "IFRAME") recordTabSwitch("window_blur"); };
      document.addEventListener("visibilitychange", onVis);
      window.addEventListener("blur", onBlur);
      ACTIVE_PROCTOR_CLEANUP = () => {
        document.removeEventListener("visibilitychange", onVis);
        window.removeEventListener("blur", onBlur);
      };

      tick();
      ACTIVE_EXAM_TIMER = setInterval(tick, 1000);
    }

    async function loadAndRenderExamMistakes({ containerEl, attemptId = "", examId = "", examTitle = "" }) {
      if (!containerEl) return;
      containerEl.innerHTML = `<div class="notice">جارٍ استخراج الأخطاء والإجابات الصحيحة مع التفسير...</div>${skeletonHtml(2, false)}`;
      try {
        const rev = await callApplixAI({
          mode: "review_exam_mistakes",
          attempt_id: attemptId || undefined,
          exam_id: examId || undefined,
          subject_name: examTitle || "اختبار",
        });
        const mistakes = Array.isArray(rev.mistakes) ? rev.mistakes : [];
        const statsBar = `<div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px;margin-bottom:4px;">
          <span class="chip chip-ok">إجابات صحيحة: ${rev.correct_count ?? 0}</span>
          <span class="chip ${mistakes.length ? "chip-danger" : "chip-ok"}">الأخطاء: ${mistakes.length}</span>
          <span class="chip chip-teal">إجمالي الأسئلة: ${rev.total_questions ?? 0}</span>
        </div>`;

        if (!mistakes.length) {
          containerEl.innerHTML = `${statsBar}<div class="notice notice-ok" style="text-align:center;font-weight:800;">عاش يا بطل! إجاباتك كلها صح 100% بدون ولا غلطة!</div>`;
          return;
        }

        containerEl.innerHTML = `${statsBar}
          <div class="row-between" style="margin-top:4px;">
            <strong style="font-size:1rem;">مراجعة الأخطاء والإجابة الصحيحة بالتفسير (${mistakes.length})</strong>
            <button type="button" class="btn btn-teal btn-sm" id="discussMistakesAiBtn">${ICO.spark} اشرح لي أخطائي أكثر</button>
          </div>
          <div class="stack" style="gap:10px;">
            ${mistakes.map((m, i) => `
              <article class="mistake-card">
                <div class="row-between">
                  <strong style="font-size:.94rem;">${i + 1}. ${esc(m.question_text)}</strong>
                  <span class="chip chip-danger">${m.marks || 1} درجة</span>
                </div>
                <div class="mistake-ans-grid">
                  <div class="mistake-pill-wrong">× إجابتك: ${esc(m.student_answer)}</div>
                  <div class="mistake-pill-right">✓ الإجابة الصحيحة: ${esc(m.correct_answer)}</div>
                </div>
                ${m.explanation ? `<div class="mistake-exp-box"><strong>التفسير:</strong> ${esc(m.explanation)}</div>` : ""}
              </article>`).join("")}
          </div>`;

        const aiBtn = containerEl.querySelector("#discussMistakesAiBtn");
        if (aiBtn) {
          aiBtn.addEventListener("click", () => {
            const summary = mistakes.slice(0, 6).map((m, i) =>
              `${i + 1}) ${m.question_text} — إجابتي: ${m.student_answer} | الصح: ${m.correct_answer}`
            ).join("\n");
            STATE.aiSubject = examTitle || "عام";
            STATE.aiMode = "explain";
            STATE.aiDraftPrompt = `دي الأسئلة اللي غلطت فيها في اختبار «${examTitle || rev.exam_title}»، اشرحهم لي بمثال أبسط عشان ماغلطش فيهم تاني:\n${summary}`;
            STATE.route = "ai_assistant";
            render();
          });
        }
      } catch (err) {
        containerEl.innerHTML = `<div class="notice notice-danger">${esc(err.message || "تعذر تحميل مراجعة الأخطاء الآن.")}</div>`;
      }
    }

    async function renderStudentExamsPortal(schoolId, school) {
      if (STATE.activeStudentAttempt) return renderActiveStudentExamRunner();
      $("mainView").innerHTML = skeletonHtml(3, false);
      const uid = STATE.session.user.id;
      const [cur, exR, attR, resR] = await Promise.all([
        loadCurriculum(schoolId),
        sb.from("exams").select("*").eq("school_id", schoolId).eq("status", "published").order("starts_at"),
        sb.from("exam_attempts").select("id, exam_id, attempt_number, status, expires_at").eq("student_user_id", uid),
        sb.from("exam_results").select("*").eq("student_user_id", uid).eq("is_released", true).order("graded_at", { ascending: false }),
      ]);
      const myGid = getStudentGradeId();
      const exams = (exR.data || []).filter((ex) => !myGid || !ex.grade_id || ex.grade_id === myGid), attempts = attR.data || [], results = resR.data || [], nowMs = Date.now();
      $("mainView").innerHTML = `
        <h1 style="margin:4px 0 12px;font-size:1.3rem;">الاختبارات والنتائج</h1>
        <div class="row" style="margin-bottom:14px;"><button type="button" class="btn btn-sm ${STATE.studentExamSubTab === "available" ? "btn-primary" : "btn-outline"}" style="flex:1;" data-sext="available">المتاحة (${exams.length})</button><button type="button" class="btn btn-sm ${STATE.studentExamSubTab === "results" ? "btn-primary" : "btn-outline"}" style="flex:1;" data-sext="results">نتائجي (${results.length})</button></div>
        ${STATE.studentExamSubTab === "available" ? `<div class="stack">${exams.map((ex) => {
          const myA = attempts.filter((a) => a.exam_id === ex.id), act = myA.find((a) => a.status === "in_progress" && new Date(a.expires_at).getTime() > nowMs);
          const open = nowMs >= new Date(ex.starts_at).getTime() && nowMs <= new Date(ex.ends_at).getTime(), exh = myA.length >= (ex.max_attempts || 1) && !act;
          const actHtml = act ? `<button type="button" class="btn btn-warn btn-sm" data-stex="${esc(ex.id)}">استكمال</button>` : exh ? `<span class="chip chip-ok">تم الأداء ✓</span>` : open ? `<button type="button" class="btn btn-primary btn-sm" data-stex="${esc(ex.id)}">▶ ابدأ الآن</button>` : `<span class="chip chip-warn">خارج الموعد</span>`;
          return `<section class="card row-between"><div><span class="chip ${ex.exam_type === "official" ? "chip-warn" : "chip-blue"}">${ex.exam_type === "official" ? "رسمي" : "تدريبي"}</span> <strong style="margin-inline-start:6px;">${esc(ex.title)}</strong><div class="text-xs muted">${esc(cur.subjects.find((s) => s.id === ex.subject_id)?.name_ar || "")} · ${ex.duration_minutes} د · ${myA.length}/${ex.max_attempts} محاولة</div></div>${actHtml}</section>`;
        }).join("") || `<div class="notice">لا توجد اختبارات منشورة حاليًا.</div>`}</div>`
        : `<section class="card stack">${results.length ? `<div class="table-wrap"><table><thead><tr><th>الاختبار</th><th>الدرجة</th><th>النسبة</th><th>نقاط التميز</th><th>التاريخ</th><th>الأخطاء والتفسير</th></tr></thead><tbody>${results.map((r) => {
            const exObj = exams.find((x) => x.id === r.exam_id);
            const exTitle = exObj?.title || "اختبار";
            const isOff = exObj?.exam_type === "official";
            const ptsVal = isOff ? Math.min(10, Math.max(0, Math.round((Number(r.percentage || 0) / 100) * 10))) : null;
            return `<tr><td>${esc(exTitle)}</td><td class="mono"><strong>${r.raw_score}/${r.max_score}</strong></td><td><span class="chip ${Number(r.percentage) >= 80 ? "chip-warn" : Number(r.percentage) >= 50 ? "chip-ok" : "chip-danger"}">${r.percentage}%${Number(r.percentage) >= 80 ? " " : ""}</span></td><td>${isOff ? `<span class="chip chip-teal mono">${ptsVal} / 10</span>` : `<span class="text-xs muted">تدريبي</span>`}</td><td class="text-xs muted">${new Date(r.graded_at).toLocaleDateString("ar-EG")}</td><td><button type="button" class="btn btn-teal btn-sm" data-rev-ex="${esc(r.exam_id)}" data-rev-att="${esc(r.attempt_id || "")}" data-rev-title="${esc(exTitle)}">${ICO.spark} مراجعة الأخطاء</button></td></tr>`;
          }).join("")}</tbody></table></div><div id="pastExamMistakesPanel" class="stack" hidden></div>` : `<div class="text-xs muted">لا توجد نتائج معلنة بعد.</div>`}</section>`}`;

      document.querySelectorAll("[data-sext]").forEach((b) => b.addEventListener("click", () => { STATE.studentExamSubTab = b.getAttribute("data-sext"); renderStudentExamsPortal(schoolId, school); }));
      document.querySelectorAll("[data-stex]").forEach((b) => b.addEventListener("click", () => { const ex = exams.find((x) => x.id === b.getAttribute("data-stex")); if (ex) startOrResumeStudentExam(schoolId, ex); }));
      document.querySelectorAll("[data-rev-ex]").forEach((b) => b.addEventListener("click", () => {
        const panel = $("pastExamMistakesPanel");
        if (!panel) return;
        panel.hidden = false;
        panel.scrollIntoView({ behavior: "smooth", block: "start" });
        loadAndRenderExamMistakes({
          containerEl: panel,
          attemptId: b.getAttribute("data-rev-att") || "",
          examId: b.getAttribute("data-rev-ex") || "",
          examTitle: b.getAttribute("data-rev-title") || "",
        });
      }));
    }

    // =========================================================================
    // 5. لوحة السوبر أدمن
    // =========================================================================
    async function renderSuperAdmin() {
      if (!STATE.userRecord?.is_super_admin) { STATE.route = "login"; return render(); }
      if (STATE.section === "schools") return renderSuperSchools();
      if (STATE.section === "global_news") return renderSuperGlobalNews();
      if (STATE.section === "global_db") return renderSuperGlobalDb();
      if (STATE.section === "status") return renderSuperStatus();
      const ov = CACHE.superOv;
      if (Date.now() - ov.loadedAt > CACHE_TTL_MS) {
        $("mainView").innerHTML = skeletonHtml(3, false);
        const [sAllR, sActR, stuR, tchR, admR, aR, fR] = await Promise.all([
          sb.from("schools").select("id", { count: "exact", head: true }),
          sb.from("schools").select("id", { count: "exact", head: true }).eq("status", "active"),
          sb.from("school_memberships").select("id", { count: "exact", head: true }).eq("membership_status", "active").eq("role", "student"),
          sb.from("school_memberships").select("id", { count: "exact", head: true }).eq("membership_status", "active").eq("role", "teacher"),
          sb.from("school_memberships").select("id", { count: "exact", head: true }).eq("membership_status", "active").in("role", ["school_admin", "assistant_admin"]),
          sb.from("security_alerts").select("id", { count: "exact", head: true }),
          sb.auth.mfa.listFactors(),
        ]);
        Object.assign(ov, {
          schoolsTotal: sAllR.count || 0,
          schoolsActive: sActR.count || 0,
          studentsCount: stuR.count || 0,
          teachersCount: tchR.count || 0,
          adminsCount: admR.count || 0,
          alertsCount: aR.count || 0,
          has2FA: (fR.data?.totp || []).some((f) => f.status === "verified"),
          loadedAt: Date.now(),
        });
      }
      $("mainView").innerHTML = `
        <div class="section-head"><div><h1 style="margin:0;font-size:1.35rem;">لوحة السوبر أدمن — APPLIX</h1><div class="text-xs muted">${esc(STATE.profileRecord?.full_name_ar || "")} · <span class="mono">${esc(STATE.userRecord.platform_code)}</span></div></div><span class="chip ${ov.has2FA ? "chip-ok" : "chip-warn"}">${ov.has2FA ? "2FA مفعّلة" : "2FA غير مفعّلة"}</span></div>
        <div class="stats-grid" style="margin-bottom:16px;">
          <div class="stat-card"><div><div class="stat-val" style="color:var(--accent-teal);">${ov.schoolsTotal ?? 0}</div><div class="stat-lbl">المدارس</div></div><span class="chip chip-ok">${ov.schoolsActive ?? 0} نشطة</span></div>
          <div class="stat-card"><div><div class="stat-val">${ov.studentsCount ?? 0}</div><div class="stat-lbl">الطلاب</div></div></div>
          <div class="stat-card"><div><div class="stat-val">${ov.teachersCount ?? 0}</div><div class="stat-lbl">المدرسون</div></div></div>
          <div class="stat-card"><div><div class="stat-val">${ov.adminsCount ?? 0}</div><div class="stat-lbl">الإدارة</div></div></div>
        </div>
        <div class="grid-2"><section class="card stack"><strong>إدارة المدارس والمديرين</strong><button type="button" class="btn btn-primary btn-sm" id="oSch">فتح إدارة المدارس</button></section><section class="card stack"><strong>الإعلانات والسجل (${ov.alertsCount})</strong><div class="row"><button type="button" class="btn btn-outline btn-sm" style="flex:1;" id="oNw">إعلانات عامة</button><button type="button" class="btn btn-outline btn-sm" style="flex:1;" id="oDb">السجل والحسابات</button></div></section></div>`;
      $("oSch").addEventListener("click", () => { STATE.section = "schools"; render(); });
      $("oNw").addEventListener("click", () => { STATE.section = "global_news"; render(); });
      $("oDb").addEventListener("click", () => { STATE.section = "global_db"; render(); });
    }

    async function renderSuperSchools() {
      $("mainView").innerHTML = `<div class="notice">جارٍ تحميل المدارس...</div>`;
      const [, aR] = await Promise.all([probeAndLoadSchools(), sb.from("school_memberships").select("id, schools(name_ar), users(platform_code, profiles(full_name_ar))").eq("role", "school_admin").order("joined_at", { ascending: false })]);
      const admins = aR.data || [];
      if (!STATE.logoMgrSchoolId || !STATE.schools.some((s) => s.id === STATE.logoMgrSchoolId)) {
        STATE.logoMgrSchoolId = STATE.schools[0]?.id || null;
      }
      const selSch = STATE.schools.find((s) => s.id === STATE.logoMgrSchoolId) || STATE.schools[0] || null;
      const selLogoUrl = STATE.pendingSchoolLogoDataUrl || (selSch ? await resolveSchoolLogoUrl(selSch.logo_path || "") : "");
      const selShape = selSch?.logo_shape || "circle";

      $("mainView").innerHTML = `
        <div class="section-head">
          <h1 style="margin:0;font-size:1.3rem;">المدارس والشعارات ومديرو المدارس</h1>
          <button type="button" class="btn btn-teal btn-sm" id="openBulkFromSuper">${ICO.users} توليد الحسابات الجماعي</button>
        </div>

        ${selSch ? `
        <section class="card card-gold stack" style="margin-bottom:14px;">
          <span class="chip chip-warn" style="width:fit-content;">إدارة شعارات المدارس داخل الحلقات الدوّارة</span>
          <div class="grid-2">
            <div class="stack" style="gap:10px;">
              <div class="field" style="margin:0;"><label class="field-label" for="lmSchoolSel">اختر المدرسة</label><select class="input" id="lmSchoolSel">${STATE.schools.map((s) => `<option value="${esc(s.id)}" ${s.id === selSch.id ? "selected" : ""}>${esc(s.name_ar)}</option>`).join("")}</select></div>
              <div>
                <div class="field-label" style="margin-bottom:6px;">1. شكل الشعار داخل الحلقات</div>
                <div class="shape-picker">
                  <button type="button" class="shape-opt ${selShape === "circle" ? "active" : ""}" id="lmPickCircle" data-sh="circle"><span class="shape-glyph-circle"></span><span>دائري</span><small class="text-xs muted">للشعارات المستديرة</small></button>
                  <button type="button" class="shape-opt ${selShape === "square" ? "active" : ""}" id="lmPickSquare" data-sh="square"><span class="shape-glyph-square"></span><span>مربع</span><small class="text-xs muted">احتواء كامل بدون قص</small></button>
                </div>
              </div>
              <div class="field" style="margin:0;"><label class="field-label" for="lmFile">2. رفع شعار جديد (PNG / JPG / SVG)</label><input class="input" type="file" id="lmFile" accept="image/*" /></div>
              <button type="button" class="btn btn-gold btn-block" id="lmSaveBtn">${ICO.save} حفظ الشعار والشكل وتطبيقه فورًا</button>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px;border-radius:16px;background:var(--bg-input);border:1px solid var(--border-subtle);">
              <span class="chip chip-teal">معاينة فورية كما يراها الطالب</span>
              <div class="rings-stage compact">
                <div class="ring-outer"></div><div class="ring-mid"></div><div class="ring-dots"></div>
                <div class="school-logo-frame ${selShape === "square" ? "shape-square" : "shape-circle"}" id="lmPrevFrame">
                  <img decoding="async" id="lmPrevImg" src="${esc(selLogoUrl)}" alt="معاينة الشعار" ${selLogoUrl ? "" : "hidden"} />
                  <div class="school-logo-placeholder" id="lmPrevPh" ${selLogoUrl ? "hidden" : ""}>${ICO.emblem}<span>شعار المدرسة</span></div>
                </div>
              </div>
              <small id="lmHint" class="text-xs muted" style="text-align:center;">${selShape === "square" ? "الوضع الحالي: مربع — احتواء كامل بدون قص الأطراف" : "الوضع الحالي: دائري — متناسق مع الحلقات الدوّارة"}</small>
            </div>
          </div>
        </section>` : ""}

        <section class="card stack" style="margin-bottom:14px;">
          <div class="row-between">
            <strong>المدارس المسجّلة (${STATE.schools.length})</strong>
            <input id="supSchQ" class="input" type="search" style="max-width:260px;min-height:38px;" value="${esc(STATE.superSchoolsSearch)}" placeholder="بحث باسم المدرسة أو الـ slug..." />
          </div>
          <div id="supSchList" class="stack">
            ${STATE.schools.filter((s) => !STATE.superSchoolsSearch.trim() || `${s.name_ar} ${s.name_en || ""} ${s.slug}`.toLowerCase().includes(STATE.superSchoolsSearch.trim().toLowerCase())).slice(0, 25).map((s) => `<div class="notice stack" style="background:var(--bg-elevated);border-color:var(--border-subtle);"><div class="row-between"><div class="row">${s.logo_path ? `<img loading="lazy" decoding="async" class="school-logo-thumb" data-school-logo="1" data-cover-path="${esc(s.logo_path)}" style="object-fit:${s.logo_shape === "square" ? "contain;padding:3px" : "cover"};" hidden alt="شعار" />` : `<div class="school-logo-thumb" style="display:grid;place-items:center;font-weight:900;color:var(--accent-teal);">${esc(s.slug.slice(0, 2).toUpperCase())}</div>`}<div><strong>${esc(s.name_ar)}</strong><div class="text-xs muted mono">${esc(s.slug)} · ${s.logo_shape === "square" ? "مربع" : "دائري"}</div></div></div><span class="chip ${s.status === "active" ? "chip-ok" : "chip-danger"}">${s.status === "active" ? "نشطة" : "موقوفة"}</span></div><div class="row" style="flex-wrap:wrap;gap:6px;"><button type="button" class="btn btn-primary btn-sm" data-ms="${esc(s.id)}">إدارة المدرسة</button><button type="button" class="btn btn-outline btn-sm" data-ts="${esc(s.id)}" data-nx="${s.status === "active" ? "suspended" : "active"}">${s.status === "active" ? "إيقاف" : "تفعيل"}</button><button type="button" class="btn btn-outline btn-sm" data-es="${esc(s.id)}">تعديل الاسم</button></div></div>`).join("") || `<div class="text-xs muted">لا توجد مدارس مطابقة.</div>`}
          </div>
          ${STATE.schools.length > 25 ? `<div class="text-xs muted" style="text-align:center;">يتم عرض أول 25 مدرسة — استخدم البحث للوصول السريع لأي مدرسة.</div>` : ""}
        </section>
        <section class="card stack" style="margin-bottom:14px;border-color:var(--accent-teal-border);"><strong>إضافة مدير مدرسة</strong><form id="cAdmF" class="grid-2"><select id="aSch" class="input" required>${STATE.schools.map((s) => `<option value="${esc(s.id)}">${esc(s.name_ar)}</option>`).join("")}</select><input id="aNm" class="input" required placeholder="اسم المدير" /><input id="aCd" class="input mono" required placeholder="ADM-01" />${passwordFieldHtml("aPs", "كلمة المرور (6+)", true, 6)}<div style="grid-column:1 / -1;" class="stack"><div id="aMsg" hidden></div><button type="submit" class="btn btn-primary" id="aBtn">إنشاء المدير</button></div></form>${admins.length ? `<div class="table-wrap"><table><thead><tr><th>ID</th><th>الاسم</th><th>المدرسة</th></tr></thead><tbody>${admins.map((a) => `<tr><td class="mono">${esc(a.users?.platform_code)}</td><td>${esc(a.users?.profiles?.full_name_ar)}</td><td>${esc(a.schools?.name_ar)}</td></tr>`).join("")}</tbody></table></div>` : ""}</section>
        <section class="card stack"><strong>إضافة مدرسة جديدة</strong><form id="addSchF" class="grid-3"><input id="nSl" class="input mono" required placeholder="school-2" pattern="[a-z0-9-]+" /><input id="nAr" class="input" required placeholder="الاسم بالعربية" /><input id="nEn" class="input" required placeholder="English Name" /><button type="submit" class="btn btn-teal btn-sm" style="grid-column:1 / -1;">إنشاء المدرسة</button></form></section>`;

      bindPasswordToggles(); hydrateSignedImages();
      $("openBulkFromSuper").addEventListener("click", () => { STATE.route = "bulk_accounts"; render(); });
      if ($("supSchQ")) $("supSchQ").addEventListener("input", debounce((e) => { STATE.superSchoolsSearch = e.target.value; const pos = e.target.selectionStart || 0; renderSuperSchools().then(() => { const el = $("supSchQ"); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (_) {} } }); }, 200));

      if (selSch) {
        const updatePrev = (shape, url) => {
          $("lmPickCircle").classList.toggle("active", shape === "circle");
          $("lmPickSquare").classList.toggle("active", shape === "square");
          $("lmPrevFrame").classList.remove("shape-circle", "shape-square");
          $("lmPrevFrame").classList.add(shape === "square" ? "shape-square" : "shape-circle");
          $("lmHint").textContent = shape === "square" ? "الوضع الحالي: مربع — احتواء كامل بدون قص الأطراف" : "الوضع الحالي: دائري — متناسق مع الحلقات الدوّارة";
          if (url !== undefined) {
            if (url) { $("lmPrevImg").src = url; $("lmPrevImg").hidden = false; $("lmPrevPh").hidden = true; }
            else { $("lmPrevImg").hidden = true; $("lmPrevPh").hidden = false; }
          }
        };
        $("lmSchoolSel").addEventListener("change", () => {
          STATE.logoMgrSchoolId = $("lmSchoolSel").value;
          STATE.pendingSchoolLogoFile = null; STATE.pendingSchoolLogoDataUrl = "";
          renderSuperSchools();
        });
        ["lmPickCircle", "lmPickSquare"].forEach((id) => $(id).addEventListener("click", () => {
          selSch.logo_shape = $(id).getAttribute("data-sh");
          updatePrev(selSch.logo_shape);
        }));
        $("lmFile").addEventListener("change", (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          STATE.pendingSchoolLogoFile = f;
          const r = new FileReader();
          r.onload = (ev) => { STATE.pendingSchoolLogoDataUrl = ev.target.result; updatePrev(selSch.logo_shape, ev.target.result); };
          r.readAsDataURL(f);
        });
        $("lmSaveBtn").addEventListener("click", async () => {
          const btn = $("lmSaveBtn"), origHtml = btn.innerHTML;
          btn.disabled = true; btn.textContent = "جارٍ الحفظ...";
          try {
            let finalPath = selSch.logo_path || "";
            if (STATE.pendingSchoolLogoFile) {
              const f = STATE.pendingSchoolLogoFile;
              const ext = (f.name.split(".").pop() || "png").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
              const objPath = `school-${selSch.id}-${Date.now()}.${ext}`;
              const { error: upErr } = await sb.storage.from(SCHOOL_LOGO_BUCKET).upload(objPath, f, { upsert: true, contentType: guessMimeType(f.name, f.type) });
              if (upErr) throw upErr;
              const { data: pub } = sb.storage.from(SCHOOL_LOGO_BUCKET).getPublicUrl(objPath);
              finalPath = pub.publicUrl;
            }
            const { error: dbErr } = await sb.from("schools").update({ logo_path: finalPath || null, logo_shape: selSch.logo_shape || "circle" }).eq("id", selSch.id);
            if (dbErr) throw dbErr;
            STATE.pendingSchoolLogoFile = null; STATE.pendingSchoolLogoDataUrl = "";
            invalidateSchoolCaches();
            showToast("تم حفظ شعار المدرسة وشكله بنجاح.");
            renderSuperSchools();
          } catch (err) {
            showToast("تعذر حفظ الشعار: " + (err.message || err), true);
            btn.disabled = false; btn.innerHTML = origHtml;
          }
        });
      }

      document.querySelectorAll("[data-ms]").forEach((b) => b.addEventListener("click", () => { STATE.superManagedSchool = STATE.schools.find((x) => x.id === b.getAttribute("data-ms")); STATE.route = "school_admin"; STATE.schoolTab = "curriculum"; render(); }));
      document.querySelectorAll("[data-ts]").forEach((b) => b.addEventListener("click", async () => { await must(sb.from("schools").update({ status: b.getAttribute("data-nx") }).eq("id", b.getAttribute("data-ts"))); invalidateSchoolCaches(); renderSuperSchools(); }));
      document.querySelectorAll("[data-es]").forEach((b) => b.addEventListener("click", async () => { const s = STATE.schools.find((x) => x.id === b.getAttribute("data-es")); const n = prompt("الاسم بالعربية:", s.name_ar); if (!n?.trim()) return; await must(sb.from("schools").update({ name_ar: n.trim() }).eq("id", s.id)); invalidateSchoolCaches(); renderSuperSchools(); }));
      $("cAdmF").addEventListener("submit", async (e) => { e.preventDefault(); const btn = $("aBtn"), msg = $("aMsg"); btn.disabled = true; try { const r = await callManageAccounts({ action: "create_school_admin", school_id: $("aSch").value, full_name_ar: $("aNm").value.trim(), platform_code: $("aCd").value.trim(), password: $("aPs").value }); msg.className = "notice notice-ok"; msg.textContent = `تم إنشاء المدير: ${r.platform_code}`; msg.hidden = false; invalidateSchoolCaches(); setTimeout(renderSuperSchools, 800); } catch (err) { msg.className = "notice notice-danger"; msg.textContent = err.message; msg.hidden = false; btn.disabled = false; } });
      $("addSchF").addEventListener("submit", async (e) => { e.preventDefault(); const { data: c, error } = await sb.from("schools").insert({ slug: $("nSl").value.trim().toLowerCase(), name_ar: $("nAr").value.trim(), name_en: $("nEn").value.trim(), status: "active", logo_shape: "circle", created_by: STATE.session.user.id }).select("id").single(); if (error) { showToast(error.message, true); return; } await must(sb.from("school_settings").insert({ school_id: c.id })); invalidateSchoolCaches(); renderSuperSchools(); });
    }

    async function renderSuperGlobalNews() {
      const { data } = await sb.from("announcements").select("id, title, body, created_at").eq("scope", "global").order("created_at", { ascending: false });
      $("mainView").innerHTML = `<h1 style="margin:4px 0 14px;font-size:1.3rem;">الإعلانات العامة (تظهر كإشعار منبثق لجميع المدارس)</h1>
        <section class="card stack" style="margin-bottom:14px;">
          <form id="gnF" class="stack">
            <input id="gnT" class="input" required placeholder="عنوان الإعلان العام" />
            <textarea id="gnB" class="input" required placeholder="نص الإعلان..."></textarea>
            <div id="gnErr" hidden></div>
            <button type="submit" class="btn btn-primary" id="gnBtn">نشر لجميع المدارس</button>
          </form>
        </section>
        <section class="card stack">${(data || []).map((a) => `<div class="notice notice-warn row-between"><div><strong>${esc(a.title)}</strong><div>${esc(a.body)}</div></div><button type="button" class="btn btn-danger btn-sm" data-dgn="${esc(a.id)}">حذف</button></div>`).join("") || `<div class="text-xs muted">لا توجد إعلانات عامة.</div>`}</section>`;
      $("gnF").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = $("gnBtn"), errBox = $("gnErr");
        btn.disabled = true; btn.textContent = "جارٍ النشر..."; errBox.hidden = true;
        try {
          await publishAnnouncementSafe({ schoolId: null, scope: "global", targetAudience: "all", title: $("gnT").value, body: $("gnB").value });
          invalidateSchoolCaches();
          showToast("تم نشر الإعلان العام بنجاح! سيظهر كإشعار فوري لجميع الطلاب.");
          renderSuperGlobalNews();
        } catch (err) {
          errBox.className = "notice notice-danger"; errBox.textContent = err.message || String(err); errBox.hidden = false;
          showToast(err.message || "تعذر نشر الإعلان.", true);
          btn.disabled = false; btn.textContent = "نشر لجميع المدارس";
        }
      });
      document.querySelectorAll("[data-dgn]").forEach((b) => b.addEventListener("click", async () => { if (!confirm("متأكد إنك عايز تحذف؟ مش هتقدر ترجّعه.")) return; await must(sb.from("announcements").delete().eq("id", b.getAttribute("data-dgn"))); invalidateSchoolCaches(); showToast("تم حذف الإعلان."); renderSuperGlobalNews(); }));
    }

    async function renderSuperGlobalDb() {
      const c = CACHE.superDb;
      const PAGE_SIZE = 50;
      const loadPage = async (reset = false) => {
        if (reset) { c.users = []; c.usersOffset = 0; c.hasMoreUsers = true; }
        const from = c.usersOffset || 0, to = from + PAGE_SIZE - 1;
        const { data } = await sb.from("users")
          .select("id, platform_code, is_super_admin, profiles(full_name_ar), school_memberships(role, schools(name_ar))")
          .order("created_at", { ascending: false })
          .range(from, to);
        const batch = data || [];
        c.users = reset ? batch : [...(c.users || []), ...batch];
        c.usersOffset = c.users.length;
        c.hasMoreUsers = batch.length === PAGE_SIZE;
      };
      if (Date.now() - c.loadedAt > CACHE_TTL_MS) {
        $("mainView").innerHTML = skeletonHtml(3, false);
        const [, aR, alR] = await Promise.all([
          loadPage(true),
          sb.from("audit_logs").select("action_type, actor_role, result, created_at").order("created_at", { ascending: false }).limit(40),
          sb.from("security_alerts").select("severity, event_type, created_at").order("created_at", { ascending: false }).limit(30),
        ]);
        Object.assign(c, { audits: aR.data || [], alerts: alR.data || [], loadedAt: Date.now() });
      }
      const rows = () => {
        const q = STATE.dbSearch.trim().toLowerCase();
        return (c.users || []).filter((u) => {
          const r = u.is_super_admin ? "super_admin" : (u.school_memberships?.[0]?.role || "none");
          return (STATE.dbRoleFilter === "all" || r === STATE.dbRoleFilter) && (!q || `${u.platform_code} ${u.profiles?.full_name_ar || ""}`.toLowerCase().includes(q));
        }).map((u) => {
          const m = u.school_memberships?.[0], rk = u.is_super_admin ? "super_admin" : (m?.role || "");
          return `<tr><td class="mono">${esc(u.platform_code)}</td><td>${esc(u.profiles?.full_name_ar || "—")}</td><td><span class="chip chip-teal">${esc(ROLE_LABELS[rk] || rk)}</span></td><td>${esc(m?.schools?.name_ar || "المنصة")}</td></tr>`;
        }).join("") || `<tr><td colspan="4" class="muted">لا توجد نتائج</td></tr>`;
      };
      $("mainView").innerHTML = `
        <div class="section-head"><h1 style="margin:0;font-size:1.3rem;">الحسابات وسجل الأمان</h1><button type="button" class="btn btn-outline btn-sm" id="refDb">تحديث</button></div>
        <div class="row" style="margin-bottom:12px;">
          <button type="button" class="btn btn-sm ${STATE.dbSubTab === "accounts" ? "btn-primary" : "btn-outline"}" data-dbt="accounts">الحسابات (${(c.users || []).length}${c.hasMoreUsers ? "+" : ""})</button>
          <button type="button" class="btn btn-sm ${STATE.dbSubTab === "audit" ? "btn-primary" : "btn-outline"}" data-dbt="audit">Audit Log</button>
          <button type="button" class="btn btn-sm ${STATE.dbSubTab === "alerts" ? "btn-primary" : "btn-outline"}" data-dbt="alerts">تنبيهات</button>
        </div>
        ${STATE.dbSubTab === "accounts" ? `
          <section class="card stack">
            <div class="grid-2">
              <input id="dbQ" class="input" type="search" value="${esc(STATE.dbSearch)}" placeholder="بحث بالـ ID أو الاسم..." />
              <select id="dbR" class="input"><option value="all">كل الأدوار</option>${Object.entries(ROLE_LABELS).map(([k, v]) => `<option value="${k}" ${STATE.dbRoleFilter === k ? "selected" : ""}>${v}</option>`).join("")}</select>
            </div>
            <div class="table-wrap"><table><thead><tr><th>ID</th><th>الاسم</th><th>الدور</th><th>المدرسة</th></tr></thead><tbody id="dbTb">${rows()}</tbody></table></div>
            ${c.hasMoreUsers ? `<div class="load-more-wrap"><button type="button" class="btn btn-outline btn-sm" id="dbMoreBtn">تحميل 50 حساب إضافي</button></div>` : ""}
          </section>`
        : STATE.dbSubTab === "audit" ? `<section class="card"><div class="table-wrap"><table><thead><tr><th>العملية</th><th>الدور</th><th>النتيجة</th><th>التاريخ</th></tr></thead><tbody>${c.audits.map((a) => `<tr><td class="mono">${esc(a.action_type)}</td><td>${esc(a.actor_role)}</td><td><span class="chip chip-ok">${esc(a.result)}</span></td><td class="text-xs muted">${new Date(a.created_at).toLocaleString("ar-EG")}</td></tr>`).join("")}</tbody></table></div></section>`
        : `<section class="card"><div class="table-wrap"><table><thead><tr><th>الخطورة</th><th>الحدث</th><th>التاريخ</th></tr></thead><tbody>${c.alerts.map((al) => `<tr><td><span class="chip chip-warn">${esc(al.severity)}</span></td><td class="mono">${esc(al.event_type)}</td><td class="text-xs muted">${new Date(al.created_at).toLocaleString("ar-EG")}</td></tr>`).join("")}</tbody></table></div></section>`}`;

      $("refDb").addEventListener("click", () => { c.loadedAt = 0; renderSuperGlobalDb(); });
      document.querySelectorAll("[data-dbt]").forEach((b) => b.addEventListener("click", () => { STATE.dbSubTab = b.getAttribute("data-dbt"); renderSuperGlobalDb(); }));
      if ($("dbQ")) $("dbQ").addEventListener("input", debounce((e) => { STATE.dbSearch = e.target.value; $("dbTb").innerHTML = rows(); }, 180));
      if ($("dbR")) $("dbR").addEventListener("change", (e) => { STATE.dbRoleFilter = e.target.value; $("dbTb").innerHTML = rows(); });
      if ($("dbMoreBtn")) $("dbMoreBtn").addEventListener("click", async () => {
        const b = $("dbMoreBtn"); b.disabled = true; b.textContent = "جارٍ التحميل...";
        await loadPage(false);
        renderSuperGlobalDb();
      });
    }

    async function renderSuperStatus() {
      const t1 = performance.now(), dbR = await sb.from("schools").select("id", { count: "exact", head: true }), m1 = Math.round(performance.now() - t1);
      const t2 = performance.now(), stR = await sb.storage.from("applix-files").list("", { limit: 1 }), m2 = Math.round(performance.now() - t2);
      const todayStart = new Date(); todayStart.setUTCHours(0, 0, 0, 0);
      const aiR = await sb.from("ai_usage_logs").select("id", { count: "exact", head: true }).gte("created_at", todayStart.toISOString());
      $("mainView").innerHTML = `<div class="section-head"><h1 style="margin:0;font-size:1.3rem;">حالة النظام والذكاء الاصطناعي</h1><button type="button" class="btn btn-teal btn-sm" id="stOpenAi">${ICO.spark} تجربة المساعد الذكي</button></div><div class="card"><div class="table-wrap"><table><thead><tr><th>الخدمة</th><th>الحالة</th><th>الاستجابة / الاستخدام</th></tr></thead><tbody><tr><td>Database + RLS + Gamification Triggers</td><td><span class="chip ${dbR.error ? "chip-danger" : "chip-ok"}">${dbR.error ? "خطأ" : "تعمل"}</span></td><td class="mono">${m1} ms</td></tr><tr><td>Storage + TUS + Avatars & Logos</td><td><span class="chip ${stR.error ? "chip-danger" : "chip-ok"}">${stR.error ? "خطأ" : "تعمل"}</span></td><td class="mono">${m2} ms</td></tr><tr><td>APPLIX AI Assistant (applix-ai)</td><td><span class="chip ${aiR.error ? "chip-warn" : "chip-ok"}">${aiR.error ? "بانتظار SQL" : "جاهز"}</span></td><td class="mono">${aiR.error ? "—" : `${aiR.count || 0} طلب اليوم`}</td></tr><tr><td>Edge Functions + Standalone Super PWA</td><td><span class="chip chip-ok">مفعّلة</span></td><td>—</td></tr></tbody></table></div></div>`;
      if ($("stOpenAi")) $("stOpenAi").addEventListener("click", () => { STATE.route = "ai_assistant"; render(); });
    }

    // =========================================================================
    // 6. الجدول والواجبات والمكتبة والمناهج والطاقم والطلاب والإعلانات
    // =========================================================================
    async function renderTimetableView(schoolId, school, opts = {}) {
      const { canManage = false, teacherMembershipId = null, isSuperManaging = false } = opts;
      $("mainView").innerHTML = `<div class="notice">جارٍ تحميل الجدول...</div>`;
      const [cur, tt, tR] = await Promise.all([loadCurriculum(schoolId), loadTimetables(schoolId), sb.from("school_memberships").select("id, users(profiles(full_name_ar))").eq("school_id", schoolId).eq("role", "teacher").eq("membership_status", "active")]);
      const teachers = tR.data || [], slots = teacherMembershipId ? tt.list.filter((s) => s.teacher_membership_id === teacherMembershipId) : tt.list;
      const draw = () => {
        const flt = slots.filter((sl) => (teacherMembershipId || STATE.ttGradeFilter === "all" || sl.grade_id === STATE.ttGradeFilter) && (teacherMembershipId || STATE.ttSpecFilter === "all" || !sl.specialization_id || sl.specialization_id === STATE.ttSpecFilter));
        if (!flt.length) return `<div class="notice">لا توجد حصص مسجّلة حاليًا.</div>`;
        return DAYS_AR.map((d) => {
          const ds = flt.filter((x) => String(x.day_of_week) === String(d.v));
          if (!ds.length) return "";
          return `<section class="card stack" style="margin-bottom:10px;"><strong style="color:var(--accent-teal);">${d.label}</strong>${ds.map((sl) => `<div class="slot-card"><div><strong>${esc(cur.subjects.find((x) => x.id === sl.subject_id)?.name_ar || "مادة")}</strong><div class="text-xs muted">${esc(cur.grades.find((x) => x.id === sl.grade_id)?.name_ar || "")}${sl.room_label ? " · " + esc(sl.room_label) : ""}</div></div><div class="row" style="gap:6px;"><span class="chip chip-blue mono">${esc(String(sl.start_time).slice(0, 5))}-${esc(String(sl.end_time).slice(0, 5))}</span>${canManage ? `<button type="button" class="btn btn-danger btn-sm" data-dtt="${esc(sl.id)}">حذف</button>` : ""}</div></div>`).join("")}</section>`;
        }).join("");
      };
      $("mainView").innerHTML = `${isSuperManaging ? `<div style="margin-bottom:10px;"><button type="button" class="btn btn-outline btn-sm" id="backSuperBtn">← السوبر أدمن</button></div>` : ""}<h1 style="margin:4px 0 12px;font-size:1.3rem;">الجدول الدراسي</h1>${canManage ? `<section class="card stack" style="margin-bottom:14px;"><form id="attF" class="grid-3"><select id="ttD" class="input">${DAYS_AR.map((d) => `<option value="${d.v}">${d.label}</option>`).join("")}</select><select id="ttG" class="input" required>${cur.grades.map((g) => `<option value="${esc(g.id)}">${esc(g.name_ar)}</option>`).join("")}</select><select id="ttSp" class="input"><option value="">عام</option>${cur.specs.map((sp) => `<option value="${esc(sp.id)}">${esc(sp.name_ar)}</option>`).join("")}</select><select id="ttSu" class="input" required>${cur.subjects.map((s) => `<option value="${esc(s.id)}">${esc(s.name_ar)}</option>`).join("")}</select><select id="ttT" class="input"><option value="">بدون مدرس</option>${teachers.map((t) => `<option value="${esc(t.id)}">${esc(t.users?.profiles?.full_name_ar || "")}</option>`).join("")}</select><input id="ttR" class="input" placeholder="القاعة" /><input id="ttS" class="input mono" type="time" value="08:00" required /><input id="ttE" class="input mono" type="time" value="08:45" required /><button type="submit" class="btn btn-primary" ${cur.subjects.length ? "" : "disabled"}>إضافة حصة</button></form></section>` : ""}${!teacherMembershipId ? `<div class="grid-2" style="margin-bottom:12px;"><select id="ttFG" class="input"><option value="all">كل الصفوف</option>${cur.grades.map((g) => `<option value="${esc(g.id)}" ${STATE.ttGradeFilter === g.id ? "selected" : ""}>${esc(g.name_ar)}</option>`).join("")}</select><select id="ttFSp" class="input"><option value="all">كل التخصصات</option>${cur.specs.map((sp) => `<option value="${esc(sp.id)}" ${STATE.ttSpecFilter === sp.id ? "selected" : ""}>${esc(sp.name_ar)}</option>`).join("")}</select></div>` : ""}<div id="ttW">${draw()}</div>`;
      const bindD = () => document.querySelectorAll("[data-dtt]").forEach((b) => b.addEventListener("click", async () => { if (!confirm("متأكد إنك عايز تحذف؟ مش هتقدر ترجّعه.")) return; await must(sb.from("timetables").delete().eq("id", b.getAttribute("data-dtt"))); invalidateSchoolCaches(); renderTimetableView(schoolId, school, opts); }));
      bindD();
      if ($("backSuperBtn")) $("backSuperBtn").addEventListener("click", () => { STATE.superManagedSchool = null; STATE.route = "super_admin"; STATE.section = "schools"; render(); });
      if ($("ttFG")) $("ttFG").addEventListener("change", (e) => { STATE.ttGradeFilter = e.target.value; $("ttW").innerHTML = draw(); bindD(); });
      if ($("ttFSp")) $("ttFSp").addEventListener("change", (e) => { STATE.ttSpecFilter = e.target.value; $("ttW").innerHTML = draw(); bindD(); });
      if (canManage && $("attF")) $("attF").addEventListener("submit", async (e) => { e.preventDefault(); await must(sb.from("timetables").insert({ school_id: schoolId, grade_id: $("ttG").value, specialization_id: $("ttSp").value || null, subject_id: $("ttSu").value, teacher_membership_id: $("ttT").value || null, day_of_week: Number($("ttD").value), start_time: $("ttS").value, end_time: $("ttE").value, room_label: $("ttR").value.trim() || null })); invalidateSchoolCaches(); renderTimetableView(schoolId, school, opts); });
    }

    async function renderTeacherAssignments(schoolId, school, tm) {
      $("mainView").innerHTML = skeletonHtml(3, false);
      const [cur, taR, assR, stuMap] = await Promise.all([
        loadCurriculum(schoolId),
        sb.from("teacher_assignments").select("id, grade_id, subject_id, specialization_id").eq("teacher_membership_id", tm.id),
        sb.from("assignments").select("*, file_metadata(object_key, original_filename, mime_type, size_bytes)").eq("school_id", schoolId).eq("created_by", STATE.session.user.id).order("created_at", { ascending: false }),
        loadSchoolStudentsMap(schoolId),
      ]);
      const myTA = taR.data || [], myAss = assR.data || [], assIds = myAss.map((a) => a.id);
      let subs = [], revs = [], fmMap = new Map();
      if (assIds.length) {
        const { data: sd } = await sb.from("submissions").select("*").in("assignment_id", assIds).order("submitted_at", { ascending: false });
        subs = sd || [];
        const sIds = subs.map((s) => s.id), fIds = [...new Set(subs.flatMap((s) => Array.isArray(s.file_ids) ? s.file_ids : []))];
        const [rR, fR] = await Promise.all([
          sIds.length ? sb.from("submission_reviews").select("*").in("submission_id", sIds) : Promise.resolve({ data: [] }),
          fIds.length ? sb.from("file_metadata").select("id, object_key, original_filename, mime_type, size_bytes").in("id", fIds) : Promise.resolve({ data: [] }),
        ]);
        revs = rR.data || []; (fR.data || []).forEach((f) => fmMap.set(f.id, f));
      }

      const evalChoices = ["ممتاز", "جيد جدًا", "جيد", "يحتاج تحسين"];
      const renderFileItemHtml = (fm, subName = "عام") => {
        if (!fm || !fm.object_key) return "";
        const fType = fileTypeLabel(fm.original_filename, fm.mime_type);
        const fSize = fm.size_bytes ? ` · ${formatBytes(fm.size_bytes)}` : "";
        return `<div class="sub-file-row">
          <div class="sub-file-meta">
            <span class="chip chip-blue" style="flex-shrink:0;">${esc(fType)}</span>
            <div style="min-width:0;">
              <div class="sub-file-name" title="${esc(fm.original_filename)}">${esc(fm.original_filename)}</div>
              <div class="text-xs muted mono">${esc(fType)}${esc(fSize)}</div>
            </div>
          </div>
          <div class="row" style="gap:6px;flex-shrink:0;">
            <button type="button" class="btn btn-teal btn-sm" data-preview-path="${esc(fm.object_key)}" data-preview-name="${esc(fm.original_filename)}" data-preview-mime="${esc(fm.mime_type || "")}" data-preview-subject="${esc(subName)}">${ICO.eye} معاينة</button>
            <button type="button" class="btn btn-outline btn-sm" data-dl-kind="other" data-dl-path="${esc(fm.object_key)}" data-dl-name="${esc(fm.original_filename)}">${ICO.download} تحميل</button>
          </div>
        </div>`;
      };

      const filterSubsForAssignment = (aId) => {
        const q = STATE.teacherAssignSearch.trim().toLowerCase();
        const flt = STATE.teacherAssignFilter || "all";
        return subs.filter((s) => {
          if (s.assignment_id !== aId) return false;
          const rv = revs.find((r) => r.submission_id === s.id);
          if (flt === "pending" && rv) return false;
          if (flt === "reviewed" && !rv) return false;
          if (!q) return true;
          const st = stuMap.get(s.student_user_id) || {};
          return `${st.platform_code || ""} ${st.full_name_ar || ""} ${st.full_name_en || ""} ${s.notes || ""}`.toLowerCase().includes(q);
        });
      };

      const renderAssignmentsListHtml = () => myAss.map((a) => {
        const allAs = subs.filter((s) => s.assignment_id === a.id);
        const aS = filterSubsForAssignment(a.id);
        const unreviewedCnt = allAs.filter((s) => !revs.some((r) => r.submission_id === s.id)).length;
        const subName = cur.subjects.find((x) => x.id === a.subject_id)?.name_ar || "عام";
        const gradeName = cur.grades.find((x) => x.id === a.grade_id)?.name_ar || "";
        const specName = cur.specs.find((x) => x.id === a.specialization_id)?.name_ar || "";
        const dueMs = a.due_at ? new Date(a.due_at).getTime() : 0;
        return `<section class="card stack">
          <div class="row-between">
            <div>
              <span class="chip ${a.assignment_kind === "project" ? "chip-warn" : "chip-blue"}">${a.assignment_kind === "project" ? "مشروع" : "واجب"}</span>
              <strong style="margin-inline-start:6px;font-size:1.02rem;">${esc(a.title)}</strong>
              <div class="text-xs muted">${esc(subName)}${gradeName ? " · " + esc(gradeName) : ""}${specName ? " · " + esc(specName) : ""} · آخر موعد: ${new Date(a.due_at).toLocaleString("ar-EG")}</div>
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-da="${esc(a.id)}">${ICO.trash} حذف</button>
          </div>
          ${a.description ? `<div class="text-xs muted">${esc(a.description)}</div>` : ""}
          ${a.file_metadata?.object_key ? renderFileItemHtml(a.file_metadata, subName) : ""}
          <details ${allAs.length ? "open" : ""}>
            <summary class="sub-details-summary">
              <span>${ICO.users} تسليمات الطلاب (${aS.length}${aS.length !== allAs.length ? ` من ${allAs.length}` : ""})</span>
              <span class="chip ${unreviewedCnt ? "chip-warn" : "chip-ok"}">${unreviewedCnt ? `${unreviewedCnt} بانتظار المراجعة` : allAs.length ? "تمت المراجعة" : "لا توجد تسليمات بعد"}</span>
            </summary>
            <div class="stack" style="margin-top:12px;">
              ${aS.map((s) => {
                const st = stuMap.get(s.student_user_id) || {};
                const rv = revs.find((r) => r.submission_id === s.id);
                const stuName = st.full_name_ar || "طالب";
                const stuNameEn = st.full_name_en || "";
                const stuCode = st.platform_code || "—";
                const isAct = (st.membership_status || "active") === "active";
                const avUrl = resolveAvatarUrl(st.avatar_path || "");
                const initCh = (stuNameEn || stuName).trim().charAt(0).toUpperCase() || "ط";
                const fList = (Array.isArray(s.file_ids) ? s.file_ids : []).map((fid) => fmMap.get(fid)).filter(Boolean);
                const subMs = s.submitted_at ? new Date(s.submitted_at).getTime() : 0;
                const subTime = s.submitted_at ? new Date(s.submitted_at).toLocaleString("ar-EG") : "";
                const isLate = Boolean(dueMs && subMs && subMs > dueMs);
                return `<article class="sub-card">
                  <div class="row-between">
                    <div class="row" style="gap:10px;min-width:0;">
                      ${avUrl ? `<img loading="lazy" decoding="async" class="stu-av-mini" src="${esc(avUrl)}" alt="${esc(stuName)}" />` : `<span class="stu-av-mini">${esc(initCh)}</span>`}
                      <div style="min-width:0;">
                        <strong style="display:block;font-size:.96rem;">${esc(stuName)} <span class="code-chip" style="font-size:.73rem;margin-inline-start:4px;">${esc(stuCode)}</span></strong>
                        ${stuNameEn ? `<div class="text-xs muted en-font">${esc(stuNameEn)}</div>` : ""}
                      </div>
                    </div>
                    <div class="row" style="gap:6px;flex-wrap:wrap;">
                      <span class="chip ${isLate ? "chip-danger" : "chip-ok"}">${isLate ? "متأخر عن الموعد" : "في الموعد ✓"}</span>
                      <span class="chip ${rv ? "chip-ok" : "chip-warn"}">${rv ? esc(rv.evaluation_label) : "قيد المراجعة"}</span>
                      ${rv ? `<span class="chip chip-teal mono">+${Number(rv.points_awarded ?? 0)} / 10 نقاط</span>` : ""}
                    </div>
                  </div>

                  <div class="stu-meta-strip">
                    <span><strong>الحساب:</strong> ${isAct ? "نشط" : "موقوف"}</span>
                    ${gradeName ? `<span>· <strong>الصف:</strong> ${esc(gradeName)}</span>` : ""}
                    ${specName ? `<span>· <strong>التخصص:</strong> ${esc(specName)}</span>` : ""}
                    ${st.total_points !== null && st.total_points !== undefined ? `<span>· <strong>النقاط:</strong> ${st.total_points}${st.school_rank ? ` (الترتيب #${st.school_rank})` : ""}</span>` : ""}
                    ${subTime ? `<span>· <strong>وقت التسليم:</strong> ${esc(subTime)}</span>` : ""}
                  </div>

                  ${s.notes ? `<div class="sub-note-box"><div class="sub-note-lbl">ملاحظات وإجابة الطالب:</div><div class="sub-note-txt">${esc(s.notes)}</div></div>` : ""}

                  ${fList.length ? `<div class="stack" style="gap:8px;">${fList.map((fm) => renderFileItemHtml(fm, subName)).join("")}</div>` : (!s.notes ? `<div class="text-xs muted">لم يُرفق الطالب ملفًا أو ملاحظات.</div>` : "")}

                  <form class="grid-2 rvF" data-rs="${esc(s.id)}" data-has-rv="${rv ? "1" : "0"}" style="padding-top:8px;border-top:1px solid var(--border-subtle);gap:8px;">
                    <select class="input rL">${evalChoices.map((opt) => `<option value="${opt}" ${(rv?.evaluation_label || "ممتاز") === opt ? "selected" : ""}>${opt}</option>`).join("")}</select>
                    <select class="input rPts" title="نقاط الواجب (0 إلى 10)">
                      ${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((n) => `<option value="${n}" ${(rv ? Number(rv.points_awarded ?? 0) : 10) === n ? "selected" : ""}>النقاط: ${n} / 10</option>`).join("")}
                    </select>
                    <input class="input rFb" value="${esc(rv?.feedback || "")}" placeholder="ملاحظة المدرس للطالب..." />
                    <button type="submit" class="btn btn-teal btn-sm rBtn">${rv ? "تحديث التقييم والنقاط" : "حفظ التقييم والنقاط"}</button>
                  </form>
                </article>`;
              }).join("") || `<div class="text-xs muted" style="padding:8px 4px;">${allAs.length ? "لا توجد تسليمات مطابقة لفلتر البحث." : "لم يُسلّم أي طالب هذا الواجب بعد."}</div>`}
            </div>
          </details>
        </section>`;
      }).join("") || `<section class="card"><div class="text-xs muted">لا توجد واجبات منشورة بعد.</div></section>`;

      $("mainView").innerHTML = `
        <div class="section-head">
          <h1 style="margin:0;font-size:1.3rem;">الواجبات والمشروعات</h1>
          <div class="row" style="gap:6px;flex-wrap:wrap;">
            ${subs.length ? `<button type="button" class="btn btn-teal btn-sm" id="expSubsXls">${ICO.download} تصدير التسليمات Excel</button>` : ""}
            <span class="chip chip-teal">${myAss.length} واجب · ${subs.length} تسليم</span>
          </div>
        </div>
        <details class="admin-form-drawer" ${myAss.length === 0 ? "open" : ""}>
          <summary>
            <span>+ نشر واجب أو مشروع جديد</span>
            <span class="chip chip-teal">اضغط للفتح / الإغلاق</span>
          </summary>
          ${!myTA.length ? `<div class="notice notice-warn">لم تُسنَد لك مواد بعد.</div>` : `
          <form id="cAssF" class="stack">
            <div class="grid-2">
              <div class="field" style="margin:0;">
                <label class="field-label" for="aK">النوع *</label>
                <select id="aK" class="input"><option value="assignment">واجب منزلي</option><option value="project">مشروع تطبيقي</option></select>
              </div>
              <div class="field" style="margin:0;">
                <label class="field-label" for="aTa">المادة والصف الدراسي *</label>
                <select id="aTa" class="input">${myTA.map((t, i) => `<option value="${i}">${esc(cur.subjects.find((x) => x.id === t.subject_id)?.name_ar)} — ${esc(cur.grades.find((x) => x.id === t.grade_id)?.name_ar)}</option>`).join("")}</select>
              </div>
            </div>
            <div class="grid-2">
              <div class="field" style="margin:0;">
                <label class="field-label" for="aTi">عنوان الواجب أو المشروع *</label>
                <input id="aTi" class="input" required placeholder="مثال: حل تمارين الوحدة الأولى" />
              </div>
              <div class="field" style="margin:0;">
                <label class="field-label" for="aDu">آخر موعد للتسليم *</label>
                <input id="aDu" class="input mono" type="datetime-local" required />
              </div>
            </div>
            <div class="field" style="margin:0;">
              <label class="field-label" for="aDs">التعليمات والوصف (اختياري)</label>
              <textarea id="aDs" class="input" placeholder="اكتب التعليمات المطلوبة من الطالب بوضوح..."></textarea>
            </div>
            <div class="field" style="margin:0;">
              <label class="field-label">ملف مرفق مع الواجب (اختياري)</label>
              <input id="aFi" type="file" accept="${ACCEPTED_EXT}" hidden />
              <div class="upload-zone" id="aFiDrop"><div class="text-xs muted" id="aFiDropTxt">اضغط لاختيار ملف مرفق (PDF / Word / صورة) — اختياري</div><span class="upload-zone-btn">${ICO.upload} اختيار ملف</span></div>
            </div>
            <div id="cAssMsg" hidden></div>
            <button type="submit" class="btn btn-primary" id="aSb">نشر الواجب وإرسال إشعار للطلاب</button>
          </form>`}
        </details>

        ${subs.length ? `
        <section class="card" style="margin-bottom:14px;padding:12px 14px;">
          <div class="grid-2">
            <input id="taStuQ" class="input" type="search" value="${esc(STATE.teacherAssignSearch)}" placeholder="ابحث في التسليمات باسم الطالب أو الـ ID..." />
            <select id="taStuFlt" class="input">
              <option value="all" ${STATE.teacherAssignFilter === "all" ? "selected" : ""}>كل التسليمات (${subs.length})</option>
              <option value="pending" ${STATE.teacherAssignFilter === "pending" ? "selected" : ""}>بانتظار المراجعة</option>
              <option value="reviewed" ${STATE.teacherAssignFilter === "reviewed" ? "selected" : ""}>تمت مراجعتها</option>
            </select>
          </div>
        </section>` : ""}

        <section class="stack" id="teacherAssListWrap">${renderAssignmentsListHtml()}</section>`;

      const bindListEvents = () => {
        bindDownloadButtons();
        document.querySelectorAll("[data-da]").forEach((b) => b.addEventListener("click", async () => {
          if (!confirm("متأكد إنك عايز تحذف الواجب؟ مش هتقدر ترجّعه.")) return;
          await must(sb.from("assignments").delete().eq("id", b.getAttribute("data-da")));
          showToast("تم حذف الواجب.");
          renderTeacherAssignments(schoolId, school, tm);
        }));
        document.querySelectorAll(".rvF").forEach((f) => {
          const selLbl = f.querySelector(".rL"), selPts = f.querySelector(".rPts");
          if (selLbl && selPts && f.getAttribute("data-has-rv") === "0") {
            const mapDef = { "ممتاز": 10, "جيد جدًا": 8, "جيد": 6, "يحتاج تحسين": 4 };
            selLbl.addEventListener("change", () => { if (mapDef[selLbl.value] !== undefined) selPts.value = String(mapDef[selLbl.value]); });
          }
          f.addEventListener("submit", async (e) => {
            e.preventDefault();
            const sid = f.getAttribute("data-rs"), btn = f.querySelector(".rBtn");
            const pts = Math.max(0, Math.min(10, parseInt(f.querySelector(".rPts")?.value ?? "0", 10) || 0));
            btn.disabled = true; btn.textContent = "جارٍ الحفظ...";
            try {
              const { error } = await sb.rpc("grade_student_submission", {
                p_submission_id: sid,
                p_evaluation_label: f.querySelector(".rL").value,
                p_feedback: f.querySelector(".rFb").value.trim() || null,
                p_points: pts,
              });
              if (error) throw error;
              CACHE.studentsDir.loadedAt = 0;
              showToast(`تم حفظ التقييم ومنح ${pts} نقطة للطالب بنجاح.`);
              renderTeacherAssignments(schoolId, school, tm);
            } catch (err) {
              showToast(err.message || "تعذر حفظ التقييم.", true);
              btn.disabled = false; btn.textContent = "حفظ التقييم والنقاط";
            }
          });
        });
      };
      bindListEvents();

      if ($("taStuQ")) $("taStuQ").addEventListener("input", debounce((e) => { STATE.teacherAssignSearch = e.target.value; $("teacherAssListWrap").innerHTML = renderAssignmentsListHtml(); bindListEvents(); }, 180));
      if ($("taStuFlt")) $("taStuFlt").addEventListener("change", (e) => { STATE.teacherAssignFilter = e.target.value; $("teacherAssListWrap").innerHTML = renderAssignmentsListHtml(); bindListEvents(); });
      if ($("expSubsXls")) $("expSubsXls").addEventListener("click", async () => {
        try {
          await loadLib("xlsx");
          const rows = subs.map((s, i) => {
            const a = myAss.find((x) => x.id === s.assignment_id) || {};
            const st = stuMap.get(s.student_user_id) || {};
            const rv = revs.find((r) => r.submission_id === s.id);
            return {
              "#": i + 1,
              "الواجب": a.title || "",
              "ID الطالب": st.platform_code || "—",
              "اسم الطالب": st.full_name_ar || "طالب",
              "الاسم بالإنجليزي": st.full_name_en || "",
              "وقت التسليم": s.submitted_at ? new Date(s.submitted_at).toLocaleString("ar-EG") : "",
              "ملاحظات الطالب": s.notes || "",
              "التقييم": rv?.evaluation_label || "قيد المراجعة",
              "النقاط (من 10)": rv ? Number(rv.points_awarded ?? 0) : "",
              "ملاحظة المدرس": rv?.feedback || "",
            };
          });
          const ws = XLSX.utils.json_to_sheet(rows);
          ws["!cols"] = [{ wch: 6 }, { wch: 26 }, { wch: 15 }, { wch: 26 }, { wch: 20 }, { wch: 22 }, { wch: 30 }, { wch: 15 }, { wch: 14 }, { wch: 24 }];
          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, "Submissions");
          XLSX.writeFile(wb, `APPLIX-Submissions-${Date.now()}.xlsx`);
          showToast("تم تصدير كشف تسليمات الواجبات بنجاح.");
        } catch (err) { showToast(err.message || "تعذر التصدير.", true); }
      });

      if ($("aFiDrop") && $("aFi")) {
        $("aFiDrop").addEventListener("click", () => $("aFi").click());
        $("aFi").addEventListener("change", () => {
          const f = $("aFi").files?.[0];
          if (f) { $("aFiDrop").classList.add("has-file"); $("aFiDropTxt").textContent = `${f.name} (${formatBytes(f.size)})`; }
        });
      }
      if ($("cAssF")) $("cAssF").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = $("aSb"), msg = $("cAssMsg");
        btn.disabled = true; btn.textContent = "جارٍ النشر..."; msg.hidden = true;
        try {
          const ta = myTA[Number($("aTa").value)], f = $("aFi").files[0];
          let aid = null;
          if (f) {
            const p = `${schoolId}/assignments/${Date.now()}.${(f.name.split(".").pop() || "bin").replace(/[^a-zA-Z0-9]/g, "")}`;
            const { mimeType } = await uploadFileResumable({ file: f, objectPath: p });
            const { data: fm } = await must(sb.from("file_metadata").insert({ school_id: schoolId, storage_provider: "supabase", bucket: "applix-files", object_key: p, original_filename: f.name, mime_type: mimeType, size_bytes: f.size, owner_context: "assignment", uploaded_by: STATE.session.user.id, is_deleted: false }).select("id").single());
            aid = fm?.id || null;
          }
          const aTitle = $("aTi").value.trim();
          const aKindLbl = $("aK").value === "project" ? "مشروع جديد" : "واجب جديد";
          const aSubName = cur.subjects.find((x) => x.id === ta.subject_id)?.name_ar || "عام";
          await must(sb.from("assignments").insert({ school_id: schoolId, subject_id: ta.subject_id, grade_id: ta.grade_id, specialization_id: ta.specialization_id || null, assignment_kind: $("aK").value, title: aTitle, description: $("aDs").value.trim() || null, due_at: new Date($("aDu").value).toISOString(), attachment_file_id: aid, created_by: STATE.session.user.id }));
          sendRealWebPush({
            schoolId,
            gradeId: ta.grade_id || null,
            audience: "students",
            title: `${aKindLbl}: ${aTitle}`,
            body: `المادة: ${aSubName} — آخر موعد: ${new Date($("aDu").value).toLocaleDateString("ar-EG")}`,
            actionRoute: "assignments",
          });
          showToast("تم نشر الواجب وإرسال إشعار فوري لطلاب الصف.");
          renderTeacherAssignments(schoolId, school, tm);
        } catch (err) {
          msg.className = "notice notice-danger"; msg.textContent = err.message || String(err); msg.hidden = false;
          showToast(err.message || "تعذر نشر الواجب.", true);
          btn.disabled = false; btn.textContent = "نشر الواجب";
        }
      });
    }

    async function renderStudentAssignments(schoolId, school) {
      $("mainView").innerHTML = skeletonHtml(3, false);
      const uid = STATE.session.user.id;
      const [cur, aR, sR] = await Promise.all([
        loadCurriculum(schoolId),
        sb.from("assignments").select("*, file_metadata(object_key, original_filename, mime_type, size_bytes)").eq("school_id", schoolId).order("due_at"),
        sb.from("submissions").select("*").eq("school_id", schoolId).eq("student_user_id", uid),
      ]);
      const myGid = getStudentGradeId();
      const ass = (aR.data || []).filter((a) => !myGid || !a.grade_id || a.grade_id === myGid), subs = sR.data || [], sIds = subs.map((s) => s.id);
      const myFids = [...new Set(subs.flatMap((s) => Array.isArray(s.file_ids) ? s.file_ids : []))];
      const [revR, myFmR] = await Promise.all([
        sIds.length ? sb.from("submission_reviews").select("*").in("submission_id", sIds) : Promise.resolve({ data: [] }),
        myFids.length ? sb.from("file_metadata").select("id, object_key, original_filename, mime_type, size_bytes").in("id", myFids) : Promise.resolve({ data: [] }),
      ]);
      const revs = revR.data || [];
      const myFmMap = new Map((myFmR.data || []).map((f) => [f.id, f]));

      $("mainView").innerHTML = `<h1 style="margin:4px 0 12px;font-size:1.3rem;">الواجبات والمشروعات (يحدد المدرس النقاط حتى 10 نقاط بعد التقييم)</h1><div class="stack">${ass.map((a) => {
        const ms = subs.find((s) => s.assignment_id === a.id), rv = ms ? revs.find((r) => r.submission_id === ms.id) : null;
        const subName = cur.subjects.find((x) => x.id === a.subject_id)?.name_ar || "عام";
        const myFiles = ms && Array.isArray(ms.file_ids) ? ms.file_ids.map((fid) => myFmMap.get(fid)).filter(Boolean) : [];
        return `<section class="card stack">
          <div class="row-between">
            <div>
              <span class="chip ${a.assignment_kind === "project" ? "chip-warn" : "chip-blue"}">${a.assignment_kind === "project" ? "مشروع" : "واجب"}</span>
              <strong style="margin-inline-start:6px;">${esc(a.title)}</strong>
              <div class="text-xs muted">${esc(subName)} · آخر موعد: ${new Date(a.due_at).toLocaleString("ar-EG")}</div>
            </div>
            <span class="chip ${rv ? "chip-ok" : ms ? "chip-teal" : "chip-warn"}">${rv ? esc(rv.evaluation_label) : ms ? "تم التسليم ✓" : "لم يُسلّم"}</span>
          </div>
          ${a.description ? `<div class="text-xs">${esc(a.description)}</div>` : ""}
          ${a.file_metadata?.object_key ? `<div class="row" style="gap:6px;flex-wrap:wrap;"><button type="button" class="btn btn-outline btn-sm" data-preview-path="${esc(a.file_metadata.object_key)}" data-preview-name="${esc(a.file_metadata.original_filename)}" data-preview-mime="${esc(a.file_metadata.mime_type || "")}" data-preview-subject="${esc(subName)}">${ICO.eye} معاينة المرفق</button><button type="button" class="btn btn-primary btn-sm" data-dl-kind="other" data-dl-path="${esc(a.file_metadata.object_key)}" data-dl-name="${esc(a.file_metadata.original_filename)}">${ICO.download} تحميل المرفق</button></div>` : ""}
          ${rv ? `<div class="notice notice-ok"><div class="row-between"><strong>تقييم المدرس: ${esc(rv.evaluation_label)}</strong><span class="chip chip-teal mono">+${Number(rv.points_awarded ?? 0)} / 10 نقاط</span></div>${rv.feedback ? `<div style="margin-top:4px;">${esc(rv.feedback)}</div>` : ""}</div>` : ""}
          ${ms ? `<div class="sub-card" style="background:var(--bg-elevated);">
            <div class="row-between"><strong class="text-xs" style="color:var(--accent-teal);">${ICO.check} ما قمت بتسليمه</strong><span class="text-xs muted">${ms.submitted_at ? new Date(ms.submitted_at).toLocaleString("ar-EG") : ""}</span></div>
            ${ms.notes ? `<div class="sub-note-box"><div class="sub-note-lbl">ملاحظاتك المُرسَلة:</div><div class="sub-note-txt">${esc(ms.notes)}</div></div>` : ""}
            ${myFiles.map((fm) => `<div class="sub-file-row" style="background:var(--bg-surface);">
              <div class="sub-file-meta"><span class="chip chip-blue" style="flex-shrink:0;">${esc(fileTypeLabel(fm.original_filename, fm.mime_type))}</span><span class="sub-file-name">${esc(fm.original_filename)}</span></div>
              <div class="row" style="gap:6px;flex-shrink:0;">
                <button type="button" class="btn btn-teal btn-sm" data-preview-path="${esc(fm.object_key)}" data-preview-name="${esc(fm.original_filename)}" data-preview-mime="${esc(fm.mime_type || "")}" data-preview-subject="${esc(subName)}">${ICO.eye} معاينة</button>
                <button type="button" class="btn btn-outline btn-sm" data-dl-kind="other" data-dl-path="${esc(fm.object_key)}" data-dl-name="${esc(fm.original_filename)}">${ICO.download} تحميل</button>
              </div>
            </div>`).join("")}
          </div>` : `<form class="stack sSubF" data-sa="${esc(a.id)}"><textarea class="input sNt" placeholder="اكتب ملاحظاتك أو إجابتك مع الحل..."></textarea><input type="file" class="input sFl" accept="${ACCEPTED_EXT}" /><div class="sErr" hidden></div><button type="submit" class="btn btn-primary btn-sm sBt">تسليم الحل</button></form>`}
        </section>`;
      }).join("") || `<div class="notice">لا توجد واجبات حاليًا.</div>`}</div>`;

      bindDownloadButtons();
      document.querySelectorAll(".sSubF").forEach((f) => f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = f.querySelector(".sBt"), errBox = f.querySelector(".sErr"), file = f.querySelector(".sFl").files[0], notes = f.querySelector(".sNt").value.trim();
        if (!file && !notes) { showToast("أرفق ملفًا أو اكتب إجابتك أولًا.", true); return; }
        btn.disabled = true; btn.textContent = "جارٍ رفع وتسليم الحل..."; errBox.hidden = true;
        try {
          const fids = [];
          if (file) {
            const p = `${schoolId}/submissions/${uid}/${Date.now()}.${(file.name.split(".").pop() || "bin").replace(/[^a-zA-Z0-9]/g, "")}`;
            const { mimeType } = await uploadFileResumable({ file, objectPath: p });
            const { data: fm, error: fmE } = await sb.from("file_metadata").insert({ school_id: schoolId, storage_provider: "supabase", bucket: "applix-files", object_key: p, original_filename: file.name, mime_type: mimeType, size_bytes: file.size, owner_context: "submission", uploaded_by: uid, is_deleted: false }).select("id").single();
            if (fmE) throw fmE;
            fids.push(fm.id);
          }
          const { error } = await sb.from("submissions").insert({ school_id: schoolId, assignment_id: f.getAttribute("data-sa"), student_user_id: uid, notes: notes || null, file_ids: fids, status: "submitted" });
          if (error) throw error;
          playApploSfx("love");
          fireApploConfetti(55);
          recordAxQuestProgress("practice");
          awardAxXp(20, "love", pickApploLine("assignment_done"));
          showToast("تم تسليم الواجب بنجاح! (+20 XP)");
          renderStudentAssignments(schoolId, school);
        } catch (err) {
          errBox.className = "notice notice-danger"; errBox.textContent = err.message || String(err); errBox.hidden = false;
          showToast(err.message || "تعذر تسليم الحل.", true);
          btn.disabled = false; btn.textContent = "تسليم الحل";
        }
      }));
    }

    async function renderDigitalLibrary(schoolId, school, opts) {
      const { isSuperManaging = false, canUpload = false, canDelete = false } = opts;
      $("mainView").innerHTML = skeletonHtml(3, false);
      const [cur, lib] = await Promise.all([loadCurriculum(schoolId), loadLibrary(schoolId)]);
      let pageLim = 24;
      const getFiltered = () => {
        const q = STATE.libSearch.trim().toLowerCase();
        return lib.items.filter((it) => {
          const fm = it.file_metadata || {};
          return (STATE.libGradeFilter === "all" || it.grade_id === STATE.libGradeFilter) &&
            (STATE.libTypeFilter === "all" || fileTypeKey(fm.original_filename, fm.mime_type) === STATE.libTypeFilter) &&
            (!q || `${it.title || ""} ${fm.original_filename || ""}`.toLowerCase().includes(q));
        });
      };
      const draw = () => {
        const flt = getFiltered();
        const slice = flt.slice(0, pageLim);
        const cards = slice.map((it) => {
          const fm = it.file_metadata || {};
          const subName = cur.subjects.find((s) => s.id === it.subject_id)?.name_ar || "عام";
          const aiBtnHtml = fm.object_key && canOpenWithAi(fm.original_filename || it.title, fm.mime_type)
            ? `<button type="button" class="btn btn-ai-inline btn-sm" data-ask-ai-path="${esc(fm.object_key)}" data-ask-ai-name="${esc(fm.original_filename || it.title)}" data-ask-ai-mime="${esc(fm.mime_type || "")}" data-ask-ai-subject="${esc(subName)}">${ICO.spark} APPLIX AI</button>`
            : "";
          return `<div class="file-card"><div class="file-card-body"><div class="row-between"><span class="chip chip-blue">${esc(fileTypeLabel(fm.original_filename, fm.mime_type))}</span><span class="text-xs muted mono">${esc(formatBytes(fm.size_bytes))}</span></div><strong>${esc(it.title)}</strong><div class="row-between" style="margin-top:auto;padding-top:8px;border-top:1px solid var(--border-subtle);flex-wrap:wrap;gap:6px;"><div class="row" style="gap:6px;flex-wrap:wrap;">${fm.object_key ? `<button type="button" class="btn btn-outline btn-sm" data-preview-path="${esc(fm.object_key)}" data-preview-name="${esc(fm.original_filename || it.title)}" data-preview-mime="${esc(fm.mime_type || "")}" data-preview-subject="${esc(subName)}">${ICO.eye} معاينة</button><button type="button" class="btn btn-primary btn-sm" data-dl-kind="library" data-dl-id="${esc(it.id)}" data-dl-path="${esc(fm.object_key)}" data-dl-name="${esc(fm.original_filename || it.title)}">⬇ تحميل</button>` : ""}${aiBtnHtml}</div>${canDelete ? `<button type="button" class="btn btn-danger btn-sm" data-dlib="${esc(it.id)}" data-dk="${esc(fm.object_key || "")}">حذف</button>` : ""}</div></div></div>`;
        }).join("") || `<div class="notice" style="grid-column:1 / -1;">لا توجد ملفات مطابقة.</div>`;
        const more = flt.length > pageLim ? `<div class="load-more-wrap"><button type="button" class="btn btn-outline btn-sm" id="libMoreBtn">عرض المزيد (${flt.length - pageLim} ملف متبقي)</button></div>` : "";
        return cards + more;
      };
      $("mainView").innerHTML = `${isSuperManaging ? `<div style="margin-bottom:10px;"><button type="button" class="btn btn-outline btn-sm" id="backSuperBtn">← السوبر أدمن</button></div>` : ""}<h1 style="margin:4px 0 12px;font-size:1.3rem;">المكتبة الرقمية (${lib.items.length})</h1>${canUpload ? `<details class="card" style="margin-bottom:14px;"><summary style="font-weight:800;cursor:pointer;color:var(--accent-teal);">إضافة ملف للمكتبة</summary><form id="aLibF" class="stack" style="margin-top:10px;"><input id="lTi" class="input" required placeholder="عنوان الملف *" /><select id="lGr" class="input"><option value="">كل الصفوف</option>${cur.grades.map((g) => `<option value="${esc(g.id)}">${esc(g.name_ar)}</option>`).join("")}</select><input id="lFl" type="file" class="input" accept="${ACCEPTED_EXT}" required /><div id="lPr" class="progress-box" hidden><div class="row-between text-xs"><span id="lPs">جارٍ الرفع...</span><strong class="mono" id="lPp">0%</strong></div><div class="progress-track"><div class="progress-fill" id="lPf"></div></div></div><button type="submit" class="btn btn-primary" id="lBt">رفع وحفظ</button></form></details>` : ""}<section class="card stack" style="margin-bottom:14px;"><div class="grid-2"><input id="lQ" class="input" type="search" value="${esc(STATE.libSearch)}" placeholder="ابحث في المكتبة..." /><select id="lFG" class="input"><option value="all">كل الصفوف</option>${cur.grades.map((g) => `<option value="${esc(g.id)}" ${STATE.libGradeFilter === g.id ? "selected" : ""}>${esc(g.name_ar)}</option>`).join("")}</select></div></section><div class="grid-2" id="lGrid">${draw()}</div>`;
      const bindL = () => {
        bindDownloadButtons();
        if ($("libMoreBtn")) $("libMoreBtn").addEventListener("click", () => { pageLim += 24; $("lGrid").innerHTML = draw(); bindL(); });
        if (canDelete) document.querySelectorAll("[data-dlib]").forEach((b) => b.addEventListener("click", async () => { if (!confirm("متأكد إنك عايز تحذف؟ مش هتقدر ترجّعه.")) return; await must(sb.from("digital_library").delete().eq("id", b.getAttribute("data-dlib"))); const k = b.getAttribute("data-dk"); if (k) await sb.storage.from("applix-files").remove([k]); invalidateSchoolCaches(); renderDigitalLibrary(schoolId, school, opts); }));
      };
      bindL();
      if ($("backSuperBtn")) $("backSuperBtn").addEventListener("click", () => { STATE.superManagedSchool = null; STATE.route = "super_admin"; STATE.section = "schools"; render(); });
      $("lQ").addEventListener("input", debounce((e) => { STATE.libSearch = e.target.value; pageLim = 24; $("lGrid").innerHTML = draw(); bindL(); }, 180));
      $("lFG").addEventListener("change", (e) => { STATE.libGradeFilter = e.target.value; pageLim = 24; $("lGrid").innerHTML = draw(); bindL(); });
      if (canUpload && $("aLibF")) $("aLibF").addEventListener("submit", async (e) => { e.preventDefault(); const f = $("lFl").files[0]; if (!f) return; $("lBt").disabled = true; $("lPr").hidden = false; try { const p = `${schoolId}/library/${Date.now()}.${(f.name.split(".").pop() || "bin").replace(/[^a-zA-Z0-9]/g, "")}`; const { mimeType } = await uploadFileResumable({ file: f, objectPath: p, onStatus: (t) => { $("lPs").textContent = t; }, onProgress: (v) => { $("lPf").style.width = `${v}%`; $("lPp").textContent = `${v}%`; } }); const { data: fm, error: mE } = await sb.from("file_metadata").insert({ school_id: schoolId, storage_provider: "supabase", bucket: "applix-files", object_key: p, original_filename: f.name, mime_type: mimeType, size_bytes: f.size, owner_context: "digital_library", uploaded_by: STATE.session.user.id, is_deleted: false }).select("id").single(); if (mE) throw mE; await must(sb.from("digital_library").insert({ school_id: schoolId, file_id: fm.id, title: $("lTi").value.trim(), grade_id: $("lGr").value || null, tags: [], uploaded_by: STATE.session.user.id, is_visible: true, downloads_count: 0 })); invalidateSchoolCaches(); renderDigitalLibrary(schoolId, school, opts); } catch (err) { showToast(err.message, true); $("lBt").disabled = false; } });
    }

    function openQuickCurriculumModal(schoolId, school, curData, kind, onDone) {
      const modal = $("quickActionModal");
      if (!modal) return;
      const { grades = [], specs = [], subjects = [] } = curData || {};
      const titles = {
        grade: "إضافة صف دراسي جديد",
        subject: "إضافة مادة دراسية جديدة",
        specialization: "إضافة تخصص جديد",
        unit: "إضافة وحدة دراسية جديدة",
      };
      const closeM = () => { modal.hidden = true; modal.innerHTML = ""; };
      modal.hidden = false;

      let fieldsHtml = "";
      if (kind === "grade") {
        fieldsHtml = `<div class="field" style="margin:0;"><label class="field-label" for="qaName">اسم الصف الدراسي *</label><input id="qaName" class="input" required placeholder="مثال: الصف الأول الثانوي التطبيقي" /></div>`;
      } else if (kind === "specialization") {
        fieldsHtml = `
          <div class="field" style="margin:0;"><label class="field-label" for="qaGrade">الصف الدراسي (اختياري)</label><select id="qaGrade" class="input"><option value="">عام لكل الصفوف</option>${grades.map((g) => `<option value="${esc(g.id)}">${esc(g.name_ar)}</option>`).join("")}</select></div>
          <div class="field" style="margin:0;"><label class="field-label" for="qaName">اسم التخصص *</label><input id="qaName" class="input" required placeholder="مثال: البرمجيات وتكنولوجيا المعلومات" /></div>`;
      } else if (kind === "subject") {
        fieldsHtml = `
          <div class="field" style="margin:0;"><label class="field-label" for="qaGrade">الصف الدراسي التابع للمادة *</label><select id="qaGrade" class="input" required ${grades.length ? "" : "disabled"}>${grades.length ? grades.map((g) => `<option value="${esc(g.id)}">${esc(g.name_ar)}</option>`).join("") : `<option value="">أضف صفًا دراسيًا أولًا</option>`}</select></div>
          <div class="field" style="margin:0;"><label class="field-label" for="qaSpec">التخصص (اختياري)</label><select id="qaSpec" class="input"><option value="">مادة عامة لكل الصف</option>${specs.map((sp) => `<option value="${esc(sp.id)}">${esc(sp.name_ar)}</option>`).join("")}</select></div>
          <div class="field" style="margin:0;"><label class="field-label" for="qaName">اسم المادة الدراسية *</label><input id="qaName" class="input" required placeholder="مثال: الفيزياء التطبيقية" /></div>`;
      } else if (kind === "unit") {
        fieldsHtml = `
          <div class="field" style="margin:0;"><label class="field-label" for="qaSub">المادة الدراسية *</label><select id="qaSub" class="input" required ${subjects.length ? "" : "disabled"}>${subjects.length ? subjects.map((s) => `<option value="${esc(s.id)}">${esc(s.name_ar)}</option>`).join("") : `<option value="">أضف مادة دراسية أولًا</option>`}</select></div>
          <div class="field" style="margin:0;"><label class="field-label" for="qaName">اسم الوحدة *</label><input id="qaName" class="input" required placeholder="مثال: الوحدة الأولى — الأساسيات" /></div>`;
      }

      const disabledSubmit = (kind === "subject" && !grades.length) || (kind === "unit" && !subjects.length);
      modal.innerHTML = `
        <div class="ann-modal-card" style="border-color:var(--accent-teal-border);background:var(--bg-surface-solid);">
          <div class="ann-modal-head">
            <strong style="font-size:1.05rem;">${esc(titles[kind] || "إضافة عنصر")}</strong>
            <button type="button" class="ann-modal-close" id="qaCloseX" aria-label="إغلاق">×</button>
          </div>
          <form id="qaForm" class="stack">
            ${fieldsHtml}
            <div id="qaErr" hidden></div>
            <div class="row" style="gap:8px;">
              <button type="button" class="btn btn-outline" style="flex:1;" id="qaCancelBtn">إلغاء</button>
              <button type="submit" class="btn btn-teal" style="flex:1.4;" id="qaSaveBtn" ${disabledSubmit ? "disabled" : ""}>${ICO.save} حفظ الآن</button>
            </div>
          </form>
        </div>`;

      modal.onclick = (ev) => { if (ev.target === modal) closeM(); };
      $("qaCloseX").addEventListener("click", closeM);
      $("qaCancelBtn").addEventListener("click", closeM);
      if ($("qaName")) setTimeout(() => $("qaName").focus(), 80);

      $("qaForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = $("qaSaveBtn"), errBox = $("qaErr");
        const cleanName = $("qaName").value.trim();
        if (!cleanName) return;
        btn.disabled = true; btn.textContent = "جارٍ الحفظ..."; errBox.hidden = true;
        const gId = $("qaGrade")?.value || null;
        const spId = $("qaSpec")?.value || null;
        const subId = $("qaSub")?.value || null;
        try {
          const rpcRes = await sb.rpc("staff_add_curriculum_item", {
            p_school_id: schoolId,
            p_kind: kind,
            p_name: cleanName,
            p_grade_id: gId,
            p_specialization_id: spId,
            p_subject_id: subId,
          });
          if (rpcRes.error) {
            const m = String(rpcRes.error.message || "");
            const missing = rpcRes.error.code === "42883" || rpcRes.error.code === "PGRST202" || /could not find|does not exist/i.test(m);
            if (!missing) throw rpcRes.error;
            if (kind === "grade") await must(sb.from("grades").insert({ school_id: schoolId, name_ar: cleanName, name_en: cleanName, sort_order: grades.length + 1 }));
            else if (kind === "specialization") await must(sb.from("specializations").insert({ school_id: schoolId, grade_id: gId, name_ar: cleanName, name_en: cleanName }));
            else if (kind === "subject") await must(sb.from("subjects").insert({ school_id: schoolId, grade_id: gId, specialization_id: spId, name_ar: cleanName, name_en: cleanName, sort_order: subjects.length + 1 }));
            else if (kind === "unit") await must(sb.from("units").insert({ school_id: schoolId, subject_id: subId, title: cleanName, sort_order: (curData.units?.length || 0) + 1, created_by: STATE.session.user.id }));
          }
          invalidateSchoolCaches();
          closeM();
          showToast(`تمت إضافة «${cleanName}» بنجاح.`);
          if (typeof onDone === "function") onDone();
        } catch (err) {
          errBox.className = "notice notice-danger";
          errBox.textContent = err.message || "تعذر الحفظ.";
          errBox.hidden = false;
          btn.disabled = false; btn.innerHTML = `${ICO.save} حفظ الآن`;
        }
      });
    }

    async function renderCurriculumManager(schoolId, school, opts) {
      const { isSuperManaging = false, canUpload = true, canDelete = true, showQuickNav = true } = opts;
      $("mainView").innerHTML = skeletonHtml(3, false);
      const curData = await loadCurriculum(schoolId);
      const { grades, specs, subjects, units, lessons } = curData;

      $("mainView").innerHTML = `
        ${isSuperManaging ? `<div style="margin-bottom:10px;"><button type="button" class="btn btn-outline btn-sm" id="backSuperBtn">← السوبر أدمن</button></div>` : ""}
        <div class="section-head" style="margin-top:4px;">
          <div>
            <h1 style="margin:0;font-size:1.3rem;font-weight:900;">إدارة المناهج والملفات</h1>
            <div class="text-xs muted">${esc(school?.name_ar || "")}</div>
          </div>
          ${showQuickNav ? `<div class="row" style="gap:6px;flex-wrap:wrap;"><button type="button" class="btn btn-outline btn-sm" id="qLib">المكتبة</button><button type="button" class="btn btn-outline btn-sm" id="qTt">الجدول</button><button type="button" class="btn btn-outline btn-sm" id="qAnn">الإعلانات</button></div>` : ""}
        </div>

        ${canUpload ? `
        <div class="cur-quick-bar">
          <button type="button" class="cur-quick-btn" data-qcur="grade"><span>+ صف دراسي</span><span class="cnt-pill">${grades.length}</span></button>
          <button type="button" class="cur-quick-btn" data-qcur="subject"><span>+ مادة جديدة</span><span class="cnt-pill">${subjects.length}</span></button>
          <button type="button" class="cur-quick-btn" data-qcur="specialization"><span>+ تخصص</span><span class="cnt-pill">${specs.length}</span></button>
          <button type="button" class="cur-quick-btn" data-qcur="unit"><span>+ وحدة</span><span class="cnt-pill">${units.length}</span></button>
        </div>

        <details class="admin-form-drawer" ${lessons.length === 0 ? "open" : ""}>
          <summary>
            <span>+ رفع ملف أو درس جديد للمنصة</span>
            <span class="chip chip-teal">اضغط للفتح / الإغلاق</span>
          </summary>
          <form id="addLesF" class="stack">
            <div class="field" style="margin:0;">
              <label class="field-label" for="lesT">عنوان الدرس أو الملف *</label>
              <input id="lesT" class="input" required placeholder="مثال: مذكرة شرح الوحدة الأولى" />
            </div>
            <div class="grid-2">
              <div class="field" style="margin:0;">
                <label class="field-label" for="lesG">الصف الدراسي *</label>
                <select id="lesG" class="input" required ${grades.length ? "" : "disabled"}>${grades.length ? grades.map((g) => `<option value="${esc(g.id)}">${esc(g.name_ar)}</option>`).join("") : `<option value="">أضف صفًا دراسيًا من الزر بالأعلى أولًا</option>`}</select>
              </div>
              <div class="field" style="margin:0;">
                <label class="field-label" for="lesSu">المادة الدراسية *</label>
                <select id="lesSu" class="input" required ${subjects.length ? "" : "disabled"}></select>
              </div>
            </div>
            <div class="grid-2">
              <div class="field" style="margin:0;">
                <label class="field-label" for="lesU">الوحدة (اختياري)</label>
                <select id="lesU" class="input"></select>
              </div>
              <div class="field" style="margin:0;">
                <label class="field-label" for="lesCat">تصنيف الملف *</label>
                <select id="lesCat" class="input">${FILE_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select>
              </div>
            </div>
            <div class="field" style="margin:0;">
              <label class="field-label" for="lesD">وصف مختصر (اختياري)</label>
              <textarea id="lesD" class="input" placeholder="ملاحظات أو محتوى الملف..."></textarea>
            </div>
            <div class="field" style="margin:0;">
              <label class="field-label">ملف الدرس *</label>
              <input id="lesF" type="file" accept="${ACCEPTED_EXT}" hidden />
              <div class="upload-zone" id="fDrop"><div class="text-xs muted" id="fDropTxt">اضغط لاختيار ملف (PDF / Word / PowerPoint / فيديو / صورة)</div><span class="upload-zone-btn">${ICO.upload} اختيار من مدير الملفات</span></div>
            </div>
            <div class="field" style="margin:0;">
              <label class="field-label">صورة غلاف (اختياري)</label>
              <input id="lesCov" type="file" accept="image/*" hidden />
              <div class="upload-zone" id="cDrop"><div class="text-xs muted" id="cDropTxt">اضغط لاختيار صورة غلاف للبطاقة (اختياري)</div><img loading="lazy" decoding="async" id="cPrev" hidden style="max-height:95px;border-radius:8px;" alt="غلاف" /></div>
            </div>
            <label class="checkbox-row"><input id="lesFeat" type="checkbox" /><span>تمييز الملف كهام للطلاب</span></label>
            <div id="lesProg" class="progress-box" hidden><div class="row-between text-xs"><span id="lesPSt">جارٍ الرفع...</span><strong class="mono" id="lesPPct">0%</strong></div><div class="progress-track"><div class="progress-fill" id="lesPFill"></div></div></div>
            <div id="lesMsg" hidden></div>
            <div class="row"><button type="submit" class="btn btn-primary" style="flex:1;" id="lesBtn" ${subjects.length ? "" : "disabled"}>رفع وحفظ الملف</button><button type="button" class="btn btn-warn" id="lesRetry" hidden>استكمال الرفع</button></div>
          </form>
        </details>` : ""}

        <section class="card stack">
          <div class="row-between">
            <strong>الملفات والدروس المنشورة (${lessons.length})</strong>
            <span class="chip chip-teal">${grades.length} صف · ${subjects.length} مادة</span>
          </div>
          <div class="grid-2">${lessons.map((l) => {
            const gNm = grades.find((g) => g.id === l.grade_id)?.name_ar || "";
            const sNm = subjects.find((s) => s.id === l.subject_id)?.name_ar || "";
            return `<div class="file-card">${l.cover_path ? `<img loading="lazy" decoding="async" class="file-cover" data-cover-path="${esc(l.cover_path)}" hidden alt="غلاف" />` : ""}<div class="file-card-body"><div class="row-between"><span class="chip chip-blue">${esc(l.category || "كتب دراسية")}</span>${l.is_featured ? `<span class="chip chip-warn">مميز</span>` : ""}</div><strong>${esc(l.title)}</strong><div class="text-xs muted">${esc(gNm)}${sNm ? " · " + esc(sNm) : ""}</div><div class="row-between" style="margin-top:auto;padding-top:8px;border-top:1px solid var(--border-subtle);">${l.file_path ? `<div class="row" style="gap:6px;flex-wrap:wrap;"><button type="button" class="btn btn-outline btn-sm" data-preview-path="${esc(l.file_path)}" data-preview-name="${esc(l.file_name || l.title)}" data-preview-mime="${esc(l.file_type || "")}">${ICO.eye} معاينة</button><button type="button" class="btn btn-primary btn-sm" data-dl-kind="lesson" data-dl-id="${esc(l.id)}" data-dl-path="${esc(l.file_path)}" data-dl-name="${esc(l.file_name || "file")}">${ICO.download} تحميل</button></div>` : ""}${canDelete ? `<button type="button" class="btn btn-danger btn-sm" data-dles="${esc(l.id)}" data-dp="${esc(l.file_path || "")}">حذف</button>` : ""}</div></div></div>`;
          }).join("") || `<div class="text-xs muted">لا توجد ملفات منشورة بعد.</div>`}</div>
        </section>`;

      if ($("backSuperBtn")) $("backSuperBtn").addEventListener("click", () => { STATE.superManagedSchool = null; STATE.route = "super_admin"; STATE.section = "schools"; render(); });
      if ($("qLib")) $("qLib").addEventListener("click", () => { STATE.schoolTab = "library"; render(); });
      if ($("qTt")) $("qTt").addEventListener("click", () => { STATE.schoolTab = "timetable"; render(); });
      if ($("qAnn")) $("qAnn").addEventListener("click", () => { STATE.schoolTab = "announcements"; render(); });
      bindDownloadButtons(); hydrateSignedImages();

      if (canUpload) {
        document.querySelectorAll("[data-qcur]").forEach((b) => b.addEventListener("click", () => {
          openQuickCurriculumModal(schoolId, school, curData, b.getAttribute("data-qcur"), () => renderCurriculumManager(schoolId, school, opts));
        }));

        let pPath = null;
        const syncU = () => { $("lesU").innerHTML = `<option value="">بدون وحدة</option>` + units.filter((u) => u.subject_id === $("lesSu")?.value).map((u) => `<option value="${esc(u.id)}">${esc(u.title)}</option>`).join(""); };
        const syncS = () => { const fl = subjects.filter((s) => s.grade_id === $("lesG")?.value); const ls = fl.length ? fl : subjects; $("lesSu").innerHTML = ls.map((s) => `<option value="${esc(s.id)}">${esc(s.name_ar)}</option>`).join(""); syncU(); };
        if ($("lesG")) { syncS(); $("lesG").addEventListener("change", syncS); $("lesSu").addEventListener("change", syncU); }
        $("fDrop").addEventListener("click", () => $("lesF").click());
        $("lesF").addEventListener("change", () => { pPath = null; const f = $("lesF").files[0]; if (f) { $("fDrop").classList.add("has-file"); $("fDropTxt").textContent = `${f.name} (${formatBytes(f.size)})`; } });
        $("cDrop").addEventListener("click", () => $("lesCov").click());
        $("lesCov").addEventListener("change", () => { const f = $("lesCov").files[0]; if (f) { $("cDrop").classList.add("has-file"); $("cDropTxt").textContent = f.name; $("cPrev").src = URL.createObjectURL(f); $("cPrev").hidden = false; } });
        const run = async () => {
          const f = $("lesF").files[0], btn = $("lesBtn"), msg = $("lesMsg"), rBtn = $("lesRetry");
          if (!f) { msg.className = "notice notice-danger"; msg.textContent = "اختر ملفًا أولًا."; msg.hidden = false; return; }
          btn.disabled = true; rBtn.hidden = true; msg.hidden = true; $("lesProg").hidden = false;
          try {
            if (!pPath) pPath = `${schoolId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${(f.name.split(".").pop() || "bin").replace(/[^a-zA-Z0-9]/g, "")}`;
            const { mimeType } = await uploadFileResumable({ file: f, objectPath: pPath, onStatus: (t) => { $("lesPSt").textContent = t; }, onProgress: (p) => { $("lesPFill").style.width = `${p}%`; $("lesPPct").textContent = `${p}%`; } });
            let covP = null; const cf = $("lesCov").files[0];
            if (cf) { covP = `${schoolId}/covers/${Date.now()}.${(cf.name.split(".").pop() || "jpg").replace(/[^a-zA-Z0-9]/g, "")}`; await sb.storage.from("applix-files").upload(covP, cf, { contentType: guessMimeType(cf.name, cf.type) }); }
            const { error } = await sb.from("lessons").insert({ school_id: schoolId, grade_id: $("lesG").value, subject_id: $("lesSu").value, unit_id: $("lesU").value || null, title: $("lesT").value.trim(), category: $("lesCat").value, description: $("lesD").value.trim() || null, file_path: pPath, file_name: f.name, file_type: mimeType, cover_path: covP, is_featured: $("lesFeat").checked, created_by: STATE.session.user.id, downloads_count: 0 });
            if (error) throw error; pPath = null; invalidateSchoolCaches(); showToast("تم رفع الملف وحفظه بنجاح."); renderCurriculumManager(schoolId, school, opts);
          } catch (err) { msg.className = "notice notice-danger"; msg.textContent = err.message; msg.hidden = false; rBtn.hidden = false; btn.disabled = false; }
        };
        $("addLesF").addEventListener("submit", (e) => { e.preventDefault(); run(); });
        $("lesRetry").addEventListener("click", run);
      }
      if (canDelete) document.querySelectorAll("[data-dles]").forEach((b) => b.addEventListener("click", async () => { if (!confirm("متأكد إنك عايز تحذف هذا الملف؟")) return; await must(sb.from("lessons").delete().eq("id", b.getAttribute("data-dles"))); const p = b.getAttribute("data-dp"); if (p) await sb.storage.from("applix-files").remove([p]); invalidateSchoolCaches(); renderCurriculumManager(schoolId, school, opts); }));
    }

    async function handleSchoolAccountAction({ action, schoolId, userId, name, code, nextStatus, onDone }) {
      try {
        if (action === "delete_account") {
          if (!confirm(`حذف حساب «${name}» (${code}) نهائيًا من المدرسة ومنصة الدخول؟\nلا يمكن التراجع عن هذا الإجراء.`)) return;
          await callManageAccounts({ action: "delete_account", school_id: schoolId, target_user_id: userId });
          showToast(`تم حذف الحساب (${code}) نهائيًا بنجاح.`);
        } else if (action === "toggle_account_status") {
          const lbl = nextStatus === "suspended" ? "إيقاف" : "تفعيل";
          if (!confirm(`تأكيد ${lbl} حساب «${name}» (${code})؟`)) return;
          await callManageAccounts({ action: "toggle_account_status", school_id: schoolId, target_user_id: userId, next_status: nextStatus });
          showToast(`تم ${lbl} الحساب (${code}) بنجاح.`);
        } else if (action === "reset_account_password") {
          const np = prompt(`أدخل كلمة المرور الجديدة لحساب «${name}» (${code}) — 6 أحرف على الأقل:`);
          if (!np) return;
          if (np.length < 6) return showToast("كلمة المرور يجب أن تكون 6 أحرف على الأقل.", true);
          await callManageAccounts({ action: "reset_account_password", school_id: schoolId, target_user_id: userId, new_password: np });
          sb.rpc("flag_user_must_change_password", { p_school_id: schoolId, p_target_user_id: userId }).catch(() => {});
          showToast(`تم تحديث كلمة المرور لحساب (${code}) وسيُطلب منه تعيين كلمة مرور سرية في أول دخول.`);
        }
        invalidateSchoolCaches();
        if (onDone) onDone();
      } catch (err) {
        showToast(err.message || "تعذر تنفيذ العملية — تأكد من تحديث دالة manage-accounts في Supabase.", true);
      }
    }

    async function renderSchoolAdminStaff(schoolId, school, isSuper = false) {
      const c = CACHE.staff;
      if (c.schoolId !== schoolId || Date.now() - c.loadedAt > CACHE_TTL_MS) {
        $("mainView").innerHTML = skeletonHtml(3, false);
        const fetchStaffAccounts = async () => {
          try {
            const res = await callManageAccounts({ action: "list_school_accounts", school_id: schoolId, roles: ["teacher", "assistant_admin"] });
            if (Array.isArray(res?.accounts)) return res.accounts;
          } catch (_) {}
          const r = await sb.from("school_memberships").select("id, user_id, role, membership_status, users(platform_code, profiles(full_name_ar, full_name_en, avatar_path))").eq("school_id", schoolId).in("role", ["teacher", "assistant_admin"]).order("joined_at", { ascending: false });
          return r.data || [];
        };
        const [, all, taR, rpR, paR] = await Promise.all([
          loadCurriculum(schoolId),
          fetchStaffAccounts(),
          sb.from("teacher_assignments").select("id, teacher_membership_id, subject_id, grade_id, specialization_id").eq("school_id", schoolId),
          sb.from("role_permissions").select("permission_key, description_ar").eq("assignable_to_assistant", true),
          sb.from("permission_assignments").select("id, membership_id, permission_key").eq("school_id", schoolId),
        ]);
        Object.assign(c, { schoolId, teachers: all.filter((x) => x.role === "teacher"), assistants: all.filter((x) => x.role === "assistant_admin"), assignments: taR.data || [], permDefs: rpR.data || [], permAssigns: paR.data || [], loadedAt: Date.now() });
      }
      const cur = await loadCurriculum(schoolId);
      const q = STATE.adminStaffSearch.trim().toLowerCase();
      const matchStaff = (x) => !q || `${x.users?.platform_code || ""} ${x.users?.profiles?.full_name_ar || ""}`.toLowerCase().includes(q);
      const visTeachers = c.teachers.filter(matchStaff);
      const visAssistants = c.assistants.filter(matchStaff);

      const renderStaffActions = (acc) => {
        const isAct = (acc.membership_status || "active") === "active";
        const nm = acc.users?.profiles?.full_name_ar || "حساب";
        const cd = acc.users?.platform_code || "";
        return `<div class="row" style="gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" data-acc-act="reset_account_password" data-uid="${esc(acc.user_id)}" data-nm="${esc(nm)}" data-cd="${esc(cd)}">${ICO.key} كلمة المرور</button>
          <button type="button" class="btn btn-outline btn-sm" data-acc-act="toggle_account_status" data-next="${isAct ? "suspended" : "active"}" data-uid="${esc(acc.user_id)}" data-nm="${esc(nm)}" data-cd="${esc(cd)}">${isAct ? "إيقاف" : "تفعيل"}</button>
          <button type="button" class="btn btn-danger btn-sm" data-acc-act="delete_account" data-uid="${esc(acc.user_id)}" data-nm="${esc(nm)}" data-cd="${esc(cd)}">${ICO.trash} حذف</button>
        </div>`;
      };

      $("mainView").innerHTML = `
        ${isSuper ? `<div style="margin-bottom:10px;"><button type="button" class="btn btn-outline btn-sm" id="backSuperBtn">← السوبر أدمن</button></div>` : ""}
        <div class="section-head" style="margin-top:4px;">
          <h1 style="margin:0;font-size:1.3rem;">المدرسون والمساعدون</h1>
          <input id="staffSearchIn" class="input" type="search" style="max-width:260px;min-height:38px;" value="${esc(STATE.adminStaffSearch)}" placeholder="بحث بالاسم أو ID..." />
        </div>
        <div class="row" style="margin-bottom:14px;">
          <button type="button" class="btn btn-sm ${STATE.staffSubTab === "teachers" ? "btn-primary" : "btn-outline"}" style="flex:1;" data-st="teachers">المدرسون (${c.teachers.length})</button>
          <button type="button" class="btn btn-sm ${STATE.staffSubTab === "assistants" ? "btn-primary" : "btn-outline"}" style="flex:1;" data-st="assistants">المساعدون (${c.assistants.length})</button>
        </div>
        ${STATE.staffSubTab === "teachers"
          ? `<section class="card stack" style="margin-bottom:14px;"><strong>إضافة مدرس</strong><form id="cTchF" class="grid-3"><input id="tName" class="input" required placeholder="اسم المدرس" /><input id="tCode" class="input mono" required placeholder="TCH-01" />${passwordFieldHtml("tPass", "كلمة المرور (6+)", true, 6)}<div style="grid-column:1 / -1;" class="stack"><div id="tMsg" hidden></div><button type="submit" class="btn btn-primary" id="tBtn">إنشاء المدرس</button></div></form></section>
             <section class="card stack" style="margin-bottom:14px;"><strong>إسناد مادة لمدرس</strong><form id="taF" class="grid-2"><select id="taT" class="input">${c.teachers.map((t) => `<option value="${esc(t.id)}">${esc(t.users?.profiles?.full_name_ar)}</option>`).join("")}</select><select id="taG" class="input">${cur.grades.map((g) => `<option value="${esc(g.id)}">${esc(g.name_ar)}</option>`).join("")}</select><select id="taSp" class="input"><option value="">عام</option>${cur.specs.map((sp) => `<option value="${esc(sp.id)}">${esc(sp.name_ar)}</option>`).join("")}</select><select id="taSu" class="input">${cur.subjects.map((s) => `<option value="${esc(s.id)}">${esc(s.name_ar)}</option>`).join("")}</select><button type="submit" class="btn btn-teal btn-sm" style="grid-column:1 / -1;" ${c.teachers.length && cur.subjects.length ? "" : "disabled"}>حفظ الإسناد</button></form></section>
             <section class="card stack">${visTeachers.map((t) => { const myA = c.assignments.filter((a) => a.teacher_membership_id === t.id); const isAct = (t.membership_status || "active") === "active"; return `<div class="notice stack" style="background:var(--bg-elevated);border-color:var(--border-subtle);"><div class="row-between"><div><strong>${esc(t.users?.profiles?.full_name_ar)}</strong> <span class="code-chip">${esc(t.users?.platform_code)}</span> <span class="chip ${isAct ? "chip-ok" : "chip-danger"}">${isAct ? "نشط" : "موقوف"}</span></div><span class="chip chip-teal">${myA.length} مادة</span></div>${myA.length ? `<div class="row" style="flex-wrap:wrap;gap:6px;">${myA.map((a) => `<span class="chip chip-blue">${esc(cur.subjects.find((x) => x.id === a.subject_id)?.name_ar)} · ${esc(cur.grades.find((x) => x.id === a.grade_id)?.name_ar)} <button type="button" data-dta="${esc(a.id)}" style="background:none;border:none;color:#fecaca;cursor:pointer;">×</button></span>`).join("")}</div>` : ""}${renderStaffActions(t)}</div>`; }).join("") || `<div class="text-xs muted">لا يوجد مدرسون مطابقون.</div>`}</section>`
          : `<section class="card stack" style="margin-bottom:14px;"><strong>إضافة مساعد إداري</strong><form id="cAstF" class="stack"><div class="grid-3"><input id="aName" class="input" required placeholder="اسم المساعد" /><input id="aCode" class="input mono" required placeholder="AST-01" />${passwordFieldHtml("aPass", "كلمة المرور (6+)", true, 6)}</div>${c.permDefs.map((p) => `<label class="checkbox-row"><input type="checkbox" class="aperm" value="${esc(p.permission_key)}" checked /><span>${esc(p.description_ar)}</span></label>`).join("")}<div id="aMsg" hidden></div><button type="submit" class="btn btn-primary" id="aBtn">إنشاء المساعد</button></form></section>
             <section class="card stack">${visAssistants.map((ast) => { const gs = new Set(c.permAssigns.filter((pa) => pa.membership_id === ast.id).map((pa) => pa.permission_key)); const isAct = (ast.membership_status || "active") === "active"; return `<div class="notice stack" style="background:var(--bg-elevated);border-color:var(--border-subtle);"><div class="row-between"><div><strong>${esc(ast.users?.profiles?.full_name_ar)}</strong> <span class="code-chip">${esc(ast.users?.platform_code)}</span></div><span class="chip ${isAct ? "chip-ok" : "chip-danger"}">${isAct ? "نشط" : "موقوف"}</span></div><div class="grid-2">${c.permDefs.map((p) => `<label class="checkbox-row"><input type="checkbox" data-pm="${esc(ast.id)}" data-pk="${esc(p.permission_key)}" ${gs.has(p.permission_key) ? "checked" : ""} /><span>${esc(p.description_ar)}</span></label>`).join("")}</div>${renderStaffActions(ast)}</div>`; }).join("") || `<div class="text-xs muted">لا يوجد مساعدون مطابقون.</div>`}</section>`}`;

      bindPasswordToggles();
      $("staffSearchIn").addEventListener("input", debounce((e) => { STATE.adminStaffSearch = e.target.value; const pos = e.target.selectionStart || 0; renderSchoolAdminStaff(schoolId, school, isSuper).then(() => { const inp = $("staffSearchIn"); if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (_) {} } }); }, 220));
      if ($("backSuperBtn")) $("backSuperBtn").addEventListener("click", () => { STATE.superManagedSchool = null; STATE.route = "super_admin"; STATE.section = "schools"; render(); });
      document.querySelectorAll("[data-st]").forEach((b) => b.addEventListener("click", () => { STATE.staffSubTab = b.getAttribute("data-st"); renderSchoolAdminStaff(schoolId, school, isSuper); }));
      document.querySelectorAll("[data-acc-act]").forEach((b) => b.addEventListener("click", () => handleSchoolAccountAction({
        action: b.getAttribute("data-acc-act"),
        schoolId,
        userId: b.getAttribute("data-uid"),
        name: b.getAttribute("data-nm"),
        code: b.getAttribute("data-cd"),
        nextStatus: b.getAttribute("data-next"),
        onDone: () => renderSchoolAdminStaff(schoolId, school, isSuper),
      })));
      if ($("cTchF")) $("cTchF").addEventListener("submit", async (e) => { e.preventDefault(); $("tBtn").disabled = true; try { const r = await callManageAccounts({ action: "create_teacher", school_id: schoolId, full_name_ar: $("tName").value.trim(), platform_code: $("tCode").value.trim(), password: $("tPass").value }); $("tMsg").className = "notice notice-ok"; $("tMsg").textContent = `تم: ${r.platform_code}`; $("tMsg").hidden = false; invalidateSchoolCaches(); setTimeout(() => renderSchoolAdminStaff(schoolId, school, isSuper), 700); } catch (err) { $("tMsg").className = "notice notice-danger"; $("tMsg").textContent = err.message; $("tMsg").hidden = false; $("tBtn").disabled = false; } });
      if ($("taF")) $("taF").addEventListener("submit", async (e) => { e.preventDefault(); await must(sb.from("teacher_assignments").insert({ school_id: schoolId, teacher_membership_id: $("taT").value, grade_id: $("taG").value, specialization_id: $("taSp").value || null, subject_id: $("taSu").value })); invalidateSchoolCaches(); renderSchoolAdminStaff(schoolId, school, isSuper); });
      document.querySelectorAll("[data-dta]").forEach((b) => b.addEventListener("click", async () => { if (!confirm("متأكد إنك عايز تحذف؟ مش هتقدر ترجّعه.")) return; await must(sb.from("teacher_assignments").delete().eq("id", b.getAttribute("data-dta"))); invalidateSchoolCaches(); renderSchoolAdminStaff(schoolId, school, isSuper); }));
      if ($("cAstF")) $("cAstF").addEventListener("submit", async (e) => { e.preventDefault(); $("aBtn").disabled = true; try { const keys = Array.from(document.querySelectorAll(".aperm:checked")).map((x) => x.value); const r = await callManageAccounts({ action: "create_assistant_admin", school_id: schoolId, full_name_ar: $("aName").value.trim(), platform_code: $("aCode").value.trim(), password: $("aPass").value, permission_keys: keys }); $("aMsg").className = "notice notice-ok"; $("aMsg").textContent = `تم: ${r.platform_code}`; $("aMsg").hidden = false; invalidateSchoolCaches(); setTimeout(() => renderSchoolAdminStaff(schoolId, school, isSuper), 700); } catch (err) { $("aMsg").className = "notice notice-danger"; $("aMsg").textContent = err.message; $("aMsg").hidden = false; $("aBtn").disabled = false; } });
      document.querySelectorAll("[data-pm]").forEach((chk) => chk.addEventListener("change", async () => { const mId = chk.getAttribute("data-pm"), k = chk.getAttribute("data-pk"); chk.disabled = true; if (chk.checked) await must(sb.from("permission_assignments").insert({ school_id: schoolId, membership_id: mId, permission_key: k, granted_by: STATE.session.user.id })); else await must(sb.from("permission_assignments").delete().eq("membership_id", mId).eq("permission_key", k)); invalidateSchoolCaches(); chk.disabled = false; }));
    }

    async function renderStudentsManager(schoolId, school, opts) {
      const { isSuperManaging = false, canCreate = true } = opts;
      const c = CACHE.students;
      const cur = await loadCurriculum(schoolId);
      const grades = cur.grades || [];
      if (c.schoolId !== schoolId || Date.now() - c.loadedAt > CACHE_TTL_MS || !c.axMap || !c.gradeMap) {
        $("mainView").innerHTML = skeletonHtml(3, false);
        let stuList = null;
        try {
          const res = await callManageAccounts({ action: "list_school_accounts", school_id: schoolId, roles: ["student"] });
          if (Array.isArray(res?.accounts)) stuList = res.accounts;
        } catch (_) {}
        const [memFb, lbR, axR, certSumR] = await Promise.all([
          stuList ? Promise.resolve({ data: null }) : sb.from("school_memberships").select("id, user_id, membership_status, users(platform_code, profiles(full_name_ar, full_name_en, avatar_path, grade_id))").eq("school_id", schoolId).eq("role", "student").order("joined_at", { ascending: false }).limit(500).then((r) => r.error ? sb.from("school_memberships").select("id, user_id, membership_status, users(platform_code, profiles(full_name_ar, full_name_en, avatar_path))").eq("school_id", schoolId).eq("role", "student").order("joined_at", { ascending: false }).limit(500) : r),
          sb.from("school_leaderboards_view").select("student_user_id, total_points, school_rank").eq("school_id", schoolId).then((r) => r).catch(() => ({ data: [] })),
          sb.rpc("get_school_ax_overview", { p_school_id: schoolId }).then((r) => r).catch(() => ({ data: [] })),
          sb.rpc("get_school_certificates_v2_summary", { p_school_id: schoolId }).then((r) => r).catch(() => ({ data: [] })),
        ]);
        if (!stuList) stuList = memFb.data || [];
        const uids = stuList.map((x) => x.user_id).filter(Boolean);
        let profGradeRows = [];
        if (uids.length) {
          const pgR = await sb.from("profiles").select("user_id, grade_id").in("user_id", uids.slice(0, 300)).then((r) => r).catch(() => ({ data: [] }));
          if (!pgR.error && Array.isArray(pgR.data)) profGradeRows = pgR.data;
        }
        const gradeMap = new Map(profGradeRows.map((p) => [p.user_id, p.grade_id || ""]));
        const lbMap = new Map((lbR?.data || []).map((x) => [x.student_user_id, { points: Number(x.total_points || 0), rank: x.school_rank }]));
        const axMap = new Map((Array.isArray(axR?.data) ? axR.data : []).map((x) => [x.user_id, { streak: Number(x.streak_days || 0), best: Number(x.best_streak || 0), todayXp: Number(x.today_xp || 0), totalXp: Number(x.total_xp || 0) }]));
        const certMap = new Map((Array.isArray(certSumR?.data) ? certSumR.data : []).map((x) => [x.student_user_id, { certs: Number(x.certs_count || 0), avail: Number(x.available_points || 0), total: Number(x.total_points || 0) }]));
        Object.assign(c, { schoolId, list: stuList, lbMap, axMap, certMap, gradeMap, loadedAt: Date.now() });
      }

      const lbMap = c.lbMap || new Map();
      const axMap = c.axMap || new Map();
      const certMap = c.certMap || new Map();
      const gradeMap = c.gradeMap || new Map();

      let totalSchoolCerts = 0, topStreak = 0;
      c.list.forEach((st) => {
        const cm = certMap.get(st.user_id);
        const ax = axMap.get(st.user_id);
        if (cm?.certs) totalSchoolCerts += cm.certs;
        if (ax && ax.streak > topStreak) topStreak = ax.streak;
      });

      let stuLim = 40;
      const getFilteredStu = () => {
        const q = STATE.adminStuSearch.trim().toLowerCase();
        const filtered = c.list.filter((st) => {
          const cd = st.platform_code || st.users?.platform_code || "";
          const nmAr = st.full_name_ar || st.users?.profiles?.full_name_ar || "";
          const nmEn = st.full_name_en || st.users?.profiles?.full_name_en || "";
          return !q || `${cd} ${nmAr} ${nmEn}`.toLowerCase().includes(q);
        });
        const sortBy = STATE.adminStuSort || "recent";
        if (sortBy === "points") return [...filtered].sort((a, b) => (lbMap.get(b.user_id)?.points || 0) - (lbMap.get(a.user_id)?.points || 0));
        if (sortBy === "streak") return [...filtered].sort((a, b) => (axMap.get(b.user_id)?.streak || 0) - (axMap.get(a.user_id)?.streak || 0));
        return filtered;
      };

      const colCount = 6;
      const drawStudentRows = () => {
        const flt = getFilteredStu();
        if (!flt.length) return `<tr><td colspan="${colCount}" class="muted" style="text-align:center;padding:18px;">لا يوجد طلاب مطابقون.</td></tr>`;
        const slice = flt.slice(0, stuLim);
        const rowsHtml = slice.map((st) => {
          const isAct = (st.membership_status || "active") === "active";
          const nm = st.full_name_ar || st.users?.profiles?.full_name_ar || "طالب";
          const nmEn = st.full_name_en || st.users?.profiles?.full_name_en || "";
          const cd = st.platform_code || st.users?.platform_code || "—";
          const avPath = st.avatar_path || st.users?.profiles?.avatar_path || "";
          const avUrl = resolveAvatarUrl(avPath);
          const initCh = (nmEn || nm || "S").trim().charAt(0).toUpperCase();
          const pts = lbMap.get(st.user_id)?.points ?? certMap.get(st.user_id)?.total ?? 0;
          const certs = certMap.get(st.user_id)?.certs || 0;
          const ax = axMap.get(st.user_id) || { streak: 0, best: 0 };
          const curG = gradeMap.get(st.user_id) || st.users?.profiles?.grade_id || "";
          return `<tr>
            <td class="mono"><span class="code-chip">${esc(cd)}</span></td>
            <td>
              <div class="row" style="gap:8px;">
                ${avUrl ? `<img src="${esc(avUrl)}" class="stu-av-mini" loading="lazy" decoding="async" alt="" />` : `<span class="stu-av-mini">${esc(initCh)}</span>`}
                <div>
                  <strong>${esc(nm)}</strong>
                  ${nmEn ? `<div class="text-xs muted en-font">${esc(nmEn)}</div>` : ""}
                </div>
              </div>
            </td>
            <td>
              ${grades.length ? `<select class="input stu-grade-sel" data-sg-uid="${esc(st.user_id)}" style="min-height:34px;min-width:130px;font-size:.78rem;padding:0 8px;">
                <option value="">غير محدد</option>
                ${grades.map((g) => `<option value="${esc(g.id)}" ${curG === g.id ? "selected" : ""}>${esc(g.name_ar)}</option>`).join("")}
              </select>` : `<span class="text-xs muted">—</span>`}
            </td>
            <td>
              <div class="ax-admin-stack">
                <span class="chip chip-teal mono">${pts} نقطة</span>
                ${certs > 0 ? `<span class="chip chip-warn mono">${ICO.award} ${certs}</span>` : ""}
                ${ax.streak > 0 ? `<span class="applo-streak-pill">${ICO.flame} ${ax.streak} يوم</span>` : ""}
              </div>
            </td>
            <td><span class="chip ${isAct ? "chip-ok" : "chip-danger"}">${isAct ? "نشط" : "موقوف"}</span></td>
            <td><div class="row" style="gap:5px;">
              <button type="button" class="btn btn-teal btn-sm" data-stu-port="${esc(st.user_id)}" title="ملف الإنجاز الرقمي PDF">${ICO.doc} الإنجاز</button>
              ${canCreate ? `
              <button type="button" class="btn btn-outline btn-sm" data-stu-act="reset_account_password" data-uid="${esc(st.user_id)}" data-nm="${esc(nm)}" data-cd="${esc(cd)}" title="إعادة تعيين كلمة المرور">${ICO.key}</button>
              <button type="button" class="btn btn-outline btn-sm" data-stu-act="toggle_account_status" data-next="${isAct ? "suspended" : "active"}" data-uid="${esc(st.user_id)}" data-nm="${esc(nm)}" data-cd="${esc(cd)}">${isAct ? "إيقاف" : "تفعيل"}</button>
              <button type="button" class="btn btn-danger btn-sm" data-stu-act="delete_account" data-uid="${esc(st.user_id)}" data-nm="${esc(nm)}" data-cd="${esc(cd)}" title="حذف نهائي">${ICO.trash}</button>` : ""}
            </div></td>
          </tr>`;
        }).join("");
        const moreRow = flt.length > stuLim
          ? `<tr><td colspan="${colCount}" style="text-align:center;padding:12px;"><button type="button" class="btn btn-outline btn-sm" id="stuMoreBtn">عرض المزيد (${flt.length - stuLim} طالب متبقي)</button></td></tr>`
          : "";
        return rowsHtml + moreRow;
      };

      $("mainView").innerHTML = `
        ${isSuperManaging ? `<div style="margin-bottom:10px;"><button type="button" class="btn btn-outline btn-sm" id="backSuperBtn">← السوبر أدمن</button></div>` : ""}
        <div class="section-head">
          <h1 style="margin:0;font-size:1.3rem;">الطلاب ومتابعة الإنجاز (${c.list.length})</h1>
          <div class="row" style="gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-warn btn-sm" id="openRiskFromStu">${ICO.activity} تنبيه مبكر للمتعثرين</button>
            ${canCreate ? `<button type="button" class="btn btn-teal btn-sm" id="openBulkFromStu">${ICO.users} توليد حسابات جماعي</button>` : ""}
          </div>
        </div>

        <div class="stats-grid" style="margin-bottom:14px;">
          <div class="stat-card"><div><div class="stat-val" style="color:var(--accent-teal);">${c.list.length}</div><div class="stat-lbl">إجمالي الطلاب</div></div></div>
          <div class="stat-card"><div><div class="stat-val" style="color:#fbbf24;">${totalSchoolCerts}</div><div class="stat-lbl">شهادات مقفولة</div></div></div>
          <div class="stat-card"><div><div class="stat-val" style="color:var(--status-ok);">${grades.length}</div><div class="stat-lbl">الصفوف الدراسية</div></div></div>
          <div class="stat-card"><div><div class="stat-val">${topStreak} يوم</div><div class="stat-lbl">أعلى سلسلة متتالية</div></div></div>
        </div>

        ${canCreate ? `
        <details class="admin-form-drawer">
          <summary><span>+ إضافة حساب طالب جديد</span><span class="chip chip-teal">اضغط للفتح / الإغلاق</span></summary>
          <form id="cStuF" class="grid-3">
            <div class="field" style="margin:0;"><label class="field-label" for="sName">اسم الطالب الكامل *</label><input id="sName" class="input" required placeholder="مثال: أحمد محمود السيد" /></div>
            <div class="field" style="margin:0;"><label class="field-label" for="sCode">الرقم التعريفي (ID) *</label><input id="sCode" class="input mono" required placeholder="STU-001" /></div>
            <div class="field" style="margin:0;"><label class="field-label" for="sPass">كلمة المرور الأولية (6+) *</label>${passwordFieldHtml("sPass", "كلمة المرور (6+)", true, 6)}</div>
            <div style="grid-column:1 / -1;" class="stack"><div id="sMsg" hidden></div><button type="submit" class="btn btn-primary" id="sBtn">إنشاء حساب الطالب</button></div>
          </form>
        </details>` : ""}

        <section class="card stack">
          <div class="row-between" style="flex-wrap:wrap;gap:8px;">
            <strong>قائمة طلاب المدرسة (${c.list.length})</strong>
            <div class="row" style="flex-wrap:wrap;gap:8px;">
              <select id="stuSortSel" class="input" style="max-width:190px;min-height:38px;font-size:.82rem;">
                <option value="recent" ${STATE.adminStuSort === "recent" ? "selected" : ""}>الترتيب: الافتراضي</option>
                <option value="points" ${STATE.adminStuSort === "points" ? "selected" : ""}>الأعلى نقاط تميز</option>
                <option value="streak" ${STATE.adminStuSort === "streak" ? "selected" : ""}>الأطول سلسلة أيام</option>
              </select>
              <input id="stuSearchIn" class="input" type="search" style="max-width:220px;min-height:38px;" value="${esc(STATE.adminStuSearch)}" placeholder="بحث بالاسم أو ID..." />
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>الاسم</th><th>الصف الدراسي</th><th>التميز والسلسلة</th><th>الحالة</th><th>الإنجاز والتحكم</th></tr></thead>
              <tbody id="stuTbody">${drawStudentRows()}</tbody>
            </table>
          </div>
        </section>`;

      const bindStuActions = () => {
        if ($("stuMoreBtn")) $("stuMoreBtn").addEventListener("click", () => { stuLim += 40; $("stuTbody").innerHTML = drawStudentRows(); bindStuActions(); });
        document.querySelectorAll(".stu-grade-sel").forEach((sel) => sel.addEventListener("change", async () => {
          const targetUid = sel.getAttribute("data-sg-uid"), gId = sel.value || null;
          sel.disabled = true;
          try {
            const { error } = await sb.rpc("admin_set_student_grade", { p_school_id: schoolId, p_student_user_id: targetUid, p_grade_id: gId });
            if (error) throw error;
            gradeMap.set(targetUid, gId || "");
            showToast("تم تحديث الصف الدراسي للطالب بنجاح.");
          } catch (err) {
            showToast(err.message || "تعذر تحديث الصف.", true);
          } finally { sel.disabled = false; }
        }));
        document.querySelectorAll("[data-stu-port]").forEach((b) => b.addEventListener("click", () => {
          STATE.portfolioTarget = { schoolId, school, studentUserId: b.getAttribute("data-stu-port"), returnRoute: STATE.route };
          STATE.route = "portfolio";
          render();
        }));
        document.querySelectorAll("[data-stu-act]").forEach((b) => b.addEventListener("click", () => handleSchoolAccountAction({
          action: b.getAttribute("data-stu-act"),
          schoolId,
          userId: b.getAttribute("data-uid"),
          name: b.getAttribute("data-nm"),
          code: b.getAttribute("data-cd"),
          nextStatus: b.getAttribute("data-next"),
          onDone: () => renderStudentsManager(schoolId, school, opts),
        })));
      };
      bindPasswordToggles();
      bindStuActions();
      $("stuSearchIn").addEventListener("input", debounce((e) => { STATE.adminStuSearch = e.target.value; stuLim = 40; $("stuTbody").innerHTML = drawStudentRows(); bindStuActions(); }, 180));
      $("stuSortSel").addEventListener("change", (e) => { STATE.adminStuSort = e.target.value; stuLim = 40; $("stuTbody").innerHTML = drawStudentRows(); bindStuActions(); });
      if ($("openRiskFromStu")) $("openRiskFromStu").addEventListener("click", () => { STATE.riskReturnRoute = STATE.route; STATE.route = "early_warning"; render(); });
      if ($("openBulkFromStu")) $("openBulkFromStu").addEventListener("click", () => { STATE.bulkSchoolId = schoolId; STATE.route = "bulk_accounts"; render(); });
      if ($("backSuperBtn")) $("backSuperBtn").addEventListener("click", () => { STATE.superManagedSchool = null; STATE.route = "super_admin"; STATE.section = "schools"; render(); });
      if (canCreate && $("cStuF")) $("cStuF").addEventListener("submit", async (e) => { e.preventDefault(); $("sBtn").disabled = true; try { const r = await callManageAccounts({ action: "create_student", school_id: schoolId, full_name_ar: $("sName").value.trim(), platform_code: $("sCode").value.trim(), password: $("sPass").value }); $("sMsg").className = "notice notice-ok"; $("sMsg").textContent = `تم التسجيل: ${r.platform_code}`; $("sMsg").hidden = false; invalidateSchoolCaches(); setTimeout(() => renderStudentsManager(schoolId, school, opts), 700); } catch (err) { $("sMsg").className = "notice notice-danger"; $("sMsg").textContent = err.message; $("sMsg").hidden = false; $("sBtn").disabled = false; } });
    }

    // =========================================================================
    // 6B. نظام الإعلانات كإشعار منبثق (Popup) + النشر الموثوق مع معالجة الأخطاء
    // =========================================================================
    let _latestVisibleAnns = [];
    let _annPopupOpen = false;

    function getSeenAnnsKey() {
      const uid = STATE.session?.user?.id || "guest";
      return `applix_seen_anns_${uid}`;
    }
    function loadSeenAnnsSet() {
      const res = new Set(_serverReadAnnIds || []);
      try {
        const arr = JSON.parse(localStorage.getItem(getSeenAnnsKey()) || "[]");
        if (Array.isArray(arr)) arr.forEach((id) => { if (id) res.add(String(id)); });
      } catch (_) {}
      return res;
    }
    function markAnnsAsSeen(ids = []) {
      const seen = loadSeenAnnsSet();
      const uuidList = [];
      ids.forEach((id) => {
        if (!id) return;
        const s = String(id);
        seen.add(s);
        _serverReadAnnIds.add(s);
        if (/^[0-9a-f-]{36}$/i.test(s)) uuidList.push(s);
      });
      const trimmed = [...seen].slice(-150);
      try { localStorage.setItem(getSeenAnnsKey(), JSON.stringify(trimmed)); } catch (_) {}
      if (uuidList.length && STATE.session) {
        sb.rpc("mark_announcements_read_server", { p_announcement_ids: uuidList }).catch(() => {});
      }
      updateTopAnnBell(_latestVisibleAnns);
    }

    async function pushInAppNotification({ kind = "info", title = "", body = "", actionRoute = "home" }) {
      const uid = STATE.session?.user?.id;
      if (!uid || !title) return;
      const schoolId = getActiveSchool()?.id || null;
      const localItem = {
        id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind, title, body, action_route: actionRoute,
        is_read: false, created_at: new Date().toISOString(),
      };
      STATE.notifCloudItems = [localItem, ...(STATE.notifCloudItems || [])].slice(0, 50);
      updateTopAnnBell(_latestVisibleAnns);
      try {
        await sb.from("user_notifications").insert({
          user_id: uid, school_id: schoolId, kind, title, body, action_route: actionRoute,
        });
      } catch (_) {}
    }

    async function refreshNotificationCenter() {
      if (!STATE.session || !STATE.userRecord) {
        STATE.notifCloudItems = [];
        STATE.notifLiveAlerts = [];
        updateTopAnnBell([]);
        return;
      }
      const uid = STATE.session.user.id;
      const school = getActiveSchool();
      const sid = school?.id || null;
      const isStudent = STATE.memberships?.some((m) => m.role === "student");
      const isStaff = STATE.memberships?.some((m) => ["school_admin", "assistant_admin", "teacher"].includes(m.role));

      const tasks = [
        sb.rpc("get_my_notifications", { p_limit: 40 }).then((r) => r).catch(() => ({ data: null, error: true })),
      ];
      if (sid && !_latestVisibleAnns.length) {
        tasks.push(
          sb.from("announcements").select("id, title, body, scope, target_audience, created_at")
            .or(`scope.eq.global,school_id.eq.${sid}`).order("created_at", { ascending: false }).limit(12)
            .then((r) => r).catch(() => ({ data: [] }))
        );
      } else {
        tasks.push(Promise.resolve({ data: null }));
      }

      const [cloudR, annR] = await Promise.all(tasks);
      if (!cloudR?.error && Array.isArray(cloudR?.data)) {
        STATE.notifCloudItems = cloudR.data;
      }
      if (Array.isArray(annR?.data) && annR.data.length) {
        const filteredAnns = annR.data.filter((a) => {
          const aud = a.target_audience || "all";
          if (a.scope === "global") return true;
          if (isStudent && aud === "teachers") return false;
          if (!isStudent && aud === "students") return false;
          return true;
        });
        _latestVisibleAnns = filteredAnns;
      }

      // Compute smart contextual live alerts
      const live = [];
      if (isStudent) {
        const avail = Number(STATE.studentStatsCache?.availablePoints ?? STATE.studentStatsCache?.points ?? 0);
        const th = Number(STATE.studentStatsCache?.certThreshold || 999999);
        if (avail >= th) {
          live.push({
            id: `live_cert_${avail}`,
            kind: "certificate",
            title: "شهادة التقدير جاهزة للإصدار الآن",
            body: `وصل رصيدك المتاح إلى ${avail}/${th} نقطة — ادخل لإصدار شهادتك المقفولة باسمك وصورتك.`,
            action_route: "certificates",
            is_read: false,
            created_at: new Date().toISOString(),
            isLive: true,
          });
        }
      } else if (isStaff && sid) {
        try {
          const { count: pCnt } = await sb.from("student_projects").select("id", { count: "exact", head: true }).eq("school_id", sid).is("awarded_points", null);
          if (pCnt && pCnt > 0) {
            live.push({
              id: `live_proj_${pCnt}`,
              kind: "assignment",
              title: `توجد ${pCnt} مشروعات طلاب بانتظار التقييم`,
              body: "ادخل على التميز والمجتمع ← معرض المشروعات لاعتماد النقاط (0–10).",
              action_route: "projects",
              is_read: false,
              created_at: new Date().toISOString(),
              isLive: true,
            });
          }
        } catch (_) {}
      }
      STATE.notifLiveAlerts = live;
      updateTopAnnBell(_latestVisibleAnns);
    }

    function updateTopAnnBell(anns = []) {
      const btn = $("topAnnBellBtn"), dot = $("topAnnBellDot"), badge = $("topAnnBellBadge");
      if (!btn) return;
      if (!STATE.session || !STATE.userRecord || STATE.activeStudentAttempt || STATE.route === "force_password_change") {
        btn.hidden = true;
        return;
      }
      if (Array.isArray(anns) && anns.length) _latestVisibleAnns = anns;
      btn.hidden = false;
      const seen = loadSeenAnnsSet();
      const unreadAnns = (_latestVisibleAnns || []).filter((a) => !seen.has(String(a.id))).length;
      const unreadCloud = (STATE.notifCloudItems || []).filter((n) => !n.is_read).length;
      const unreadLive = (STATE.notifLiveAlerts || []).filter((n) => !seen.has(String(n.id))).length;
      const totalUnread = unreadAnns + unreadCloud + unreadLive;
      if (dot) dot.hidden = true;
      if (badge) {
        badge.hidden = totalUnread <= 0;
        badge.textContent = totalUnread > 9 ? "9+" : String(totalUnread);
      }
    }

    function navigateByNotifRoute(routeKey) {
      if (!routeKey) return;
      const isStu = STATE.memberships?.some((m) => m.role === "student");
      const isAdm = STATE.memberships?.some((m) => m.role === "school_admin");
      const isAst = STATE.memberships?.some((m) => m.role === "assistant_admin");
      const isTch = STATE.memberships?.some((m) => m.role === "teacher");
      resetSubViews();
      if (routeKey === "ai") { STATE.route = "ai_assistant"; return render(); }
      if (routeKey === "portfolio") { STATE.portfolioTarget = null; STATE.route = "portfolio"; return render(); }
      if (isStu) {
        STATE.route = "student_portal";
        if (routeKey === "exams") { STATE.studentTab = "exams"; STATE.studentExamSubTab = "available"; }
        else if (routeKey === "exams_results") { STATE.studentTab = "exams"; STATE.studentExamSubTab = "results"; }
        else if (routeKey === "assignments") STATE.studentTab = "assignments";
        else if (routeKey === "certificates") { STATE.studentTab = "community"; STATE.communitySubTab = "certificates"; }
        else if (routeKey === "badges") { STATE.studentTab = "community"; STATE.communitySubTab = "badges"; }
        else if (routeKey === "projects") { STATE.studentTab = "community"; STATE.communitySubTab = "projects"; }
        else STATE.studentTab = "home";
        return render();
      }
      if (isAdm) {
        STATE.route = "school_admin";
        if (routeKey === "projects") { STATE.schoolTab = "community"; STATE.communitySubTab = "projects"; }
        else if (routeKey === "exams") STATE.schoolTab = "exams";
        else STATE.schoolTab = "curriculum";
        return render();
      }
      if (isAst) {
        STATE.route = "assistant_portal";
        if (routeKey === "projects") { STATE.assistantTab = "community"; STATE.communitySubTab = "projects"; }
        return render();
      }
      if (isTch) {
        STATE.route = "teacher_portal";
        if (routeKey === "exams") STATE.teacherTab = "exams";
        else if (routeKey === "assignments") STATE.teacherTab = "assignments";
        return render();
      }
    }

    function openNotificationCenterModal() {
      const modal = $("annPopupModal");
      if (!modal || !STATE.session) return;
      _annPopupOpen = true;
      modal.hidden = false;

      const kindIcon = (k) => {
        if (k === "certificate") return { ico: ICO.award, cls: "gold" };
        if (k === "badge") return { ico: ICO.star, cls: "gold" };
        if (k === "grade" || k === "exam") return { ico: ICO.clipboard, cls: "ok" };
        if (k === "quest") return { ico: ICO.flame, cls: "blue" };
        if (k === "announcement") return { ico: ICO.bell, cls: "gold" };
        return { ico: ICO.spark, cls: "" };
      };

      const draw = () => {
        const seen = loadSeenAnnsSet();
        const tab = STATE.notifCenterTab || "all";
        const annItems = (_latestVisibleAnns || []).map((a) => ({
          id: `ann:${a.id}`, rawId: String(a.id), isAnn: true,
          kind: "announcement",
          title: a.title || "إعلان من المدرسة",
          body: a.body || "",
          scopeLabel: a.scope === "global" ? "إعلان عام" : "إدارة المدرسة",
          is_read: seen.has(String(a.id)),
          created_at: a.created_at,
          action_route: "",
        }));
        const actItems = [
          ...(STATE.notifLiveAlerts || []).map((n) => ({ ...n, is_read: seen.has(String(n.id)) })),
          ...(STATE.notifCloudItems || []),
        ];
        const allItems = [...actItems, ...annItems].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        const visible = tab === "announcements" ? annItems : tab === "activity" ? actItems : allItems;
        const unreadCnt = allItems.filter((x) => !x.is_read).length;

        modal.innerHTML = `
          <div class="notif-center-card">
            <div class="ann-modal-head">
              <div class="row" style="gap:8px;">
                <span class="chip chip-teal">${ICO.bell} مركز الإشعارات الشامل</span>
                ${unreadCnt > 0 ? `<span class="chip chip-warn mono">${unreadCnt} جديد</span>` : `<span class="chip chip-ok">الكل مقروء ✓</span>`}
              </div>
              <button type="button" class="ann-modal-close" id="ncCloseX" aria-label="إغلاق">×</button>
            </div>
            <div class="row-between" style="gap:8px;flex-wrap:wrap;">
              <div class="notif-tabs">
                <button type="button" class="btn btn-sm ${tab === "all" ? "btn-primary" : "btn-outline"}" data-nctab="all">الكل (${allItems.length})</button>
                <button type="button" class="btn btn-sm ${tab === "activity" ? "btn-primary" : "btn-outline"}" data-nctab="activity">النشاط (${actItems.length})</button>
                <button type="button" class="btn btn-sm ${tab === "announcements" ? "btn-primary" : "btn-outline"}" data-nctab="announcements">الإعلانات (${annItems.length})</button>
              </div>
              ${unreadCnt > 0 ? `<button type="button" class="btn btn-teal btn-sm" id="ncMarkAllBtn">${ICO.check} الكل مقروء</button>` : ""}
            </div>
            <div class="notif-list">
              ${visible.length ? visible.slice(0, 40).map((it, idx) => {
                const ic = kindIcon(it.kind);
                return `<button type="button" class="notif-item ${it.isAnn ? "ann" : ""} ${it.is_read ? "" : "unread"}" data-ncpick="${idx}">
                  <span class="notif-ico-box ${ic.cls}">${ic.ico}</span>
                  <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;">
                    <div class="row-between" style="gap:6px;">
                      <strong style="font-size:.9rem;">${esc(it.title)}</strong>
                      ${it.scopeLabel ? `<span class="chip chip-warn" style="font-size:.66rem;padding:1px 7px;">${esc(it.scopeLabel)}</span>` : (!it.is_read ? `<span class="chip chip-teal" style="font-size:.66rem;padding:1px 7px;">جديد</span>` : "")}
                    </div>
                    ${it.body ? `<div class="text-xs muted" style="line-height:1.6;white-space:pre-wrap;">${esc(it.body)}</div>` : ""}
                    <div class="text-xs muted" style="font-size:.7rem;">${it.created_at ? new Date(it.created_at).toLocaleString("ar-EG") : ""}${it.action_route ? " · اضغط للفتح ←" : ""}</div>
                  </div>
                </button>`;
              }).join("") : `<div class="notice" style="text-align:center;">لا توجد إشعارات في هذا القسم حاليًا ✓</div>`}
            </div>
          </div>`;

        const closeNc = () => {
          modal.hidden = true;
          modal.innerHTML = "";
          _annPopupOpen = false;
          updateTopAnnBell(_latestVisibleAnns);
        };
        modal.onclick = (ev) => { if (ev.target === modal) closeNc(); };
        $("ncCloseX").addEventListener("click", closeNc);
        modal.querySelectorAll("[data-nctab]").forEach((b) => b.addEventListener("click", () => {
          STATE.notifCenterTab = b.getAttribute("data-nctab");
          draw();
        }));
        if ($("ncMarkAllBtn")) {
          $("ncMarkAllBtn").addEventListener("click", async () => {
            markAnnsAsSeen([
              ...(_latestVisibleAnns || []).map((a) => a.id),
              ...(STATE.notifLiveAlerts || []).map((n) => n.id),
            ]);
            (STATE.notifCloudItems || []).forEach((n) => { n.is_read = true; });
            sb.rpc("mark_my_notifications_read", { p_notif_id: null }).catch(() => {});
            updateTopAnnBell(_latestVisibleAnns);
            draw();
            showToast("تم تعليم جميع الإشعارات كمقروءة ✓");
          });
        }
        modal.querySelectorAll("[data-ncpick]").forEach((b) => b.addEventListener("click", () => {
          const item = visible[Number(b.getAttribute("data-ncpick"))];
          if (!item) return;
          if (item.isAnn) {
            markAnnsAsSeen([item.rawId]);
          } else if (item.isLive) {
            markAnnsAsSeen([item.id]);
          } else {
            item.is_read = true;
            if (!String(item.id).startsWith("local_")) {
              sb.rpc("mark_my_notifications_read", { p_notif_id: item.id }).catch(() => {});
            }
          }
          updateTopAnnBell(_latestVisibleAnns);
          if (item.action_route) {
            closeNc();
            navigateByNotifRoute(item.action_route);
          } else {
            draw();
          }
        }));
      };

      draw();
      refreshNotificationCenter().then(() => { if (_annPopupOpen && !modal.hidden) draw(); }).catch(() => {});
    }

    function openAnnouncementPopupModal(anns = [], { onlyUnread = false } = {}) {
      if (!onlyUnread) return openNotificationCenterModal();
      const modal = $("annPopupModal");
      if (!modal) return;
      const seen = loadSeenAnnsSet();
      const list = anns.filter((a) => !seen.has(String(a.id)));
      if (!list.length) return;
      if (_annPopupOpen) return;
      _annPopupOpen = true;
      modal.hidden = false;
      modal.innerHTML = `
        <div class="ann-modal-card">
          <div class="ann-modal-head">
            <div class="row" style="gap:8px;">
              <span class="chip chip-warn">${ICO.bell} إشعار هام من المدرسة</span>
              <span class="chip chip-teal mono">${list.length}</span>
            </div>
            <button type="button" class="ann-modal-close" id="annPopCloseX" aria-label="إغلاق الإشعار">×</button>
          </div>
          <div class="ann-modal-list">
            ${list.slice(0, 8).map((a) => `
              <div class="ann-modal-item ${a.scope === "global" ? "global" : ""}">
                <div class="row-between">
                  <strong style="font-size:.98rem;">${esc(a.title)}</strong>
                  <span class="chip ${a.scope === "global" ? "chip-teal" : "chip-warn"}" style="font-size:.7rem;">${a.scope === "global" ? "إعلان عام" : "إدارة المدرسة"}</span>
                </div>
                <div class="ann-modal-body">${esc(a.body)}</div>
                ${a.created_at ? `<div class="text-xs muted">${new Date(a.created_at).toLocaleString("ar-EG")}</div>` : ""}
              </div>`).join("")}
          </div>
          <button type="button" class="btn btn-gold btn-block" id="annPopAckBtn">${ICO.check} تمت القراءة · إغلاق</button>
        </div>`;

      modal.onclick = null;
      const closePopup = () => {
        markAnnsAsSeen(list.map((a) => a.id));
        modal.hidden = true;
        modal.innerHTML = "";
        _annPopupOpen = false;
      };
      $("annPopCloseX").addEventListener("click", closePopup);
      $("annPopAckBtn").addEventListener("click", closePopup);
    }

    async function publishAnnouncementSafe({ schoolId = null, scope = "school_all", targetAudience = "all", title = "", body = "" }) {
      const uid = STATE.session?.user?.id;
      const cleanTitle = String(title || "").trim();
      const cleanBody = String(body || "").trim();
      if (!cleanTitle || !cleanBody) throw new Error("أدخل عنوان الإعلان ونصه أولًا.");

      // 1) Try SECURITY DEFINER RPC first (works cleanly even under strict RLS)
      try {
        const rpcRes = await sb.rpc("publish_school_announcement", {
          p_school_id: schoolId || null,
          p_scope: scope,
          p_target_audience: targetAudience || "all",
          p_title: cleanTitle,
          p_body: cleanBody,
        });
        if (!rpcRes.error) return rpcRes.data;
        const msg = String(rpcRes.error.message || "");
        const missingRpc = rpcRes.error.code === "42883" || rpcRes.error.code === "PGRST202" || /could not find the function|does not exist/i.test(msg);
        if (!missingRpc) throw rpcRes.error;
      } catch (e) {
        const msg = String(e?.message || "");
        if (!/could not find the function|does not exist|42883|PGRST202/i.test(msg)) throw e;
      }

      // 2) Fallback: Direct insert with automatic schema compatibility retries
      const payloads = [
        { school_id: schoolId, scope, target_audience: targetAudience, title: cleanTitle, body: cleanBody, published_by: uid },
        { school_id: schoolId, scope, title: cleanTitle, body: cleanBody, published_by: uid },
        ...(scope === "school_all" ? [
          { school_id: schoolId, scope: "school", target_audience: targetAudience, title: cleanTitle, body: cleanBody, published_by: uid },
          { school_id: schoolId, scope: "school", title: cleanTitle, body: cleanBody, published_by: uid },
        ] : []),
      ];

      let lastErr = null;
      for (const pl of payloads) {
        const { error } = await sb.from("announcements").insert(pl);
        if (!error) return true;
        lastErr = error;
        const m = String(error.message || "");
        if (/row-level security|permission denied/i.test(m)) {
          throw new Error("رفضت صلاحيات قاعدة البيانات (RLS) نشر الإعلان. نفّذ ملف supabase-announcements-fix.sql مرة واحدة في Supabase SQL Editor وسيعمل فورًا.");
        }
        if (!/column|schema cache|check constraint/i.test(m)) break;
      }
      throw new Error(lastErr?.message || "تعذر نشر الإعلان.");
    }

    async function openAnnouncementReadersModal(schoolId, ann) {
      const modal = $("quickActionModal");
      if (!modal) return;
      const closeM = () => { modal.hidden = true; modal.innerHTML = ""; };
      modal.hidden = false;
      modal.innerHTML = `<div class="ann-modal-card" style="border-color:var(--accent-teal-border);background:var(--bg-surface-solid);">
        <div class="ann-modal-head"><strong>إحصاءات قراءة الإعلان</strong><button type="button" class="ann-modal-close" id="arCloseX">×</button></div>
        <div class="notice">جارٍ تحميل قائمة من قرأ الإعلان...</div>
      </div>`;
      $("arCloseX").addEventListener("click", closeM);
      modal.onclick = (ev) => { if (ev.target === modal) closeM(); };

      try {
        const { data, error } = await sb.rpc("get_announcement_read_stats", { p_school_id: schoolId, p_announcement_id: ann.id });
        if (error) throw error;
        const readers = Array.isArray(data?.readers) ? data.readers : [];
        const unread = Array.isArray(data?.unread) ? data.unread : [];
        let tab = "read";
        const draw = () => {
          const list = tab === "read" ? readers : unread;
          modal.innerHTML = `<div class="ann-modal-card" style="border-color:var(--accent-teal-border);background:var(--bg-surface-solid);">
            <div class="ann-modal-head">
              <div><strong style="font-size:1rem;">${esc(ann.title)}</strong><div class="text-xs muted">متابعة القراءة المسجّلة على الخادم</div></div>
              <button type="button" class="ann-modal-close" id="arCloseX">×</button>
            </div>
            <div class="row" style="gap:6px;">
              <button type="button" class="btn btn-sm ${tab === "read" ? "btn-teal" : "btn-outline"}" style="flex:1;" data-artab="read">قرأوه (${data?.read_count ?? readers.length})</button>
              <button type="button" class="btn btn-sm ${tab === "unread" ? "btn-warn" : "btn-outline"}" style="flex:1;" data-artab="unread">لم يقرأوه بعد (${data?.unread_count ?? unread.length})</button>
            </div>
            <div class="ann-readers-list">
              ${list.length ? list.map((u) => `<div class="slot-card" style="padding:8px 10px;">
                <div><strong>${esc(u.full_name_ar || "مستخدم")}</strong> <span class="code-chip">${esc(u.platform_code || "—")}</span></div>
                <span class="text-xs muted">${u.read_at ? new Date(u.read_at).toLocaleString("ar-EG") : "لم يقرأ بعد"}</span>
              </div>`).join("") : `<div class="notice" style="text-align:center;">لا يوجد أحد في هذه القائمة حاليًا.</div>`}
            </div>
          </div>`;
          $("arCloseX").addEventListener("click", closeM);
          modal.querySelectorAll("[data-artab]").forEach((b) => b.addEventListener("click", () => { tab = b.getAttribute("data-artab"); draw(); }));
        };
        draw();
      } catch (err) {
        modal.innerHTML = `<div class="ann-modal-card" style="border-color:var(--accent-teal-border);background:var(--bg-surface-solid);">
          <div class="ann-modal-head"><strong>إحصاءات قراءة الإعلان</strong><button type="button" class="ann-modal-close" id="arCloseX">×</button></div>
          <div class="notice notice-warn">${esc(err.message || "شغّل ملف v20-1-push-and-announcements.sql في Supabase لتفعيل تتبع قراءة الإعلانات.")}</div>
        </div>`;
        $("arCloseX").addEventListener("click", closeM);
      }
    }

    async function renderAnnouncementsManager(schoolId, school, opts) {
      const { isSuperManaging = false, canDelete = true, isTeacher = false } = opts;
      let res = await sb.from("announcements").select("id, title, body, target_audience, published_by, created_at").eq("school_id", schoolId).order("created_at", { ascending: false });
      if (res.error && /column|target_audience/i.test(String(res.error.message || ""))) {
        res = await sb.from("announcements").select("id, title, body, published_by, created_at").eq("school_id", schoolId).order("created_at", { ascending: false });
      }
      const list = (res.data || []).filter((a) => !isTeacher || a.published_by === STATE.session.user.id);
      $("mainView").innerHTML = `${isSuperManaging ? `<div style="margin-bottom:10px;"><button type="button" class="btn btn-outline btn-sm" id="backSuperBtn">← السوبر أدمن</button></div>` : ""}
        <div class="section-head" style="margin-top:4px;">
          <div>
            <h1 style="margin:0;font-size:1.3rem;">الإعلانات والتنبيهات الفورية</h1>
            <div class="text-xs muted">تظهر كإشعار إجباري عند دخول الطالب مع تتبع من قرأها وإرسال إشعار موبايل</div>
          </div>
          <span class="chip chip-teal">${list.length} إعلان</span>
        </div>
        <details class="admin-form-drawer" ${list.length === 0 ? "open" : ""}>
          <summary><span>+ نشر إعلان جديد</span><span class="chip chip-teal">اضغط للفتح / الإغلاق</span></summary>
          <form id="annF" class="stack">
            <div class="field" style="margin:0;">
              <label class="field-label" for="annT">عنوان الإعلان *</label>
              <input id="annT" class="input" required placeholder="مثال: موعد تسليم مشروعات الفصل الأول" />
            </div>
            ${!isTeacher ? `<div class="field" style="margin:0;"><label class="field-label" for="annAud">الجمهور المستهدف *</label><select id="annAud" class="input"><option value="all">لكل المدرسة (طلاب ومدرسين)</option><option value="students">للطلاب فقط</option><option value="teachers">للمدرسين فقط</option></select></div>` : `<input id="annAud" type="hidden" value="students" />`}
            <div class="field" style="margin:0;">
              <label class="field-label" for="annB">نص الإعلان *</label>
              <textarea id="annB" class="input" required placeholder="اكتب تفاصيل الإعلان بوضوح..."></textarea>
            </div>
            <div id="annErr" hidden></div>
            <button type="submit" class="btn btn-primary" id="annBtn">نشر الإعلان كإشعار فوري</button>
          </form>
        </details>
        <section class="card stack">${list.map((a, idx) => `<div class="notice notice-warn stack" style="gap:8px;">
          <div class="row-between">
            <div><strong>${esc(a.title)}</strong> <span class="chip chip-blue">${esc(AUDIENCE_LABELS[a.target_audience || "all"] || "عام")}</span></div>
            <span class="text-xs muted">${a.created_at ? new Date(a.created_at).toLocaleDateString("ar-EG") : ""}</span>
          </div>
          <div style="white-space:pre-wrap;">${esc(a.body)}</div>
          <div class="row" style="gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-teal btn-sm" data-ann-stats="${idx}">${ICO.eye} من قرأ الإعلان؟</button>
            ${canDelete ? `<button type="button" class="btn btn-danger btn-sm" data-dann="${esc(a.id)}">حذف</button>` : ""}
          </div>
        </div>`).join("") || `<div class="text-xs muted">لا توجد إعلانات منشورة بعد.</div>`}</section>`;

      if ($("backSuperBtn")) $("backSuperBtn").addEventListener("click", () => { STATE.superManagedSchool = null; STATE.route = "super_admin"; STATE.section = "schools"; render(); });
      document.querySelectorAll("[data-ann-stats]").forEach((b) => b.addEventListener("click", () => {
        const ann = list[Number(b.getAttribute("data-ann-stats"))];
        if (ann) openAnnouncementReadersModal(schoolId, ann);
      }));
      $("annF").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = $("annBtn"), errBox = $("annErr");
        const tVal = $("annT").value.trim(), bVal = $("annB").value.trim(), audVal = $("annAud").value;
        btn.disabled = true; btn.textContent = "جارٍ نشر الإعلان..."; errBox.hidden = true;
        try {
          await publishAnnouncementSafe({
            schoolId,
            scope: "school_all",
            targetAudience: audVal,
            title: tVal,
            body: bVal,
          });
          sendRealWebPush({
            schoolId,
            audience: audVal,
            title: `إعلان هام: ${tVal}`,
            body: bVal,
            actionRoute: "home",
          });
          invalidateSchoolCaches();
          showToast("تم نشر الإعلان وإرسال إشعار فوري للمستهدفين.");
          renderAnnouncementsManager(schoolId, school, opts);
        } catch (err) {
          errBox.className = "notice notice-danger";
          errBox.textContent = err.message || String(err);
          errBox.hidden = false;
          showToast(err.message || "تعذر نشر الإعلان.", true);
          btn.disabled = false; btn.textContent = "نشر الإعلان كإشعار فوري";
        }
      });
      document.querySelectorAll("[data-dann]").forEach((b) => b.addEventListener("click", async () => {
        if (!confirm("متأكد إنك عايز تحذف هذا الإعلان؟")) return;
        await must(sb.from("announcements").delete().eq("id", b.getAttribute("data-dann")));
        invalidateSchoolCaches();
        showToast("تم حذف الإعلان.");
        renderAnnouncementsManager(schoolId, school, opts);
      }));
    }

    // =========================================================================
    // 7. بوابات الأدوار (مدير المدرسة / المساعد / المدرس / الطالب)
    // =========================================================================
    async function renderSchoolAdminDashboard() {
      const adminMem = STATE.memberships.find((m) => m.role === "school_admin"), isSuper = Boolean(STATE.userRecord?.is_super_admin && STATE.superManagedSchool);
      if (!adminMem && !isSuper) { STATE.route = "login"; return render(); }
      const school = isSuper ? STATE.superManagedSchool : adminMem.schools, sid = school.id;
      if (STATE.schoolTab === "curriculum") return renderCurriculumManager(sid, school, { isSuperManaging: isSuper, canUpload: true, canDelete: true, showQuickNav: true });
      if (STATE.schoolTab === "exams") return renderStaffExamsManager(sid, school, { mode: "official", isSuperManaging: isSuper });
      if (STATE.schoolTab === "community") return renderCommunityHub(sid, school, { role: "school_admin", isSuperManaging: isSuper });
      if (STATE.schoolTab === "library") return renderDigitalLibrary(sid, school, { isSuperManaging: isSuper, canUpload: true, canDelete: true });
      if (STATE.schoolTab === "timetable") return renderTimetableView(sid, school, { isSuperManaging: isSuper, canManage: true });
      if (STATE.schoolTab === "staff") return renderSchoolAdminStaff(sid, school, isSuper);
      if (STATE.schoolTab === "announcements") return renderAnnouncementsManager(sid, school, { isSuperManaging: isSuper, canDelete: true });
      return renderStudentsManager(sid, school, { isSuperManaging: isSuper, canCreate: true });
    }

    async function renderAssistantPortal() {
      const m = STATE.memberships.find((x) => x.role === "assistant_admin");
      if (!m) { STATE.route = "login"; return render(); }
      const tabs = getAssistantTabs();
      if (!tabs.length) { $("mainView").innerHTML = `<div class="notice notice-warn">لم يحدد المدير صلاحيات لحسابك بعد.</div>`; return; }
      if (!tabs.some((t) => t.id === STATE.assistantTab)) STATE.assistantTab = tabs[0].id;
      if (STATE.assistantTab === "curriculum") return renderCurriculumManager(m.school_id, m.schools, { canUpload: STATE.assistantPermissions.has("manage_content"), canDelete: STATE.assistantPermissions.has("delete_files"), showQuickNav: false });
      if (STATE.assistantTab === "library") return renderDigitalLibrary(m.school_id, m.schools, { canUpload: STATE.assistantPermissions.has("manage_content"), canDelete: STATE.assistantPermissions.has("delete_files") });
      if (STATE.assistantTab === "students") return renderStudentsManager(m.school_id, m.schools, { canCreate: false });
      if (STATE.assistantTab === "exams") return renderStaffExamsManager(m.school_id, m.schools, { mode: "results_only" });
      if (STATE.assistantTab === "community") return renderCommunityHub(m.school_id, m.schools, { role: "assistant_admin" });
      return renderAnnouncementsManager(m.school_id, m.schools, { canDelete: false });
    }

    async function renderTeacherPortal() {
      const m = STATE.memberships.find((x) => x.role === "teacher");
      if (!m) { STATE.route = "login"; return render(); }
      const sid = m.school_id, school = m.schools;
      Promise.all([
        sb.from("announcements").select("id, title, body, scope, target_audience, created_at").eq("school_id", sid).order("created_at", { ascending: false }).limit(10).then((r) => r.error ? sb.from("announcements").select("id, title, body, scope, created_at").eq("school_id", sid).order("created_at", { ascending: false }).limit(10) : r),
        sb.from("announcements").select("id, title, body, scope, created_at").eq("scope", "global").order("created_at", { ascending: false }).limit(5),
      ]).then(([sA, gA]) => {
        const vis = (sA.data || []).filter((a) => (a.target_audience || "all") !== "students");
        const all = [...(gA.data || []), ...vis].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        updateTopAnnBell(all);
        if (STATE.route === "teacher_portal" && STATE.teacherTab !== "announcements") openAnnouncementPopupModal(all, { onlyUnread: true });
      }).catch(() => {});
      if (STATE.teacherTab === "exams") return renderStaffExamsManager(sid, school, { mode: "practice", teacherMembership: m });
      if (STATE.teacherTab === "assignments") return renderTeacherAssignments(sid, school, m);
      if (STATE.teacherTab === "community") return renderCommunityHub(sid, school, { role: "teacher" });
      if (STATE.teacherTab === "timetable") return renderTimetableView(sid, school, { canManage: false, teacherMembershipId: m.id });
      if (STATE.teacherTab === "library") return renderDigitalLibrary(sid, school, { canUpload: true, canDelete: false });
      if (STATE.teacherTab === "announcements") return renderAnnouncementsManager(sid, school, { isTeacher: true, canDelete: true });

      $("mainView").innerHTML = `<div class="notice">جارٍ تحميل دروسك...</div>`;
      const [taR, cur] = await Promise.all([sb.from("teacher_assignments").select("id, grade_id, subject_id").eq("teacher_membership_id", m.id), loadCurriculum(sid)]);
      const myTA = taR.data || [], mySubIds = new Set(myTA.map((t) => t.subject_id)), myLessons = cur.lessons.filter((l) => mySubIds.has(l.subject_id) || l.created_by === STATE.session.user.id);
      $("mainView").innerHTML = `
        <section class="card stack reveal-up" style="margin-bottom:14px;border-color:var(--accent-teal-border);background:radial-gradient(circle at 90% 10%, rgba(25,226,202,.15), transparent 55%), var(--bg-surface);">
          <div class="row-between">
            <div>
              <span class="chip chip-teal">بوابة المدرس</span>
              <h1 style="margin:6px 0 2px;font-size:1.35rem;font-weight:900;">مرحبًا، ${esc(STATE.profileRecord?.full_name_ar || "")}</h1>
            </div>
            <div class="row" style="gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-warn btn-sm" id="tRisk">${ICO.activity} المتعثرون</button>
              <button type="button" class="btn btn-teal btn-sm" id="tAi">${ICO.spark} المساعد الذكي</button>
              <button type="button" class="btn btn-outline btn-sm" id="tLib">المكتبة</button>
              <button type="button" class="btn btn-outline btn-sm" id="tAnn">إعلاناتي</button>
            </div>
          </div>
        </section>

        ${renderPushPromptBannerHtml()}

        ${myTA.length ? `
        <details class="admin-form-drawer" ${myLessons.length === 0 ? "open" : ""}>
          <summary><span>+ رفع درس جديد لموادي</span><span class="chip chip-teal">اضغط للفتح / الإغلاق</span></summary>
          <form id="tLesF" class="stack">
            <div class="grid-2">
              <div class="field" style="margin:0;">
                <label class="field-label" for="tTa">المادة والصف الدراسي *</label>
                <select id="tTa" class="input">${myTA.map((t, i) => `<option value="${i}">${esc(cur.subjects.find((x) => x.id === t.subject_id)?.name_ar)} — ${esc(cur.grades.find((x) => x.id === t.grade_id)?.name_ar)}</option>`).join("")}</select>
              </div>
              <div class="field" style="margin:0;">
                <label class="field-label" for="tCat">تصنيف الملف *</label>
                <select id="tCat" class="input">${FILE_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select>
              </div>
            </div>
            <div class="field" style="margin:0;">
              <label class="field-label" for="tTi">عنوان الدرس *</label>
              <input id="tTi" class="input" required placeholder="مثال: شرح الدرس الأول مع أمثلة محلولة" />
            </div>
            <div class="field" style="margin:0;">
              <label class="field-label">ملف الدرس *</label>
              <input id="tFl" type="file" accept="${ACCEPTED_EXT}" hidden />
              <div class="upload-zone" id="tFlDrop"><div class="text-xs muted" id="tFlDropTxt">اضغط لاختيار ملف الدرس (PDF / Word / PowerPoint / فيديو / صورة)</div><span class="upload-zone-btn">${ICO.upload} اختيار ملف الدرس</span></div>
            </div>
            <button type="submit" class="btn btn-primary" id="tBtn">نشر الدرس الآن</button>
          </form>
        </details>` : `<div class="notice notice-warn" style="margin-bottom:14px;">لم تُسنَد لك مواد بعد — تواصل مع مدير المدرسة لإسناد موادك.</div>`}

        <section class="card stack">
          <div class="row-between"><strong>دروسي المنشورة (${myLessons.length})</strong><span class="chip chip-teal">${myTA.length} مادة مسندة</span></div>
          <div class="grid-2">${myLessons.map((l) => {
            const sNm = cur.subjects.find((s) => s.id === l.subject_id)?.name_ar || "";
            const gNm = cur.grades.find((g) => g.id === l.grade_id)?.name_ar || "";
            return `<div class="file-card"><div class="file-card-body"><span class="chip chip-blue" style="width:fit-content;">${esc(l.category || "كتب دراسية")}</span><strong>${esc(l.title)}</strong><div class="text-xs muted">${esc(sNm)}${gNm ? " · " + esc(gNm) : ""}</div><div class="row-between" style="margin-top:auto;padding-top:8px;">${l.file_path ? `<div class="row" style="gap:6px;flex-wrap:wrap;"><button type="button" class="btn btn-outline btn-sm" data-preview-path="${esc(l.file_path)}" data-preview-name="${esc(l.file_name || l.title)}" data-preview-mime="${esc(l.file_type || "")}">${ICO.eye} معاينة</button><button type="button" class="btn btn-primary btn-sm" data-dl-kind="lesson" data-dl-id="${esc(l.id)}" data-dl-path="${esc(l.file_path)}" data-dl-name="${esc(l.file_name || "file")}">${ICO.download} تحميل</button></div>` : ""}${l.created_by === STATE.session.user.id ? `<button type="button" class="btn btn-danger btn-sm" data-dtl="${esc(l.id)}">حذف</button>` : ""}</div></div></div>`;
          }).join("") || `<div class="text-xs muted">لا توجد دروس منشورة بعد.</div>`}</div>
        </section>`;

      bindPushPromptBanner();
      if ($("tRisk")) $("tRisk").addEventListener("click", () => { STATE.riskReturnRoute = "teacher_portal"; STATE.route = "early_warning"; render(); });
      $("tAi").addEventListener("click", () => { STATE.route = "ai_assistant"; render(); });
      $("tLib").addEventListener("click", () => { STATE.teacherTab = "library"; render(); });
      $("tAnn").addEventListener("click", () => { STATE.teacherTab = "announcements"; render(); });
      bindDownloadButtons();
      if ($("tFlDrop") && $("tFl")) {
        $("tFlDrop").addEventListener("click", () => $("tFl").click());
        $("tFl").addEventListener("change", () => {
          const f = $("tFl").files?.[0];
          if (f) { $("tFlDrop").classList.add("has-file"); $("tFlDropTxt").textContent = `${f.name} (${formatBytes(f.size)})`; }
        });
      }
      if ($("tLesF")) $("tLesF").addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = $("tFl").files[0];
        if (!f) return showToast("اختر ملف الدرس أولًا.", true);
        $("tBtn").disabled = true; $("tBtn").textContent = "جارٍ رفع ونشر الدرس...";
        try {
          const ta = myTA[Number($("tTa").value)], p = `${sid}/${Date.now()}.${(f.name.split(".").pop() || "bin").replace(/[^a-zA-Z0-9]/g, "")}`;
          const { mimeType } = await uploadFileResumable({ file: f, objectPath: p });
          await must(sb.from("lessons").insert({ school_id: sid, grade_id: ta.grade_id, subject_id: ta.subject_id, title: $("tTi").value.trim(), category: $("tCat").value, file_path: p, file_name: f.name, file_type: mimeType, created_by: STATE.session.user.id, downloads_count: 0 }));
          invalidateSchoolCaches();
          showToast("تم نشر الدرس بنجاح.");
          renderTeacherPortal();
        } catch (err) {
          showToast(err.message, true);
          $("tBtn").disabled = false; $("tBtn").textContent = "نشر الدرس الآن";
        }
      });
      document.querySelectorAll("[data-dtl]").forEach((b) => b.addEventListener("click", async () => { if (!confirm("متأكد إنك عايز تحذف هذا الدرس؟")) return; await must(sb.from("lessons").delete().eq("id", b.getAttribute("data-dtl"))); invalidateSchoolCaches(); renderTeacherPortal(); }));
    }

    async function loadStudentScopedData(schoolId, myGradeId) {
      const uid = STATE.session?.user?.id || "anon";
      const lsKey = `applix_stu_cache_v1_${uid}_${schoolId}_${myGradeId || "all"}`;

      const fetchFresh = async () => {
        const subQ = sb.from("subjects").select("id, grade_id, specialization_id, name_ar, sort_order").eq("school_id", schoolId).order("sort_order").order("created_at").limit(200);
        const lesQ = sb.from("lessons").select("id, grade_id, subject_id, unit_id, title, category, description, file_path, file_name, file_type, cover_path, is_featured, downloads_count").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(250);
        if (myGradeId) {
          subQ.eq("grade_id", myGradeId);
          lesQ.eq("grade_id", myGradeId);
        }
        const [aR, gAR, gR, spR, suR, uR, lR] = await Promise.all([
          sb.from("announcements").select("id, title, body, scope, target_audience, created_at").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(15).then((r) => r.error ? sb.from("announcements").select("id, title, body, scope, created_at").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(15) : r),
          sb.from("announcements").select("id, title, body, scope, created_at").eq("scope", "global").order("created_at", { ascending: false }).limit(5),
          sb.from("grades").select("id, name_ar, sort_order").eq("school_id", schoolId).order("sort_order").order("created_at"),
          sb.from("specializations").select("id, grade_id, name_ar").eq("school_id", schoolId).order("created_at"),
          subQ,
          sb.from("units").select("id, subject_id, title, sort_order").eq("school_id", schoolId).order("sort_order").order("created_at"),
          lesQ,
        ]);
        const vis = (aR.data || []).filter((a) => (a.target_audience || "all") !== "teachers");
        const payload = {
          schoolId,
          gradeScope: myGradeId || "",
          anns: [...(gAR.data || []), ...vis].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
          grades: gR.data || [],
          specs: spR.data || [],
          subjects: suR.data || [],
          units: uR.data || [],
          lessons: lR.data || [],
          loadedAt: Date.now(),
        };
        Object.assign(CACHE.student, payload);
        try { localStorage.setItem(lsKey, JSON.stringify(payload)); } catch (_) {}
        return CACHE.student;
      };

      // Memory cache hit
      if (CACHE.student.schoolId === schoolId && (CACHE.student.gradeScope || "") === (myGradeId || "") && Date.now() - CACHE.student.loadedAt <= CACHE_TTL_MS) {
        return CACHE.student;
      }

      // Instant localStorage hit (renders immediately, refreshes silently in background)
      try {
        const saved = JSON.parse(localStorage.getItem(lsKey) || "null");
        if (saved && saved.schoolId === schoolId && Date.now() - (saved.loadedAt || 0) < 15 * 60 * 1000) {
          Object.assign(CACHE.student, saved);
          fetchFresh().catch(() => {});
          return CACHE.student;
        }
      } catch (_) {}

      return await fetchFresh();
    }

    async function loadStudentTodayTasks(schoolId, uid) {
      const nowMs = Date.now();
      const todayDow = String(new Date().getDay());
      const myGid = getStudentGradeId();
      const [exR, attR, assR, subR, tt, cur] = await Promise.all([
        sb.from("exams").select("id, title, exam_type, starts_at, ends_at, duration_minutes, max_attempts, subject_id, grade_id").eq("school_id", schoolId).eq("status", "published").order("ends_at"),
        sb.from("exam_attempts").select("id, exam_id, status, expires_at").eq("student_user_id", uid),
        sb.from("assignments").select("id, title, assignment_kind, due_at, subject_id, grade_id").eq("school_id", schoolId).order("due_at"),
        sb.from("submissions").select("assignment_id").eq("school_id", schoolId).eq("student_user_id", uid),
        loadTimetables(schoolId),
        loadCurriculum(schoolId),
      ]);
      const attempts = attR.data || [];
      const openExams = (exR.data || []).filter((ex) => (!myGid || !ex.grade_id || ex.grade_id === myGid)).filter((ex) => {
        const myA = attempts.filter((a) => a.exam_id === ex.id);
        const active = myA.find((a) => a.status === "in_progress" && new Date(a.expires_at).getTime() > nowMs);
        const open = nowMs >= new Date(ex.starts_at).getTime() && nowMs <= new Date(ex.ends_at).getTime();
        const exhausted = myA.length >= (ex.max_attempts || 1) && !active;
        return Boolean(active) || (open && !exhausted);
      }).map((ex) => {
        const myA = attempts.filter((a) => a.exam_id === ex.id);
        const active = myA.some((a) => a.status === "in_progress" && new Date(a.expires_at).getTime() > nowMs);
        return { ...ex, isResume: active, subjectName: cur.subjects.find((s) => s.id === ex.subject_id)?.name_ar || "" };
      });

      const submittedIds = new Set((subR.data || []).map((s) => s.assignment_id));
      const pendingAssignments = (assR.data || []).filter((a) => (!myGid || !a.grade_id || a.grade_id === myGid) && !submittedIds.has(a.id)).map((a) => ({
        ...a,
        subjectName: cur.subjects.find((s) => s.id === a.subject_id)?.name_ar || "عام",
      }));

      const todayClasses = (tt.list || [])
        .filter((sl) => String(sl.day_of_week) === todayDow && (!myGid || !sl.grade_id || sl.grade_id === myGid))
        .map((sl) => ({
          ...sl,
          subjectName: cur.subjects.find((s) => s.id === sl.subject_id)?.name_ar || "حصة دراسية",
          gradeName: cur.grades.find((g) => g.id === sl.grade_id)?.name_ar || "",
        }));

      return { openExams, pendingAssignments, todayClasses };
    }

    async function renderStudentPortal() {
      const m = STATE.memberships.find((x) => x.role === "student");
      if (!m) { STATE.route = "login"; return render(); }
      const sid = m.school_id, school = m.schools, uid = STATE.session.user.id;

      // Always fetch/refresh announcements silently in background for bell + unread popup
      loadStudentScopedData(sid, "").then((sc) => {
        updateTopAnnBell(sc.anns || []);
        if (!STATE.activeStudentAttempt && STATE.route === "student_portal") {
          openAnnouncementPopupModal(sc.anns || [], { onlyUnread: true });
        }
      }).catch(() => {});

      if (STATE.activeStudentAttempt || STATE.studentTab === "exams") return renderStudentExamsPortal(sid, school);
      if (STATE.studentTab === "assignments") return renderStudentAssignments(sid, school);
      if (STATE.studentTab === "community") return renderCommunityHub(sid, school, { role: "student" });
      if (STATE.studentTab === "timetable") return renderTimetableView(sid, school, { canManage: false });
      if (STATE.studentTab === "library") return renderDigitalLibrary(sid, school, { canUpload: false, canDelete: false });

      if (CACHE.student.schoolId !== sid) {
        $("mainView").innerHTML = skeletonHtml(3, true);
      }
      const { anns, grades, specs, subjects, units, lessons } = await loadStudentScopedData(sid, "");
      updateTopAnnBell(anns);
      if (!STATE.activeStudentAttempt) {
        openAnnouncementPopupModal(anns, { onlyUnread: true });
      }

      const cardHtml = (l) => {
        const sub = subjects.find((s) => s.id === l.subject_id), gr = grades.find((g) => g.id === (l.grade_id || sub?.grade_id)), un = units.find((u) => u.id === l.unit_id);
        const aiBtn = l.file_path && canOpenWithAi(l.file_name || l.title, l.file_type)
          ? `<button type="button" class="btn btn-ai-inline btn-sm" data-ask-ai-path="${esc(l.file_path)}" data-ask-ai-name="${esc(l.file_name || l.title)}" data-ask-ai-mime="${esc(l.file_type || "")}" data-ask-ai-subject="${esc(sub?.name_ar || "عام")}">${ICO.spark} APPLIX AI</button>`
          : "";
        return `<div class="file-card">${l.cover_path ? `<img loading="lazy" decoding="async" class="file-cover" data-cover-path="${esc(l.cover_path)}" hidden alt="غلاف" />` : ""}<div class="file-card-body"><div class="row-between"><span class="chip chip-blue">${esc(l.category || "كتب دراسية")}</span>${l.is_featured ? `<span class="chip chip-warn">مميز</span>` : ""}</div><strong>${esc(l.title)}</strong><div class="text-xs muted">${esc(gr?.name_ar || "")} ${sub ? "· " + esc(sub.name_ar) : ""}${un ? " · " + esc(un.title) : ""}</div><div class="row-between" style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border-subtle);flex-wrap:wrap;gap:6px;"><span class="text-xs muted">⬇ ${l.downloads_count || 0}</span><div class="row" style="gap:6px;flex-wrap:wrap;">${l.file_path ? `<button type="button" class="btn btn-outline btn-sm" data-preview-path="${esc(l.file_path)}" data-preview-name="${esc(l.file_name || l.title)}" data-preview-mime="${esc(l.file_type || "")}" data-preview-subject="${esc(sub?.name_ar || "عام")}">${ICO.eye} معاينة</button>` : ""}${aiBtn}${l.file_path ? `<button type="button" class="btn btn-primary btn-sm" data-dl-kind="lesson" data-dl-id="${esc(l.id)}" data-dl-path="${esc(l.file_path)}" data-dl-name="${esc(l.file_name || "file")}">⬇ تحميل (${esc(fileTypeLabel(l.file_name, l.file_type))})</button>` : ""}</div></div></div></div>`;
      };

      // ================= تبويب المناهج والدروس المخصص =================
      if (STATE.studentTab === "curriculum") {
        const q = STATE.studentSearch.trim().toLowerCase();
        const selG = STATE.studentSelectedGradeId;
        const gSpecs = selG ? specs.filter((sp) => !sp.grade_id || sp.grade_id === selG) : [];
        const flt = lessons.filter((l) => {
          const sub = subjects.find((s) => s.id === l.subject_id);
          return (!selG || (l.grade_id || sub?.grade_id) === selG)
            && (STATE.studentSelectedSpecId === "all" || !sub?.specialization_id || sub.specialization_id === STATE.studentSelectedSpecId)
            && (STATE.studentCategoryFilter === "الكل" || (l.category || "كتب دراسية") === STATE.studentCategoryFilter)
            && (!q || `${l.title || ""} ${l.description || ""} ${sub?.name_ar || ""}`.toLowerCase().includes(q));
        });

        $("mainView").innerHTML = `
          <div class="section-head" style="margin-top:4px;">
            <div>
              <h1 style="margin:0;font-size:1.3rem;font-weight:900;">المناهج والدروس</h1>
              <div class="text-xs muted">${esc(school?.name_ar || "")} · معاينة، تحميل، أو شرح مباشر بالمعلم الذكي</div>
            </div>
            <span class="chip chip-teal">${flt.length} ملف</span>
          </div>

          <form id="sSrchF" class="search-hero-box" style="padding:10px 14px;flex-direction:row;align-items:center;gap:8px;">
            <input id="sSrchI" class="search-hero-input" style="text-align:start;" type="search" value="${esc(STATE.studentSearch)}" placeholder="ابحث باسم الدرس أو المادة..." />
            <button type="submit" class="btn btn-primary btn-sm">بحث</button>
            ${STATE.studentSearch ? `<button type="button" class="btn btn-outline btn-sm" id="sClrSrch">مسح</button>` : ""}
          </form>

          ${grades.length ? `<div class="row" style="flex-wrap:wrap;margin-bottom:10px;gap:6px;">
            <button type="button" class="btn btn-sm ${!selG ? "btn-primary" : "btn-outline"}" data-cur-g="">كل الصفوف</button>
            ${grades.map((g) => `<button type="button" class="btn btn-sm ${selG === g.id ? "btn-primary" : "btn-outline"}" data-cur-g="${esc(g.id)}">${esc(g.name_ar)}</button>`).join("")}
          </div>` : ""}

          ${gSpecs.length ? `<div class="row" style="flex-wrap:wrap;margin-bottom:10px;gap:6px;">
            <button type="button" class="btn btn-sm ${STATE.studentSelectedSpecId === "all" ? "btn-teal" : "btn-outline"}" data-spf="all">كل التخصصات</button>
            ${gSpecs.map((sp) => `<button type="button" class="btn btn-sm ${STATE.studentSelectedSpecId === sp.id ? "btn-teal" : "btn-outline"}" data-spf="${esc(sp.id)}">${esc(sp.name_ar)}</button>`).join("")}
          </div>` : ""}

          <div class="row" style="flex-wrap:wrap;margin-bottom:14px;gap:6px;">
            ${["الكل", ...FILE_CATEGORIES].map((cat) => `<button type="button" class="btn btn-sm ${STATE.studentCategoryFilter === cat ? "btn-teal" : "btn-outline"}" data-cf="${esc(cat)}">${esc(cat)}</button>`).join("")}
          </div>

          <div class="grid-2">${flt.map(cardHtml).join("") || `<div class="notice" style="grid-column:1 / -1;">لا توجد ملفات مطابقة حاليًا.</div>`}</div>`;

        $("sSrchF").addEventListener("submit", (e) => { e.preventDefault(); STATE.studentSearch = $("sSrchI").value.trim(); render(); });
        if ($("sClrSrch")) $("sClrSrch").addEventListener("click", () => { STATE.studentSearch = ""; render(); });
        document.querySelectorAll("[data-cur-g]").forEach((b) => b.addEventListener("click", () => {
          STATE.studentSelectedGradeId = b.getAttribute("data-cur-g") || null;
          STATE.studentSelectedSpecId = "all";
          render();
        }));
        document.querySelectorAll("[data-spf]").forEach((b) => b.addEventListener("click", () => { STATE.studentSelectedSpecId = b.getAttribute("data-spf"); render(); }));
        document.querySelectorAll("[data-cf]").forEach((b) => b.addEventListener("click", () => { STATE.studentCategoryFilter = b.getAttribute("data-cf"); render(); }));
        bindDownloadButtons(); hydrateSignedImages();
        return;
      }

      // ================= الرئيسية النظيفة للطالب (Home) =================
      const schLogoUrl = await resolveSchoolLogoUrl(school?.logo_path || "");
      const schShape = school?.logo_shape || "circle";
      const avUrl = resolveAvatarUrl(STATE.profileRecord?.avatar_path || "");
      const nameAr = STATE.profileRecord?.full_name_ar || "طالب APPLIX";
      const nameEn = STATE.profileRecord?.full_name_en || "";
      const initChar = (nameEn || nameAr || "A").trim().charAt(0).toUpperCase();

      if (STATE.studentStatsCache.userId !== uid || Date.now() - STATE.studentStatsCache.loadedAt > CACHE_TTL_MS) {
        Promise.all([
          sb.from("school_leaderboards_view").select("total_points, school_rank").eq("school_id", sid).eq("student_user_id", uid).maybeSingle(),
          sb.rpc("get_school_certificate_settings", { p_school_id: sid }).then((r) => r).catch(() => ({ data: 50 })),
          sb.rpc("get_school_certificates_v2_summary", { p_school_id: sid }).then((r) => r).catch(() => ({ data: null })),
        ]).then(([{ data: lbMe }, thR, sumR]) => {
          const sumRow = Array.isArray(sumR?.data) ? sumR.data.find((x) => x.student_user_id === uid) : null;
          const pts = Number(sumRow?.total_points ?? lbMe?.total_points ?? 0);
          const th = Number(sumRow?.threshold_points ?? thR?.data) || 50;
          const avail = Number(sumRow?.available_points ?? pts);
          const certsCount = Number(sumRow?.certs_count ?? 0);
          STATE.studentStatsCache = {
            userId: uid, points: pts, availablePoints: avail, certsCount,
            rank: lbMe?.school_rank ? `#${lbMe.school_rank}` : "#—", certThreshold: th, loadedAt: Date.now(),
          };
          if ($("stuPtsVal")) $("stuPtsVal").textContent = pts.toLocaleString("en-US");
          if ($("stuRankVal")) $("stuRankVal").textContent = STATE.studentStatsCache.rank;
          if ($("stuCertsPill")) {
            $("stuCertsPill").textContent = `${certsCount} شهادة`;
            $("stuCertsPill").hidden = certsCount <= 0;
          }
          const cb = $("stuCertUnlockBanner");
          if (cb) {
            cb.hidden = avail < th;
            if ($("stuCertUnlockPts")) $("stuCertUnlockPts").textContent = `${avail} / ${th} نقطة`;
          }
        }).catch(() => {});
      }

      const todayLabel = DAYS_AR.find((d) => d.v === new Date().getDay())?.label || "اليوم";
      const chk = touchAxDailyCheckin();
      const streakDays = Math.max(1, Number(chk?.streak?.days) || 1);
      const myGid = getStudentGradeId();
      if (myGid && !STATE.studentSelectedGradeId) STATE.studentSelectedGradeId = myGid;

      $("mainView").innerHTML = `
        <section class="school-hero reveal-up" style="padding:20px 14px 16px;">
          <div class="rings-stage compact">
            <div class="ring-outer"></div><div class="ring-mid"></div><div class="ring-dots"></div>
            <div class="school-logo-frame ${schShape === "square" ? "shape-square" : "shape-circle"}">
              ${schLogoUrl ? `<img loading="lazy" decoding="async" src="${esc(schLogoUrl)}" alt="شعار المدرسة" />` : `<div class="school-logo-placeholder">${ICO.emblem}<span>${esc((school?.slug || "APPLIX").toUpperCase())}</span></div>`}
            </div>
          </div>
          <span class="chip chip-teal">${esc(school?.name_ar || "منصة APPLIX")}</span>
          <div class="student-id-banner">
            <div class="student-identity">
              ${avUrl ? `<img loading="lazy" decoding="async" src="${esc(avUrl)}" class="student-avatar-lg" alt="الصورة الشخصية" />` : `<div class="student-avatar-lg fallback">${esc(initChar)}</div>`}
              <div>
                <div class="student-name-ar">${esc(nameAr)}</div>
                ${nameEn ? `<div class="student-name-en">${esc(nameEn)}</div>` : ""}
                <div class="row" style="gap:6px;margin-top:4px;flex-wrap:wrap;">
                  <span class="code-chip">${esc(STATE.userRecord?.platform_code || "")}</span>
                  <span class="applo-streak-pill" title="أيام الدخول المتتالية">${ICO.flame} سلسلة ${streakDays} ${streakDays === 1 ? "يوم" : "أيام"}</span>
                  <span class="chip chip-warn mono" id="stuCertsPill" style="padding:2px 8px;" ${Number(STATE.studentStatsCache.certsCount || 0) > 0 ? "" : "hidden"}>${Number(STATE.studentStatsCache.certsCount || 0)} شهادة</span>
                </div>
              </div>
            </div>
            <div class="student-metrics">
              <div class="metric-pill"><strong id="stuPtsVal">${Number(STATE.studentStatsCache.points || 0).toLocaleString("en-US")}</strong><span>نقطة تميز</span></div>
              <div class="metric-pill"><strong id="stuRankVal">${esc(STATE.studentStatsCache.rank)}</strong><span>الترتيب</span></div>
              <button type="button" class="btn btn-teal btn-sm" id="sOpenPortBtn">${ICO.doc} ملف الإنجاز</button>
              <button type="button" class="btn btn-outline btn-sm" id="sEditProfBtn">${ICO.edit} حسابي</button>
            </div>
          </div>
          ${grades.length ? `
          <div class="grade-pill-bar">
            <span class="text-xs" style="font-weight:800;color:var(--accent-teal);">الصف الدراسي (لتخصيص الاختبارات والواجبات والإشعارات):</span>
            <select id="stuMyGradeSel" class="input" style="max-width:220px;min-height:36px;font-size:.82rem;">
              <option value="" ${!myGid ? "selected" : ""}>كل الصفوف (اختر صفك)</option>
              ${grades.map((g) => `<option value="${esc(g.id)}" ${myGid === g.id ? "selected" : ""}>${esc(g.name_ar)}</option>`).join("")}
            </select>
          </div>` : ""}
          <div id="stuCertUnlockBanner" class="cert-unlock-banner" ${(Number(STATE.studentStatsCache.availablePoints ?? STATE.studentStatsCache.points ?? 0) >= Number(STATE.studentStatsCache.certThreshold || 999999)) ? "" : "hidden"}>
            <div>
              <strong style="color:#fbbf24;">مبروك! استحققت شهادة التقدير التلقائية</strong>
              <div class="text-xs muted">وصل رصيدك إلى <span id="stuCertUnlockPts" class="mono">${Number(STATE.studentStatsCache.points || 0)} / ${Number(STATE.studentStatsCache.certThreshold || 50)} نقطة</span> — اكتب اسمك بالإنجليزية وارفع صورتك لاستلامها فورًا.</div>
            </div>
            <button type="button" class="btn btn-gold btn-sm" id="sClaimCertQuickBtn">${ICO.award} استلام الشهادة</button>
          </div>
        </section>

        ${renderPushPromptBannerHtml()}

        <div class="quick-nav-strip reveal-up" style="animation-delay:.05s;">
          <button type="button" class="quick-nav-tile featured" id="sOpenAiBtn"><span class="qnt-ico">${ICO.spark}</span><span>المعلم الذكي</span></button>
          <button type="button" class="quick-nav-tile exams" id="sQuickCur"><span class="qnt-ico">${ICO.layers}</span><span>المناهج</span></button>
          <button type="button" class="quick-nav-tile lib" id="sGoLib"><span class="qnt-ico">${ICO.book}</span><span>المكتبة</span></button>
          <button type="button" class="quick-nav-tile tasks" id="sGoTT"><span class="qnt-ico">${ICO.calendar}</span><span>الجدول</span></button>
        </div>

        <section class="today-board reveal-up" id="studentTodayBoard" style="animation-delay:.08s;">
          <div class="row-between">
            <div>
              <span class="chip chip-teal" style="margin-bottom:4px;">لوحة مهام اليوم · ${esc(todayLabel)}</span>
              <h2 style="margin:0;font-size:1.14rem;font-weight:900;">مهامك وحصصك اليوم</h2>
            </div>
            <span class="text-xs muted" id="todaySummaryChip">جارٍ التحديث...</span>
          </div>
          <div class="today-grid" id="todayTasksGrid">
            <div class="skel-card"></div><div class="skel-card"></div><div class="skel-card"></div>
          </div>
        </section>`;

      bindPushPromptBanner();
      if ($("stuMyGradeSel")) {
        $("stuMyGradeSel").addEventListener("change", async (e) => {
          const gId = e.target.value;
          STATE.studentSelectedGradeId = gId || null;
          await saveMyStudentGrade(gId);
          showToast(gId ? "تم تحديد صفك الدراسي — ستظهر لك الاختبارات والواجبات والإشعارات الخاصة بصفك فقط." : "تم عرض كل الصفوف.");
          renderStudentPortal();
        });
      }
      $("sOpenAiBtn").addEventListener("click", () => { STATE.route = "ai_assistant"; render(); });
      $("sQuickCur").addEventListener("click", () => { STATE.studentTab = "curriculum"; render(); });
      $("sGoLib").addEventListener("click", () => { STATE.studentTab = "library"; render(); });
      $("sGoTT").addEventListener("click", () => { STATE.studentTab = "timetable"; render(); });
      if ($("sOpenPortBtn")) $("sOpenPortBtn").addEventListener("click", () => { STATE.portfolioTarget = null; STATE.route = "portfolio"; render(); });
      if ($("sEditProfBtn")) $("sEditProfBtn").addEventListener("click", () => { STATE.route = "profile"; render(); });
      if ($("sClaimCertQuickBtn")) $("sClaimCertQuickBtn").addEventListener("click", () => { STATE.studentTab = "community"; STATE.communitySubTab = "certificates"; render(); });

      // Populate Today's Tasks asynchronously
      loadStudentTodayTasks(sid, uid).then(({ openExams, pendingAssignments, todayClasses }) => {
        const grid = $("todayTasksGrid");
        if (!grid) return;
        const totalPending = openExams.length + pendingAssignments.length;
        if ($("todaySummaryChip")) {
          $("todaySummaryChip").textContent = totalPending
            ? `${openExams.length} اختبار متاح · ${pendingAssignments.length} واجب · ${todayClasses.length} حصص`
            : `يومك منظّم · ${todayClasses.length} حصص اليوم`;
        }
        grid.innerHTML = `
          <div class="today-col">
            <div class="today-col-head"><span>${ICO.clipboard} اختبارات مفتوحة</span><span class="chip ${openExams.length ? "chip-warn" : "chip-ok"} mono">${openExams.length}</span></div>
            ${openExams.length ? openExams.slice(0, 3).map((ex) => `
              <div class="today-item">
                <div class="today-item-title">${esc(ex.title)}</div>
                <div class="row-between">
                  <span class="text-xs muted">${esc(ex.subjectName || (ex.exam_type === "official" ? "رسمي" : "تدريبي"))} · ${ex.duration_minutes} د</span>
                  <button type="button" class="btn ${ex.isResume ? "btn-warn" : "btn-teal"} btn-sm" style="min-height:28px;padding:0 10px;font-size:.74rem;" data-today-exam="${esc(ex.id)}">${ex.isResume ? "استكمال" : "ابدأ"}</button>
                </div>
              </div>`).join("") : `<div class="today-empty">لا توجد اختبارات مفتوحة حاليًا ✓</div>`}
          </div>
          <div class="today-col">
            <div class="today-col-head"><span>${ICO.check} واجبات مطلوبة</span><span class="chip ${pendingAssignments.length ? "chip-blue" : "chip-ok"} mono">${pendingAssignments.length}</span></div>
            ${pendingAssignments.length ? pendingAssignments.slice(0, 3).map((a) => `
              <div class="today-item">
                <div class="today-item-title">${esc(a.title)}</div>
                <div class="row-between">
                  <span class="text-xs muted">${esc(a.subjectName)}${a.due_at ? " · " + new Date(a.due_at).toLocaleDateString("ar-EG") : ""}</span>
                  <button type="button" class="btn btn-outline btn-sm" style="min-height:28px;padding:0 10px;font-size:.74rem;" data-today-ass="1">تسليم</button>
                </div>
              </div>`).join("") : `<div class="today-empty">أنجزت كل واجباتك ✓</div>`}
          </div>
          <div class="today-col">
            <div class="today-col-head"><span>${ICO.calendar} حصص ${esc(todayLabel)}</span><span class="chip chip-teal mono">${todayClasses.length}</span></div>
            ${todayClasses.length ? todayClasses.slice(0, 4).map((sl) => `
              <div class="today-item">
                <div class="today-item-title">${esc(sl.subjectName)}</div>
                <div class="row-between">
                  <span class="text-xs muted">${esc(sl.room_label || sl.gradeName || "قاعة الدرس")}</span>
                  <span class="chip chip-blue mono" style="padding:1px 7px;font-size:.7rem;">${esc(String(sl.start_time || "").slice(0, 5))} - ${esc(String(sl.end_time || "").slice(0, 5))}</span>
                </div>
              </div>`).join("") : `<div class="today-empty">لا توجد حصص مسجّلة اليوم</div>`}
          </div>`;

        grid.querySelectorAll("[data-today-exam]").forEach((b) => b.addEventListener("click", () => {
          STATE.studentTab = "exams"; STATE.studentExamSubTab = "available"; render();
        }));
        grid.querySelectorAll("[data-today-ass]").forEach((b) => b.addEventListener("click", () => {
          STATE.studentTab = "assignments"; render();
        }));
      }).catch(() => {
        if ($("todayTasksGrid")) $("todayTasksGrid").innerHTML = `<div class="today-empty" style="grid-column:1 / -1;">تعذر تحميل مهام اليوم حاليًا.</div>`;
      });
    }

    // =========================================================================
    // 7B. ملف الإنجاز الرقمي للطالب (Student Digital Portfolio + PDF Export)
    // =========================================================================
    async function exportStudentPortfolioPdf(data, schoolLogoUrl, avatarUrl) {
      const stu = data.student || {}, sch = data.school || {}, st = data.stats || {}, ax = data.ax || {};
      const certs = Array.isArray(data.certificates) ? data.certificates : [];
      const badges = Array.isArray(data.badges) ? data.badges : [];
      const projects = Array.isArray(data.projects) ? data.projects : [];
      const exams = Array.isArray(data.exams) ? data.exams : [];
      const todayAr = new Date().toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });

      showToast("جارٍ تجهيز ملف الإنجاز الرقمي (PDF)...");
      try {
        await loadLib("html2pdf");
        const html = `<div dir="rtl" style="font-family:'Cairo',sans-serif;background:#ffffff;color:#0f172a;padding:22px;line-height:1.65;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0d9488;padding-bottom:14px;margin-bottom:16px;gap:14px;">
            <div style="display:flex;align-items:center;gap:12px;">
              ${avatarUrl ? `<img src="${esc(avatarUrl)}" crossorigin="anonymous" style="width:68px;height:68px;border-radius:16px;object-fit:cover;border:2px solid #0d9488;" />` : ""}
              <div>
                <div style="font-size:11px;color:#0d9488;font-weight:800;">ملف الإنجاز الرقمي المعتمد — منصة APPLIX</div>
                <h1 style="margin:2px 0;font-size:21px;color:#061121;">${esc(stu.full_name_ar || "طالب")}</h1>
                ${stu.full_name_en ? `<div style="font-size:13px;color:#0f766e;font-weight:700;direction:ltr;display:inline-block;">${esc(stu.full_name_en)}</div>` : ""}
                <div style="font-size:12px;color:#475569;margin-top:2px;">ID: <strong style="font-family:monospace;">${esc(stu.platform_code || "—")}</strong> · ${esc(sch.name_ar || "")}</div>
              </div>
            </div>
            <div style="text-align:left;">
              ${schoolLogoUrl ? `<img src="${esc(schoolLogoUrl)}" crossorigin="anonymous" style="width:58px;height:58px;object-fit:contain;border-radius:12px;" />` : ""}
              <div style="font-size:11px;color:#64748b;margin-top:4px;">${esc(todayAr)}</div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px;">
            <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:10px;text-align:center;">
              <div style="font-size:20px;font-weight:900;color:#0f766e;">${st.total_points ?? 0}</div>
              <div style="font-size:11px;color:#334155;font-weight:700;">إجمالي نقاط التميز</div>
            </div>
            <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:10px;text-align:center;">
              <div style="font-size:20px;font-weight:900;color:#b45309;">${st.certs_count ?? 0}</div>
              <div style="font-size:11px;color:#334155;font-weight:700;">شهادات التقدير المقفولة</div>
            </div>
            <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:10px;text-align:center;">
              <div style="font-size:20px;font-weight:900;color:#1d4ed8;">${st.school_rank ? `#${st.school_rank}` : "—"}</div>
              <div style="font-size:11px;color:#334155;font-weight:700;">الترتيب بالمدرسة</div>
            </div>
            <div style="background:#faf5ff;border:1px solid #e9d5ff;border-radius:10px;padding:10px;text-align:center;">
              <div style="font-size:20px;font-weight:900;color:#6d28d9;">${ax.total_xp ?? 0} XP</div>
              <div style="font-size:11px;color:#334155;font-weight:700;">نشاط AX (سلسلة ${ax.streak_days ?? 0} يوم)</div>
            </div>
          </div>

          <div style="margin-bottom:16px;page-break-inside:avoid;">
            <h2 style="font-size:15px;color:#061121;border-bottom:1.5px solid #e2e8f0;padding-bottom:5px;margin:0 0 8px;">1. شهادات التقدير الموثّقة (${certs.length})</h2>
            ${certs.length ? `<table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead><tr style="background:#f8fafc;"><th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">الرقم التسلسلي</th><th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">الاسم على الشهادة</th><th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">القيمة</th><th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">تاريخ الإصدار</th></tr></thead>
              <tbody>${certs.map((c) => `<tr><td style="border:1px solid #cbd5e1;padding:6px;font-family:monospace;font-weight:700;color:#b45309;">${esc(c.serial_code || `#${c.cert_number || 1}`)}</td><td style="border:1px solid #cbd5e1;padding:6px;font-weight:700;">${esc(c.student_name_en)}</td><td style="border:1px solid #cbd5e1;padding:6px;">+${c.points_cost || 50} نقطة</td><td style="border:1px solid #cbd5e1;padding:6px;">${esc(formatCertDateEn(c.issued_at))}</td></tr>`).join("")}</tbody>
            </table>` : `<div style="font-size:12px;color:#64748b;">لا توجد شهادات تقدير صادرة بعد.</div>`}
          </div>

          <div style="margin-bottom:16px;page-break-inside:avoid;">
            <h2 style="font-size:15px;color:#061121;border-bottom:1.5px solid #e2e8f0;padding-bottom:5px;margin:0 0 8px;">2. شارات التميز المكتسبة (${badges.length})</h2>
            ${badges.length ? `<div style="display:flex;flex-wrap:wrap;gap:8px;">${badges.map((b) => `<div style="border:1px solid #99f6e4;background:#f0fdfa;border-radius:8px;padding:6px 10px;font-size:12px;"><strong>${esc(b.title_ar)}</strong>${b.note ? ` — <span style="color:#475569;">${esc(b.note)}</span>` : ""}</div>`).join("")}</div>` : `<div style="font-size:12px;color:#64748b;">لا توجد شارات ممنوحة بعد.</div>`}
          </div>

          <div style="margin-bottom:16px;page-break-inside:avoid;">
            <h2 style="font-size:15px;color:#061121;border-bottom:1.5px solid #e2e8f0;padding-bottom:5px;margin:0 0 8px;">3. المشروعات التطبيقية (${projects.length})</h2>
            ${projects.length ? projects.map((p) => `<div style="border:1px solid #e2e8f0;border-right:4px solid #0d9488;border-radius:8px;padding:8px 10px;margin-bottom:7px;font-size:12px;">
              <div style="display:flex;justify-content:space-between;"><strong>${esc(p.title)}</strong><span style="color:#0f766e;font-weight:700;">${p.awarded_points !== null && p.awarded_points !== undefined ? `${p.awarded_points} / 10 نقاط` : "قيد التقييم"}</span></div>
              ${p.description ? `<div style="color:#475569;margin-top:3px;">${esc(p.description)}</div>` : ""}
            </div>`).join("") : `<div style="font-size:12px;color:#64748b;">لا توجد مشروعات منشورة بعد.</div>`}
          </div>

          <div style="page-break-inside:avoid;">
            <h2 style="font-size:15px;color:#061121;border-bottom:1.5px solid #e2e8f0;padding-bottom:5px;margin:0 0 8px;">4. الأداء في الاختبارات (${st.exams_count ?? 0} اختبار · متوسط ${st.avg_exam_pct ?? 0}% · أعلى درجة ${st.best_exam_pct ?? 0}%)</h2>
            ${exams.length ? `<table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead><tr style="background:#f8fafc;"><th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">الاختبار</th><th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">النوع</th><th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">الدرجة</th><th style="border:1px solid #cbd5e1;padding:6px;text-align:right;">النسبة</th></tr></thead>
              <tbody>${exams.slice(0, 12).map((ex) => `<tr><td style="border:1px solid #cbd5e1;padding:6px;font-weight:700;">${esc(ex.exam_title)}</td><td style="border:1px solid #cbd5e1;padding:6px;">${ex.exam_type === "official" ? "رسمي" : "تدريبي"}</td><td style="border:1px solid #cbd5e1;padding:6px;font-family:monospace;">${ex.raw_score}/${ex.max_score}</td><td style="border:1px solid #cbd5e1;padding:6px;font-weight:700;color:${Number(ex.percentage) >= 50 ? "#0f766e" : "#b91c1c"};">${ex.percentage}%</td></tr>`).join("")}</tbody>
            </table>` : `<div style="font-size:12px;color:#64748b;">لا توجد نتائج اختبارات معلنة بعد.</div>`}
          </div>
        </div>`;

        const safeName = String(stu.platform_code || stu.full_name_en || "Student").replace(/[^a-zA-Z0-9_-]+/g, "_");
        await html2pdf().set({
          margin: 8,
          filename: `APPLIX-Portfolio-${safeName}.pdf`,
          image: { type: "jpeg", quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        }).from(html, "string").save();
        showToast("تم تصدير ملف الإنجاز الرقمي PDF بنجاح.");
      } catch (err) {
        showToast("تعذر تصدير ملف الإنجاز: " + (err.message || err), true);
      }
    }

    async function renderStudentPortfolioView() {
      if (!STATE.session || !STATE.userRecord) { STATE.route = "login"; return render(); }
      const target = STATE.portfolioTarget;
      const activeSchool = target?.school || getActiveSchool();
      const schoolId = target?.schoolId || activeSchool?.id;
      const targetUserId = target?.studentUserId || STATE.session.user.id;
      const isViewingSelf = targetUserId === STATE.session.user.id;
      if (!schoolId) { STATE.route = routeByRole(); return render(); }

      $("mainView").innerHTML = skeletonHtml(4, true);

      let data = null, needsSql = false;
      try {
        const res = await sb.rpc("get_student_portfolio", {
          p_school_id: schoolId,
          p_student_user_id: isViewingSelf ? null : targetUserId,
        });
        if (res.error) throw res.error;
        data = res.data;
      } catch (err) {
        needsSql = true;
        // Fallback so page still renders gracefully before running Phase 2 SQL
        const localAx = isViewingSelf ? loadAxStreak() : { days: 0, best: 0, todayXp: 0, totalXp: 0 };
        data = {
          student: {
            user_id: targetUserId,
            platform_code: isViewingSelf ? (STATE.userRecord?.platform_code || "—") : "—",
            full_name_ar: isViewingSelf ? (STATE.profileRecord?.full_name_ar || "طالب") : "طالب",
            full_name_en: isViewingSelf ? (STATE.profileRecord?.full_name_en || "") : "",
            avatar_path: isViewingSelf ? (STATE.profileRecord?.avatar_path || "") : "",
          },
          school: activeSchool || { id: schoolId, name_ar: "المدرسة", name_en: "Applied Technology School", logo_path: "", logo_shape: "circle" },
          stats: { total_points: STATE.studentStatsCache?.points || 0, redeemed_points: 0, available_points: STATE.studentStatsCache?.points || 0, cert_threshold: 50, school_rank: null, certs_count: 0, badges_count: 0, projects_count: 0, exams_count: 0, avg_exam_pct: 0, best_exam_pct: 0 },
          ax: { streak_days: localAx.days || 0, best_streak: localAx.best || 0, today_xp: localAx.todayXp || 0, total_xp: localAx.totalXp || 0 },
          certificates: [], badges: [], projects: [], exams: [],
        };
      }

      const stu = data.student || {}, sch = data.school || activeSchool || {}, st = data.stats || {}, ax = data.ax || {};
      const certs = Array.isArray(data.certificates) ? data.certificates : [];
      const badges = Array.isArray(data.badges) ? data.badges : [];
      const projects = Array.isArray(data.projects) ? data.projects : [];
      const exams = Array.isArray(data.exams) ? data.exams : [];

      const [schoolLogoUrl] = await Promise.all([resolveSchoolLogoUrl(sch.logo_path || "")]);
      const avatarUrl = resolveAvatarUrl(stu.avatar_path || "");
      const initCh = (stu.full_name_en || stu.full_name_ar || "A").trim().charAt(0).toUpperCase();

      $("mainView").innerHTML = `
        <div class="row-between" style="margin-bottom:14px;flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn-outline btn-sm" id="portBackBtn">← العودة</button>
          <div class="row" style="gap:8px;">
            ${isViewingSelf ? `<button type="button" class="btn btn-outline btn-sm" id="portGoCertsBtn">${ICO.award} شهاداتي</button>` : ""}
            <button type="button" class="btn btn-gold btn-sm" id="portExportPdfBtn">${ICO.download} تصدير ملف الإنجاز PDF</button>
          </div>
        </div>

        ${needsSql ? `<div class="notice notice-warn" style="margin-bottom:14px;">لتفعيل عرض كامل بيانات ملف الإنجاز من السحابة، شغّل ملف <strong>supabase-phase2-ready.sql</strong> مرة واحدة في Supabase SQL Editor.</div>` : ""}

        <section class="portfolio-hero reveal-up">
          <div class="portfolio-id-row">
            <div class="row" style="gap:14px;min-width:0;">
              ${avatarUrl ? `<img src="${esc(avatarUrl)}" class="portfolio-avatar" alt="صورة الطالب" />` : `<div class="portfolio-avatar fallback">${esc(initCh)}</div>`}
              <div style="min-width:0;">
                <span class="chip chip-teal" style="margin-bottom:4px;">ملف الإنجاز الرقمي — APPLIX</span>
                <h1 style="margin:2px 0;font-size:1.38rem;font-weight:900;">${esc(stu.full_name_ar || "طالب")}</h1>
                ${stu.full_name_en ? `<div class="en-font" style="color:var(--accent-teal);font-weight:700;font-size:.9rem;" dir="ltr">${esc(stu.full_name_en)}</div>` : ""}
                <div class="row" style="gap:6px;margin-top:5px;flex-wrap:wrap;">
                  <span class="code-chip">${esc(stu.platform_code || "—")}</span>
                  <span class="chip chip-blue">${esc(sch.name_ar || "")}</span>
                </div>
              </div>
            </div>
            ${schoolLogoUrl ? `<img src="${esc(schoolLogoUrl)}" style="width:62px;height:62px;object-fit:${sch.logo_shape === "square" ? "contain" : "cover"};border-radius:${sch.logo_shape === "square" ? "14px" : "50%"};border:2px solid var(--accent-teal-border);background:var(--bg-input);padding:4px;" alt="شعار المدرسة" />` : ""}
          </div>

          <div class="portfolio-kpi-grid">
            <div class="portfolio-kpi">
              <strong style="color:var(--accent-teal);" class="mono">${Number(st.total_points || 0).toLocaleString("en-US")}</strong>
              <span>إجمالي نقاط التميز</span>
            </div>
            <div class="portfolio-kpi">
              <strong style="color:#fbbf24;" class="mono">${st.certs_count ?? 0} شهادة</strong>
              <span>مقفولة بقيمة ${st.redeemed_points ?? 0} نقطة</span>
            </div>
            <div class="portfolio-kpi">
              <strong style="color:var(--status-ok);" class="mono">${st.school_rank ? `#${st.school_rank}` : "—"}</strong>
              <span>الترتيب بالمدرسة</span>
            </div>
            <div class="portfolio-kpi">
              <strong style="color:#c4b5fd;" class="mono">${ax.total_xp ?? 0} XP</strong>
              <span>سلسلة AX: ${ax.streak_days ?? 0} يوم (أفضل: ${ax.best_streak ?? 0})</span>
            </div>
          </div>
        </section>

        <section class="card stack" style="margin-bottom:16px;">
          <div class="row-between">
            <strong>${ICO.award} شهادات التقدير المقفولة والموثّقة (${certs.length})</strong>
            <span class="chip chip-teal mono">رصيد الشهادة القادمة: ${st.available_points ?? 0} / ${st.cert_threshold ?? 50}</span>
          </div>
          ${certs.length === 0 ? `<div class="text-xs muted">لا توجد شهادات تقدير صادرة في ملف الإنجاز بعد.</div>` : `
          <div class="grid-2">
            ${certs.map((ct, i) => `
              <article class="locked-cert-card">
                <div class="row-between">
                  <span class="cert-serial-chip">${ICO.lock} ${esc(ct.serial_code || `#${ct.cert_number || i + 1}`)}</span>
                  <span class="chip chip-ok mono">+${ct.points_cost || 50} نقطة</span>
                </div>
                <div>
                  <strong class="en-font" style="font-size:1.05rem;">${esc(ct.student_name_en)}</strong>
                  <div class="text-xs muted">تاريخ الإصدار: ${esc(formatCertDateEn(ct.issued_at))}</div>
                </div>
                <button type="button" class="btn btn-gold btn-sm" data-port-cert="${i}">${ICO.download} عرض وتحميل الشهادة</button>
              </article>`).join("")}
          </div>`}
        </section>

        <div class="grid-2" style="margin-bottom:16px;">
          <section class="card stack">
            <strong>${ICO.star} شارات التميز (${badges.length})</strong>
            ${badges.length === 0 ? `<div class="text-xs muted">لا توجد شارات ممنوحة بعد.</div>` : `
            <div class="row" style="flex-wrap:wrap;gap:8px;">
              ${badges.map((b) => `<div class="badge-pill"><span class="feature-ico" style="width:34px;height:34px;">${renderBadgeIcon(b.icon_key)}</span><div><div>${esc(b.title_ar)}</div>${b.note ? `<div class="text-xs muted">${esc(b.note)}</div>` : ""}</div></div>`).join("")}
            </div>`}
          </section>

          <section class="card stack">
            <strong>${ICO.layers} المشروعات التطبيقية (${projects.length})</strong>
            ${projects.length === 0 ? `<div class="text-xs muted">لا توجد مشروعات منشورة في المعرض بعد.</div>` : `
            <div class="stack" style="gap:8px;">
              ${projects.map((p) => `<div class="slot-card">
                <div style="min-width:0;">
                  <strong>${esc(p.title)}</strong>
                  ${p.description ? `<div class="text-xs muted">${esc(p.description.slice(0, 110))}</div>` : ""}
                </div>
                <span class="chip ${p.awarded_points !== null && p.awarded_points !== undefined ? "chip-ok" : "chip-warn"} mono">${p.awarded_points !== null && p.awarded_points !== undefined ? `${p.awarded_points}/10` : "قيد التقييم"}</span>
              </div>`).join("")}
            </div>`}
          </section>
        </div>

        <section class="card stack">
          <div class="row-between">
            <strong>${ICO.clipboard} ملخص الأداء في الاختبارات (${st.exams_count ?? 0})</strong>
            <div class="row" style="gap:6px;">
              <span class="chip chip-teal mono">المتوسط: ${st.avg_exam_pct ?? 0}%</span>
              <span class="chip chip-ok mono">أعلى درجة: ${st.best_exam_pct ?? 0}%</span>
            </div>
          </div>
          ${exams.length === 0 ? `<div class="text-xs muted">لا توجد نتائج اختبارات معلنة بعد.</div>` : `
          <div class="table-wrap"><table><thead><tr><th>الاختبار</th><th>النوع</th><th>الدرجة</th><th>النسبة</th><th>التاريخ</th></tr></thead><tbody>
            ${exams.slice(0, 15).map((ex) => `<tr>
              <td><strong>${esc(ex.exam_title)}</strong></td>
              <td><span class="chip ${ex.exam_type === "official" ? "chip-warn" : "chip-blue"}">${ex.exam_type === "official" ? "رسمي" : "تدريبي"}</span></td>
              <td class="mono"><strong>${ex.raw_score} / ${ex.max_score}</strong></td>
              <td><span class="chip ${Number(ex.percentage) >= 50 ? "chip-ok" : "chip-danger"} mono">${ex.percentage}%</span></td>
              <td class="text-xs muted">${ex.graded_at ? new Date(ex.graded_at).toLocaleDateString("ar-EG") : "—"}</td>
            </tr>`).join("")}
          </tbody></table></div>`}
        </section>`;

      $("portBackBtn").addEventListener("click", () => {
        const ret = target?.returnRoute || routeByRole();
        STATE.portfolioTarget = null;
        STATE.route = ret;
        render();
      });
      if ($("portGoCertsBtn")) $("portGoCertsBtn").addEventListener("click", () => {
        STATE.portfolioTarget = null;
        STATE.route = "student_portal";
        STATE.studentTab = "community";
        STATE.communitySubTab = "certificates";
        render();
      });
      $("portExportPdfBtn").addEventListener("click", () => exportStudentPortfolioPdf(data, schoolLogoUrl, avatarUrl));
      document.querySelectorAll("[data-port-cert]").forEach((b) => b.addEventListener("click", () => {
        const ct = certs[Number(b.getAttribute("data-port-cert"))];
        if (!ct) return;
        openCertificatePreviewModal({
          studentNameEn: ct.student_name_en,
          school: sch,
          issuedAt: ct.issued_at,
          studentUserId: stu.user_id,
          studentAvatarPath: stu.avatar_path || "",
          studentPhotoPath: ct.photo_path || "",
          serialCode: ct.serial_code || "",
          subtitle: `شهادة رقم #${ct.cert_number || 1} · ${ct.serial_code || ""} · +${ct.points_cost || 50} نقطة`,
        });
      }));
    }

    // =========================================================================
    // 7C. نظام التنبيه المبكر للطلاب المتعثرين (Early Warning System للمدرس والمدير)
    // =========================================================================
    async function renderEarlyWarningView() {
      if (!STATE.session || !STATE.userRecord) { STATE.route = "login"; return render(); }
      const school = getActiveSchool();
      const schoolId = school?.id;
      const isTeacher = !STATE.userRecord.is_super_admin && !STATE.memberships.some((m) => ["school_admin", "assistant_admin"].includes(m.role)) && STATE.memberships.some((m) => m.role === "teacher");
      if (!schoolId) { STATE.route = routeByRole(); return render(); }

      $("mainView").innerHTML = skeletonHtml(4, false);
      const cur = await loadCurriculum(schoolId);
      let teacherSubIds = null;
      if (isTeacher) {
        const tm = STATE.memberships.find((m) => m.role === "teacher");
        if (tm) {
          const { data: tas } = await sb.from("teacher_assignments").select("subject_id").eq("teacher_membership_id", tm.id);
          teacherSubIds = new Set((tas || []).map((t) => t.subject_id));
        }
      }
      const subjects = teacherSubIds && teacherSubIds.size
        ? cur.subjects.filter((s) => teacherSubIds.has(s.id))
        : cur.subjects;

      const selectedSubId = (STATE.riskSubjectFilter && STATE.riskSubjectFilter !== "all" && subjects.some((s) => s.id === STATE.riskSubjectFilter))
        ? STATE.riskSubjectFilter : null;

      let rows = [];
      let needsSql = false;
      try {
        const res = await sb.rpc("get_at_risk_students", { p_school_id: schoolId, p_subject_id: selectedSubId });
        if (res.error) throw res.error;
        rows = Array.isArray(res.data) ? res.data : [];
      } catch (err) {
        needsSql = true;
        rows = [];
      }

      const highCnt = rows.filter((r) => r.risk_level === "high").length;
      const medCnt = rows.filter((r) => r.risk_level === "medium").length;
      const totalMissing = rows.reduce((s, r) => s + Number(r.missing_assignments || 0), 0);

      const getFiltered = () => {
        const q = STATE.riskSearch.trim().toLowerCase();
        const lv = STATE.riskLevelFilter || "all";
        return rows.filter((r) =>
          (lv === "all" || r.risk_level === lv) &&
          (!q || `${r.platform_code || ""} ${r.full_name_ar || ""} ${r.full_name_en || ""}`.toLowerCase().includes(q))
        );
      };

      const drawCards = () => {
        const list = getFiltered();
        if (!list.length) {
          return `<div class="notice notice-ok" style="text-align:center;padding:22px;">لا يوجد طلاب متعثرون مطابقون للفلتر حاليًا — مستوى الالتزام والدرجات ممتاز ✓</div>`;
        }
        return list.map((r, i) => {
          const avUrl = resolveAvatarUrl(r.avatar_path || "");
          const initCh = (r.full_name_en || r.full_name_ar || "ط").trim().charAt(0).toUpperCase();
          const reasons = Array.isArray(r.risk_reasons) ? r.risk_reasons : [];
          const isHigh = r.risk_level === "high";
          return `<article class="risk-card ${isHigh ? "high" : "medium"}">
            <div class="row-between" style="gap:10px;flex-wrap:wrap;">
              <div class="row" style="gap:10px;min-width:0;">
                ${avUrl ? `<img loading="lazy" decoding="async" src="${esc(avUrl)}" class="stu-av-mini" style="width:42px;height:42px;" alt="" />` : `<span class="stu-av-mini" style="width:42px;height:42px;font-size:.95rem;">${esc(initCh)}</span>`}
                <div style="min-width:0;">
                  <div class="row" style="gap:6px;flex-wrap:wrap;">
                    <strong style="font-size:.98rem;">${esc(r.full_name_ar || "طالب")}</strong>
                    <span class="code-chip">${esc(r.platform_code || "—")}</span>
                  </div>
                  <div class="text-xs muted" style="margin-top:2px;">
                    الاختبارات: ${r.exams_taken || 0} (متوسط: ${r.avg_exam_pct !== null && r.avg_exam_pct !== undefined ? `${r.avg_exam_pct}%` : "—"}) ·
                    الواجبات المسلّمة: ${r.submitted_assignments || 0}/${r.total_assignments || 0} ·
                    نشاط AX: ${r.ax_total_xp || 0} XP
                  </div>
                </div>
              </div>
              <div class="row" style="gap:6px;flex-wrap:wrap;">
                <span class="chip ${isHigh ? "chip-danger" : "chip-warn"}">${isHigh ? "تدخل عاجل" : "يحتاج متابعة"} · ${r.risk_score}%</span>
              </div>
            </div>
            ${reasons.length ? `<div class="risk-reasons-row">${reasons.map((rs) => `<span class="chip ${isHigh ? "chip-danger" : "chip-warn"}" style="font-size:.73rem;">• ${esc(rs)}</span>`).join("")}</div>` : ""}
            <div class="row" style="gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-teal btn-sm" data-risk-nudge="${i}">${ICO.bell} إرسال تنبيه داعم للطالب</button>
              <button type="button" class="btn btn-outline btn-sm" data-risk-port="${esc(r.student_user_id)}">${ICO.doc} ملف الإنجاز</button>
            </div>
          </article>`;
        }).join("");
      };

      $("mainView").innerHTML = `
        <div class="row-between" style="margin-bottom:14px;flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn-outline btn-sm" id="riskBackBtn">← العودة</button>
          <div class="row" style="gap:6px;">
            ${rows.length ? `<button type="button" class="btn btn-teal btn-sm" id="riskExpXls">${ICO.download} تصدير التقرير Excel</button>` : ""}
            <span class="chip chip-warn">${ICO.activity} نظام التنبيه المبكر</span>
          </div>
        </div>

        <div style="margin-bottom:14px;">
          <h1 style="margin:0 0 3px;font-size:1.32rem;font-weight:900;">التنبيه المبكر للطلاب المتعثرين</h1>
          <div class="text-xs muted">${esc(school?.name_ar || "")} · رصد تلقائي للدرجات المنخفضة والواجبات غير المسلّمة وتراجع النشاط للتدخل المبكر.</div>
        </div>

        ${needsSql ? `<div class="notice notice-warn" style="margin-bottom:14px;">شغّل ملف <strong>security-2-password-and-early-warning.sql</strong> مرة واحدة في Supabase SQL Editor لتفعيل تقرير الطلاب المتعثرين التلقائي.</div>` : ""}

        <div class="stats-grid" style="margin-bottom:14px;">
          <div class="stat-card"><div><div class="stat-val" style="color:var(--accent-teal);">${rows.length}</div><div class="stat-lbl">إجمالي حالات المتابعة</div></div></div>
          <div class="stat-card"><div><div class="stat-val" style="color:var(--status-danger);">${highCnt}</div><div class="stat-lbl">حالات تدخل عاجل</div></div></div>
          <div class="stat-card"><div><div class="stat-val" style="color:#fbbf24;">${medCnt}</div><div class="stat-lbl">تحتاج متابعة</div></div></div>
          <div class="stat-card"><div><div class="stat-val">${totalMissing}</div><div class="stat-lbl">إجمالي واجبات ناقصة</div></div></div>
        </div>

        <section class="card stack">
          <div class="grid-3">
            <input id="riskSearchIn" class="input" type="search" value="${esc(STATE.riskSearch)}" placeholder="ابحث باسم الطالب أو الـ ID..." />
            <select id="riskSubSel" class="input">
              <option value="all" ${!selectedSubId ? "selected" : ""}>كل المواد الدراسية</option>
              ${subjects.map((s) => `<option value="${esc(s.id)}" ${selectedSubId === s.id ? "selected" : ""}>${esc(s.name_ar)}</option>`).join("")}
            </select>
            <select id="riskLvSel" class="input">
              <option value="all" ${STATE.riskLevelFilter === "all" ? "selected" : ""}>كل المستويات (${rows.length})</option>
              <option value="high" ${STATE.riskLevelFilter === "high" ? "selected" : ""}>تدخل عاجل فقط (${highCnt})</option>
              <option value="medium" ${STATE.riskLevelFilter === "medium" ? "selected" : ""}>يحتاج متابعة (${medCnt})</option>
            </select>
          </div>
          <div id="riskListWrap" class="stack">${drawCards()}</div>
        </section>`;

      const bindCards = () => {
        const list = getFiltered();
        document.querySelectorAll("[data-risk-port]").forEach((b) => b.addEventListener("click", () => {
          STATE.portfolioTarget = { schoolId, school, studentUserId: b.getAttribute("data-risk-port"), returnRoute: "early_warning" };
          STATE.route = "portfolio";
          render();
        }));
        document.querySelectorAll("[data-risk-nudge]").forEach((b) => b.addEventListener("click", async () => {
          const r = list[Number(b.getAttribute("data-risk-nudge"))];
          if (!r) return;
          const defaultBody = r.missing_assignments > 0
            ? `مرحبًا يا ${r.full_name_ar}، لاحظنا وجود ${r.missing_assignments} واجب غير مسلّم${r.avg_exam_pct !== null && r.avg_exam_pct < 65 ? ` وتراجع متوسط الاختبارات (${r.avg_exam_pct}%)` : ""}. يرجى تسليم الواجبات ومراجعة الدروس بمساعدة المعلم الذكي — نحن معك لدعمك!`
            : `مرحبًا يا ${r.full_name_ar}، لاحظنا حاجتك لمراجعة إضافية لرفع درجاتك في الاختبارات القادمة. استخدم المعلم الذكي APPLIX AI وتواصل مع مدرسك في أي نقطة تحتاج شرحًا!`;
          const customMsg = prompt(`رسالة المتابعة التي ستصل للطالب «${r.full_name_ar}» في مركز الإشعارات:`, defaultBody);
          if (!customMsg || !customMsg.trim()) return;
          b.disabled = true; b.textContent = "جارٍ الإرسال...";
          try {
            const { error } = await sb.rpc("send_staff_student_nudge", {
              p_school_id: schoolId,
              p_student_user_id: r.student_user_id,
              p_title: "رسالة متابعة ودعم من مدرستك",
              p_body: customMsg.trim(),
              p_action_route: r.missing_assignments > 0 ? "assignments" : "exams",
            });
            if (error) throw error;
            showToast(`تم إرسال تنبيه المتابعة للطالب «${r.full_name_ar}» بنجاح ✓`);
            b.innerHTML = `${ICO.check} تم الإرسال`;
          } catch (err) {
            showToast(err.message || "تعذر إرسال التنبيه.", true);
            b.disabled = false; b.innerHTML = `${ICO.bell} إرسال تنبيه داعم للطالب`;
          }
        }));
      };
      bindCards();

      $("riskBackBtn").addEventListener("click", () => {
        STATE.route = STATE.riskReturnRoute || routeByRole();
        render();
      });
      $("riskSearchIn").addEventListener("input", debounce((e) => { STATE.riskSearch = e.target.value; $("riskListWrap").innerHTML = drawCards(); bindCards(); }, 180));
      $("riskLvSel").addEventListener("change", (e) => { STATE.riskLevelFilter = e.target.value; $("riskListWrap").innerHTML = drawCards(); bindCards(); });
      $("riskSubSel").addEventListener("change", (e) => { STATE.riskSubjectFilter = e.target.value; renderEarlyWarningView(); });
      if ($("riskExpXls")) {
        $("riskExpXls").addEventListener("click", async () => {
          try {
            await loadLib("xlsx");
            const list = getFiltered();
            const ws = XLSX.utils.json_to_sheet(list.map((r, i) => ({
              "#": i + 1,
              "ID الطالب": r.platform_code || "—",
              "اسم الطالب": r.full_name_ar || "طالب",
              "مستوى الخطورة": r.risk_level === "high" ? "تدخل عاجل" : "يحتاج متابعة",
              "درجة المؤشر": `${r.risk_score}%`,
              "عدد الاختبارات": r.exams_taken || 0,
              "اختبارات أقل من 50%": r.failed_exams || 0,
              "متوسط الاختبارات": r.avg_exam_pct !== null && r.avg_exam_pct !== undefined ? `${r.avg_exam_pct}%` : "—",
              "الواجبات الناقصة": r.missing_assignments || 0,
              "أسباب التنبيه": Array.isArray(r.risk_reasons) ? r.risk_reasons.join(" | ") : "",
            })));
            ws["!cols"] = [{ wch: 5 }, { wch: 15 }, { wch: 26 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 16 }, { wch: 15 }, { wch: 14 }, { wch: 42 }];
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "AtRiskStudents");
            XLSX.writeFile(wb, `APPLIX-EarlyWarning-${Date.now()}.xlsx`);
            showToast("تم تصدير تقرير الطلاب المتعثرين بنجاح.");
          } catch (err) { showToast(err.message || "تعذر التصدير.", true); }
        });
      }
    }

    function openDrawer() { $("drawer").classList.add("open"); $("drawerBackdrop").hidden = false; }
    function closeDrawer() { $("drawer").classList.remove("open"); $("drawerBackdrop").hidden = true; }
    function render() {
      if (!STATE.activeStudentAttempt) clearExamTimer();
      if (STATE.route !== "ai_assistant") stopAiVoiceRecognition();
      const isAiFs = STATE.route === "ai_assistant";
      document.body.classList.toggle("ai-fullscreen-mode", isAiFs);
      $("mainView").classList.toggle("ai-full", isAiFs);
      syncChrome();
      syncAxDock();
      if (STATE.session && STATE.userRecord?.must_change_password === true && !STATE.userRecord.is_super_admin) {
        STATE.route = "force_password_change";
        return renderForcePasswordChangeView();
      }
      if (STATE.route === "force_password_change") return renderForcePasswordChangeView();
      if (STATE.route === "landing") return renderLanding();
      if (STATE.route === "login") return renderLogin();
      if (STATE.route === "profile") return renderUnifiedProfile();
      if (STATE.route === "portfolio") return renderStudentPortfolioView();
      if (STATE.route === "early_warning") return renderEarlyWarningView();
      if (STATE.route === "bulk_accounts") return renderBulkAccountsView();
      if (STATE.route === "ai_assistant") return renderAiAssistantView();
      if (STATE.route === "super_admin") return renderSuperAdmin();
      if (STATE.route === "school_admin") return renderSchoolAdminDashboard();
      if (STATE.route === "assistant_portal") return renderAssistantPortal();
      if (STATE.route === "teacher_portal") return renderTeacherPortal();
      if (STATE.route === "student_portal") return renderStudentPortal();
    }

    window.addEventListener("resize", throttle(updateCloudPill, 220));
    window.addEventListener("online", () => { $("offlineBanner").hidden = true; updateCloudPill(); });
    window.addEventListener("offline", () => { $("offlineBanner").hidden = false; updateCloudPill(); });
    window.addEventListener("hashchange", () => {
      if (!STATE.session) {
        STATE.pendingMfaFactorId = null;
        STATE.route = isSuperAdminRoute() ? "login" : "landing";
        render();
      }
    });
    $("cloudStatusPill").addEventListener("click", async () => { clearAppCaches(); await (STATE.userRecord?.is_super_admin ? probeAndLoadSchools(true) : probeHealthLight()); render(); });
    $("topProfileBtn").addEventListener("click", () => { resetSubViews(); STATE.route = "profile"; render(); });
    $("openDrawerBtn").addEventListener("click", openDrawer);
    $("closeDrawerBtn").addEventListener("click", closeDrawer);
    $("drawerBackdrop").addEventListener("click", closeDrawer);
    $("toggleLangBtn").addEventListener("click", () => { STATE.lang = STATE.lang === "ar" ? "en" : "ar"; render(); });
    $("toggleThemeBtn").addEventListener("click", () => { STATE.theme = STATE.theme === "dark" ? "light" : "dark"; syncChrome(); });
    $("logoutBtn").addEventListener("click", async () => {
      resetSubViews(); await sb.auth.signOut(); clearAppCaches(); await loadAuthenticatedContext();
      STATE.superManagedSchool = null; STATE.studentSelectedGradeId = null;
      STATE.route = isSuperAdminRoute() ? "login" : "landing";
      closeDrawer(); render();
    });
    $("brandHomeBtn").addEventListener("click", (e) => {
      e.preventDefault(); resetSubViews(); STATE.studentSelectedGradeId = null; STATE.studentSearch = "";
      STATE.route = routeByRole(); render();
    });

    if ($("topAnnBellBtn")) {
      $("topAnnBellBtn").addEventListener("click", () => {
        openNotificationCenterModal();
      });
    }

    // تسجيل Service Worker بصمت لتسريع التحميل بدون أي إشعارات أو أزرار مزعجة
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      });
      navigator.serviceWorker.addEventListener("message", (ev) => {
        if (ev.data?.type === "APPLIX_NOTIF_NAV" && ev.data.route && STATE.session) {
          navigateByNotifRoute(ev.data.route);
        }
      });
    }

    (async function bootstrap() {
      syncChrome();
      await Promise.all([probeHealthLight(), loadAuthenticatedContext()]);
      const notifRoute = new URLSearchParams(window.location.search).get("notif_route");
      STATE.route = routeByRole();
      if (STATE.route === "assistant_portal") STATE.assistantTab = getAssistantTabs()[0]?.id || "none";
      if (notifRoute && STATE.session && STATE.route !== "force_password_change") {
        try { window.history.replaceState({}, "", window.location.pathname); } catch (_) {}
        return navigateByNotifRoute(notifRoute);
      }
      render();
    })();
