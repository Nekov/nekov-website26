// How the questionnaire talks to its backend: the real HTTP API. The shareable test copy replaces this file
// with transport.demo.js (same two exports, runs in the browser, sends and stores nothing).
export async function api(method, path, body) {
  try {
    const r = await fetch('/api/apply' + (path.includes('?') ? path : path.replace(/\/?$/, '/')), { method, headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) });
    let data = null; try { data = await r.json(); } catch {}
    return { ok: r.ok, status: r.status, data };
  } catch { return { ok: false, status: 0, data: null }; }
}

export const sendEvent = (type, stepKey) => {
  fetch('/api/apply/event/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ type, stepKey }), keepalive: true }).catch(() => {});
};
