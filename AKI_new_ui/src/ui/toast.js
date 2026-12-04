/**
 * Lightweight, non-blocking toast notifications.
 *
 * `toast(message, { type, duration })` shows a themed, accessible toast
 * (role=status / aria-live). `installAlertShim()` routes legacy `alert()` calls
 * through it, so the app's existing messages stop freezing the page with a
 * browser dialog. The native dialog stays reachable as `window.nativeAlert`.
 */
const ICONS = {
  success: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  error: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 7.5v5.5M12 16.5h.01" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  warning: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 21.5 20h-19Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M12 10v4.5M12 17.4h.01" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 11v5.5M12 7.6h.01" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
};

const TITLES = { success: 'Success', error: 'Something went wrong', warning: 'Check this', info: 'Notice' };

let region = null;

function ensureRegion() {
  if (region && document.body.contains(region)) return region;
  region = document.createElement('div');
  region.className = 'aki-toast-region';
  region.setAttribute('aria-live', 'polite');
  region.setAttribute('aria-relevant', 'additions');
  document.body.appendChild(region);
  return region;
}

/** Guess a toast type from legacy alert() wording. */
export function inferType(message) {
  const m = String(message).toLowerCase();
  if (/(fail|error|unable|could not|couldn't|denied|invalid|not found|expired|unauthori[sz]ed|crash)/.test(m)) return 'error';
  if (/(success|saved|applied|complete|completed|done|updated|deployed|uploaded|created|submitted|copied|downloaded)/.test(m)) return 'success';
  if (/(please|select|choose|required|must|at least|enter|missing|no |not |cannot|can't|first)/.test(m)) return 'warning';
  return 'info';
}

export function toast(message, { type, title, duration } = {}) {
  if (typeof document === 'undefined') return;
  const text = String(message ?? '').trim();
  if (!text) return;
  const kind = type || inferType(text);
  const ms = duration ?? Math.min(9000, Math.max(3800, text.length * 55));

  const el = document.createElement('div');
  el.className = `aki-toast aki-toast--${kind}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');

  const icon = document.createElement('span');
  icon.className = 'aki-toast__icon';
  icon.innerHTML = ICONS[kind];

  const body = document.createElement('div');
  body.className = 'aki-toast__body';
  const head = document.createElement('strong');
  head.textContent = title || TITLES[kind];
  const msg = document.createElement('p');
  msg.textContent = text; // textContent: never interpret server text as HTML
  body.append(head, msg);

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'aki-toast__close';
  close.setAttribute('aria-label', 'Dismiss notification');
  close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

  const bar = document.createElement('span');
  bar.className = 'aki-toast__progress';
  bar.style.animationDuration = `${ms}ms`;

  el.append(icon, body, close, bar);

  const reg = ensureRegion();
  // Keep at most 4 on screen.
  while (reg.children.length >= 4) reg.firstElementChild.remove();
  reg.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));

  let timer = null;
  let remaining = ms;
  let started = Date.now();
  const dismiss = () => {
    clearTimeout(timer);
    el.classList.remove('is-visible');
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 260);
  };
  const start = () => { started = Date.now(); timer = setTimeout(dismiss, remaining); el.classList.remove('is-paused'); };
  const pause = () => { clearTimeout(timer); remaining -= Date.now() - started; el.classList.add('is-paused'); };

  close.addEventListener('click', dismiss);
  el.addEventListener('mouseenter', pause);
  el.addEventListener('mouseleave', start);
  start();
  return dismiss;
}

toast.success = (m, o) => toast(m, { ...o, type: 'success' });
toast.error = (m, o) => toast(m, { ...o, type: 'error' });
toast.warning = (m, o) => toast(m, { ...o, type: 'warning' });
toast.info = (m, o) => toast(m, { ...o, type: 'info' });

export function installAlertShim() {
  if (window.nativeAlert) return;
  window.nativeAlert = window.alert.bind(window);
  window.alert = (message) => { toast(message); };
  window.akiToast = toast;
}
