/* Return link.
   The service pages (/services/...) are reached mostly from Google and
   aren't in the main menu. When someone moves from one of them to the
   rest of the site, a small "Back to ..." tag sits in the bottom-left
   corner so they can get back to where they started. Nobody else ever
   sees it, and it goes away for the session once closed. */
(function () {
  var KEY = 'jb-return';
  function read() { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function write(v) { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch (e) {} }

  var onService = /\/services\/[^\/.]+(\.html)?$/.test(location.pathname);
  if (onService) {
    var h1 = document.querySelector('h1');
    var label = h1 ? (h1.childNodes[0] && h1.childNodes[0].textContent || h1.textContent).trim() : document.title;
    write({ href: location.pathname, label: label });
    return;
  }

  var back = read();
  if (!back || !back.href || !back.label) return;

  function show() {
    var css = document.createElement('style');
    css.textContent =
      '.jb-return{position:fixed;left:20px;top:84px;z-index:40;display:flex;align-items:center;gap:2px;' +
      'background:rgba(251,248,244,0.92);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);' +
      'border:1px solid rgba(42,32,21,0.12);box-shadow:0 4px 18px rgba(0,0,0,0.12);' +
      'color:#2A2015;font-family:Inter,sans-serif;font-size:10.5px;font-weight:500;letter-spacing:0.14em;' +
      'text-transform:uppercase;border-radius:999px;opacity:0;transform:translateY(-6px);' +
      'transition:opacity .5s ease,transform .5s ease;max-width:calc(100vw - 40px);}' +
      '.jb-return.is-in{opacity:1;transform:none;}' +
      '.jb-return a{color:inherit;text-decoration:none;padding:10px 6px 10px 16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.jb-return a:hover{color:#000;}' +
      '.jb-return button{background:none;border:0;color:inherit;opacity:.6;cursor:pointer;font-size:15px;line-height:1;padding:8px 14px 9px 8px;}' +
      '.jb-return button:hover{opacity:1;}' +
      '@media (prefers-reduced-motion: reduce){.jb-return{transition:none;}}';
    document.head.appendChild(css);

    var box = document.createElement('div');
    box.className = 'jb-return';
    var a = document.createElement('a');
    a.href = back.href;
    a.textContent = '← Back to ' + back.label;
    var x = document.createElement('button');
    x.type = 'button';
    x.setAttribute('aria-label', 'Hide');
    x.textContent = '×';
    x.addEventListener('click', function () {
      write(null);
      box.classList.remove('is-in');
      setTimeout(function () { box.remove(); }, 500);
    });
    box.appendChild(a);
    box.appendChild(x);
    document.body.appendChild(box);

    // Sit just under the fixed header, lined up with the logo.
    function place() {
      var nav = document.querySelector('.site-nav');
      var mark = document.querySelector('.nav-mark');
      if (nav) box.style.top = (nav.getBoundingClientRect().bottom + 12) + 'px';
      if (mark) box.style.left = Math.max(12, mark.getBoundingClientRect().left) + 'px';
    }
    place();
    window.addEventListener('resize', place);
    setTimeout(function () { place(); box.classList.add('is-in'); }, 900);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
  else show();
})();
