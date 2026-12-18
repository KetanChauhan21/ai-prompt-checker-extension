/* Prompt Checker – local analyzer.
   Runs fully inside your browser. Nothing is sent anywhere. */
(function (g) {
  const PC = (g.PC = g.PC || {});

  const RX = {
    task: /\b(write|create|generate|explain|summari[sz]e|list|compare|analy[sz]e|translate|fix|debug|build|design|draft|review|suggest|give|make|plan|describe|convert|rewrite|improve|optimi[sz]e|calculate|solve|outline|teach|show|find|recommend|brainstorm|extract|classify|refactor|implement|define|identify|evaluate|prepare|produce|develop|propose|critique|proofread|edit|simplify|rank|predict|tell me|help me)\b/i,
    question: /^(how|what|why|when|where|which|who|can|could|should|is|are|do|does)\b|\?\s*$/i,
    vague: /\b(something|stuff|things?|etc|whatever|good|nice|great|some)\b/gi,
    context: /\b(because|context|background|i am|i'm|i have|i need|my|we are|our|for a|for an|for my|so that|goal|purpose|currently|working on|project|situation|scenario|based on)\b/i,
    role: /\b(act as|you are|you're an?|pretend (to be|you)|imagine you|take the role|behave (as|like)|as an? (expert|professional|senior|experienced|teacher|developer|engineer|writer|consultant|coach|tutor|analyst|designer|doctor|lawyer|marketer))\b/i,
    format: /\b(format|bullets?|bullet points?|table|json|csv|xml|yaml|markdown|step[- ]by[- ]step|steps|paragraphs?|sentences?|\d+\s*words?|headings?|numbered|code block|outline|in a list|short|brief|concise|detailed|summary)\b/i,
    constraints: /\b(must|should|do not|don't|dont|avoid|only|limit|at most|at least|no more than|maximum|minimum|under \d+|within|without|exactly|make sure|ensure|never|always)\b/i,
    audience: /\b(tone|audience|beginners?|expert|professional|casual|formal|friendly|simple terms|simply|eli5|kids?|children|students?|non-technical|technical|persuasive|humorous|polite)\b/i,
    example: /\b(example|for instance|e\.g\.|such as|like this|sample|input:|output:)\b|```/i
  };

  const CHECKS = [
    {
      id: 'task', label: 'Clear task', weight: 20,
      tip: 'Start with a clear action: “Write…”, “Explain…”, “Compare…”, “Summarize…”.',
      test: (t) => (RX.task.test(t) ? 1 : RX.question.test(t) ? 0.7 : 0)
    },
    {
      id: 'detail', label: 'Enough detail', weight: 20,
      tip: 'Add specifics: the topic, the goal, and what a good answer looks like. Avoid vague words like “something” or “good”.',
      test: (t, s) => {
        let v = s.words < 4 ? 0 : s.words < 7 ? 0.25 : s.words < 12 ? 0.55 : s.words < 20 ? 0.8 : 1;
        const vague = (t.match(RX.vague) || []).length;
        if (vague) v = Math.max(0, v - 0.2 * vague);
        return v;
      }
    },
    {
      id: 'context', label: 'Context', weight: 15,
      tip: 'Say who the answer is for and why you need it. Background helps the AI choose the right level.',
      test: (t) => (RX.context.test(t) ? 1 : 0)
    },
    {
      id: 'format', label: 'Output format', weight: 15,
      tip: 'Tell the AI how to answer: bullet points, a table, steps, JSON, “under 150 words”…',
      test: (t) => (RX.format.test(t) ? 1 : 0)
    },
    {
      id: 'role', label: 'Role', weight: 10,
      tip: 'Give the AI a role, e.g. “Act as a senior Python developer.”',
      test: (t) => (RX.role.test(t) ? 1 : 0)
    },
    {
      id: 'constraints', label: 'Rules and limits', weight: 10,
      tip: 'Add limits: length, things to avoid, must-have points.',
      test: (t) => (RX.constraints.test(t) ? 1 : 0)
    },
    {
      id: 'audience', label: 'Audience or tone', weight: 5,
      tip: 'Name the audience or tone: beginner, formal, friendly, technical…',
      test: (t) => (RX.audience.test(t) ? 1 : 0)
    },
    {
      id: 'example', label: 'Example', weight: 5,
      tip: 'An example of what you want (“for example…”) improves accuracy a lot.',
      test: (t) => (RX.example.test(t) ? 1 : 0)
    }
  ];

  PC.analyze = function (input) {
    const text = String(input == null ? '' : input).trim();
    if (!text) return { empty: true, score: 0, level: 'bad', verdict: '', checks: [], words: 0 };
    const stats = { words: text.split(/\s+/).filter(Boolean).length };
    let total = 0;
    const checks = CHECKS.map((c) => {
      const s = Math.max(0, Math.min(1, c.test(text, stats)));
      total += s * c.weight;
      return { id: c.id, label: c.label, weight: c.weight, tip: c.tip, score: s };
    });
    const score = Math.round(total);
    const level = score >= 75 ? 'good' : score >= 50 ? 'ok' : 'bad';
    const verdict = level === 'good' ? 'Good prompt' : level === 'ok' ? 'Okay – can be better' : 'Needs improvement';
    return { empty: false, score, level, verdict, checks, words: stats.words };
  };

  /* ---------- rule-based rewrite ---------- */

  function cleanup(raw) {
    let t = String(raw).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    const fixes = [
      [/\b(plz|pls)\b/gi, 'please'], [/\bu\b(?!\.)/g, 'you'], [/\bur\b/gi, 'your'],
      [/\bdont\b/gi, "don't"], [/\bcant\b/gi, "can't"], [/\bwont\b/gi, "won't"],
      [/\bim\b/g, "I'm"], [/\bi\b(?!\.)/g, 'I'], [/\bpromt(s?)\b/gi, 'prompt$1'],
      [/\bteh\b/gi, 'the'], [/\bwat\b/gi, 'what'], [/\bhw\b/gi, 'how']
    ];
    fixes.forEach(([rx, to]) => { t = t.replace(rx, to); });
    t = t.charAt(0).toUpperCase() + t.slice(1);
    if (!/[.?!:;)"'\]`]$/.test(t)) t += /^(how|what|why|when|where|which|who|can|could|should|is|are|do|does)\b/i.test(t) ? '?' : '.';
    return t;
  }

  const KINDS = {
    code: {
      rx: /\b(code|function|script|bug|debug|api|program|sql|python|javascript|typescript|java|html|css|react|regex|algorithm|refactor)\b/i,
      role: 'a senior software engineer',
      format: 'Give the code in a code block, then a short explanation of how it works.'
    },
    message: {
      rx: /\b(email|e-mail|letter|message|resume|cv|cover letter|linkedin|reply)\b/i,
      role: 'a professional writer and communication expert',
      format: 'Write a ready-to-send version with a subject line (if it is an email), greeting, body and closing.'
    },
    compare: {
      rx: /\b(compare|versus|vs\.?|difference|pros and cons)\b/i,
      role: 'an objective analyst',
      format: 'Show the comparison in a table, then give a short recommendation.'
    },
    summary: {
      rx: /\b(summari[sz]e|summary|tl;dr|key points)\b/i,
      role: 'an expert editor',
      format: 'Give 3–5 bullet points, then a one-line takeaway.'
    },
    learn: {
      rx: /\b(explain|teach|learn|understand|what is|what are|how does|how do)\b/i,
      role: 'a patient teacher',
      format: 'Explain step by step in simple language and include one real-world example.'
    },
    marketing: {
      rx: /\b(marketing|advert|ad copy|seo|social media|campaign|slogan|brand)\b/i,
      role: 'an experienced marketing strategist',
      format: 'Give 3 options, each with a short reason why it works.'
    },
    translate: {
      rx: /\b(translate|translation)\b/i,
      role: 'a professional translator',
      format: 'Give the translation first, then notes on any tone or meaning differences.'
    },
    data: {
      rx: /\b(data|excel|spreadsheet|dataset|chart|statistics|analy[sz]e)\b/i,
      role: 'a data analyst',
      format: 'Show the key findings as bullet points, then list the steps you used.'
    },
    other: {
      rx: /.*/,
      role: 'a knowledgeable expert on this topic',
      format: 'Use clear headings and bullet points. Keep it easy to scan.'
    }
  };

  function detectKind(t) {
    for (const k of Object.keys(KINDS)) if (KINDS[k].rx.test(t)) return KINDS[k];
    return KINDS.other;
  }

  PC.improveLocal = function (raw, res) {
    const text = cleanup(raw || '');
    if (!String(raw || '').trim()) return '';
    res = res || PC.analyze(raw);
    const low = (id) => res.checks.find((c) => c.id === id).score < 0.5;
    const kind = detectKind(text);
    const need = {
      role: low('role'), context: low('context'), format: low('format'),
      rules: low('constraints'), tone: low('audience')
    };
    const count = Object.values(need).filter(Boolean).length;
    const out = [];
    if (need.role) out.push('Act as ' + kind.role + '.');
    out.push((count >= 2 ? 'Task: ' : '') + text);
    if (need.context) out.push('Context: [Who is this for, and why do you need it? Add any background the AI should know.]');
    if (need.tone) out.push('Audience and tone: [e.g. beginner-friendly, professional, casual].');
    if (need.format) out.push('Output format: ' + kind.format);
    if (need.rules) {
      out.push('Requirements:\n- Be accurate and specific. If you are not sure, say so instead of guessing.\n- Keep it concise, with no filler.\n- [Add limits, e.g. maximum length or things to avoid.]');
    }
    if (count) out.push('If anything is unclear, ask me clarifying questions before you answer.');
    return out.join('\n\n');
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
