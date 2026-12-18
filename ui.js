/* Prompt Checker – shared UI (used by the popup and the on-page panel). */
(function (g) {
  const PC = (g.PC = g.PC || {});

  PC.CSS = `
.pc,.pc *{box-sizing:border-box}
.pc{--bg:#ffffff;--fg:#17202a;--muted:#5f6b76;--line:#d9dee3;--soft:#f2f5f4;--brand:#0f766e;--good:#0f7b4a;--ok:#a8630a;--bad:#b8372b;
  color:var(--fg);font:14px/1.5 "Segoe UI Variable","Segoe UI",system-ui,-apple-system,Roboto,sans-serif}
@media (prefers-color-scheme:dark){.pc{--bg:#161b20;--fg:#e6ebef;--muted:#9aa7b2;--line:#2c353d;--soft:#1e252b;--brand:#2dd4bf;--good:#4ade80;--ok:#fbbf24;--bad:#f87171}}
.pc-muted{color:var(--muted);margin:10px 0}
.pc-summary{display:flex;align-items:center;gap:14px;padding:10px 12px;margin:10px 0;background:var(--soft);border-left:4px solid var(--line);border-radius:4px}
.pc-summary.good{border-left-color:var(--good)}.pc-summary.ok{border-left-color:var(--ok)}.pc-summary.bad{border-left-color:var(--bad)}
.pc-num{font-size:32px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
.pc-num small{font-size:12px;font-weight:500;color:var(--muted);margin-left:2px}
.pc-summary.good .pc-num,.pc-summary.good .pc-verdict{color:var(--good)}
.pc-summary.ok .pc-num,.pc-summary.ok .pc-verdict{color:var(--ok)}
.pc-summary.bad .pc-num,.pc-summary.bad .pc-verdict{color:var(--bad)}
.pc-summary>div:last-child{flex:1;min-width:0}
.pc-verdict{font-weight:600;margin-bottom:6px}
.pc-bar{height:6px;background:var(--line);border-radius:3px;overflow:hidden}
.pc-bar span{display:block;height:100%;background:currentColor}
.pc-summary.good .pc-bar{color:var(--good)}.pc-summary.ok .pc-bar{color:var(--ok)}.pc-summary.bad .pc-bar{color:var(--bad)}
.pc-checks{list-style:none;margin:0 0 6px;padding:0;display:grid;gap:7px}
.pc-checks li{display:flex;gap:9px;align-items:flex-start;font-size:13px}
.pc-ico{width:18px;height:18px;border-radius:3px;flex:none;display:grid;place-items:center;font-size:11px;font-weight:700;color:#fff;margin-top:1px}
.pc-ico.good{background:var(--good)}.pc-ico.ok{background:var(--ok)}.pc-ico.bad{background:var(--bad)}
.pc-tip{display:block;color:var(--muted);font-size:12px}
.pc-label{display:block;font-weight:600;margin:12px 0 6px}
.pc-in,.pc-out{width:100%;border:1px solid var(--line);border-radius:6px;padding:9px 10px;background:var(--bg);color:var(--fg);resize:vertical}
.pc-in{font:inherit;min-height:96px}
.pc-out{font:12.5px/1.55 ui-monospace,"Cascadia Mono",Consolas,Menlo,monospace;min-height:150px}
.pc-in:focus,.pc-out:focus,.pc-btn:focus-visible{outline:2px solid var(--brand);outline-offset:1px}
.pc-btn{border:1px solid var(--line);background:var(--bg);color:var(--fg);padding:7px 12px;border-radius:6px;cursor:pointer;font:inherit;font-size:13px}
.pc-btn:hover{background:var(--soft)}
.pc-btn.primary{background:var(--brand);border-color:var(--brand);color:#fff}
.pc-btn.primary:hover{filter:brightness(1.08)}
@media (prefers-color-scheme:dark){.pc-btn.primary{color:#06231f}}
.pc-btn:disabled{opacity:.6;cursor:default}
.pc-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.pc-status{min-height:18px;margin-top:8px;font-size:12px;color:var(--muted)}
.pc-status a{color:var(--brand);cursor:pointer;text-decoration:underline}
`;

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    });
    kids.flat().forEach((kid) => {
      if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    });
    return el;
  }
  PC.h = h;

  /* Renders the score, checklist and improved prompt into `container`.
     opts: { onApply(text) -> bool|Promise<bool>, applyLabel, emptyMessage } */
  PC.renderResult = function (container, text, opts) {
    opts = opts || {};
    container.textContent = '';
    const res = PC.analyze(text);
    if (res.empty) {
      container.append(h('p', { class: 'pc-muted', text: opts.emptyMessage || 'Type or paste a prompt, then check it.' }));
      return res;
    }

    const bar = h('div', { class: 'pc-bar' }, h('span'));
    bar.firstChild.style.width = res.score + '%';
    container.append(
      h('div', { class: 'pc-summary ' + res.level },
        h('div', { class: 'pc-num' }, String(res.score), h('small', { text: '/100' })),
        h('div', {}, h('div', { class: 'pc-verdict', text: res.verdict }), bar))
    );

    const list = h('ul', { class: 'pc-checks' });
    res.checks.forEach((c) => {
      const lvl = c.score >= 0.75 ? 'good' : c.score >= 0.35 ? 'ok' : 'bad';
      const icon = lvl === 'good' ? '✓' : lvl === 'ok' ? '~' : '✕';
      list.append(
        h('li', {},
          h('span', { class: 'pc-ico ' + lvl, text: icon }),
          h('span', {}, h('strong', { text: c.label }),
            lvl === 'good' ? null : h('span', { class: 'pc-tip', text: c.tip })))
      );
    });
    container.append(list);

    const out = h('textarea', { class: 'pc-out', rows: '9', spellcheck: 'false' });
    out.value = PC.improveLocal(text, res);
    const status = h('div', { class: 'pc-status' });
    const say = (m) => { status.textContent = m; };

    container.append(
      h('label', { class: 'pc-label', text: res.level === 'good' ? 'Polished version (optional)' : 'Improved prompt – edit it if you like' }),
      out
    );

    const actions = h('div', { class: 'pc-actions' });

    if (opts.onApply) {
      const apply = h('button', { class: 'pc-btn primary', text: opts.applyLabel || 'Use improved prompt' });
      apply.addEventListener('click', async () => {
        let ok = false;
        try { ok = await opts.onApply(out.value); } catch (e) { ok = false; }
        say(ok ? 'Done. The improved prompt is in the chat box.' : 'Could not reach the chat box. Use Copy and paste it instead.');
      });
      actions.append(apply);
    }

    const copy = h('button', { class: 'pc-btn', text: 'Copy' });
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(out.value); }
      catch (e) { out.select(); document.execCommand('copy'); }
      say('Copied to clipboard.');
    });
    actions.append(copy);

    const ai = h('button', { class: 'pc-btn', text: '✨ Improve with AI' });
    ai.addEventListener('click', async () => {
      ai.disabled = true;
      ai.textContent = 'Improving…';
      say('');
      try {
        const r = await chrome.runtime.sendMessage({ type: 'AI_IMPROVE', text: text });
        if (r && r.ok) {
          out.value = r.text;
          say('AI version is ready above.');
        } else if (r && r.error === 'NO_KEY') {
          status.textContent = '';
          status.append('Add an API key to use this. ',
            h('a', { text: 'Open settings', onclick: () => chrome.runtime.sendMessage({ type: 'OPEN_OPTIONS' }) }));
        } else {
          say((r && r.error) || 'Something went wrong. Try again.');
        }
      } catch (e) {
        say('Could not reach the extension. Reload the page and try again.');
      } finally {
        ai.disabled = false;
        ai.textContent = '✨ Improve with AI';
      }
    });
    actions.append(ai);

    container.append(actions, status);
    return res;
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
