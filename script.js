(function () {
  var APK_PATH = 'watchpay.apk';
  var APK_FILENAME = 'watchpay.apk';
  var UTM_KEY = 'watchpay_campaign_attribution';
  var CONSENT_KEY = 'watchpay_cookie_consent';
  var TRACKED_PARAMS = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
    'fbclid',
    'igshid'
  ];

  function hasAnalyticsConsent() {
    try {
      return window.localStorage.getItem(CONSENT_KEY) === 'accepted';
    } catch (e) {
      return false;
    }
  }

  // 1. Capture Instagram / Campaign UTM parameters
  function captureCampaignParams() {
    try {
      var params = new URLSearchParams(window.location.search);
      var captured = {};
      var hasAny = false;

      TRACKED_PARAMS.forEach(function (key) {
        var val = params.get(key);
        if (val) {
          captured[key] = val;
          hasAny = true;
        }
      });

      if (hasAny) {
        captured.landingPath = window.location.pathname;
        captured.capturedAt = new Date().toISOString();
        window.sessionStorage.setItem(UTM_KEY, JSON.stringify(captured));
        trackEvent('campaign_landing_view', captured);
      }
    } catch (e) {
      // Ignore storage restrictions
    }
  }

  function getCampaignParams() {
    try {
      var raw = window.sessionStorage.getItem(UTM_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function trackEvent(eventName, details) {
    if (!hasAnalyticsConsent()) return;

    var attribution = getCampaignParams();
    var payload = Object.assign({}, details || {});
    if (attribution) {
      if (attribution.utm_source) payload.utm_source = attribution.utm_source;
      if (attribution.utm_campaign) payload.utm_campaign = attribution.utm_campaign;
    }

    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, payload);
    }
    if (typeof window.fbq === 'function') {
      window.fbq('trackCustom', eventName, payload);
    }
  }

  // Cookie / Privacy Notice Banner
  var cookieBanner = document.getElementById('cookieBanner');
  var cookieAccept = document.getElementById('cookieAccept');
  var cookieDecline = document.getElementById('cookieDecline');

  try {
    if (cookieBanner && !window.localStorage.getItem(CONSENT_KEY)) {
      cookieBanner.classList.remove('hidden');
    }
  } catch (e) {
    // Ignore storage errors
  }

  if (cookieAccept) {
    cookieAccept.addEventListener('click', function () {
      try { window.localStorage.setItem(CONSENT_KEY, 'accepted'); } catch (e) {}
      if (cookieBanner) cookieBanner.classList.add('hidden');
      var campaign = getCampaignParams();
      if (campaign) trackEvent('campaign_landing_view', campaign);
    });
  }

  if (cookieDecline) {
    cookieDecline.addEventListener('click', function () {
      try { window.localStorage.setItem(CONSENT_KEY, 'essential'); } catch (e) {}
      if (cookieBanner) cookieBanner.classList.add('hidden');
    });
  }

  // 2. Mobile Navigation Toggle
  var menuToggle = document.getElementById('menuToggle');
  var mobileMenu = document.getElementById('mobileMenu');

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', function () {
      var isOpen = mobileMenu.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    var mobileLinks = mobileMenu.querySelectorAll('a, button');
    mobileLinks.forEach(function (el) {
      el.addEventListener('click', function () {
        mobileMenu.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 3. Direct APK Download with Loading Animation & Success Message
  function triggerApkDownload(button) {
    if (button.disabled) return;

    var originalHTML = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Preparing WatchPay...</span>';

    setTimeout(function () {
      var link = document.createElement('a');
      link.href = APK_PATH;
      link.setAttribute('download', APK_FILENAME);
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      trackEvent('apk_download_initiated', {
        file_name: APK_FILENAME,
        download_path: APK_PATH
      });

      button.disabled = false;
      button.innerHTML = originalHTML;

      var group = button.closest('[data-download-group]');
      if (group) {
        var statusBox = group.querySelector('.download-status');
        if (statusBox) {
          statusBox.classList.remove('hidden');
        }
      }
    }, 650);
  }

  var downloadButtons = document.querySelectorAll('.js-download-btn');
  downloadButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      triggerApkDownload(btn);
    });
  });

  captureCampaignParams();
})();
