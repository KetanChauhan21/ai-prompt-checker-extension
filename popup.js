(async function () {
  const $ = (id) => document.getElementById(id);
  const input = $('input');
  const result = $('result');
  const hint = $('hint');

  const style = document.createElement('style');
  style.textContent = PC.CSS;
  document.head.append(style);

  async function activeTabId() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab && tab.id;
  }

  async function fromPage() {
    try {
      const id = await activeTabId();
      const r = await chrome.tabs.sendMessage(id, { type: 'GET_PROMPT' });
      return (r && r.text) || '';
    } catch (e) {
      return null; // not a supported page
    }
  }

  async function toPage(text) {
    try {
      const id = await activeTabId();
      const r = await chrome.tabs.sendMessage(id, { type: 'SET_PROMPT', text: text });
      return !!(r && r.ok);
    } catch (e) {
      return false;
    }
  }

  function check() {
    PC.renderResult(result, input.value, {
      emptyMessage: 'Paste a prompt above, then press Check prompt.',
      applyLabel: 'Send to chat box',
      onApply: toPage
    });
  }

  $('analyze').addEventListener('click', check);
  $('settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
  $('grab').addEventListener('click', async () => {
    const t = await fromPage();
    if (t === null) {
      hint.textContent = 'Open ChatGPT, Claude, Gemini, Copilot and similar sites to read from the chat box.';
    } else if (!t) {
      hint.textContent = 'The chat box is empty. Type something first.';
    } else {
      hint.textContent = '';
      input.value = t;
      check();
    }
  });
  input.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') check();
  });

  // Auto-fill from the current chat box when the popup opens.
  const t = await fromPage();
  if (t) {
    input.value = t;
    check();
  } else {
    input.focus();
    check();
  }
})();
