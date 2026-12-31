'use strict';
// Realistic saved information, exactly as older versions of the starter app would have stored it.
// When you change a saved shape, add a sample of the OLD shape here first. Never edit an old sample.
const TRICKY = ['Milk', 'Call Grandma 📞', 'Buy 2" screws & <b>bolts</b>', 'Crème brûlée for José', 'שלום / 你好', "Don't forget the kids' forms"];

module.exports = {
  TRICKY,
  1: JSON.stringify(TRICKY),
  2: JSON.stringify({ schema: 2, items: TRICKY.map((text, i) => ({ text, done: i % 2 === 1 })) }),
  3: JSON.stringify({ schema: 3, items: TRICKY.map((text, i) => ({ id: `item-${i}`, text, done: i % 2 === 1, made: 1766000000000 + i })) })
};
