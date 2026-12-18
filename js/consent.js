(function () {
  'use strict';

  var GA_ID = 'G-P4QTHHP1XX';
  var ADSENSE_CLIENT = 'ca-pub-7798997524767068';
  var STORAGE_KEY = 'unixy2k-consent';
  var CONSENT_VERSION = 1;
  var MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  });

  var loaded = { analytics: false, ads: false };
  var current = { analytics: false, ads: false };

  function readChoice() {
    try {
      var choice = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!choice || choice.version !== CONSENT_VERSION) return null;
      if (Date.now() - choice.timestamp > MAX_AGE_MS) return null;
      return choice;
    } catch (e) {
      return null;
    }
  }

  function saveChoice(analytics, ads) {
    var choice = { version: CONSENT_VERSION, timestamp: Date.now(), analytics: analytics, ads: ads };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
    } catch (e) {
      // Storage is unavailable; the choice applies to this page view only.
    }
    return choice;
  }

  function loadScript(src, crossOrigin) {
    var script = document.createElement('script');
    script.async = true;
    script.src = src;
    if (crossOrigin) script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
  }

  function deleteCookies(pattern) {
    var host = location.hostname;
    var domains = ['', host, '.' + host, '.' + host.split('.').slice(-2).join('.')];
    document.cookie.split(';').forEach(function (cookie) {
      var name = cookie.split('=')[0].trim();
      if (!pattern.test(name)) return;
      domains.forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; path=/' + (domain ? '; domain=' + domain : '');
      });
    });
  }

  function apply(choice) {
    current = { analytics: !!choice.analytics, ads: !!choice.ads };
    gtag('consent', 'update', {
      analytics_storage: choice.analytics ? 'granted' : 'denied',
      ad_storage: choice.ads ? 'granted' : 'denied',
      ad_user_data: choice.ads ? 'granted' : 'denied',
      ad_personalization: choice.ads ? 'granted' : 'denied'
    });

    if (choice.analytics && !loaded.analytics) {
      loaded.analytics = true;
      gtag('js', new Date());
      gtag('config', GA_ID);
      loadScript('https://www.googletagmanager.com/gtag/js?id=' + GA_ID);
    }

    if (choice.ads && !loaded.ads) {
      loaded.ads = true;
      loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADSENSE_CLIENT, true);
    }
  }

  // Uses the consent active on this page, not localStorage, so withdrawal
  // still works when storage is unavailable or was cleared.
  function withdraw(choice) {
    var previous = current;
    var revoked = false;
    if (previous.analytics && !choice.analytics) {
      deleteCookies(/^_ga/);
      revoked = true;
    }
    if (previous.ads && !choice.ads) {
      deleteCookies(/^(__gads|__gpi|__eoi)$/);
      revoked = true;
    }
    // Scripts that already ran cannot be unloaded; a reload starts clean.
    if (revoked && (loaded.analytics || loaded.ads)) location.reload();
  }

  var banner;

  function buildBanner() {
    banner = document.createElement('section');
    banner.className = 'consent';
    banner.setAttribute('aria-labelledby', 'consent-title');
    banner.hidden = true;
    banner.innerHTML =
      '<h2 id="consent-title" class="consent-title">Cookies</h2>' +
      '<p>This site uses optional cookies from Google for analytics (Google Analytics) and ads (Google AdSense). ' +
      'They are only set if you accept. See the <a href="/privacy.html">privacy policy</a>.</p>' +
      '<fieldset class="consent-options">' +
      '<legend class="sr-only">Choose cookies</legend>' +
      '<label><input type="checkbox" name="analytics"> Analytics</label>' +
      '<label><input type="checkbox" name="ads"> Advertising</label>' +
      '</fieldset>' +
      '<div class="consent-actions">' +
      '<button type="button" class="button" data-action="reject">Reject all</button>' +
      '<button type="button" class="button" data-action="save">Save choices</button>' +
      '<button type="button" class="button" data-action="accept">Accept all</button>' +
      '</div>';
    document.body.appendChild(banner);

    banner.addEventListener('click', function (event) {
      var action = event.target.getAttribute('data-action');
      if (!action) return;
      var analytics = action === 'accept' || (action === 'save' && banner.querySelector('[name=analytics]').checked);
      var ads = action === 'accept' || (action === 'save' && banner.querySelector('[name=ads]').checked);
      var choice = saveChoice(analytics, ads);
      hideBanner();
      withdraw(choice);
      apply(choice);
    });
  }

  function showBanner() {
    if (!banner) buildBanner();
    var choice = readChoice();
    banner.querySelector('[name=analytics]').checked = !!(choice && choice.analytics);
    banner.querySelector('[name=ads]').checked = !!(choice && choice.ads);
    banner.hidden = false;
  }

  function hideBanner() {
    if (banner) banner.hidden = true;
  }

  function init() {
    document.querySelectorAll('[data-consent-settings]').forEach(function (button) {
      button.hidden = false;
      button.addEventListener('click', function () {
        showBanner();
        banner.querySelector('input').focus();
      });
    });

    var choice = readChoice();
    if (choice) {
      apply(choice);
    } else {
      showBanner();
    }

    // Apply a choice made in another tab of this site.
    window.addEventListener('storage', function (event) {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      var updated = readChoice() || { analytics: false, ads: false };
      hideBanner();
      withdraw(updated);
      apply(updated);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
