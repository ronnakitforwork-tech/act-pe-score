// ตัวโหลดหน้าเว็บ ดึงหน้าจาก Apps Script มาแสดง โดยไม่ใช้บัญชี Google ของเครื่อง
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbwdx1ABwm8_CupETt7aXQsBsdcyNfbZVl3Vf19VZnVo7-GF6q7_u1wPxkRJJAtoBXKj/exec';

  // ลิงก์ที่ชี้ไปหน้าเดิมใน Apps Script ให้มาหน้าใน GitHub แทน
  function map(href) {
    try {
      var u = new URL(href, location.href);
      if (u.hostname !== 'script.google.com' || !/\/(exec|dev)$/.test(u.pathname)) return null;
      var p = u.searchParams.get('page') || '';
      var q = new URLSearchParams(u.search);
      q.delete('stay');
      var file = 'index.html';
      if (p === 'clip') { file = 'clip.html'; q.delete('page'); }
      else if (p === 'p32102check') q.delete('page');
      else if (p === 'smcheck') { q.delete('page'); q.set('s', 'sm'); }
      else if (!p) q.set('page', 'home');
      var s = q.toString();
      return new URL(file + (s ? '?' + s : ''), location.href).href;
    } catch (e) { return null; }
  }

  function call(fn, args) {
    return fetch(API, {
      method: 'POST', credentials: 'omit', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: args })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.error) || 'เกิดข้อผิดพลาด');
      var d = j.data;
      if (typeof d === 'string') { var m = map(d); if (m) d = m; }
      return d;
    });
  }

  // เลียนแบบ google.script.run ให้โค้ดหน้าเดิมทำงานได้เหมือนเดิม
  function runner(ok, fail, user) {
    return new Proxy({}, {
      get: function (_, k) {
        if (k === 'withSuccessHandler') return function (f) { return runner(f, fail, user); };
        if (k === 'withFailureHandler') return function (f) { return runner(ok, f, user); };
        if (k === 'withUserObject') return function (o) { return runner(ok, fail, o); };
        return function () {
          var a = Array.prototype.slice.call(arguments);
          call(k, a).then(function (d) { if (ok) ok(d, user); })
            .catch(function (e) { if (fail) fail(e instanceof Error ? e : new Error(String(e)), user); else console.error(e); });
        };
      }
    });
  }
  window.google = { script: { run: runner(null, null) } };

  function fail(msg) {
    document.body.innerHTML = '<div style="font-family:sans-serif;max-width:480px;margin:60px auto;padding:24px;text-align:center;color:#002046">' +
      '<p style="font-size:18px">โหลดหน้าไม่สำเร็จ</p><p style="color:#a00">' + String(msg).replace(/</g, '&lt;') +
      '</p><button onclick="location.reload()" style="padding:10px 22px;font-size:16px;border-radius:10px;border:0;background:#002046;color:#fff">ลองใหม่</button></div>';
  }

  var VP = '<meta name="viewport" content="width=device-width, initial-scale=1">';
  function withViewport(html) {
    if (/<meta[^>]+name=["']?viewport/i.test(html)) return html;
    if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, function (m) { return m + VP; });
    if (/^\s*<!doctype[^>]*>/i.test(html)) return html.replace(/^\s*<!doctype[^>]*>/i, function (m) { return m + VP; });
    return VP + html;
  }

  window.loadPage = function (name) {
    var q = {};
    new URLSearchParams(location.search).forEach(function (v, k) { q[k] = v; });
    if (name === 'auto') name = q.page || 'check';
    call('page', [name, q]).then(function (r) {
      var html = typeof r === 'string' ? r : r.html;
      document.open();
      document.write(withViewport(html));
      document.close();
      if (r && r.title) document.title = r.title;
      [].slice.call(document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="shortcut icon"]')).forEach(function (x) { x.remove(); });
      ['icon', 'apple-touch-icon'].forEach(function (rel) { var l = document.createElement('link'); l.rel = rel; l.type = 'image/png'; l.href = 'favicon.png'; document.head.appendChild(l); });
      document.addEventListener('click', function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
        if (!a) return;
        var to = map(a.getAttribute('href'));
        if (!to) return;
        ev.preventDefault(); ev.stopPropagation();
        if (a.target === '_blank') window.open(to, '_blank'); else location.href = to;
      }, true);
    }).catch(function (e) { fail(e.message || e); });
  };
})();
