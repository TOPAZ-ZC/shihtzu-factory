(function () {
  const form = document.getElementById('contactForm');
  const button = document.getElementById('contactSubmit');
  const status = document.getElementById('contactStatus');
  const verification = document.getElementById('contactVerification');
  const verificationStatus = document.getElementById('contactVerificationStatus');
  if (!form || !button || !status || !verification || !verificationStatus) return;

  let widgetId = null;
  let sending = false;
  let verified = false;
  button.disabled = true;

  function requireVerification(message) {
    verified = false;
    button.disabled = true;
    verificationStatus.textContent = message;
  }

  window.onContactTurnstileError = function () {
    requireVerification('The verification check could not load. Please reload or text us at (325) 260-7882.');
  };

  window.onContactTurnstileReady = function () {
    if (widgetId !== null) return;
    if (!verification.dataset.sitekey || !window.turnstile) {
      requireVerification('The inquiry form is temporarily unavailable. Please text us at (325) 260-7882.');
      return;
    }
    try {
      widgetId = window.turnstile.render(verification, {
        sitekey: verification.dataset.sitekey,
        action: 'contact',
        theme: 'auto',
        size: 'flexible',
        callback: function (token) {
          verified = typeof token === 'string' && token.length > 0 && token.length <= 2048;
          button.disabled = sending || !verified;
          verificationStatus.textContent = verified ? 'Verification complete.' : 'Please complete the verification check.';
        },
        'expired-callback': function () {
          requireVerification('The verification expired. Please complete the check again.');
        },
        'error-callback': function () {
          window.onContactTurnstileError();
          return true;
        },
      });
    } catch {
      window.onContactTurnstileError();
    }
  };

  if (!verification.dataset.sitekey) {
    requireVerification('The inquiry form is temporarily unavailable. Please text us at (325) 260-7882.');
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (sending || !form.reportValidity()) return;
    let token = '';
    try {
      if (widgetId !== null && window.turnstile) token = window.turnstile.getResponse(widgetId);
    } catch {
      window.onContactTurnstileError();
    }
    if (!verified || typeof token !== 'string' || !token || token.length > 2048) {
      requireVerification('Please complete the verification check before sending.');
      return;
    }

    sending = true;
    button.disabled = true;
    button.textContent = 'Sending…';
    status.hidden = true;
    try {
      const data = Object.fromEntries(new FormData(form).entries());
      data['cf-turnstile-response'] = token;
      const response = await fetch('https://api.shihtzufactory.com/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Inquiry not accepted');
      status.textContent = 'Thanks — we got your note and will write you back. (Closed Sabbath sundown Fri – sundown Sat.)';
      status.style.color = 'var(--cocoa)';
      form.reset();
    } catch {
      status.textContent = 'Something went wrong sending that. Please try the verification again, or text us at (325) 260-7882.';
      status.style.color = 'var(--warn)';
    } finally {
      status.hidden = false;
      requireVerification('Please complete a fresh verification check before sending another message.');
      button.textContent = 'Send →';
      if (widgetId !== null && window.turnstile) {
        try {
          window.turnstile.reset(widgetId);
        } catch {
          window.onContactTurnstileError();
        }
      }
      sending = false;
    }
  });
})();
