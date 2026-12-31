'use strict';
/* What THIS app saves. Replace it with your own app's information.
   Raise "schema" every time the saved shape changes, and add a step to "migrations". Never edit an old step.

   The example is a simple list. Shapes 1 and 2 were never published. They are here as worked examples
   of upgrades, and the tests use them to prove that older information survives. */
self.Model = (() => {
  const SCHEMA = 3, MOST = 2000, LONGEST = 200;
  const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');

  const clean = text => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, LONGEST);

  function sameCount(before, after) {
    if (before.length !== after.length) throw new Error(`Started with ${before.length} items and ended with ${after.length}.`);
    return after;
  }

  return {
    id: APP.id, schema: SCHEMA, LONGEST, MOST, clean,
    fresh: () => ({ schema: SCHEMA, items: [] }),
    schemaOf: value => (Array.isArray(value) ? 1 : value?.schema),

    // Each step receives a copy of the older shape and returns the next one. If a step throws, the original is kept.
    migrations: {
      // 1 was a plain list of words: ["Milk", "Bread"]
      2: old => ({ schema: 2, items: sameCount(old, old.map(text => ({ text: String(text), done: false }))) }),
      // 2 had no ids and no dates: { schema: 2, items: [{ text, done }] }
      3: old => ({ schema: 3, items: sameCount(old.items, old.items.map(i => ({ id: newId(), text: i.text, done: i.done === true, made: null }))) })
    },

    /* Checks everything, and builds a new clean object with only the parts we know.
       It throws when something is wrong. It never drops an item quietly. */
    tidy(value) {
      if (!isObject(value) || value.schema !== SCHEMA || !Array.isArray(value.items)) throw new Error('This is not a list from this app.');
      if (value.items.length > MOST) throw new Error('There are too many items.');
      const seen = new Set();
      return {
        schema: SCHEMA,
        items: value.items.map(i => {
          if (!isObject(i) || typeof i.id !== 'string' || !/^[\w-]{1,64}$/.test(i.id) || seen.has(i.id)) throw new Error('An item has a missing or repeated id.');
          if (typeof i.text !== 'string' || !i.text.trim()) throw new Error('An item has no words.');
          if (typeof i.done !== 'boolean') throw new Error('An item is neither done nor not done.');
          if (i.made !== null && !Number.isFinite(i.made)) throw new Error('An item has an unusable date.');
          seen.add(i.id);
          return { id: i.id, text: i.text, done: i.done, made: i.made };
        })
      };
    },

    newItem: (text, made = Date.now()) => ({ id: newId(), text: clean(text), done: false, made })
  };
})();
