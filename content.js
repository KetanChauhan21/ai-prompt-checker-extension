/* Prompt Checker – content script. Adds a "Check prompt" button on AI chat sites. */
(() => {
  if (window.__promptCheckerLoaded) return;
  window.__promptCheckerLoaded = true;

  const SELECTORS = [
    '#prompt-textarea',
    'div.ProseMirror[contenteditable="true"]',
    'rich-textarea .ql-editor',
    'div[contenteditable="true"][role="textbox"]',
    'textarea#userInput',
    'textarea#chat-input',
    'textarea',
    'div[contenteditable="true"]'
  ];

  let lastEditable = null;

  const isEditable = (el) =>
    !!el && (el.tagName === 'TEXTAREA' ||
      (el.tagName === 'INPUT' && ['text', 'search', ''].includes(el.type)) ||
      el.isContentEditable);

  const editingHost = (el) => {
    while (el && el.parentElement && el.parentElement.isContentEditable) el = el.parentElement;
    return el;
  };

  const visible = (el) => !!(el && el.getClientRects().length);

  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (isEditable(t)) lastEditable = editingHost(t);
  }, true);

  function findInput() {
    if (lastEditable && document.contains(lastEditable) && visible(lastEditable)) return lastEditable;
    for (const sel of SELECTORS) {
      const found = Array.from(document.querySelectorAll(sel)).find(visible);
      if (found) return found;
    }
    return null;
  }

  function getText(el) {
    if (!el) return '';
    return (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' ? el.value : el.innerText || '').trim();
  }

  function setText(el, text) {
    if (!el) return false;
    el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, text);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
    let ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (e) { ok = false; }
    if (!ok) {
      el.textContent = text;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    }
    return true;
  }

  /* ---------- floating UI inside a shadow root so site styles cannot break it ---------- */
  const host = document.createElement('div');
  host.id = 'prompt-checker-host';
  host.style.cssText = 'all:initial;position:fixed;right:18px;bottom:18px;z-index:2147483647;';
  const root = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = PC.CSS + `
.pc-fab{display:flex;align-items:center;gap:7px;padding:9px 14px;border:0;border-radius:8px;background:#17202a;color:#fff;font:600 13px "Segoe UI Variable","Segoe UI",system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.3)}
.pc-fab:hover{background:#0f766e}
.pc-fab:focus-visible{outline:2px solid #2dd4bf;outline-offset:2px}
.pc-panel{position:absolute;right:0;bottom:50px;width:380px;max-width:calc(100vw - 36px);max-height:75vh;overflow:auto;background:var(--bg);border:1px solid var(--line);border-radius:10px;box-shadow:0 12px 36px rgba(0,0,0,.3);padding:12px 14px}
.pc-panel[hidden]{display:none}
.pc-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.pc-top h2{font-size:15px;margin:0;font-weight:700}
.pc-top div{display:flex;gap:2px}
.pc-x{border:0;background:none;color:var(--muted);cursor:pointer;font-size:16px;padding:4px 8px;border-radius:6px}
.pc-x:hover{background:var(--soft);color:var(--fg)}
`;

  const wrap = PC.h('div', { class: 'pc' });
  const fab = PC.h('button', { class: 'pc-fab', title: 'Check my prompt (Alt+P)' }, '✓ Check prompt');
  const body = PC.h('div', {});
  const refresh = PC.h('button', { class: 'pc-x', title: 'Check again', 'aria-label': 'Check again', text: '↻' });
  const close = PC.h('button', { class: 'pc-x', title: 'Close', 'aria-label': 'Close', text: '✕' });
  const panel = PC.h('div', { class: 'pc-panel', hidden: '' },
    PC.h('div', { class: 'pc-top' }, PC.h('h2', { text: 'Prompt Checker' }), PC.h('div', {}, refresh, close)),
    body);
  wrap.append(panel, fab);
  root.append(style, wrap);

  function check() {
    const el = findInput();
    PC.renderResult(body, el ? getText(el) : '', {
      emptyMessage: 'Type your prompt in the chat box first, then press ↻ to check it.',
      applyLabel: 'Use improved prompt',
      onApply: (t) => setText(findInput(), t)
    });
  }

  function toggle(force) {
    const show = force !== undefined ? force : panel.hidden;
    panel.hidden = !show;
    if (show) check();
  }

  fab.addEventListener('mousedown', (e) => e.preventDefault());
  fab.addEventListener('click', () => toggle());
  refresh.addEventListener('click', check);
  close.addEventListener('click', () => toggle(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) toggle(false);
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'p') { e.preventDefault(); toggle(); }
  });

  document.documentElement.append(host);

  /* popup <-> page bridge */
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg) return;
    if (msg.type === 'GET_PROMPT') {
      const el = findInput();
      sendResponse({ ok: true, text: el ? getText(el) : '' });
    } else if (msg.type === 'SET_PROMPT') {
      sendResponse({ ok: setText(findInput(), msg.text) });
    }
  });
})();
