/* Second Decoction: basket, bag blend hover, motion layer. */
(function () {
  'use strict';

  var blends = [
    { id: 'house', name: 'House blend 80:20 chicory', price: 240 },
    { id: 'arabica', name: 'Pure Arabica', price: 380 },
    { id: 'peaberry', name: 'Peaberry', price: 420 }
  ];

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');

  var hero = document.getElementById('hero');
  var rows = Array.prototype.slice.call(document.querySelectorAll('.bean'));
  var linesEl = document.getElementById('basketLines');
  var emptyEl = document.getElementById('basketEmpty');
  var totalEl = document.getElementById('basketTotal');
  var orderBtn = document.getElementById('basketOrder');
  var msgEl = document.getElementById('basketMsg');

  var state = { qty: [1, 0, 0], placed: false, total: -1 };

  function rupees(n) {
    return '\u20B9' + n.toLocaleString('en-IN');
  }

  function emit(name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }

  /* ---------- Headline word split (keeps the text intact) ---------- */
  var h1 = document.getElementById('hero-title');
  var words = [];
  if (h1 && h1.hasAttribute('data-split')) {
    var parts = h1.textContent.trim().split(/\s+/);
    h1.textContent = '';
    parts.forEach(function (word, i) {
      var span = document.createElement('span');
      span.className = 'word';
      span.textContent = word;
      h1.appendChild(span);
      words.push(span);
      if (i < parts.length - 1) h1.appendChild(document.createTextNode(' '));
    });
  }

  /* ---------- Basket ---------- */
  function renderBasket() {
    var total = 0;
    var count = 0;
    linesEl.textContent = '';

    blends.forEach(function (blend, i) {
      var q = state.qty[i];
      total += q * blend.price;
      count += q;
      if (q > 0) {
        var li = document.createElement('li');
        li.className = 'basket__line';
        var label = document.createElement('span');
        label.textContent = blend.name + ' \u00D7 ' + q;
        var amount = document.createElement('span');
        amount.textContent = rupees(q * blend.price);
        li.appendChild(label);
        li.appendChild(amount);
        linesEl.appendChild(li);
      }
    });

    emptyEl.hidden = count > 0;
    totalEl.textContent = rupees(total);
    if (state.total !== -1 && state.total !== total) {
      totalEl.classList.remove('is-bump');
      void totalEl.offsetWidth;
      totalEl.classList.add('is-bump');
    }
    state.total = total;
    orderBtn.disabled = count === 0 || state.placed;
    msgEl.hidden = !state.placed;
  }

  function renderRows() {
    rows.forEach(function (row, i) {
      var countEl = row.querySelector('.bean__count');
      var minus = row.querySelector('[data-delta="-1"]');
      var plus = row.querySelector('[data-delta="1"]');
      countEl.textContent = String(state.qty[i]);
      minus.disabled = state.qty[i] === 0;
      plus.disabled = state.qty[i] >= 99;
    });
  }

  function render() {
    renderRows();
    renderBasket();
  }

  function setBagBlend(index) {
    emit('decoction:blend', { index: index });
  }

  rows.forEach(function (row) {
    var index = Number(row.getAttribute('data-bean'));

    row.addEventListener('click', function (event) {
      var btn = event.target.closest('.qty-btn');
      if (!btn) return;
      var next = state.qty[index] + Number(btn.getAttribute('data-delta'));
      state.qty[index] = Math.max(0, Math.min(99, next));
      state.placed = false;
      render();
      setBagBlend(index);
    });

    row.addEventListener('pointerenter', function () { setBagBlend(index); });
    row.addEventListener('pointerleave', function () { setBagBlend(0); });
    row.addEventListener('focusin', function () { setBagBlend(index); });
    row.addEventListener('focusout', function () { setBagBlend(0); });
  });

  orderBtn.addEventListener('click', function () {
    state.placed = true;
    render();
    msgEl.hidden = false;
  });

  /* ---------- Scroll reveals ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (reduce.matches || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Nav pill ---------- */
  var navLinks = document.querySelector('.nav__links');
  var pill = navLinks && navLinks.querySelector('.nav__pill');
  if (pill) {
    var links = Array.prototype.slice.call(navLinks.querySelectorAll('a'));
    var movePill = function (link) {
      if (!link) {
        pill.classList.remove('is-on');
        return;
      }
      var navRect = navLinks.getBoundingClientRect();
      var linkRect = link.getBoundingClientRect();
      pill.style.width = linkRect.width + 'px';
      pill.style.transform = 'translate3d(' + (linkRect.left - navRect.left) + 'px, 0, 0)';
      pill.classList.add('is-on');
    };
    links.forEach(function (link) {
      link.addEventListener('pointerenter', function () { movePill(link); });
      link.addEventListener('focus', function () { movePill(link); });
      link.addEventListener('blur', function () { pill.classList.remove('is-on'); });
    });
    navLinks.addEventListener('pointerleave', function () { pill.classList.remove('is-on'); });
    window.addEventListener('resize', function () { pill.classList.remove('is-on'); });
  }

  /* ---------- Magnetic buttons and click ripple ---------- */
  if (fine.matches && !reduce.matches) {
    Array.prototype.forEach.call(document.querySelectorAll('.btn'), function (btn) {
      btn.addEventListener('pointermove', function (event) {
        var r = btn.getBoundingClientRect();
        var dx = (event.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (event.clientY - (r.top + r.height / 2)) / r.height;
        btn.style.setProperty('--mx', (dx * 14).toFixed(1) + 'px');
        btn.style.setProperty('--my', (dy * 10).toFixed(1) + 'px');
      });
      btn.addEventListener('pointerleave', function () {
        btn.style.setProperty('--mx', '0px');
        btn.style.setProperty('--my', '0px');
      });
      btn.addEventListener('click', function (event) {
        var r = btn.getBoundingClientRect();
        var ripple = document.createElement('span');
        ripple.className = 'btn__ripple';
        ripple.style.setProperty('--rx', (event.clientX - r.left) + 'px');
        ripple.style.setProperty('--ry', (event.clientY - r.top) + 'px');
        btn.appendChild(ripple);
        window.setTimeout(function () { ripple.remove(); }, 700);
      });
    });
  }

  /* ---------- Pointer tilt on the two photographs ---------- */
  if (fine.matches && !reduce.matches) {
    Array.prototype.forEach.call(document.querySelectorAll('.tilt'), function (fig) {
      var img = fig.querySelector('img');
      if (!img) return;
      fig.addEventListener('pointermove', function (event) {
        var r = fig.getBoundingClientRect();
        var px = (event.clientX - r.left) / r.width - 0.5;
        var py = (event.clientY - r.top) / r.height - 0.5;
        fig.classList.add('is-tilting');
        img.style.transform =
          'rotateX(' + (-py * 7).toFixed(2) + 'deg) rotateY(' + (px * 8).toFixed(2) + 'deg) scale3d(1.03, 1.03, 1.03)';
      });
      fig.addEventListener('pointerleave', function () {
        fig.classList.remove('is-tilting');
        img.style.transform = '';
      });
    });
  }

  render();
})();
