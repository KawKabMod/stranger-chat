'use strict';

/* لغة ومظهر مشتركان لصفحات الشروط والخصوصية والدعم */
(function () {
  const LANG_KEY = 'tayf:lang';
  const THEME_KEY = 'tayf:theme';
  const S = {
    ar: {
      brand: 'طيف', navFaq: 'الأسئلة الشائعة', navTerms: 'الشروط', navPrivacy: 'الخصوصية', navSupport: 'الدعم',
      footerTag: 'همسة بين غرباء. ورسائلك ما بتتخزنش.', footerCopy: 'للبالغين فقط (+١٨).', home: 'العودة للرئيسية',
    },
    en: {
      brand: 'Tayf', navFaq: 'FAQ', navTerms: 'Terms', navPrivacy: 'Privacy', navSupport: 'Support',
      footerTag: 'A whisper between strangers. Messages are never stored.', footerCopy: 'Adults only (18+).', home: 'Back home',
    },
  };
  let lang = 'ar';
  let theme = 'dark';
  try {
    lang = localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'ar';
    theme = localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch { /* تجاهل */ }

  const ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/></svg>';
  const ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.4 14.2A8.2 8.2 0 0 1 9.8 3.6a8.3 8.3 0 1 0 10.6 10.6Z"/></svg>';
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('legalTheme');
    if (btn) btn.innerHTML = theme === 'dark' ? ICON_SUN : ICON_MOON;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0A100E' : '#F4F0E6');
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = document.body.getAttribute(lang === 'ar' ? 'data-title-ar' : 'data-title-en') || document.title;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const text = S[lang][el.getAttribute('data-i18n')];
      if (text) el.textContent = text;
    });
    document.querySelectorAll('.ar-only').forEach((el) => { el.hidden = lang !== 'ar'; });
    document.querySelectorAll('.en-only').forEach((el) => { el.hidden = lang !== 'en'; });
    const btn = document.getElementById('legalLang');
    if (btn) btn.textContent = lang === 'ar' ? 'EN' : 'AR';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const langBtn = document.getElementById('legalLang');
    const themeBtn = document.getElementById('legalTheme');
    if (langBtn) langBtn.addEventListener('click', () => {
      lang = lang === 'ar' ? 'en' : 'ar';
      try { localStorage.setItem(LANG_KEY, lang); } catch { /* تجاهل */ }
      applyLang();
    });
    if (themeBtn) themeBtn.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, theme); } catch { /* تجاهل */ }
      applyTheme();
    });
    applyTheme();
    applyLang();
  });
})();
