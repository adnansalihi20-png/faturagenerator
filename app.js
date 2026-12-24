(function () {
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'fatura-generator', BIZ = ['b_name', 'b_nui', 'b_vat', 'b_addr', 'b_tel', 'b_bank'];
  var items = $('items');

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(load(), o))); } catch (e) {} }
  function today() { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  // "7/2026" -> "8/2026", "F-009" -> "F-010"
  function next(no) { return no.replace(/\d+/, function (n) { return String(Number(n) + 1).padStart(n.length, '0'); }); }

  function addRow() {
    items.appendChild($('row').content.cloneNode(true));
    return items.lastElementChild;
  }
  function get(row, k) { return row.querySelector('[data-k=' + k + ']'); }
  function read() {
    return Array.from(items.children).map(function (row) {
      return { row: row, desc: get(row, 'desc').value.trim(), qty: Calc.parseNum(get(row, 'qty').value),
        price: Calc.parseNum(get(row, 'price').value), unit: get(row, 'unit').value, rate: Number(get(row, 'rate').value) };
    });
  }
  function rowsOf(t) {
    var r = [['Vlera pa TVSH', t.net]];
    t.vat.forEach(function (v) { r.push(['TVSH ' + v.rate + '%', v.tax]); });
    return r.concat([['Gjithsej për pagesë', t.gross]]);
  }
  function refresh() {
    var ls = read().map(function (l) { return Object.assign(l, { qty: l.qty || 0, price: l.price || 0 }); });
    var t = Calc.totals(ls, $('incl').checked), dl = $('totals');
    ls.forEach(function (l, i) { get(l.row, 'total').textContent = Calc.money(t.lines[i]) + ' €'; });
    dl.textContent = '';
    rowsOf(t).forEach(function (r, i, a) {
      ['dt', 'dd'].forEach(function (tag, j) {
        var e = document.createElement(tag); e.textContent = j ? Calc.money(r[1]) + ' €' : r[0];
        if (i === a.length - 1) e.className = 'big';
        dl.appendChild(e);
      });
    });
  }
  function validate(ls) {
    var bad = [];
    function mark(el, wrong) { el.setAttribute('aria-invalid', wrong); if (wrong) bad.push(el); }
    ['b_name', 'c_name', 'i_no', 'i_date'].forEach(function (id) { mark($(id), !$(id).value.trim()); });
    ls.forEach(function (l) {
      mark(get(l.row, 'desc'), !l.desc); mark(get(l.row, 'qty'), !(l.qty > 0)); mark(get(l.row, 'price'), !(l.price >= 0));
    });
    $('msg').textContent = bad.length ? 'Plotëso fushat e shënuara me të kuqe.' : '';
    if (bad[0]) bad[0].focus();
    return !bad.length;
  }

  function pdf(ls) {
    var d = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), L = 18, R = 192, y;
    d.addFileToVFS('r.ttf', FONTS.regular); d.addFont('r.ttf', 'DV', 'normal');
    d.addFileToVFS('b.ttf', FONTS.bold); d.addFont('b.ttf', 'DV', 'bold');
    var v = function (id) { return $(id).value.trim(); };
    function txt(s, x, yy, o) {
      o = o || {}; d.setFont('DV', o.b ? 'bold' : 'normal'); d.setFontSize(o.s || 9);
      d.setTextColor(o.m ? 95 : 25); d.text(s, x, yy, { align: o.a || 'left' });
    }
    function wrap(s, w, size, bold) { d.setFont('DV', bold ? 'bold' : 'normal'); d.setFontSize(size); return d.splitTextToSize(s, w); }
    function block(list, x, yy, w) {
      list.forEach(function (p) {
        if (!p[0]) return;
        wrap(p[0], w, p[1] || 9, p[2]).forEach(function (line) { txt(line, x, yy, { s: p[1], b: p[2] }); yy += (p[1] || 9) * 0.5; });
      });
      return yy;
    }
    var pre = function (label, id) { return v(id) ? label + v(id) : ''; };
    var y1 = block([[v('b_name'), 14, true], [pre('NUI: ', 'b_nui')], [pre('Nr. TVSH: ', 'b_vat')], [v('b_addr')], [pre('Tel: ', 'b_tel')]], L, 24, 100);
    txt('FATURË', R, 25, { s: 20, b: true, a: 'right' });
    txt('Nr. ' + v('i_no'), R, 33, { s: 10, a: 'right' });
    txt('Data: ' + v('i_date').split('-').reverse().join('.'), R, 38.5, { s: 10, a: 'right' });
    y = Math.max(y1, 42) + 6;
    txt('Klienti', L, y, { m: true });
    y = block([[v('c_name'), 11, true], [pre('NUI: ', 'c_nui')], [v('c_addr')]], L, y + 6, 120) + 6;

    var X = { qty: 112, price: 146, rate: 163 };
    function head() {
      txt('Përshkrimi', L, y, { b: true }); txt('Sasia', X.qty, y, { b: true, a: 'right' }); txt('Çmimi €', X.price, y, { b: true, a: 'right' });
      txt('TVSH', X.rate, y, { b: true, a: 'right' }); txt('Vlera €', R, y, { b: true, a: 'right' });
      d.setDrawColor(25); d.setLineWidth(0.4); d.line(L, y + 2.5, R, y + 2.5); y += 8.5;
    }
    function room(h, withHead) { if (y + h > 280) { d.addPage(); y = 22; if (withHead) head(); } }
    var t = Calc.totals(ls, $('incl').checked);
    head();
    ls.forEach(function (l, i) {
      var w = wrap(l.desc, 66, 9); room(w.length * 4.5 + 4, true);
      var price = String(l.price), dec = (price.split('.')[1] || '').length;
      w.forEach(function (s, j) { txt(s, L, y + j * 4.5); });
      txt(String(l.qty).replace('.', ',') + ' ' + l.unit, X.qty, y, { a: 'right' });
      txt(l.price.toFixed(Math.max(2, dec)).replace('.', ','), X.price, y, { a: 'right' });
      txt(l.rate + '%', X.rate, y, { a: 'right' }); txt(Calc.money(t.lines[i]), R, y, { a: 'right' });
      y += w.length * 4.5; d.setDrawColor(205); d.setLineWidth(0.2); d.line(L, y - 1.5, R, y - 1.5); y += 4;
    });
    var sums = rowsOf(t); room(sums.length * 6 + 14); 
    txt($('incl').checked ? 'Çmimet e përfshijnë TVSH-në.' : 'Çmimet janë pa TVSH.', L, y + 3, { s: 8, m: true });
    sums.forEach(function (r, i) {
      var last = i === sums.length - 1; y += last ? 8 : 6;
      txt(r[0], 164, y - 3, { a: 'right', b: last, s: last ? 11 : 9 }); txt(Calc.money(r[1]) + (last ? ' €' : ''), R, y - 3, { a: 'right', b: last, s: last ? 11 : 9 });
    });
    y += 8;
    var foot = [].concat(v('b_bank') ? wrap('Llogaria bankare: ' + v('b_bank'), 174, 9) : [], v('note') ? wrap(v('note'), 174, 9) : []);
    foot.forEach(function (s) { room(5); txt(s, L, y); y += 4.8; });
    room(28); y += 20; d.setDrawColor(95); d.line(L, y, 78, y); d.line(132, y, R, y);
    txt('Faturoi', 48, y + 5, { a: 'center', m: true }); txt('Pranoi', 162, y + 5, { a: 'center', m: true });
    var n = d.getNumberOfPages();
    if (n > 1) for (var p = 1; p <= n; p++) { d.setPage(p); txt('Faqja ' + p + ' / ' + n, 105, 290, { a: 'center', s: 8, m: true }); }
    return { doc: d, name: 'Fatura-' + v('i_no').replace(/[^\p{L}\d_-]+/gu, '-') + '.pdf' };
  }
  function make() {
    var ls = read(); if (!validate(ls)) return null;
    save({ last: $('i_no').value.trim() }); return pdf(ls);
  }

  $('f').addEventListener('submit', function (e) { e.preventDefault(); var r = make(); if (r) r.doc.save(r.name); });
  $('share').addEventListener('click', function () {
    var r = make(); if (!r) return;
    navigator.share({ files: [new File([r.doc.output('blob')], r.name, { type: 'application/pdf' })] })
      .catch(function (e) { if (e.name !== 'AbortError') $('msg').textContent = 'Ndarja dështoi. Provo «Shkarko PDF».'; });
  });
  try { $('share').hidden = !navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }); } catch (e) {}
  $('add').addEventListener('click', function () { get(addRow(), 'desc').focus(); refresh(); });
  items.addEventListener('click', function (e) {
    if (!e.target.classList.contains('del')) return;
    e.target.closest('.item').remove(); if (!items.children.length) addRow(); refresh();
  });
  $('new').addEventListener('click', function () {
    if (!confirm('Të fshihen klienti dhe artikujt e kësaj fature?')) return;
    ['c_name', 'c_nui', 'c_addr', 'note'].forEach(function (id) { $(id).value = ''; });
    items.textContent = ''; addRow(); start(); refresh(); $('msg').textContent = '';
  });
  $('f').addEventListener('input', function (e) {
    e.target.removeAttribute('aria-invalid');
    if (!document.querySelector('[aria-invalid=true]')) $('msg').textContent = '';
    if (BIZ.indexOf(e.target.id) > -1) { var b = {}; BIZ.forEach(function (k) { b[k] = $(k).value; }); save({ biz: b }); }
    if (e.target.id === 'incl') save({ incl: e.target.checked });
    refresh();
  });
  function start() {
    var s = load(); $('i_no').value = s.last ? next(s.last) : '1/' + new Date().getFullYear(); $('i_date').value = today();
  }
  var s = load(); BIZ.forEach(function (k) { $(k).value = (s.biz || {})[k] || ''; });
  if (s.incl === false) $('incl').checked = false;
  start(); addRow(); refresh();
})();
