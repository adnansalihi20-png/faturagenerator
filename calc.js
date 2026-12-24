// Llogaritjet e faturës. Të gjitha shumat mbahen në centë (numra të plotë).
(function (root) {
  // Pranon "1,45", "1.45", "1.234,56" dhe "1,234.56". Kthen NaN nëse s'është numër.
  function parseNum(s) {
    s = String(s == null ? '' : s).replace(/[\s€]/g, '');
    if (!s) return NaN;
    var c = s.lastIndexOf(','), d = s.lastIndexOf('.');
    if (c > -1 && d > -1) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else s = s.replace(',', '.');
    return /^\d*\.?\d+$|^\d+\.$/.test(s) ? Number(s) : NaN;
  }
  // Heq gabimet e presjes lëvizëse (p.sh. 1.005 * 100) para rrumbullakimit.
  function round(x) { return Math.round(Number(x.toPrecision(12))); }

  // lines: [{qty, price, rate}], inclusive: a e përfshin çmimi TVSH-në
  function totals(lines, inclusive) {
    var groups = {}, out = { lines: [], vat: [], net: 0, tax: 0, gross: 0 };
    lines.forEach(function (l) {
      var c = round(l.qty * l.price * 100);
      out.lines.push(c);
      groups[l.rate] = (groups[l.rate] || 0) + c;
    });
    Object.keys(groups).map(Number).sort(function (a, b) { return b - a; }).forEach(function (r) {
      var sum = groups[r];
      var tax = inclusive ? round(sum * r / (100 + r)) : round(sum * r / 100);
      var net = inclusive ? sum - tax : sum;
      out.vat.push({ rate: r, net: net, tax: tax });
      out.net += net; out.tax += tax; out.gross += net + tax;
    });
    return out;
  }
  function money(c) {
    var s = String(Math.abs(c)).padStart(3, '0');
    return (c < 0 ? '-' : '') + s.slice(0, -2).replace(/\B(?=(\d{3})+$)/g, '.') + ',' + s.slice(-2);
  }
  var api = { parseNum: parseNum, totals: totals, money: money };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Calc = api;
})(this);
