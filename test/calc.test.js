const test = require('node:test'), a = require('node:assert');
const { parseNum, totals, money } = require('../calc.js');
test('lexon numrat', () => {
  a.equal(parseNum('1,45'), 1.45); a.equal(parseNum('1.45'), 1.45);
  a.equal(parseNum('1.234,56'), 1234.56); a.equal(parseNum('1,234.56'), 1234.56);
  a.ok(Number.isNaN(parseNum(''))); a.ok(Number.isNaN(parseNum('abc'))); a.ok(Number.isNaN(parseNum('-5')));
});
test('TVSH e përfshirë në çmim', () => {
  const t = totals([{ qty: 40, price: 1.18, rate: 18 }], true);
  a.deepEqual([t.net, t.tax, t.gross], [4000, 720, 4720]);
});
test('TVSH shtesë, norma të përziera', () => {
  const t = totals([{ qty: 2, price: 10, rate: 18 }, { qty: 1, price: 5, rate: 8 }, { qty: 1, price: 1, rate: 0 }], false);
  a.deepEqual([t.net, t.tax, t.gross], [2600, 400, 3000]);
});
test('rrumbullakimi', () => a.equal(totals([{ qty: 1, price: 1.005, rate: 0 }], true).gross, 101));
test('formati', () => { a.equal(money(123456), '1.234,56'); a.equal(money(5), '0,05'); a.equal(money(100000000), '1.000.000,00'); });
