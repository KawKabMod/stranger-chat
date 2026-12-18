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

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('legalTheme');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0D1A19' : '#F7F4EC');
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
