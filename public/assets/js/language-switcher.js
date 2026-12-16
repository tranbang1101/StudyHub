(function () {
  const switchers = Array.from(document.querySelectorAll('[data-sh-language-switcher]'));

  const buttons = switchers.flatMap((switcher) => Array.from(switcher.querySelectorAll('[data-sh-language]')));
  const staticTranslations = window.studyHubStaticTranslations || {};
  const staticKeyTranslations = window.studyHubStaticKeyTranslations || {};
  const ignoredContent = '[translate="no"], .notranslate, [data-user-content], [data-ai-message], .sh-ai-bubble, .sh-ai-reply, .sh-reading-body, .sh-material-preview';
  const normalizeStaticText = (text) => text.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ');
  const hasDiacritics = (text) => /[\u00c0-\u024f\u1e00-\u1eff]/i.test(text);
  const staticTranslationsNormalized = new Map();
  const staticTranslationsViNormalized = new Map();
  Object.entries(staticTranslations).forEach(([source, target]) => {
    const normalizedSource = normalizeStaticText(source);
    const normalizedTarget = normalizeStaticText(target);
    const sourceIsEnglish = !hasDiacritics(normalizedSource) && hasDiacritics(normalizedTarget);
    const vietnamese = sourceIsEnglish ? normalizedTarget : normalizedSource;
    const english = sourceIsEnglish ? normalizedSource : normalizedTarget;
    staticTranslationsNormalized.set(vietnamese, english);
    staticTranslationsViNormalized.set(english, vietnamese);
  });
  const translateStatic = (text, language = activeLanguage) => {
    const raw = String(text || '');
    const source = normalizeStaticText(raw.trim());
    const translated = language === 'en'
      ? staticTranslationsNormalized.get(source)
      : staticTranslationsViNormalized.get(source);
    if (translated) return raw.replace(raw.trim(), translated);
    let result = source;
    const pairs = [
      [' — Khóa học miễn phí | StudyHub', ' — Free course | StudyHub'],
      [' — Bài học xem trước | StudyHub', ' — Preview lesson | StudyHub'],
      [' — Bản xem trước', ' — Preview'],
      [' — Giảng viên StudyHub', ' — StudyHub Instructor'],
      ['Đánh giá đầu vào · ', 'Assessment · '],
      ['Kết quả đánh giá — ', 'Assessment results — '],
      [' - Không gian giảng viên', ' - Lecturer workspace'],
      [' - Lecturer workspace', ' — Không gian giảng viên'],
      [' — Khởi tạo hệ thống', ' — System setup']
    ];
    for (const [viPart, enPart] of pairs) {
      if (language === 'en' && result.includes(viPart)) result = result.replace(viPart, enPart);
      else if (language === 'vi' && result.includes(enPart)) result = result.replace(enPart, viPart);
    }

    const patternPairs = [
      [/^Lecturer request (\d+) - StudyHub$/, /^Yêu cầu giảng viên (\d+) — StudyHub$/, (_, id) => `Yêu cầu giảng viên ${id} — StudyHub`, (_, id) => `Lecturer request ${id} - StudyHub`],
      [/^(\d{3}) — Lỗi hệ thống$/, /^(\d{3}) — System error$/, (_, code) => `${code} — System error`, (_, code) => `${code} — Lỗi hệ thống`],
      [/^(\d+) khóa học đang được công khai$/, /^(\d+) published courses$/, (_, n) => `${n} published courses`, (_, n) => `${n} khóa học đang được công khai`],
      [/^Hồ sơ giảng viên (.+) trên StudyHub\.$/, /^Instructor profile for (.+) on StudyHub\.$/, (_, n) => `Instructor profile for ${n} on StudyHub.`, (_, n) => `Hồ sơ giảng viên ${n} trên StudyHub.`],
      [/^Tham số “(.+)” không hợp lệ\.$/, /^Parameter “(.+)” is invalid\.$/, (_, k) => `Parameter “${k}” is invalid.`, (_, k) => `Tham số “${k}” không hợp lệ.`],
      [/^Tham số “(.+)” không được hỗ trợ\.$/, /^Parameter “(.+)” is not supported\.$/, (_, k) => `Parameter “${k}” is not supported.`, (_, k) => `Tham số “${k}” không được hỗ trợ.`],
      [/^Nội dung tối đa (\d+) ký tự\.$/, /^Content may not exceed (\d+) characters\.$/, (_, n) => `Content may not exceed ${n} characters.`, (_, n) => `Nội dung tối đa ${n} ký tự.`],
      [/^Bạn đã tham gia khóa học “(.+)”\.$/, /^You enrolled in “(.+)”\.$/, (_, t) => `You enrolled in “${t}”.`, (_, t) => `Bạn đã tham gia khóa học “${t}”.`],
      [/^Bạn đã hoàn thành “(.+)”\.$/, /^You completed “(.+)”\.$/, (_, t) => `You completed “${t}”.`, (_, t) => `Bạn đã hoàn thành “${t}”.`],
      [/^Bạn đã tham gia nhóm “(.+)”\.$/, /^You joined study group “(.+)”\.$/, (_, t) => `You joined study group “${t}”.`, (_, t) => `Bạn đã tham gia nhóm “${t}”.`],
      [/^Yêu cầu giảng viên đã bị từ chối\. Lý do: (.+)$/, /^Lecturer upgrade request rejected\. Reason: (.+)$/, (_, r) => `Lecturer upgrade request rejected. Reason: ${r}`, (_, r) => `Yêu cầu giảng viên đã bị từ chối. Lý do: ${r}`],
      [/^(.+?) Lý do: (.+)$/, /^(.+?) Reason: (.+)$/, (_, base, r) => `${translateStatic(base, 'en')} Reason: ${r}`, (_, base, r) => `${translateStatic(base, 'vi')} Lý do: ${r}`],
      [/^Kết nối thành công với (.+) · (.+)\.$/, /^Connected successfully to (.+) · (.+)\.$/, (_, p, m) => `Connected successfully to ${p} · ${m}.`, (_, p, m) => `Kết nối thành công với ${p} · ${m}.`],
      [/^(.+?) Có thể thử lại sau (\d+) giây\.$/, /^(.+?) You can try again in (\d+) seconds\.$/, (_, msg, s) => `${translateStatic(msg, 'en')} You can try again in ${s} seconds.`, (_, msg, s) => `${translateStatic(msg, 'vi')} Có thể thử lại sau ${s} giây.`],
      [/^Gói (.+)$/, /^(.+) plan$/, (_, tier) => `${tier} plan`, (_, tier) => `Gói ${tier}`]
    ];
    for (const [viRe, enRe, toEn, toVi] of patternPairs) {
      if (language === 'en') {
        const m = result.match(viRe);
        if (m) {
          result = toEn(...m);
          break;
        }
      } else {
        const m = result.match(enRe);
        if (m) {
          result = toVi(...m);
          break;
        }
      }
    }

    return result !== source ? raw.replace(raw.trim(), result) : raw;
  };
  const translations = {
    'switcher.label': { vi: 'Chọn ngôn ngữ', en: 'Choose language' },
    'switcher.vi': { vi: 'Chuyển sang Tiếng Việt', en: 'Switch to Vietnamese' },
    'switcher.en': { vi: 'Chuyển sang Tiếng Anh', en: 'Switch to English' },
    'switcher.help': { vi: 'Nhãn giao diện được dịch cục bộ; nội dung người dùng, khóa học và AI được giữ nguyên.', en: 'Interface labels are translated locally; user, course and AI content remain unchanged.' },
    'public.home': { vi: 'Trang chủ', en: 'Home' },
    'public.ecosystem': { vi: 'Hệ sinh thái', en: 'Ecosystem' },
    'public.courseDescription': { vi: 'Khám phá khóa học theo chủ đề và giảng viên', en: 'Explore courses by topic and instructor' },
    'public.courses': { vi: 'Khám phá khóa học', en: 'Explore courses' },
    'public.lecturers': { vi: 'Giảng viên', en: 'Instructors' },
    'public.lecturersDescription': { vi: 'Tìm hiểu chuyên môn và hồ sơ giảng viên', en: 'Explore instructor profiles and expertise' },
    'public.aiDescription': { vi: 'Tìm hiểu trợ lý học tập AI', en: 'Discover the AI learning assistant' },
    'public.libraryDescription': { vi: 'Không gian tài liệu học tập trong Portal', en: 'Learning resources in the Portal' },
    'public.groupsDescription': { vi: 'Cộng tác học tập trong Portal', en: 'Collaborative learning in the Portal' },
    'public.about': { vi: 'Về StudyHub', en: 'About StudyHub' },
    'public.exploreLecturers': { vi: 'Khám phá giảng viên', en: 'Explore instructors' },
    'public.portal': { vi: 'Vào StudyHub Portal', en: 'Open StudyHub Portal' },
    'public.enter': { vi: 'Vào StudyHub', en: 'Enter StudyHub' },
    'public.aiWorkspace': { vi: 'AI Workspace', en: 'AI Workspace' },
    'public.profile': { vi: 'Hồ sơ của tôi', en: 'My profile' },
    'public.signOut': { vi: 'Đăng xuất', en: 'Sign out' },
    'public.signIn': { vi: 'Đăng nhập', en: 'Sign in' },
    'public.register': { vi: 'Tạo tài khoản', en: 'Create account' },
    'public.mobileMenu': { vi: 'Mở menu điều hướng', en: 'Open navigation menu' },
    'public.mobileMenuLabel': { vi: 'Menu điều hướng di động', en: 'Mobile navigation menu' },
    'public.closeMenu': { vi: 'Đóng menu', en: 'Close menu' },
    'learner.nav': { vi: 'Điều hướng không gian học tập', en: 'Learning space navigation' },
    'learner.overview': { vi: 'Tổng quan', en: 'Overview' },
    'learner.courses': { vi: 'Khóa học', en: 'Courses' },
    'learner.assessment': { vi: 'Đánh giá miễn phí', en: 'Free assessment' },
    'learner.library': { vi: 'Thư viện', en: 'Library' },
    'learner.groups': { vi: 'Nhóm học', en: 'Study groups' },
    'learner.notifications': { vi: 'Thông báo', en: 'Notifications' },
    'learner.website': { vi: 'Website StudyHub', en: 'StudyHub website' },
    'lecturer.nav': { vi: 'Điều hướng giảng viên', en: 'Lecturer navigation' },
    'lecturer.overview': { vi: 'Tổng quan', en: 'Overview' },
    'lecturer.courses': { vi: 'Khóa học của tôi', en: 'My courses' },
    'lecturer.notifications': { vi: 'Thông báo', en: 'Notifications' },
    'public.website': { vi: 'Website công khai', en: 'Public website' },
    'admin.nav': { vi: 'Điều hướng quản trị', en: 'Admin navigation' },
    'admin.overview': { vi: 'Tổng quan', en: 'Overview' },
    'admin.users': { vi: 'Người dùng', en: 'Users' },
    'admin.courses': { vi: 'Khóa học', en: 'Courses' },
    'admin.requests': { vi: 'Yêu cầu giảng viên', en: 'Lecturer requests' },
    'admin.settings': { vi: 'Cài đặt', en: 'Settings' },
    'admin.audit': { vi: 'Nhật ký kiểm toán', en: 'Audit log' },
    'admin.course.status.published': { vi: 'Đã xuất bản', en: 'Published' },
    'admin.course.status.draft': { vi: 'Bản nháp', en: 'Draft' },
    'admin.course.action.publish': { vi: 'Xuất bản', en: 'Publish' },
    'admin.course.action.unpublish': { vi: 'Gỡ xuất bản', en: 'Unpublish' },
    'admin.requests.empty.notFound': { vi: 'Không tìm thấy yêu cầu phù hợp', en: 'No matching requests found' },
    'admin.requests.empty.none': { vi: 'Chưa có yêu cầu nâng cấp', en: 'No upgrade requests yet' },
    'admin.requests.empty.filterHelp': { vi: 'Thử thay đổi từ khóa hoặc bộ lọc.', en: 'Try changing your search or filters.' },
    'admin.requests.empty.nextStep': { vi: 'Yêu cầu mới sẽ xuất hiện tại đây.', en: 'New requests will appear here.' },
    'admin.access.error.selfChange': { vi: 'Bạn không thể tự thay đổi quyền truy cập của mình.', en: 'You cannot change your own access.' },
    'admin.access.error.lastAdmin': { vi: 'Cần có ít nhất một quản trị viên đang hoạt động.', en: 'At least one active administrator must remain.' },
    'admin.access.error.reasonRequired': { vi: 'Nhập lý do từ 5 đến 1000 ký tự cho thay đổi quyền truy cập này.', en: 'Enter a reason of 5 to 1000 characters for this access change.' },
    'admin.access.error.invalid': { vi: 'Thay đổi quyền truy cập được yêu cầu không hợp lệ.', en: 'The requested access change is invalid.' },
    'admin.invite.error.emailExists': { vi: 'Email này đã có tài khoản. Hãy cấp quyền Lecturer từ danh sách tài khoản.', en: 'That email already has an account. Grant Lecturer access from the account list instead.' },
    'admin.invite.error.alreadyInvited': { vi: 'Đã có lời mời còn hiệu lực cho email này.', en: 'An active invitation already exists for that email.' },
    'admin.invite.error.invalid': { vi: 'Nhập tên và địa chỉ email hợp lệ.', en: 'Enter a valid name and email address.' },
    'ai.config.missingKey': { vi: 'Cần thêm API key trong .env.', en: 'Add an API key in .env.' },
    'ai.config.incomplete': { vi: 'Cần hoàn tất cấu hình provider trong .env.', en: 'Complete the provider configuration in .env.' },
    'assessment.answer.correct': { vi: 'Đúng', en: 'Correct' },
    'assessment.answer.incorrect': { vi: 'Chưa đúng', en: 'Not quite' },
    'lecturer.lesson.videoSet': { vi: 'Đã thêm liên kết video', en: 'Video link set' },
    'lecturer.lesson.noVideo': { vi: 'Chưa có liên kết video', en: 'No video link' },
    'lecturer.question.action.publish': { vi: 'Xuất bản', en: 'Publish' },
    'lecturer.question.action.unpublish': { vi: 'Gỡ xuất bản', en: 'Unpublish' },
    'lecturer.material.linkAvailable': { vi: 'Đã thêm liên kết tài liệu', en: 'Resource link available' },
    'lecturer.material.noResource': { vi: 'Chưa có tệp hoặc liên kết đính kèm', en: 'No file or link attached' },
    'lecturer.profile.following': { vi: 'Đang theo dõi', en: 'Following' },
    'lecturer.profile.follow': { vi: 'Theo dõi', en: 'Follow' },
    'learner.notifications.empty': { vi: 'Bạn đã cập nhật', en: 'You are all caught up' },
    'hero.pause': { vi: 'Tạm dừng trình chiếu', en: 'Pause slideshow' },
    'hero.play': { vi: 'Tiếp tục trình chiếu', en: 'Resume slideshow' },
    'courses.sort.titleAsc': { vi: 'Tên A–Z', en: 'Title A–Z' },
    'lecturers.sort.nameAsc': { vi: 'Tên A–Z', en: 'Name A–Z' },
    'courseCard.fallbackCategory': { vi: 'Khóa học', en: 'Course' }
  };
  const LANGUAGE_KEY = 'studyhub-language';
  function getCookieDomain() {
    const host = (window.location.hostname || '').toLowerCase();
    if (!host || host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':')) return '';
    const parts = host.split('.').filter(Boolean);
    if (parts.length < 2) return '';
    return `.${parts.slice(-2).join('.')}`;
  }
  function readLanguageCookie() {
    const match = document.cookie.match(/(?:^|;\s*)studyhub-language=(vi|en)(?:;|$)/);
    return match ? match[1] : null;
  }
  function writeLanguagePreference(language) {
    try {
      window.localStorage.setItem(LANGUAGE_KEY, language);
    } catch {}
    const secure = window.location.protocol === 'https:' ? '; secure' : '';
    const base = `${LANGUAGE_KEY}=${language}; path=/; max-age=31536000; samesite=lax${secure}`;
    document.cookie = base;
    const domain = getCookieDomain();
    if (domain) document.cookie = `${base}; domain=${domain}`;
  }
  const cookieLang = readLanguageCookie();
  const storedLang = (() => {
    try {
      return window.localStorage.getItem(LANGUAGE_KEY);
    } catch {
      return null;
    }
  })();
  let activeLanguage = (cookieLang === 'en' || cookieLang === 'vi')
    ? cookieLang
    : (storedLang === 'en' ? 'en' : 'vi');
  if (cookieLang && cookieLang !== storedLang) {
    try {
      window.localStorage.setItem(LANGUAGE_KEY, cookieLang);
    } catch {}
  }

  function translateKey(key, language, sourceText = '') {
    const direct = translations[key]?.[language] || staticKeyTranslations[key]?.[language];
    if (direct) return direct;
    const hash = key.match(/-([a-f0-9]{8,})$/i)?.[1];
    if (!hash) return '';
    const normalizedText = normalizeStaticText(String(sourceText).trim());
    const candidates = Object.entries(staticKeyTranslations).filter(([dictionaryKey]) =>
      dictionaryKey.startsWith(`static.${hash}`));
    const exactMatch = candidates.find(([, values]) =>
      normalizeStaticText(String(values.vi || '').trim()) === normalizedText
      || normalizeStaticText(String(values.en || '').trim()) === normalizedText);
    if (exactMatch) return exactMatch[1][language] || '';
    if (candidates.length === 1) return candidates[0][1][language] || '';
    return '';
  }

  function setSelectedLanguage(language) {
    buttons.forEach((button) => {
      const selected = button.dataset.shLanguage === language;
      button.setAttribute('aria-pressed', String(selected));
      button.classList.toggle('is-active', selected);
    });
  }

  function selectWithin(scope, selector) {
    const elements = [];
    if (scope.nodeType === Node.ELEMENT_NODE && scope.matches(selector)) elements.push(scope);
    if (scope.querySelectorAll) elements.push(...scope.querySelectorAll(selector));
    return elements;
  }

  function applyLocalLanguage(language, scope = document) {
    activeLanguage = language;
    document.documentElement.lang = language;
    selectWithin(scope, '[data-sh-i18n-static]').forEach((element) => {
      if (element.closest(ignoredContent) || element.querySelector('[data-sh-i18n-static], [data-sh-i18n-key]')) return;
      const originalText = element.dataset.shI18nOriginal || element.textContent;
      element.dataset.shI18nOriginal = originalText;
      const source = normalizeStaticText(originalText.trim());
      const english = staticTranslationsNormalized.get(source) || (staticTranslationsViNormalized.has(source) ? source : null);
      let translated = language === 'en'
        ? english || source
        : staticTranslationsViNormalized.get(source) || source;
      if (translated === source) {
        translated = translateStatic(source, language).trim();
      }
      element.textContent = originalText.replace(originalText.trim(), translated);
      element.lang = language;
    });

    selectWithin(scope, '[data-sh-i18n-placeholder]').forEach((element) => {
      if (element.closest(ignoredContent)) return;
      const source = normalizeStaticText(element.dataset.shI18nPlaceholder || '');
      const translated = (language === 'en'
        ? staticTranslationsNormalized.get(source)
        : staticTranslationsViNormalized.get(source)) || translateStatic(source, language).trim() || source;
      element.setAttribute('placeholder', translated);
      element.lang = language;
    });

    selectWithin(scope, '[data-sh-i18n-aria]').forEach((element) => {
      if (element.closest(ignoredContent)) return;
      const source = normalizeStaticText(element.dataset.shI18nAria || '');
      const translated = (language === 'en'
        ? staticTranslationsNormalized.get(source)
        : staticTranslationsViNormalized.get(source)) || translateStatic(source, language).trim() || source;
      element.setAttribute('aria-label', translated);
      element.lang = language;
    });

    selectWithin(scope, '[data-sh-i18n-aria-prefix]').forEach((element) => {
      if (element.closest(ignoredContent)) return;
      const originalAria = element.dataset.shI18nAriaOriginal || element.getAttribute('aria-label') || '';
      element.dataset.shI18nAriaOriginal = originalAria;
      const prefix = normalizeStaticText(element.dataset.shI18nAriaPrefix || '');
      if (!prefix) return;
      const translatedPrefix = language === 'en'
        ? (staticTranslationsNormalized.get(prefix) || prefix)
        : (staticTranslationsViNormalized.get(prefix) || prefix);
      if (originalAria.startsWith(prefix)) {
        const suffix = originalAria.slice(prefix.length);
        element.setAttribute('aria-label', `${translatedPrefix}${translatedPrefix.endsWith(' ') ? '' : ' '}${suffix.trimStart()}`);
        element.lang = language;
      }
    });

    selectWithin(scope, '[data-sh-i18n-key]').forEach((element) => {
      if (element.closest(ignoredContent) || element.querySelector('[data-sh-i18n-static], [data-sh-i18n-key]')) return;
      const key = element.dataset.shI18nKey;
      const originalText = element.dataset.shI18nOriginal || element.textContent;
      element.dataset.shI18nOriginal = originalText;
      const value = translateKey(key, language, originalText);
      if (value) {
        const trimmed = originalText.trim();
        element.textContent = trimmed ? originalText.replace(trimmed, value) : value;
        element.lang = language;
      }
    });

    selectWithin(scope, '[data-sh-i18n-aria-key]').forEach((element) => {
      if (element.closest(ignoredContent)) return;
      const originalAria = element.dataset.shI18nAriaOriginal || element.getAttribute('aria-label') || '';
      element.dataset.shI18nAriaOriginal = originalAria;
      const value = translateKey(element.dataset.shI18nAriaKey, language, originalAria);
      if (!value) return;
      element.setAttribute('aria-label', value);
      element.lang = language;
    });

    selectWithin(scope, '[data-sh-i18n-title]').forEach((element) => {
      const key = element.dataset.shI18nTitle;
      const value = translations[key]?.[language] || translateStatic(key, language);
      if (value) element.setAttribute('title', value);
    });

    if (scope === document) {
      const origTitle = document.documentElement.dataset.shOrigTitle || document.title;
      document.documentElement.dataset.shOrigTitle = origTitle;
      const nextTitle = translateStatic(origTitle, language);
      if (nextTitle) document.title = nextTitle;
      setSelectedLanguage(language);
    }
  }

  function announce(message) {
    switchers.forEach((switcher) => {
      const status = switcher.querySelector('[data-sh-language-status]');
      if (status) status.textContent = message;
    });
  }

  applyLocalLanguage(activeLanguage);

  const pendingRoots = new Set();
  let observerQueued = false;
  const observer = new MutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach((node) => {
      if (node.nodeType !== Node.ELEMENT_NODE || node.closest(ignoredContent)) return;
      if (node.matches('[data-sh-i18n-static], [data-sh-i18n-key], [data-sh-i18n-placeholder], [data-sh-i18n-aria], [data-sh-i18n-aria-prefix], [data-sh-i18n-aria-key], [data-sh-i18n-title]') || node.querySelector('[data-sh-i18n-static], [data-sh-i18n-key], [data-sh-i18n-placeholder], [data-sh-i18n-aria], [data-sh-i18n-aria-prefix], [data-sh-i18n-aria-key], [data-sh-i18n-title]')) pendingRoots.add(node);
    }));
    if (pendingRoots.size && !observerQueued) {
      observerQueued = true;
      queueMicrotask(() => {
        observerQueued = false;
        pendingRoots.forEach((root) => applyLocalLanguage(activeLanguage, root));
        pendingRoots.clear();
      });
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const language = button.dataset.shLanguage;
      if (language !== 'vi' && language !== 'en') return;

      writeLanguagePreference(language);
      applyLocalLanguage(language);
      announce(language === 'en'
        ? 'Navigation and interface controls are now in English. Account, course and AI content remain unchanged and are not sent to a translation service.'
        : 'Nhãn điều hướng và nút giao diện đã chuyển sang Tiếng Việt. Nội dung tài khoản, khóa học và AI không thay đổi và không được gửi tới dịch vụ dịch.');
    });
  });
  window.studyHubI18n = Object.freeze({
    apply: applyLocalLanguage,
    getLanguage: () => activeLanguage,
    text: (key) => translateKey(key, activeLanguage),
    static: (text, language = activeLanguage) => translateStatic(text, language)
  });
})();
