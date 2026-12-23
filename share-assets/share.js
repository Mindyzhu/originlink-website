/* 元系 OriginLink — 公开项目分享页逻辑
   ------------------------------------------------------------
   数据唯一来源：Backend GET /s/{token} 返回的公开快照。
   本页只读取 API 返回的白名单字段（share + snapshot），不读取任何客户端内部数据。
   ★ 所有服务端文本一律用 textContent 渲染，禁止 innerHTML 直插正文（防 XSS）。
   ★ token 只用于拼请求，绝不写入 DOM / 日志 / 存储。
   ★ fetch 使用 no-store 且 credentials:'omit'，不携带 Cookie，浏览器不缓存快照。
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.__YUANXI_SHARE_CONFIG__ || {};
  var HOST = (location.hostname || '').toLowerCase();
  var IS_LOCAL = HOST === 'localhost' || HOST === '127.0.0.1' || HOST === '::1';
  var API_BASE = (IS_LOCAL && CFG.devApiBase ? CFG.devApiBase : CFG.apiBase || '')
    .replace(/\/+$/, '');

  var root = document.getElementById('share-root');

  /* token：优先取路径 /s/<token>，兼容 ?token= 查询参数（本地预览 / rewrite 场景） */
  function readToken() {
    var m = location.pathname.match(/\/s\/([A-Za-z0-9_-]{10,128})\/?$/);
    if (m) return m[1];
    try {
      var q = new URLSearchParams(location.search).get('token') || '';
      return /^[A-Za-z0-9_-]{10,128}$/.test(q) ? q : '';
    } catch (e) { return ''; }
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = String(text); // 唯一文本写入口
    return node;
  }

  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }

  function setTitle(t) {
    document.title = (t ? t + ' · ' : '') + '项目分享 · 元系 OriginLink';
  }

  /* ---------- 状态页 ---------- */
  function renderState(kind) {
    clear();
    setTitle('');
    var conf = {
      expired: { icon: '⌛', title: '分享已过期', desc: '这份分享的有效期为 7 天，现在已经过期。如果需要，请联系分享者重新生成链接。' },
      revoked: { icon: '⊘', title: '分享已关闭', desc: '分享者已经关闭了这份内容的公开访问。如果需要，请联系分享者确认。' },
      notfound: { icon: '?', title: '链接无效', desc: '这个链接不存在或已经失效，请检查链接是否完整。' },
      unavailable: { icon: '—', title: '暂时无法查看', desc: '分享服务暂时不可用，请稍后再试。' }
    }[kind] || { icon: '—', title: '暂时无法查看', desc: '请稍后再试。' };

    var box = el('div', 'report state');
    box.appendChild(el('div', 'state-icon', conf.icon));
    box.appendChild(el('h1', 'state-title', conf.title));
    box.appendChild(el('p', 'state-desc', conf.desc));
    var foot = el('div', 'state-foot');
    var a = el('a', '', '了解元系');
    a.href = 'https://www.originlink.top';
    a.rel = 'noopener noreferrer';
    foot.appendChild(a);
    box.appendChild(foot);
    root.appendChild(box);
  }

  function renderLoading() {
    clear();
    root.appendChild(el('div', 'loading', '正在读取分享内容…'));
  }

  /* ---------- 有效分享：项目成果报告 ---------- */
  function renderReport(payload) {
    var share = payload.share || {};
    var snap = payload.snapshot || {};
    var scope = snap.scope || {};
    var title = (share.title || snap.title || (snap.project && snap.project.name) || '项目分享');

    clear();
    setTitle(title);

    var card = el('article', 'report');

    /* 标题区 */
    var head = el('header', 'report-head');
    head.appendChild(el('span', 'report-kicker', '项目成果报告'));
    head.appendChild(el('h1', 'report-title', title));
    if (share.shareDate) {
      var d = new Date(share.shareDate);
      var dateText = isNaN(d.getTime()) ? '' : d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
      if (dateText) head.appendChild(el('p', 'report-meta', '分享于 ' + dateText));
    }
    card.appendChild(head);

    var hasContent = false;

    /* 项目简介：仅在 scope.basic 允许时 */
    if (scope.basic !== false && snap.intro) {
      var s1 = el('section', 'report-section');
      s1.appendChild(el('h2', 'report-h', '项目简介'));
      s1.appendChild(el('p', 'report-p', snap.intro));
      card.appendChild(s1);
      hasContent = true;
    }

    /* 已确认进展：仅在 scope.progress 允许时 */
    if (scope.progress !== false && Array.isArray(snap.progress) && snap.progress.length) {
      var s2 = el('section', 'report-section');
      s2.appendChild(el('h2', 'report-h', '已确认进展'));
      var ul2 = el('ul', 'report-list');
      snap.progress.forEach(function (line) { ul2.appendChild(el('li', '', line)); });
      s2.appendChild(ul2);
      card.appendChild(s2);
      hasContent = true;
    }

    /* 成果摘要：仅在 scope.results 允许时 */
    if (scope.results !== false && Array.isArray(snap.results) && snap.results.length) {
      var s3 = el('section', 'report-section');
      s3.appendChild(el('h2', 'report-h', '项目成果摘要'));
      var ul3 = el('ul', 'report-list report-list--result');
      snap.results.forEach(function (line) { ul3.appendChild(el('li', '', line)); });
      s3.appendChild(ul3);
      card.appendChild(s3);
      hasContent = true;
    }

    if (!hasContent) {
      card.appendChild(el('section', 'report-section')).appendChild(
        el('p', 'report-empty', '这份分享暂无可展示的公开内容。')
      );
    }

    root.appendChild(card);
  }

  /* ---------- 错误映射：只按状态码 + error code，不回显 token / 内部信息 ---------- */
  function classify(status, data) {
    var code = data && data.error;
    if (status === 410 && code === 'share_revoked') return 'revoked';
    if (status === 410 && code === 'share_expired') return 'expired';
    if (status === 503 || code === 'share_unavailable') return 'unavailable';
    if (status === 404 || code === 'share_not_found') return 'notfound';
    if (status >= 500) return 'unavailable';
    return 'notfound';
  }

  function load(token) {
    if (!API_BASE) { renderState('unavailable'); return; }
    renderLoading();
    var url = API_BASE + '/s/' + encodeURIComponent(token);
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 10000) : null;

    fetch(url, {
      method: 'GET',
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      headers: { 'Accept': 'application/json' },
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
        return { status: res.status, data: data };
      });
    }).then(function (out) {
      if (timer) clearTimeout(timer);
      if (out.status >= 200 && out.status < 300 && out.data && out.data.ok === true) {
        renderReport(out.data);
      } else {
        renderState(classify(out.status, out.data));
      }
    }).catch(function () {
      if (timer) clearTimeout(timer);
      renderState('unavailable');
    });
  }

  var token = readToken();
  if (!token) { renderState('notfound'); }
  else { load(token); }
})();
