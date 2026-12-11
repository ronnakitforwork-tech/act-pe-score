// ตัวโหลดหน้าเว็บ ดึงหน้าจาก Apps Script มาแสดง โดยไม่ใช้บัญชี Google ของเครื่อง
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbwdx1ABwm8_CupETt7aXQsBsdcyNfbZVl3Vf19VZnVo7-GF6q7_u1wPxkRJJAtoBXKj/exec';

  function call(fn, args) {
    return fetch(API, {
      method: 'POST', credentials: 'omit', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: args })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) throw new Error(j.error || 'เกิดข้อผิดพลาด');
      return j.data;
    });
  }

  // เลียนแบบ google.script.run ให้โค้ดหน้าเดิมทำงานได้เหมือนเดิม
  function runner(ok, fail) {
    return new Proxy({}, {
      get: function (_, k) {
        if (k === 'withSuccessHandler') return function (f) { return runner(f, fail); };
        if (k === 'withFailureHandler') return function (f) { return runner(ok, f); };
        if (k === 'withUserObject') return function () { return runner(ok, fail); };
        return function () {
          var a = Array.prototype.slice.call(arguments);
          call(k, a).then(function (d) { if (ok) ok(d); })
            .catch(function (e) { if (fail) fail(e instanceof Error ? e : new Error(String(e))); else console.error(e); });
        };
      }
    });
  }
  window.google = { script: { run: runner(null, null) } };

  // ลิงก์ที่ชี้ไปหน้าเดิมใน Apps Script ให้มาหน้าใน GitHub แทน
  function map(href) {
    try {
      var u = new URL(href, location.href);
      if (u.hostname !== 'script.google.com' || !/\/exec$/.test(u.pathname)) return null;
      var p = u.searchParams.get('page');
      var id = u.searchParams.get('id');
      if (p === 'p32102check') return 'index.html' + (id ? '?id=' + encodeURIComponent(id) : '');
      if (p === 'smcheck') return 'index.html?s=sm' + (id ? '&id=' + encodeURIComponent(id) : '');
      if (p === 'clip') return 'clip.html' + (id ? '?id=' + encodeURIComponent(id) : '');
      return null;
    } catch (e) { return null; }
  }

  function fail(msg) {
    document.body.innerHTML = '<div style="font-family:sans-serif;max-width:480px;margin:60px auto;padding:24px;text-align:center;color:#002046">' +
      '<p style="font-size:18px">โหลดหน้าไม่สำเร็จ</p><p style="color:#a00">' + String(msg).replace(/</g, '&lt;') +
      '</p><button onclick="location.reload()" style="padding:10px 22px;font-size:16px;border-radius:10px;border:0;background:#002046;color:#fff">ลองใหม่</button></div>';
  }

  window.loadPage = function (name) {
    var q = {};
    new URLSearchParams(location.search).forEach(function (v, k) { q[k] = v; });
    call('page', [name, q]).then(function (html) {
      document.open();
      document.write(html);
      document.close();
      document.addEventListener('click', function (ev) {
        var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
        if (!a) return;
        var to = map(a.getAttribute('href'));
        if (to) { ev.preventDefault(); ev.stopPropagation(); location.href = to; }
      }, true);
    }).catch(function (e) { fail(e.message || e); });
  };
})();
