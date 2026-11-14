import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../contact-form.js', import.meta.url), 'utf8');

function setup({ configured = true, fetchImpl } = {}) {
  const listeners = {};
  const form = {
    addEventListener(name, fn) { listeners[name] = fn; },
    reportValidity() { return true; },
    reset() { this.resets = (this.resets || 0) + 1; },
  };
  const nodes = {
    contactForm: form,
    contactSubmit: { disabled: true, textContent: 'Send →' },
    contactStatus: { hidden: true, style: {} },
    contactVerificationStatus: {},
    contactVerification: { dataset: { sitekey: configured ? 'public-test-sitekey' : '' } },
  };
  const state = { calls: 0, resets: 0, response: '' };
  const window = {
    turnstile: {
      render(element, options) { state.options = options; return 'contact-widget'; },
      getResponse(id) { assert.equal(id, 'contact-widget'); return state.response; },
      reset(id) { assert.equal(id, 'contact-widget'); state.resets++; state.response = ''; },
    },
  };
  const context = {
    document: { getElementById: id => nodes[id] },
    window,
    FormData: class { entries() { return [['name', 'Test visitor'], ['message', 'Local test only']]; } },
    fetch: async (...args) => { state.calls++; return fetchImpl ? fetchImpl(...args) : { ok: true, json: async () => ({}) }; },
  };
  vm.runInNewContext(source, context);
  const submit = () => listeners.submit({ preventDefault() {} });
  const solve = (token = 'fresh-visitor-proof') => { state.response = token; state.options.callback(token); };
  return { nodes, state, window, submit, solve };
}

test('unconfigured verification cannot send a request', async () => {
  const { nodes, state, window, submit } = setup({ configured: false });
  window.onContactTurnstileReady();
  await submit();
  assert.equal(state.calls, 0);
  assert.equal(nodes.contactSubmit.disabled, true);
});

test('missing, expired, or failed verification never sends an inquiry', async () => {
  const app = setup();
  app.window.onContactTurnstileReady();
  await app.submit();
  app.solve();
  app.state.options['expired-callback']();
  app.state.response = '';
  await app.submit();
  app.state.options['error-callback']();
  await app.submit();
  assert.equal(app.state.calls, 0);
  assert.equal(app.nodes.contactSubmit.disabled, true);
});

test('verified submission carries proof to the existing endpoint and requires fresh proof afterward', async () => {
  const app = setup({ fetchImpl: async (url, init) => {
    assert.equal(url, 'https://api.shihtzufactory.com/api/contact');
    assert.equal(JSON.parse(init.body)['cf-turnstile-response'], 'fresh-visitor-proof');
    return { ok: true, json: async () => ({}) };
  } });
  app.window.onContactTurnstileReady();
  app.solve();
  assert.equal(app.nodes.contactSubmit.disabled, false);
  await app.submit();
  assert.equal(app.state.calls, 1);
  assert.equal(app.state.resets, 1);
  assert.equal(app.nodes.contactForm.resets, 1);
  assert.equal(app.nodes.contactSubmit.disabled, true);
  await app.submit();
  assert.equal(app.state.calls, 1);
});

test('a failed request resets proof and preserves form fields for retry', async () => {
  const app = setup({ fetchImpl: async () => { throw new Error('network unavailable'); } });
  app.window.onContactTurnstileReady();
  app.solve();
  await app.submit();
  assert.equal(app.state.resets, 1);
  assert.equal(app.nodes.contactForm.resets, undefined);
  assert.equal(app.nodes.contactSubmit.disabled, true);
});

test('multiple submissions cannot send concurrent emails', async () => {
  let finish;
  const app = setup({ fetchImpl: () => new Promise(resolve => { finish = resolve; }) });
  app.window.onContactTurnstileReady();
  app.solve();
  const first = app.submit();
  await app.submit();
  assert.equal(app.state.calls, 1);
  finish({ ok: true, json: async () => ({}) });
  await first;
});

// Publish gate: the real page must carry a production Turnstile sitekey (public, 0x4AAAAAAA… format) and load
// contact-form.js before the Turnstile script; a blank key renders no widget and disables every inquiry.
test('shipped index.html carries a production sitekey and wires the controller', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sitekey = html.match(/id="contactVerification"[^>]*data-sitekey="([^"]*)"/)?.[1];
  assert.match(sitekey ?? '', /^0x4[A-Za-z0-9_-]{20,}$/, 'data-sitekey must be the production Turnstile sitekey');
  assert.ok(!/^[123]x0000000000000000000000/.test(sitekey ?? ''), 'test sitekeys must not ship');
  const controller = html.indexOf('<script src="contact-form.js"></script>');
  const turnstile = html.indexOf('challenges.cloudflare.com/turnstile/v0/api.js?onload=onContactTurnstileReady&amp;render=explicit');
  assert.ok(controller > 0 && turnstile > controller, 'contact-form.js must load before the Turnstile script');
});
