// HotScheme browser REPL. Talks to the TeaVM-compiled interpreter through
// globalThis.hotschemeEval(source) -> output text (one line per result).
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var transcript = $('transcript'), src = $('src'), hl = $('hl');
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  // ---------------------------------------------------------------- syntax
  var SPECIAL = ('define lambda if cond case else let letrec do begin set! quote and or ' +
    'quit trace-on trace-off send-message').split(' ');
  var REFERENCE = [
    { group: 'Special forms', kw: true, names: ['define', 'lambda', 'if', 'cond', 'case', 'else', 'let', 'letrec', 'do', 'begin', 'set!', 'quote', 'and', 'or'] },
    { group: 'Arithmetic', names: ['+', '-', '*', '/', '<', '>'] },
    { group: 'Lists', names: ['car', 'cdr', 'cons', 'append', 'length', 'reverse', 'map', 'member', 'memq', 'memv', 'list-ref', 'first', 'second', 'rest', 'caar', 'cadr', 'cdar', 'cddr', 'caddr', 'cdddr'] },
    { group: 'Predicates', names: ['null?', 'eq?', 'eqv?', 'equal?', 'number?', 'integer?', 'rational?', 'symbol?', 'string?', 'char?', 'list?', 'vector?', 'procedure?'] },
    { group: 'Strings & characters', names: ['string-append', 'substring', 'string-ref', 'string-set!', 'string->list', 'list->string'] },
    { group: 'Vectors', names: ['vector-length', 'vector-ref', 'vector-set!'] },
    { group: 'Interpreter', names: ['trace-on', 'trace-off', 'quit'] }
  ];
  var BUILTIN = {};
  REFERENCE.forEach(function (g) { if (!g.kw) g.names.forEach(function (n) { BUILTIN[n] = 1; }); });
  var KW = {};
  SPECIAL.forEach(function (n) { KW[n] = 1; });

  var DELIM = '(?=[\\s()\'";`,]|$)';
  var RULES = [
    ['comment', /;[^\n]*/y],
    ['ws', /\s+/y],
    ['str', /"(?:[^"\\]|\\.)*"?/y],
    ['char', /#\\(?:space|newline|[\s\S])/y],
    ['bool', new RegExp('#[tf]' + DELIM, 'y')],
    ['paren', /#\(|[()]/y],
    ['quote', /['`,]/y],
    ['num', new RegExp('[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?' + DELIM, 'y')],
    ['sym', /[^\s()'";`,]+/y],
    ['other', /[\s\S]/y]
  ];

  function tokenize(text) {
    var out = [], i = 0;
    while (i < text.length) {
      for (var r = 0; r < RULES.length; r++) {
        var re = RULES[r][1];
        re.lastIndex = i;
        var m = re.exec(text);
        if (m && m[0].length) {
          var type = RULES[r][0];
          if (type === 'sym') type = KW[m[0]] ? 'kw' : BUILTIN[m[0]] ? 'builtin' : 'sym';
          out.push({ type: type, text: m[0], start: i, end: i + m[0].length });
          i += m[0].length;
          break;
        }
      }
    }
    return out;
  }

  // Pair up parentheses; returns {match: {pos: otherPos}, unmatched: {pos: 1}, depth}.
  function parens(tokens) {
    var stack = [], match = {}, unmatched = {};
    tokens.forEach(function (t) {
      if (t.type !== 'paren') return;
      var pos = t.end - 1;                       // the "(" of "#(" is its last char
      if (t.text !== ')') stack.push(pos);
      else if (stack.length) { var o = stack.pop(); match[o] = pos; match[pos] = o; }
      else unmatched[pos] = 1;
    });
    stack.forEach(function (p) { unmatched[p] = 1; });
    return { match: match, unmatched: unmatched, depth: stack.length, extra: Object.keys(unmatched).length - stack.length };
  }

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function highlight(text, caret) {
    var tokens = tokenize(text), p = parens(tokens), hot = {};
    if (caret != null) {
      var at = p.match[caret - 1] != null ? caret - 1 : p.match[caret] != null ? caret : null;
      if (at != null) { hot[at] = 1; hot[p.match[at]] = 1; }
    }
    var html = tokens.map(function (t) {
      if (t.type === 'ws' || t.type === 'other') return esc(t.text);
      if (t.type === 'paren') {
        var pos = t.end - 1, cls = 't-paren';
        if (hot[pos]) cls += ' t-match';
        else if (p.unmatched[pos]) cls += ' t-unmatched';
        return '<span class="' + cls + '">' + esc(t.text) + '</span>';
      }
      return '<span class="t-' + t.type + '">' + esc(t.text) + '</span>';
    }).join('');
    return { html: html, info: p, tokens: tokens };
  }

  // Split source into top-level forms (each with its text).
  function topLevelForms(text) {
    var tokens = tokenize(text), forms = [], depth = 0, start = null;
    tokens.forEach(function (t) {
      if (t.type === 'ws' || t.type === 'comment') return;
      if (depth === 0 && start === null) start = t.start;
      if (t.type === 'paren') depth += t.text === ')' ? -1 : 1;
      if (t.type === 'quote') return;            // quote prefixes the next datum
      if (depth <= 0 && start !== null) {
        forms.push(text.slice(start, t.end));
        start = null; depth = 0;
      }
    });
    if (start !== null) forms.push(text.slice(start));
    return forms;
  }

  function defineName(form) {
    var m = /^\(\s*define\s+([^\s()'";]+)/.exec(form);
    return m ? m[1] : null;
  }

  // ---------------------------------------------------------------- results
  function classify(line) {
    if (/^HotScheme (internal )?error/.test(line)) return 'error';
    if (line === '#<procedure>') return 'procedure';
    if (line === '#t' || line === '#f') return 'boolean';
    if (/^[+-]?(\d+\.?\d*|\.\d+)(E[+-]?\d+)?$/i.test(line) || line === 'NaN' || /Infinity$/.test(line)) return 'number';
    if (/^\(/.test(line)) return 'list';
    if (/^#\(/.test(line)) return 'vector';
    return 'atom';
  }

  // Parse printed list output like "( 1 ( 2 3 ) a )" into nested arrays.
  function parseList(line) {
    var toks = line.match(/\(|\)|[^\s()]+/g) || [], i = 0;
    function read() {
      var t = toks[i++];
      if (t !== '(') return t;
      var items = [];
      while (i < toks.length && toks[i] !== ')') items.push(read());
      i++;
      return items;
    }
    try { var v = read(); return Array.isArray(v) ? v : null; } catch (e) { return null; }
  }
  function show(v) { return Array.isArray(v) ? '(' + v.map(show).join(' ') + ')' : v; }

  function consDiagram(items) {
    var box = document.createElement('div');
    box.className = 'cons';
    if (!items.length) { box.textContent = "() — the empty list: no cells at all"; return box; }
    var max = 10;
    items.slice(0, max).forEach(function (item, i) {
      var last = i === items.length - 1;
      var wrap = document.createElement('div'); wrap.className = 'cell-wrap';
      var row = document.createElement('div'); row.className = 'cell-row';
      var cell = document.createElement('div'); cell.className = 'cell';
      cell.title = 'cons cell ' + (i + 1) + ': car → ' + show(item) + (last ? ', cdr → ()' : ', cdr → next cell');
      var car = document.createElement('span'); car.className = 'car';
      var cdr = document.createElement('span'); cdr.className = 'cdr' + (last ? ' nil' : '');
      cell.appendChild(car); cell.appendChild(cdr); row.appendChild(cell);
      if (!last) { var a = document.createElement('div'); a.className = 'arrow'; row.appendChild(a); }
      var down = document.createElement('div'); down.className = 'down';
      var val = document.createElement('div'); val.className = 'car-val'; val.textContent = show(item);
      val.title = show(item);
      wrap.appendChild(row); wrap.appendChild(down); wrap.appendChild(val);
      box.appendChild(wrap);
    });
    if (items.length > max) {
      var more = document.createElement('div'); more.className = 'cons-note';
      more.textContent = '… ' + (items.length - max) + ' more';
      box.appendChild(more);
    }
    return box;
  }

  // ---------------------------------------------------------------- definitions
  var defs = [];                       // [{name, source, kind}]
  var saved = store.get('hotscheme-defs', []);

  function recordDefine(name, source, kind) {
    defs = defs.filter(function (d) { return d.name !== name; });
    defs.push({ name: name, source: source, kind: kind });
    saveDefs();
    renderDefs();
  }

  // Keep last visit's definitions saved until they are restored or redefined.
  function saveDefs() {
    var keep = saved.filter(function (s) { return !defs.some(function (d) { return d.name === s.name; }); });
    store.set('hotscheme-defs', keep.concat(defs));
  }

  function renderDefs() {
    var ul = $('defs');
    ul.innerHTML = '';
    defs.slice().reverse().forEach(function (d) {
      var li = document.createElement('li');
      var head = document.createElement('div'); head.className = 'head';
      var name = document.createElement('button'); name.className = 'name'; name.type = 'button';
      name.textContent = d.name; name.title = 'Insert ' + d.name;
      name.addEventListener('click', function () { insertAtCaret(d.name); });
      var kind = document.createElement('span'); kind.className = 'badge kind'; kind.textContent = d.kind;
      head.appendChild(name); head.appendChild(kind);
      var pre = document.createElement('pre'); pre.innerHTML = highlight(d.source).html;
      li.appendChild(head); li.appendChild(pre);
      ul.appendChild(li);
    });
    $('def-count').textContent = defs.length;
    $('defs-empty').hidden = defs.length > 0;
    var pending = saved.filter(function (s) { return !defs.some(function (d) { return d.name === s.name; }); });
    $('restore').hidden = !pending.length;
    $('restore-text').textContent = pending.length + ' definition' + (pending.length === 1 ? '' : 's') + ' from your last visit';
  }

  // ---------------------------------------------------------------- evaluation
  var ready = false;

  function evaluate(code, opts) {
    opts = opts || {};
    code = code.replace(/\s+$/, '');
    if (!code.trim() || !ready) return [];
    var out;
    try { out = globalThis.hotschemeEval(code); }
    catch (e) { out = 'HotScheme internal error: ' + e + '\n'; }
    var lines = out.replace(/\n$/, '').split('\n').filter(function (l, i, a) { return l !== '' || a.length === 1; });
    var forms = topLevelForms(code);

    // Track definitions (result lines line up with top-level forms).
    var aligned = forms.length === lines.length;
    forms.forEach(function (f, i) {
      var name = defineName(f);
      if (!name) return;
      var line = aligned ? lines[i] : null;
      if (aligned ? classify(line) === 'error' : lines.some(function (l) { return classify(l) === 'error'; })) return;
      recordDefine(name, f, line === '#<procedure>' ? 'procedure' : 'value');
    });

    if (!opts.silent) addEntry(code, lines, forms, aligned);
    if (!opts.noHistory) pushHistory(code);
    return lines;
  }

  function addEntry(code, lines, forms, aligned) {
    var entry = document.createElement('div'); entry.className = 'entry';
    var inp = document.createElement('div'); inp.className = 'in';
    var g = document.createElement('span'); g.className = 'glyph'; g.textContent = 'λ›';
    var c = document.createElement('code'); c.innerHTML = highlight(code).html;
    c.title = 'Click to edit again';
    c.addEventListener('click', function () { setSource(code); });
    inp.appendChild(g); inp.appendChild(c); entry.appendChild(inp);

    lines.forEach(function (line, i) {
      var type = classify(line);
      var isDef = aligned && type !== 'error' && defineName(forms[i] || '');
      var row = document.createElement('div');
      row.className = 'result t-' + (isDef ? 'define' : type);
      var val = document.createElement('span'); val.className = 'val';
      val.textContent = line.replace(/^HotScheme (internal )?error: (Exception: )?/, '') || ' ';
      row.appendChild(val);
      var badge = document.createElement('span'); badge.className = 'badge';
      badge.textContent = isDef ? 'defined ' + isDef : type === 'error' ? (/internal/.test(line) ? 'crash' : 'error') : type;
      row.appendChild(badge);
      entry.appendChild(row);
      if (type === 'list') {
        var items = parseList(line);
        if (items) {
          var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'cons-toggle';
          btn.textContent = 'cons cells'; btn.setAttribute('aria-expanded', 'false');
          var diagram = null;
          btn.addEventListener('click', function () {
            if (diagram) { diagram.remove(); diagram = null; btn.setAttribute('aria-expanded', 'false'); return; }
            diagram = consDiagram(items); row.after(diagram); btn.setAttribute('aria-expanded', 'true');
          });
          row.appendChild(btn);
        }
      }
    });
    transcript.appendChild(entry);
    transcript.scrollTop = transcript.scrollHeight;
  }

  // ---------------------------------------------------------------- editor
  var history = store.get('hotscheme-history', []), hIndex = history.length, draft = '';

  function pushHistory(code) {
    if (history[history.length - 1] !== code) history.push(code);
    if (history.length > 200) history = history.slice(-200);
    store.set('hotscheme-history', history);
    hIndex = history.length; draft = '';
  }

  function refresh() {
    var r = highlight(src.value, document.activeElement === src ? src.selectionStart : null);
    hl.innerHTML = r.html + '\n';
    src.style.height = 'auto';
    src.style.height = Math.min(src.scrollHeight, 14 * 16) + 'px';
    hl.scrollTop = src.scrollTop;
    var b = $('balance'), d = r.info.depth, x = r.info.extra;
    if (!src.value.trim()) { b.textContent = ''; b.className = 'balance'; }
    else if (x > 0) { b.textContent = '✕ ' + x + ' extra “)”'; b.className = 'balance bad'; }
    else if (d > 0) { b.textContent = '… ' + d + ' open “(” — Enter adds a line'; b.className = 'balance open'; }
    else { b.textContent = '✓ balanced'; b.className = 'balance ok'; }
    return r.info;
  }

  function setSource(text) {
    src.value = text; src.focus();
    src.selectionStart = src.selectionEnd = text.length;
    refresh();
  }

  function insertAtCaret(text) {
    var s = src.selectionStart, e = src.selectionEnd, v = src.value;
    var before = v.slice(0, s), pad = before && !/[\s(']$/.test(before) ? ' ' : '';
    src.value = before + pad + text + v.slice(e);
    src.focus();
    src.selectionStart = src.selectionEnd = s + pad.length + text.length;
    refresh();
  }

  function submit() {
    var code = src.value;
    if (!code.trim()) return;
    evaluate(code);
    src.value = '';
    refresh();
  }

  src.addEventListener('input', refresh);
  ['keyup', 'click', 'select', 'focus', 'blur'].forEach(function (ev) { src.addEventListener(ev, refresh); });
  src.addEventListener('scroll', function () { hl.scrollTop = src.scrollTop; });

  src.addEventListener('keydown', function (e) {
    var v = src.value, s = src.selectionStart;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); return; }
    if (e.key === 'Enter' && !e.shiftKey) {
      var info = parens(tokenize(v));
      if (info.depth <= 0 && v.trim()) { e.preventDefault(); submit(); return; }
      // Unbalanced: newline with indentation for the current depth.
      e.preventDefault();
      var depthHere = parens(tokenize(v.slice(0, s))).depth;
      document.execCommand('insertText', false, '\n' + '  '.repeat(Math.max(depthHere, 0)));
      return;
    }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); document.execCommand('insertText', false, '  '); return; }
    if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); clearTranscript(); return; }
    if (e.key === 'ArrowUp' && v.lastIndexOf('\n', s - 1) === -1 && hIndex > 0) {
      e.preventDefault();
      if (hIndex === history.length) draft = v;
      hIndex--; setSource(history[hIndex]);
    } else if (e.key === 'ArrowDown' && v.indexOf('\n', s) === -1 && hIndex < history.length) {
      e.preventDefault();
      hIndex++; setSource(hIndex === history.length ? draft : history[hIndex]);
    }
  });

  $('run').addEventListener('click', function () { submit(); src.focus(); });

  function clearTranscript() {
    transcript.innerHTML = '';
    src.focus();
  }
  $('clear').addEventListener('click', clearTranscript);

  // ---------------------------------------------------------------- tour
  var TOUR = [
    { title: 'Hello, parentheses',
      body: '<p>Scheme puts the operator <em>first</em>, inside parentheses. Every expression has a value, and the REPL prints it.</p>',
      snippets: ['(+ 1 2)', '(* 6 7)', '(/ 22 7)', '(+ 1 (* 2 3))'] },
    { title: 'Naming things',
      body: '<p><code>define</code> gives a value a name in the global environment. Watch it appear in the <strong>Definitions</strong> tab.</p>',
      snippets: ['(define answer 42)', '(* answer 2)'] },
    { title: 'Lists',
      body: '<p>Lists are chains of <em>cons cells</em>. <code>car</code> takes the first item and <code>cdr</code> the rest. A quote mark stops a list from being evaluated.</p><p>Click <strong>cons cells</strong> on a list result to see its structure.</p>',
      snippets: ["(car '(a b c))", "(cdr '(a b c))", "(cons 1 '(2 3))", "(append '(1 2) '(3 4))", "'(1 (2 3) (4 (5)))"] },
    { title: 'Making procedures',
      body: '<p><code>lambda</code> creates a procedure. Name it with <code>define</code>, then call it like any built-in.</p>',
      snippets: ['(define square (lambda (x) (* x x)))', '(square 12)'] },
    { title: 'Making decisions',
      body: '<p><code>if</code> picks one of two branches; <code>cond</code> tries clauses in order until one is true.</p>',
      snippets: ["(if (> 3 2) 'yes 'no)",
        "(define sign (lambda (n)\n  (cond ((< n 0) 'negative)\n        ((> n 0) 'positive)\n        (else 'zero))))",
        '(sign -5)', '(sign 0)'] },
    { title: 'Recursion',
      body: '<p>A procedure can call itself. Each call works on a smaller problem until it reaches a base case.</p>',
      snippets: ['(define fact (lambda (n)\n  (if (< n 2)\n      1\n      (* n (fact (- n 1))))))', '(fact 10)',
        "(define count-down (lambda (n)\n  (if (< n 1)\n      '()\n      (cons n (count-down (- n 1))))))", '(count-down 5)'] },
    { title: 'Procedures as values',
      body: '<p>Procedures are ordinary values: pass them to <code>map</code>, or return them from other procedures.</p>',
      snippets: ["(map square '(1 2 3 4 5))",
        '(define compose (lambda (f g)\n  (lambda (x) (f (g x)))))',
        '(define second-item (compose car cdr))', "(second-item '(apple banana cherry))"] },
    { title: 'Local variables and loops',
      body: '<p><code>let</code> binds local names. <code>do</code> loops, updating its variables each step until the test is true.</p>',
      snippets: ['(let ((a 3) (b 4))\n  (+ (* a a) (* b b)))', '(do ((i 0 (+ i 1))\n     (p 1 (* p 2)))\n    ((> i 9) p))'] },
    { title: 'Closures keep state',
      body: '<p>A <code>lambda</code> remembers the variables around it. Here each call to <code>tick</code> updates its own private counter.</p>',
      snippets: ['(define make-counter (lambda ()\n  (let ((n 0))\n    (lambda () (begin (set! n (+ n 1)) n)))))',
        '(define tick (make-counter))', '(tick)', '(tick)', '(tick)'] },
    { title: 'Strings and characters',
      body: '<p>Strings can be joined, sliced, and taken apart into characters. You’re ready to explore. The <strong>Reference</strong> tab lists everything built in.</p>',
      snippets: ['(string-append "Hot" "Scheme")', '(substring "hotscheme" 3 9)', '(string->list "lambda")'] }
  ];
  var step = Math.min(store.get('hotscheme-tour-step', 0), TOUR.length - 1);
  var ranSnippets = {};

  function renderTour() {
    var t = TOUR[step];
    $('tour-step').textContent = 'Step ' + (step + 1) + ' of ' + TOUR.length;
    $('tour-title').textContent = t.title;
    $('tour-body').innerHTML = t.body;
    var dots = $('tour-dots'); dots.innerHTML = '';
    TOUR.forEach(function (lesson, i) {
      var d = document.createElement('button'); d.type = 'button';
      d.className = i === step ? 'here' : i < step ? 'done' : '';
      d.title = (i + 1) + '. ' + lesson.title; d.setAttribute('aria-label', d.title);
      d.addEventListener('click', function () { go(i); });
      dots.appendChild(d);
    });
    var box = $('tour-snippets'); box.innerHTML = '';
    t.snippets.forEach(function (code, i) {
      var key = step + ':' + i;
      var row = document.createElement('div'); row.className = 'snippet' + (ranSnippets[key] ? ' ran' : '');
      var c = document.createElement('code'); c.innerHTML = highlight(code).html;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'go';
      b.textContent = ranSnippets[key] ? 'Again' : 'Run';
      b.addEventListener('click', function () { runSnippet(code, key, row, b); });
      row.appendChild(c); row.appendChild(b);
      box.appendChild(row);
    });
    $('tour-prev').disabled = step === 0;
    $('tour-next').textContent = step === TOUR.length - 1 ? 'Start over' : 'Next →';
  }

  function runSnippet(code, key, row, btn) {
    evaluate(code);
    ranSnippets[key] = 1;
    row.classList.add('ran'); btn.textContent = 'Again';
  }

  function go(i) {
    step = (i + TOUR.length) % TOUR.length;
    store.set('hotscheme-tour-step', step);
    renderTour();
  }
  $('tour-prev').addEventListener('click', function () { go(step - 1); });
  $('tour-next').addEventListener('click', function () { go(step + 1); });
  $('tour-all').addEventListener('click', function () {
    var rows = $('tour-snippets').children;
    TOUR[step].snippets.forEach(function (code, i) {
      runSnippet(code, step + ':' + i, rows[i], rows[i].querySelector('button'));
    });
  });

  // ---------------------------------------------------------------- tabs
  var tabs = ['tour', 'ex', 'defs', 'ref'];
  function selectTab(name) {
    tabs.forEach(function (t) {
      $('tab-' + t).setAttribute('aria-selected', t === name ? 'true' : 'false');
      $('tab-' + t).tabIndex = t === name ? 0 : -1;
      $('panel-' + t).hidden = t !== name;
    });
  }
  tabs.forEach(function (t, i) {
    var el = $('tab-' + t);
    el.addEventListener('click', function () { selectTab(t); });
    el.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      var next = tabs[(i + d + tabs.length) % tabs.length];
      selectTab(next); $('tab-' + next).focus();
    });
  });

  // ---------------------------------------------------------------- examples
  (function renderExamples() {
    var all = globalThis.HOTSCHEME_EXAMPLES || [];
    var tags = ['All'];
    all.forEach(function (ex) { if (tags.indexOf(ex.tag) < 0) tags.push(ex.tag); });
    var current = 'All';
    var filters = $('ex-filters'), list = $('examples');

    function draw() {
      filters.innerHTML = '';
      tags.forEach(function (t) {
        var b = document.createElement('button'); b.type = 'button';
        b.className = 'chip' + (t === current ? ' on' : '');
        b.setAttribute('aria-pressed', t === current ? 'true' : 'false');
        b.textContent = t;
        b.addEventListener('click', function () { current = t; draw(); });
        filters.appendChild(b);
      });
      list.innerHTML = '';
      all.filter(function (ex) { return current === 'All' || ex.tag === current; }).forEach(function (ex) {
        var card = document.createElement('article'); card.className = 'example';
        var head = document.createElement('div'); head.className = 'ex-head';
        var h = document.createElement('h3'); h.textContent = ex.title;
        var tag = document.createElement('span'); tag.className = 'badge'; tag.textContent = ex.tag;
        head.appendChild(h); head.appendChild(tag);
        var p = document.createElement('p'); p.className = 'ex-blurb'; p.textContent = ex.blurb;
        var pre = document.createElement('pre'); pre.className = 'ex-code';
        pre.innerHTML = highlight(ex.code).html;
        var lines = ex.code.split('\n').length;
        if (lines > 7) {
          pre.classList.add('folded');
          pre.title = 'Click to show all ' + lines + ' lines';
          pre.addEventListener('click', function () { pre.classList.remove('folded'); pre.title = ''; });
        }
        var actions = document.createElement('div'); actions.className = 'ex-actions';
        var run = document.createElement('button'); run.type = 'button'; run.className = 'go'; run.textContent = 'Run';
        run.addEventListener('click', function () { evaluate(ex.code); run.textContent = 'Run again'; });
        var edit = document.createElement('button'); edit.type = 'button'; edit.className = 'ghost';
        edit.textContent = 'Open in editor';
        edit.addEventListener('click', function () { setSource(ex.code); });
        actions.appendChild(run); actions.appendChild(edit);
        card.appendChild(head); card.appendChild(p); card.appendChild(pre); card.appendChild(actions);
        list.appendChild(card);
      });
    }
    draw();
  })();

  // ---------------------------------------------------------------- reference
  (function renderReference() {
    var ref = $('ref');
    REFERENCE.forEach(function (g) {
      var sec = document.createElement('div'); sec.className = 'ref-group';
      var h = document.createElement('h3'); h.textContent = g.group; sec.appendChild(h);
      var chips = document.createElement('div'); chips.className = 'chips';
      g.names.forEach(function (n) {
        var b = document.createElement('button'); b.type = 'button';
        b.className = 'chip' + (g.kw ? ' kw' : ''); b.textContent = n; b.title = 'Insert ' + n;
        b.addEventListener('click', function () { insertAtCaret(n); });
        chips.appendChild(b);
      });
      sec.appendChild(chips); ref.appendChild(sec);
    });
  })();

  // ---------------------------------------------------------------- theme
  $('theme').addEventListener('click', function () {
    var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    localStorage.setItem('hotscheme-theme', t);
  });

  // ---------------------------------------------------------------- restore
  $('restore-btn').addEventListener('click', function () {
    var pending = saved.filter(function (s) { return !defs.some(function (d) { return d.name === s.name; }); });
    pending.forEach(function (d) { evaluate(d.source, { silent: true, noHistory: true }); });
    saved = [];
    renderDefs();
    var note = document.createElement('div'); note.className = 'welcome';
    note.textContent = 'Restored ' + pending.length + ' definition' + (pending.length === 1 ? '' : 's') + ': ' +
      pending.map(function (d) { return d.name; }).join(', ');
    transcript.appendChild(note);
  });

  // ---------------------------------------------------------------- start
  function welcome() {
    var w = document.createElement('div'); w.className = 'welcome';
    w.innerHTML = '<strong>Welcome to HotScheme.</strong> Type an expression below and press Enter, ' +
      'take the <button type="button" class="linkish" data-tab="tour">guided tour</button>, ' +
      'or try one of the <button type="button" class="linkish" data-tab="ex">example programs</button>.';
    w.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        selectTab(b.dataset.tab);
        document.querySelector('.side').scrollIntoView({ behavior: 'smooth', block: 'start' });
        $('tab-' + b.dataset.tab).focus({ preventScroll: true });
      });
    });
    transcript.appendChild(w);
  }

  try {
    globalThis.hotschemeMain([]);
    ready = typeof globalThis.hotschemeEval === 'function';
  } catch (e) { ready = false; }
  $('status').textContent = ready ? 'Interpreter ready' : 'The interpreter failed to load';
  $('status-dot').className = 'dot ' + (ready ? 'ready' : 'fail');

  welcome();
  renderTour();
  renderDefs();
  refresh();
  src.focus();
})();
