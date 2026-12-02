/* ==========================================================
   CPA 计算科目战略 · 应用逻辑
   纯静态 · 零依赖 · 原生 JS
   ========================================================== */
(function () {
  'use strict';

  /* ---------------- 数据合并 ---------------- */
  var SUBJECTS = [window.DATA_ACC, window.DATA_FIN, window.DATA_TAX];
  var ALL = [];
  SUBJECTS.forEach(function (s) {
    s.topics.forEach(function (t) {
      t.subject = s.id;
      t.accent = s.accent;
      t.subjectName = s.name;
      ALL.push(t);
    });
  });
  var PLAN = window.DATA_PLAN;

  /* ---------------- 本地存储 ---------------- */
  var K_PROG = 'cpa_calc_progress_v1';
  var K_WRONG = 'cpa_calc_wrong_v1';
  var K_READ = 'cpa_calc_read_v1';
  var K_AUTH = 'cpa_calc_auth_v1';
  var K_NOTICE = 'cpa_calc_notice_v1';

  /* ---------------- 门禁 ---------------- */
  var U_HASH = 'ywrfq2';
  var P_HASH = '1b531wb';
  function hash(s) {
    var x = 5381;
    for (var i = 0; i < s.length; i++) { x = (((x << 5) + x) + s.charCodeAt(i)) >>> 0; }
    return x.toString(36);
  }
  var bound = false;

  function load(k, def) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; }
    catch (e) { return def; }
  }
  function save(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  var PROG = load(K_PROG, {});      // {topicId:1} 已掌握
  var WRONG = load(K_WRONG, {});    // {caseKey:1} 错题
  var READ = load(K_READ, {});      // {topicId:1} 已读

  /* ---------------- 工具 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function stars(n) {
    var s = '';
    for (var i = 0; i < 5; i++) s += i < n ? '★' : '☆';
    return s;
  }
  function caseKey(t, i) { return t.id + '#' + i; }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function totalCases() {
    var n = 0;
    ALL.forEach(function (t) { n += (t.cases || []).length; });
    return n;
  }
  function allCases() {
    var arr = [];
    ALL.forEach(function (t) {
      (t.cases || []).forEach(function (c, i) {
        arr.push({ t: t, c: c, i: i, key: caseKey(t, i) });
      });
    });
    return arr;
  }
  function totalFormulas() {
    var n = 0;
    ALL.forEach(function (t) { n += (t.formulas || []).length; });
    return n;
  }

  /* ---------------- 进度条 ---------------- */
  function updateMiniProgress() {
    var done = Object.keys(PROG).length;
    var node = $('#progMini');
    if (node) node.textContent = '已掌握 ' + done + ' / ' + ALL.length;
  }

  /* ---------------- 首页 ---------------- */
  function renderHome() {
    var h = PLAN.hero;
    var out = '';

    out += '<section class="hero">';
    out += '<h1>' + h.title + '</h1>';
    out += '<p class="sub">' + h.sub + '</p>';
    out += '<p class="dash">' + h.dash + '</p>';
    out += '<div class="meta">';
    h.meta.forEach(function (m) { out += '<span class="chip">' + m + '</span>'; });
    out += '</div></section>';

    /* 统计 */
    out += '<div class="stats">';
    out += '<div class="stat a"><div class="n">' + ALL.filter(function (t) { return t.subject === 'accounting'; }).length + '</div><div class="l">会计计算专题</div></div>';
    out += '<div class="stat f"><div class="n">' + ALL.filter(function (t) { return t.subject === 'finance'; }).length + '</div><div class="l">财管计算专题</div></div>';
    out += '<div class="stat t"><div class="n">' + ALL.filter(function (t) { return t.subject === 'tax'; }).length + '</div><div class="l">税法计算专题</div></div>';
    out += '<div class="stat g"><div class="n">' + totalCases() + '</div><div class="l">真题分步全解</div></div>';
    out += '</div>';

    /* 三科定位 */
    out += '<section class="sec"><div class="sec-h"><h2>三门计算型科目，在整盘棋里的位置</h2>';
    out += '<span class="hint">选错顺序，多花一年</span></div>';
    out += '<div class="grid g3">';
    PLAN.position.forEach(function (p) {
      out += '<div class="mod ' + p.accent + '" data-go="#/subject/' + p.id + '">';
      out += '<div class="m-tag">' + p.role + '</div>';
      out += '<h3>' + p.name + '</h3>';
      out += '<p>' + p.why + '</p>';
      out += '<div class="m-foot"><span>难度 <b>' + p.difficulty + '</b></span><span>' + p.hours + '</span></div>';
      out += '<div class="m-foot"><span>' + p.calcShare + '</span></div>';
      out += '</div>';
    });
    out += '</div></section>';

    /* 两年路线 */
    out += '<section class="sec"><div class="sec-h"><h2>两年拿下：主线路线</h2>';
    out += '<span class="hint">先地基，再放大，最后攻独立战场</span></div>';
    out += '<div class="road">';
    PLAN.roadmap.forEach(function (r) {
      out += '<div class="road-item"><div class="y">' + r.year + '</div>';
      out += '<h4>' + r.phase + '</h4>';
      out += '<p>' + r.why + '</p>';
      out += '<p style="margin-top:6px;color:var(--txt-3);font-size:12.5px">' + r.detail + '</p>';
      out += '<div class="tags">';
      r.tags.forEach(function (x) { out += '<span class="chip">' + x + '</span>'; });
      out += '</div></div>';
    });
    out += '</div>';
    out += '<div class="btn-row"><a class="btn primary" href="#/plan">看完整两年战略 →</a>';
    out += '<a class="btn" href="#/cases">直接进真题全解</a></div>';
    out += '</section>';

    /* 怎么用这个站 */
    out += '<section class="sec"><div class="sec-h"><h2>这个站怎么用</h2></div>';
    out += '<div class="grid g2">';
    out += '<div class="mod"><div class="m-tag">第一步 · 理解</div><h3>读「计算专题」</h3><p>每个专题按「本质 → 计算逻辑链 → 公式 → 记忆锚点 → 陷阱」五段展开。先看懂「为什么这么算」，再动手。</p><div class="m-foot"><span>共 <b>' + ALL.length + '</b> 个专题</span></div></div>';
    out += '<div class="mod"><div class="m-tag">第二步 · 拆解</div><h3>看「真题全解」</h3><p>每道题的每一步都标注「为什么这么做」。不是给你答案，是给你「拿到新题时的思考顺序」。</p><div class="m-foot"><span>共 <b>' + totalCases() + '</b> 道</span></div></div>';
    out += '<div class="mod"><div class="m-tag">第三步 · 手算</div><h3>进「自测」</h3><p>随机抽题，自己在纸上算完再对照解析。算错的自动进错题本，反复练到会。</p><div class="m-foot"><span>支持错题本</span></div></div>';
    out += '<div class="mod"><div class="m-tag">随时查</div><h3>「公式速查」</h3><p>三科全部公式汇总，支持关键词搜索。做题卡住时，30 秒找到那一条。</p><div class="m-foot"><span>共 <b>' + totalFormulas() + '</b> 条公式</span></div></div>';
    out += '</div></section>';

    return out;
  }

  /* ---------------- 科目页 ---------------- */
  function renderSubject(sid) {
    var s = SUBJECTS.filter(function (x) { return x.id === sid; })[0];
    if (!s) return render404();

    var out = '';
    out += '<div class="crumb"><a href="#/">首页</a> / ' + s.name + '</div>';
    out += '<div class="subhead"><h1 class="accent-' + (s.accent === 'acc' ? 'a' : s.accent === 'fin' ? 'f' : 't') + '">' + s.full + '</h1>';
    out += '<div class="desc">' + s.intro + '</div></div>';
    out += '<div class="toolbar"><span class="chip">题型结构：' + s.structure + '</span>';
    out += '<span class="chip">' + s.topics.length + ' 个计算专题</span></div>';

    out += '<div class="toolbar" id="subFilter">';
    out += '<button class="tbtn on" data-freq="0">全部</button>';
    out += '<button class="tbtn" data-freq="5">考频 ★5</button>';
    out += '<button class="tbtn" data-freq="4">考频 ★4+</button>';
    out += '<button class="tbtn" data-freq="3">考频 ★3+</button>';
    out += '<div class="searchbox"><input type="text" id="subSearch" placeholder="搜专题 / 标签…"></div>';
    out += '</div>';

    out += '<div class="tlist" id="tlist">';
    s.topics.forEach(function (t) {
      out += topicRow(t);
    });
    out += '</div>';

    return out;
  }

  function topicRow(t) {
    var done = PROG[t.id] ? '<span style="color:var(--ok)">✓ 已掌握</span>' : '';
    return '<div class="trow" data-topic="' + t.id + '" data-freq="' + t.freq + '" data-text="' +
      esc(t.title + ' ' + (t.tags || []).join(' ') + ' ' + t.chapter) + '">' +
      '<div class="no">' + t.no + '</div>' +
      '<div><div class="tt">' + t.title + '</div><div class="td">' + t.chapter +
      ' ｜ ' + (t.tags || []).join(' · ') + '</div></div>' +
      '<div class="tr"><span class="stars">' + stars(t.freq) + '</span>' +
      '<span>计算量 ' + t.calc + '/5</span>' + done + '</div></div>';
  }

  /* ---------------- 专题详情 ---------------- */
  function renderTopic(tid) {
    var t = ALL.filter(function (x) { return x.id === tid; })[0];
    if (!t) return render404();
    READ[t.id] = 1; save(K_READ, READ);

    var s = SUBJECTS.filter(function (x) { return x.id === t.subject; })[0];
    var idx = ALL.indexOf(t);
    var prev = ALL[idx - 1], next = ALL[idx + 1];

    var out = '';
    out += '<div class="crumb"><a href="#/">首页</a> / <a href="#/subject/' + s.id + '">' + s.name + '</a> / ' + t.no + '</div>';

    out += '<div class="topic-h"><h1>' + t.title + '</h1>';
    out += '<div class="mt"><span class="chip">' + t.chapter + '</span>';
    out += '<span class="chip">考频 <span class="stars">' + stars(t.freq) + '</span></span>';
    out += '<span class="chip">计算量 <b>' + t.calc + '/5</b></span>';
    (t.tags || []).forEach(function (g) { out += '<span class="chip">' + g + '</span>'; });
    out += '</div></div>';

    /* 本质 */
    out += '<div class="block essence"><h2><span class="ic">01</span>这个概念的本质</h2>';
    t.essence.forEach(function (p) { out += '<p>' + p + '</p>'; });
    out += '</div>';

    /* 逻辑链 */
    out += '<div class="block"><h2><span class="ic">02</span>计算逻辑链：拿到题先想什么</h2><div class="chain">';
    t.chain.forEach(function (c) {
      out += '<div class="chain-item"><div class="ct">' + c.t + '</div><div class="cd">' + c.d + '</div></div>';
    });
    out += '</div></div>';

    /* 公式 */
    if (t.formulas && t.formulas.length) {
      out += '<div class="block"><h2><span class="ic">03</span>核心公式（背之前先看懂）</h2><div class="fml">';
      t.formulas.forEach(function (f) {
        out += '<div class="fml-card"><div class="fn">' + f.n + '</div>';
        out += '<div class="fe">' + f.e + '</div>';
        out += '<div class="fnote">' + f.note + '</div></div>';
      });
      out += '</div></div>';
    }

    /* 记忆锚点 */
    if (t.mem && t.mem.length) {
      out += '<div class="block"><h2><span class="ic">04</span>怎么记住它</h2><div class="mem">';
      t.mem.forEach(function (m) {
        out += '<div class="mem-item"><div class="k">' + m.k + '</div><div class="v">' + m.v + '</div></div>';
      });
      out += '</div></div>';
    }

    /* 陷阱 */
    if (t.traps && t.traps.length) {
      out += '<div class="block"><h2><span class="ic">05</span>最容易踩的坑</h2><div class="trap">';
      t.traps.forEach(function (x) {
        out += '<div class="trap-item"><span class="x">✕</span><span>' + x + '</span></div>';
      });
      out += '</div></div>';
    }

    /* 真题 */
    out += '<div class="block"><h2><span class="ic">06</span>真题拆解：每一步为什么这么做</h2>';
    out += '<div class="toolbar" style="margin-top:0"><button class="tbtn" data-act="expandAll" data-target="' + t.id + '">全部展开</button>';
    out += '<button class="tbtn" data-act="collapseAll" data-target="' + t.id + '">全部收起</button></div>';
    (t.cases || []).forEach(function (c, i) {
      out += renderCase(t, c, i);
    });
    out += '</div>';

    /* 掌握按钮 */
    out += '<div class="btn-row" style="margin-top:24px">';
    out += '<button class="btn ' + (PROG[t.id] ? '' : 'primary') + '" data-act="toggleMaster" data-topic="' + t.id + '">' +
      (PROG[t.id] ? '✓ 已掌握（点击取消）' : '标记为「已掌握」') + '</button>';
    if (prev) out += '<a class="btn ghost" href="#/topic/' + prev.id + '">← ' + prev.title + '</a>';
    if (next) out += '<a class="btn ghost" href="#/topic/' + next.id + '">' + next.title + ' →</a>';
    out += '</div>';

    return out;
  }

  function renderCase(t, c, i) {
    var key = caseKey(t, i);
    var out = '';
    out += '<div class="case" id="case-' + t.id + '-' + i + '">';
    out += '<div class="case-h"><span class="yr">' + c.year + ' 年</span>';
    out += '<span class="ty">' + c.type + '</span>';
    out += '<span class="sc">' + c.score + '</span>';
    out += '<span class="ti">' + c.title + '</span></div>';
    out += '<div class="case-b">';

    out += '<div class="qtext">' + c.q + '</div>';

    if (c.asks && c.asks.length) {
      out += '<ul class="asks">';
      c.asks.forEach(function (a, j) {
        out += '<li data-i="' + (j + 1) + '">' + a + '</li>';
      });
      out += '</ul>';
    }

    out += '<div class="steps">';
    c.steps.forEach(function (s, j) {
      out += '<div class="step open">';
      out += '<div class="step-top" data-act="toggleStep">';
      out += '<span class="step-n">' + (j + 1) + '</span>';
      out += '<span class="step-t">' + s.t + (s.f ? '<span class="f">' + s.f + '</span>' : '') + '</span>';
      out += '<span class="step-caret">▶</span>';
      out += '</div>';
      out += '<div class="step-why"><span class="lbl">为什么这么做</span>' + s.why + '</div>';
      out += '</div>';
    });
    out += '</div>';

    out += '<div class="ans"><div class="lbl">标准答案</div><div class="val">' + c.ans + '</div></div>';
    out += '<div class="tip"><span class="lbl">名师点拨 · 解题心法</span>' + c.tip + '</div>';

    out += '<div class="btn-row">';
    out += '<button class="btn" data-act="markWrong" data-key="' + key + '">' +
      (WRONG[key] ? '✓ 已在错题本' : '+ 加入错题本') + '</button>';
    out += '</div>';

    out += '</div></div>';
    return out;
  }

  /* ---------------- 真题库 ---------------- */
  function renderCases() {
    var out = '';
    out += '<div class="crumb"><a href="#/">首页</a> / 真题全解库</div>';
    out += '<div class="subhead"><h1>真题全解库</h1>';
    out += '<div class="desc">三科共 ' + totalCases() + ' 道计算类真题，按「年份 + 题型 + 考点」编排。每道题的每一步都标注了<b>为什么这么做</b>，以及考场上最容易错在哪里。</div></div>';

    out += '<div class="toolbar" id="caseFilter">';
    out += '<button class="tbtn on" data-sub="all">全部科目</button>';
    out += '<button class="tbtn" data-sub="accounting">会计</button>';
    out += '<button class="tbtn" data-sub="finance">财管</button>';
    out += '<button class="tbtn" data-sub="tax">税法</button>';
    out += '<span style="width:14px"></span>';
    out += '<button class="tbtn on" data-year="all">全部年份</button>';
    ['2024', '2023', '2022', '2021', '2020'].forEach(function (y) {
      out += '<button class="tbtn" data-year="' + y + '">' + y + '</button>';
    });
    out += '</div>';

    out += '<div id="caseList">';
    var list = allCases();
    list.sort(function (a, b) { return b.c.year.localeCompare(a.c.year); });
    list.forEach(function (item) {
      out += '<div class="case" data-sub="' + item.t.subject + '" data-year="' + item.c.year + '" style="margin-bottom:14px">';
      out += '<div class="case-h"><span class="yr">' + item.c.year + ' 年</span>';
      out += '<span class="ty">' + item.c.type + '</span>';
      out += '<span class="sc">' + item.c.score + ' ｜ ' + item.t.subjectName + ' · ' + item.t.title + '</span>';
      out += '<span class="ti">' + item.c.title + '</span></div>';
      out += '<div class="case-b">';
      out += '<div class="qtext">' + item.c.q + '</div>';
      if (item.c.asks && item.c.asks.length) {
        out += '<ul class="asks">';
        item.c.asks.forEach(function (a, j) { out += '<li data-i="' + (j + 1) + '">' + a + '</li>'; });
        out += '</ul>';
      }
      out += '<div class="btn-row"><button class="btn primary" data-act="openCase" data-topic="' + item.t.id + '">看分步全解 →</button></div>';
      out += '</div></div>';
    });
    out += '</div>';
    return out;
  }

  /* ---------------- 公式速查 ---------------- */
  function renderFormulas() {
    var out = '';
    out += '<div class="crumb"><a href="#/">首页</a> / 公式速查</div>';
    out += '<div class="subhead"><h1>公式速查</h1>';
    out += '<div class="desc">三科 ' + totalFormulas() + ' 条核心公式。按科目分组，支持关键词搜索——做题卡住时，30 秒找到那一条。</div></div>';
    out += '<div class="toolbar"><div class="searchbox" style="margin-left:0"><input type="text" id="fmlSearch" placeholder="搜公式名 / 关键词，如「摊余成本」「杠杆」…"></div></div>';

    SUBJECTS.forEach(function (s) {
      out += '<div class="sec" data-fmlsub="' + s.id + '"><div class="sec-h"><h2>' + s.name + '</h2><span class="hint">' + s.topics.length + ' 个专题</span></div><div class="fml">';
      s.topics.forEach(function (t) {
        (t.formulas || []).forEach(function (f) {
          out += '<div class="fml-card" data-text="' + esc(f.n + ' ' + f.e + ' ' + f.note + ' ' + t.title) + '">';
          out += '<div class="fn"><a href="#/topic/' + t.id + '" style="color:var(--txt-3)">' + t.no + ' ' + t.title + '</a></div>';
          out += '<div class="fn" style="color:var(--txt-2);margin-bottom:4px">' + f.n + '</div>';
          out += '<div class="fe">' + f.e + '</div>';
          out += '<div class="fnote">' + f.note + '</div></div>';
        });
      });
      out += '</div></div>';
    });
    return out;
  }

  /* ---------------- 两年战略 ---------------- */
  function renderPlan() {
    var out = '';
    out += '<div class="crumb"><a href="#/">首页</a> / 两年战略</div>';
    out += '<div class="subhead"><h1>两年拿下 CPA：完整路线</h1>';
    out += '<div class="desc">核心思路：<b>第一年打地基（会计 + 税法），第二年攻硬仗（财管）。</b>三门计算型科目不要挤在一年，会计和财管同年考是「自杀式搭配」——两门都要 300 小时以上，且思维方式完全不同。</div></div>';

    /* 预算 */
    out += '<div class="stats" style="margin-top:20px">';
    PLAN.budget.forEach(function (b) {
      out += '<div class="stat"><div class="n" style="font-size:15px;color:var(--gold)">' + b.v + '</div><div class="l">' + b.k + '</div></div>';
    });
    out += '</div>';

    /* 路线 */
    out += '<section class="sec"><div class="sec-h"><h2>两年主线</h2></div><div class="road">';
    PLAN.roadmap.forEach(function (r) {
      out += '<div class="road-item"><div class="y">' + r.year + '</div>';
      out += '<h4>' + r.phase + '</h4><p>' + r.why + '</p>';
      out += '<p style="margin-top:6px;color:var(--txt-3);font-size:12.5px">' + r.detail + '</p>';
      out += '<div class="tags">';
      r.tags.forEach(function (x) { out += '<span class="chip">' + x + '</span>'; });
      out += '</div></div>';
    });
    out += '</div></section>';

    /* 学习顺序 */
    out += '<section class="sec"><div class="sec-h"><h2>三科内部：按什么顺序学</h2>';
    out += '<span class="hint">顺序错了，会在最难的地方卡死</span></div>';
    PLAN.sequence.forEach(function (sq) {
      out += '<div class="block"><h2><span class="ic">' + sq.name + '</span>' + sq.name + ' 的学习顺序</h2><div class="chain">';
      sq.steps.forEach(function (st) {
        out += '<div class="chain-item"><div class="ct">' + st.n + '　' + st.t + '</div><div class="cd">' + st.d + '</div></div>';
      });
      out += '</div></div>';
    });
    out += '</section>';

    /* 策略 */
    out += '<section class="sec"><div class="sec-h"><h2>计算题的得分策略</h2>';
    out += '<span class="hint">会做 ≠ 能拿分</span></div>';
    out += '<div class="grid g2">';
    PLAN.strategy.forEach(function (s, i) {
      out += '<div class="mod"><div class="m-tag">策略 ' + (i + 1) + '</div><h3 style="font-size:16px">' + s.t + '</h3><p>' + s.d + '</p></div>';
    });
    out += '</div></section>';

    return out;
  }

  /* ---------------- 自测 ---------------- */
  var drillState = { list: [], idx: 0, answered: false, sub: 'all' };

  function renderDrill() {
    var out = '';
    out += '<div class="crumb"><a href="#/">首页</a> / 自测</div>';
    out += '<div class="subhead"><h1>自测：自己算一遍</h1>';
    out += '<div class="desc">随机抽题，<b>先在纸上算完</b>，再点「对照解析」。算错的自动进错题本。这里不判分，只判「你会不会」。</div></div>';

    var wrongN = Object.keys(WRONG).length;
    out += '<div class="toolbar">';
    out += '<button class="tbtn on" data-drill="all">全部科目</button>';
    out += '<button class="tbtn" data-drill="accounting">会计</button>';
    out += '<button class="tbtn" data-drill="finance">财管</button>';
    out += '<button class="tbtn" data-drill="tax">税法</button>';
    out += '<a class="tbtn" href="#/wrong" style="margin-left:auto">错题本（' + wrongN + '）</a>';
    out += '</div>';

    out += '<div class="quiz" id="quizBox">';
    out += '<div class="qcard"><div class="empty"><div class="big">🗂️</div>点下面按钮开始抽题</div>';
    out += '<div class="btn-row" style="justify-content:center"><button class="btn primary" data-act="startDrill">开始自测</button></div></div>';
    out += '</div>';
    return out;
  }

  function startDrill(sub) {
    var pool = allCases();
    if (sub && sub !== 'all') pool = pool.filter(function (x) { return x.t.subject === sub; });
    // 洗牌
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    drillState.list = pool;
    drillState.idx = 0;
    drillState.answered = false;
    drillState.sub = sub || 'all';
    renderDrillCard();
  }

  function renderDrillCard() {
    var box = $('#quizBox');
    if (!box) return;
    var item = drillState.list[drillState.idx];
    if (!item) {
      box.innerHTML = '<div class="qcard"><div class="empty"><div class="big">✓</div>这一轮做完了（' + drillState.list.length + ' 道）<br><br>' +
        '<a class="btn primary" href="#/wrong">去错题本看看</a></div></div>';
      return;
    }
    var c = item.c;
    var out = '';
    out += '<div class="qcard">';
    out += '<div class="qh"><span class="qn">第 ' + (drillState.idx + 1) + ' / ' + drillState.list.length + ' 题</span>';
    out += '<span class="qsrc">' + c.year + ' 年 · ' + c.type + ' · ' + item.t.subjectName + '</span></div>';
    out += '<div class="qtitle">' + c.title + '</div>';
    out += '<div class="qbody">' + c.q + '</div>';
    if (c.asks && c.asks.length) {
      out += '<ul class="asks">';
      c.asks.forEach(function (a, j) { out += '<li data-i="' + (j + 1) + '">' + a + '</li>'; });
      out += '</ul>';
    }

    if (!drillState.answered) {
      out += '<div class="ansrow"><input type="text" id="drillAns" placeholder="在这里写下你的关键结果（可留空，直接看解析）" autocomplete="off"></div>';
      out += '<div class="btn-row"><button class="btn primary" data-act="showDrillAns">对照解析 →</button>';
      out += '<button class="btn ghost" data-act="skipDrill">跳过这题</button></div>';
    } else {
      out += '<div style="margin-top:16px">';
      out += '<div class="steps">';
      c.steps.forEach(function (s, j) {
        out += '<div class="step open"><div class="step-top" data-act="toggleStep">';
        out += '<span class="step-n">' + (j + 1) + '</span>';
        out += '<span class="step-t">' + s.t + (s.f ? '<span class="f">' + s.f + '</span>' : '') + '</span>';
        out += '<span class="step-caret">▶</span></div>';
        out += '<div class="step-why"><span class="lbl">为什么这么做</span>' + s.why + '</div></div>';
      });
      out += '</div>';
      out += '<div class="ans"><div class="lbl">标准答案</div><div class="val">' + c.ans + '</div></div>';
      out += '<div class="tip"><span class="lbl">名师点拨</span>' + c.tip + '</div>';
      out += '<div class="btn-row">';
      out += '<button class="btn primary" data-act="drillOk">✓ 算对了，下一题</button>';
      out += '<button class="btn" data-act="drillNo" data-key="' + item.key + '">✕ 没算对，进错题本</button>';
      out += '<a class="btn ghost" href="#/topic/' + item.t.id + '">回专题复习</a>';
      out += '</div></div>';
    }
    out += '</div>';
    box.innerHTML = out;
  }

  /* ---------------- 错题本 ---------------- */
  function renderWrong() {
    var keys = Object.keys(WRONG);
    var out = '';
    out += '<div class="crumb"><a href="#/">首页</a> / 错题本</div>';
    out += '<div class="subhead"><h1>错题本</h1>';
    out += '<div class="desc">这里是你「没算对」的题。反复练到能独立算出为止，再点「移出」。</div></div>';

    if (!keys.length) {
      out += '<div class="empty"><div class="big">🗂️</div>错题本是空的。<br><br><a class="btn primary" href="#/drill">去自测</a></div>';
      return out;
    }

    out += '<div class="tlist">';
    allCases().forEach(function (item) {
      if (!WRONG[item.key]) return;
      out += '<div class="trow" data-topic="' + item.t.id + '">';
      out += '<div class="no">' + item.c.year + '</div>';
      out += '<div><div class="tt">' + item.c.title + '</div>';
      out += '<div class="td">' + item.t.subjectName + ' · ' + item.t.title + ' · ' + item.c.type + '</div></div>';
      out += '<div class="tr"><button class="tbtn" data-act="removeWrong" data-key="' + item.key + '">移出</button></div>';
      out += '</div>';
    });
    out += '</div>';
    return out;
  }

  function render404() {
    return '<div class="empty"><div class="big">404</div>没找到这个页面。<br><br><a class="btn primary" href="#/">回首页</a></div>';
  }

  /* ---------------- 路由 ---------------- */
  var app = null;

  function route() {
    var hash = location.hash || '#/';
    var parts = hash.replace(/^#\/?/, '').split('/');
    var page = parts[0] || '';
    var html = '';

    if (page === '') html = renderHome();
    else if (page === 'subject') html = renderSubject(parts[1]);
    else if (page === 'topic') html = renderTopic(parts[1]);
    else if (page === 'cases') html = renderCases();
    else if (page === 'formulas') html = renderFormulas();
    else if (page === 'plan') html = renderPlan();
    else if (page === 'drill') html = renderDrill();
    else if (page === 'wrong') html = renderWrong();
    else html = render404();

    app.innerHTML = html;

    // 导航高亮
    document.querySelectorAll('.nav a').forEach(function (a) {
      var href = a.getAttribute('href');
      var on = false;
      if (page === '') on = (href === '#/');
      else if (page === 'subject') on = (href === '#/subject/' + parts[1]);
      else on = (href === '#/' + page);
      a.classList.toggle('on', on);
    });

    updateMiniProgress();
    window.scrollTo(0, 0);
  }

  /* ---------------- 事件 ---------------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var go = e.target.closest('[data-go]');
      if (go) { location.hash = go.getAttribute('data-go'); return; }

      var trow = e.target.closest('.trow[data-topic]');
      if (trow && !e.target.closest('[data-act]')) {
        location.hash = '#/topic/' + trow.getAttribute('data-topic');
        return;
      }

      var act = e.target.closest('[data-act]');
      if (!act) return;
      var a = act.getAttribute('data-act');

      /* 步骤展开 */
      if (a === 'toggleStep') {
        var step = act.closest('.step');
        if (step) step.classList.toggle('open');
        return;
      }

      /* 全部展开 / 收起 */
      if (a === 'expandAll' || a === 'collapseAll') {
        var tid = act.getAttribute('data-target');
        var wrap = document.getElementById('case-' + tid + '-0');
        var scope = wrap ? wrap.parentNode : document;
        scope.querySelectorAll('.step').forEach(function (s) {
          s.classList.toggle('open', a === 'expandAll');
        });
        return;
      }

      /* 掌握 */
      if (a === 'toggleMaster') {
        var id = act.getAttribute('data-topic');
        if (PROG[id]) delete PROG[id]; else PROG[id] = 1;
        save(K_PROG, PROG);
        route();
        return;
      }

      /* 加错题本 */
      if (a === 'markWrong') {
        var k = act.getAttribute('data-key');
        WRONG[k] = 1; save(K_WRONG, WRONG);
        act.textContent = '✓ 已在错题本';
        return;
      }
      if (a === 'removeWrong') {
        var k2 = act.getAttribute('data-key');
        delete WRONG[k2]; save(K_WRONG, WRONG);
        route();
        return;
      }

      /* 真题库筛选 */
      if (a === 'openCase') {
        location.hash = '#/topic/' + act.getAttribute('data-topic');
        return;
      }

      /* 自测 */
      if (a === 'startDrill') { startDrill(drillState.sub); return; }
      if (a === 'showDrillAns') { drillState.answered = true; renderDrillCard(); return; }
      if (a === 'skipDrill') { drillState.idx++; drillState.answered = false; renderDrillCard(); return; }
      if (a === 'drillOk') { drillState.idx++; drillState.answered = false; renderDrillCard(); return; }
      if (a === 'drillNo') {
        WRONG[act.getAttribute('data-key')] = 1; save(K_WRONG, WRONG);
        drillState.idx++; drillState.answered = false; renderDrillCard();
        return;
      }
    });

    /* 科目页筛选 */
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('#subFilter .tbtn');
      if (btn) {
        document.querySelectorAll('#subFilter .tbtn').forEach(function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
        var f = parseInt(btn.getAttribute('data-freq'), 10);
        document.querySelectorAll('#tlist .trow').forEach(function (r) {
          var fq = parseInt(r.getAttribute('data-freq'), 10);
          r.style.display = (f === 0 || fq >= f) ? '' : 'none';
        });
        return;
      }

      var cb = e.target.closest('#caseFilter .tbtn');
      if (cb) {
        var isSub = cb.hasAttribute('data-sub');
        var group = isSub ? '[data-sub]' : '[data-year]';
        document.querySelectorAll('#caseFilter .tbtn' + group).forEach(function (b) { b.classList.remove('on'); });
        cb.classList.add('on');
        filterCases();
        return;
      }

      var db = e.target.closest('[data-drill]');
      if (db) {
        document.querySelectorAll('[data-drill]').forEach(function (b) { b.classList.remove('on'); });
        db.classList.add('on');
        startDrill(db.getAttribute('data-drill'));
        return;
      }
    });

    /* 搜索 */
    document.addEventListener('input', function (e) {
      if (e.target.id === 'subSearch') {
        var q = e.target.value.trim().toLowerCase();
        document.querySelectorAll('#tlist .trow').forEach(function (r) {
          var txt = (r.getAttribute('data-text') || '').toLowerCase();
          r.style.display = (!q || txt.indexOf(q) >= 0) ? '' : 'none';
        });
      }
      if (e.target.id === 'fmlSearch') {
        var q2 = e.target.value.trim().toLowerCase();
        document.querySelectorAll('[data-fmlsub]').forEach(function (sec) {
          var any = false;
          sec.querySelectorAll('.fml-card').forEach(function (card) {
            var txt = (card.getAttribute('data-text') || '').toLowerCase();
            var hit = !q2 || txt.indexOf(q2) >= 0;
            card.style.display = hit ? '' : 'none';
            if (hit) any = true;
          });
          sec.style.display = any ? '' : 'none';
        });
      }
    });

    window.addEventListener('hashchange', route);

    /* 回到顶部 */
    window.addEventListener('scroll', function () {
      var t = $('#totop');
      if (t) t.classList.toggle('show', window.scrollY > 400);
    });
    var t2 = $('#totop');
    if (t2) t2.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  function filterCases() {
    var sub = 'all', year = 'all';
    var sb = document.querySelector('#caseFilter .tbtn.on[data-sub]');
    var yb = document.querySelector('#caseFilter .tbtn.on[data-year]');
    if (sb) sub = sb.getAttribute('data-sub');
    if (yb) year = yb.getAttribute('data-year');
    document.querySelectorAll('#caseList .case').forEach(function (c) {
      var okSub = (sub === 'all' || c.getAttribute('data-sub') === sub);
      var okYear = (year === 'all' || c.getAttribute('data-year') === year);
      c.style.display = (okSub && okYear) ? '' : 'none';
    });
  }

  /* ---------------- 启动 ---------------- */
  function lockScroll(on) {
    document.body.style.overflow = on ? 'hidden' : '';
  }

  function showNotice() {
    var n = $('#notice');
    if (!n) return;
    n.classList.add('show');
    lockScroll(true);
  }
  function hideNotice() {
    var n = $('#notice');
    if (!n) return;
    n.classList.remove('show');
    lockScroll(false);
    save(K_NOTICE, 1);
  }

  function enterApp(justLoggedIn) {
    if (!bound) { bind(); bound = true; }
    route();
    updateMiniProgress();
    lockScroll(false);
    if (justLoggedIn || !load(K_NOTICE, 0)) showNotice();
  }

  function showGate() {
    var gate = $('#gate');
    if (!gate) return;
    gate.classList.remove('hide');
    lockScroll(true);
    var u = $('#gUser'), p = $('#gPass'), err = $('#gErr'), form = $('#gateForm');
    if (u) u.focus();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var uv = (u.value || '').trim();
      var pv = p.value || '';
      if (hash(uv) === U_HASH && hash(pv) === P_HASH) {
        save(K_AUTH, 1);
        gate.classList.add('hide');
        enterApp(true);
      } else {
        err.textContent = '账号或密码不正确';
        err.classList.add('on');
        p.value = '';
        p.focus();
      }
    });

    [u, p].forEach(function (n) {
      n.addEventListener('input', function () { err.classList.remove('on'); });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    app = $('#app');

    /* 退出 */
    var lo = $('#logoutBtn');
    if (lo) lo.addEventListener('click', function () {
      try { localStorage.removeItem(K_AUTH); } catch (e) {}
      location.reload();
    });

    /* 导航「须知」 */
    var nn = $('#navNotice');
    if (nn) nn.addEventListener('click', function (e) {
      e.preventDefault();
      showNotice();
    });

    /* 公告关闭 */
    var nx = $('#noticeX'), nok = $('#noticeOk');
    if (nx) nx.addEventListener('click', hideNotice);
    if (nok) nok.addEventListener('click', hideNotice);
    var nmask = $('#notice');
    if (nmask) nmask.addEventListener('click', function (e) {
      if (e.target === nmask) hideNotice();
    });

    if (load(K_AUTH, 0) === 1) enterApp(false);
    else showGate();
  });
})();
