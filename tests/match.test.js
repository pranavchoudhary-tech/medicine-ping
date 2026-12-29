// One case for each row of the matching rules in docs/REQUIREMENTS.md, and for the traps in the real lists.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, cleanBatch } from '../rules/match.js';
import { expired, sentence } from '../rules/words.js';

const strip = { name: 'Demo Tablet 40', ingredient: 'Demozole', maker: 'Sample Pharma', batch: 'DEMO123', expiry: '12/2027' };
const entry = {
  name: 'Demozole Tablets IP 40 mg',
  brand: 'Demo Tablet 40',
  maker: 'M/s. Sample Pharma Pvt. Ltd., 1 Example Road',
  batch: 'DEMO123',
  expiry: 'Dec-2027',
};
const other = { name: 'Other Syrup', ingredient: 'Otherine', maker: 'Another Company' };
const result = (mine, listed) => check({ ...strip, ...mine }, [{ ...entry, ...listed }]).result;

test('everything matches: failed', () => {
  assert.equal(result(), 'failed');
});

test('expiry not known: still failed', () => {
  assert.equal(result({ expiry: '' }), 'failed');
  assert.equal(result({}, { expiry: null }), 'failed');
});

test('another expiry month: not sure', () => {
  assert.equal(result({ expiry: '11/2027' }), 'not sure');
});

test('only the maker or only the medicine matches: not sure', () => {
  assert.equal(result({ maker: other.maker }), 'not sure');
  assert.equal(result({ name: other.name, ingredient: other.ingredient }), 'not sure');
});

const noIngredient = { name: other.name, ingredient: '' };
const asksFor = (mine, listed) => {
  const answer = check({ ...strip, ...mine }, [{ ...entry, ...listed }]);
  assert.equal(answer.result, 'detail missing');
  return answer.records[0].missing;
};

test('nothing is different, only empty: the app asks for the empty boxes', () => {
  assert.deepEqual(asksFor({ maker: '' }), ['maker']);
  assert.deepEqual(asksFor({ maker: '', expiry: '' }), ['maker']);
  assert.deepEqual(asksFor(noIngredient, { brand: 'NA' }), ['ingredient']);
  assert.deepEqual(asksFor({ ...noIngredient, maker: '', expiry: '' }, { brand: 'NA' }), ['maker', 'ingredient']);
  for (const text of ['NA', 'not readable', 'Not visible', 'Unknown', "can't read", 'cut off', '-', '?']) {
    assert.deepEqual(asksFor({ maker: text, name: other.name, ingredient: text }, { brand: 'NA' }), ['maker', 'ingredient'], text);
  }
});

test('a box is empty, but something else is different: not sure', () => {
  assert.equal(result({ maker: '', expiry: '11/2027' }), 'not sure');
  assert.equal(result({ maker: '', name: other.name, ingredient: other.ingredient }), 'not sure');
  assert.equal(result({ maker: other.maker, ...noIngredient }, { brand: 'NA' }), 'not sure');
  for (const batch of ['DEM0123', 'DEMO124']) assert.equal(result({ batch, maker: '' }), 'not sure', batch);
});

test('the list does not name the maker: not sure, because typing more does not help', () => {
  for (const maker of ['Not Mentioned', 'Under\nInvestigation', 'NA']) {
    assert.equal(result({}, { maker }), 'not sure', maker);
    assert.equal(result({ maker: '' }, { maker }), 'not sure', maker);
    assert.equal(result({ batch: 'DEMO124' }, { maker }), 'not sure', maker);
    assert.equal(result(noIngredient, { brand: 'NA', maker }), 'not sure', maker);
  }
});

test('the medicine has no clear word: not sure, and no question for a box that is filled in', () => {
  assert.equal(result(noIngredient, { name: 'RL 500 ml', brand: 'NA' }), 'not sure');
  assert.equal(result({ name: 'ABC 50', ingredient: 'ORS' }, { brand: 'NA' }), 'not sure');
});

test('only the batch number is the same: not on the list, because numbers repeat', () => {
  assert.equal(result(other), 'not on the list');
});

test('look-alikes such as 0 and O: like the same number, but never failed', () => {
  for (const batch of ['DEM0123', 'DEMOI23', 'DEMOL23', 'DEM0IZ3']) assert.equal(result({ batch }), 'not sure', batch);
  assert.equal(result({ batch: 'DEM0123', maker: other.maker }), 'not sure');
  assert.equal(result({ batch: 'DEM0123', ...noIngredient }, { brand: 'NA' }), 'not sure');
  assert.equal(result({ batch: 'DEM0123', ...other }), 'not on the list');
});

test('one character different: not sure, but only if nothing else is different', () => {
  for (const batch of ['DEMO124', 'DEMO12', 'DEMO1234', 'DEM0I24']) assert.equal(result({ batch }), 'not sure', batch);
  assert.equal(result({ batch: 'DEMO124', maker: '' }), 'not sure');
  assert.equal(result({ batch: 'DEMO124', ...noIngredient }, { brand: 'NA' }), 'not sure');
  assert.equal(result({ batch: 'DEMO124', ...noIngredient, maker: '' }, { brand: 'NA' }), 'not on the list');
  assert.equal(result({ batch: 'DEMO124', maker: other.maker }), 'not on the list');
  assert.equal(result({ batch: 'DEMO124', name: other.name, ingredient: other.ingredient }), 'not on the list');
  assert.equal(result({ batch: 'DEMO124', expiry: '11/2027' }), 'not on the list');
  assert.equal(result({ batch: 'DEMO124', expiry: '' }), 'not sure');
  assert.equal(result({ batch: 'DEMO145' }), 'not on the list');
});

test('the closest number comes first', () => {
  const { records } = check({ ...strip, batch: 'DEM0123' }, [{ ...entry, batch: 'DEMO124' }, entry]);
  assert.deepEqual(records.map(one => one.entry.batch), ['DEMO123', 'DEMO124']);
});

test('no batch number: can\'t check', () => {
  for (const batch of ['', 'NA', 'Not mentioned', 'not readable', 'Unlabeled', '?', '12']) assert.equal(result({ batch }), "can't check", batch);
});

test('failed wins over a missing detail, and that wins over not sure', () => {
  const both = check(strip, [{ ...entry, expiry: 'Jan-2025' }, entry]);
  assert.equal(both.result, 'failed');
  assert.equal(both.records.length, 1);
  const mine = { ...strip, ingredient: '' };
  const noBrand = { ...entry, brand: 'NA' };
  assert.equal(check(mine, [noBrand, entry]).result, 'failed');
  assert.equal(check(mine, [{ ...noBrand, expiry: 'Jan-2025' }, noBrand]).result, 'detail missing');
});

test('an entry that left the page is shown as removed', () => {
  assert.equal(result({}, { removedOn: new Date() }), 'removed');
  assert.equal(result({ batch: 'DEMO124' }, { removedOn: new Date() }), 'not on the list');
  assert.equal(check(strip, [{ ...entry, removedOn: new Date() }, entry]).result, 'failed');
});

test('batch numbers are cleaned', () => {
  for (const text of ['demo123', 'B.No. DEMO-123', 'Batch No: DEMO 123', 'LOT DEMO123', 'Batch Number DEMO/123', 'B.No. b.no: DEMO123']) {
    assert.equal(cleanBatch(text), 'DEMO123', text);
  }
});

test('one entry with two batch numbers, a note or a line break', () => {
  for (const batch of ['DEMO123, DEMO456', '(a) DEMO456 (b) DEMO123', 'DEMO123 (two samples)', 'DEMO12\n3', 'DEMO123 & 124']) {
    assert.equal(result({}, { batch }), 'failed', batch);
  }
});

test('the maker is written in different ways', () => {
  assert.equal(result({ maker: 'JM Laboratories' }, { maker: 'M/s J.M. Laboratories, Village Example' }), 'failed');
  assert.equal(result({ maker: 'JM Laboratories' }, { maker: 'M/s B.M. Laboratories' }), 'not sure');
  assert.equal(result({ maker: 'Mfd. by: SAMPLE PHARMA' }, { maker: 'Mfg by Sample Pharma' }), 'failed');
  assert.equal(result({}, { maker: 'M/s, Sample Pharma Pvt. Ltd.' }), 'failed');
  assert.equal(result({ maker: 'Dr Examples Labs' }, { maker: "Dr. Example's Laboratories Ltd." }), 'failed');
});

test('two companies that only share a general word are not the same maker', () => {
  assert.equal(result({ maker: 'Pharma Demo Lab' }, { maker: 'Pharma Sample Healthcare' }), 'not sure');
  assert.equal(result({ maker: 'Shree Demo Pharma' }, { maker: 'Sri Demo Pharmaceuticals' }), 'failed');
});

test('another medicine of the same maker with the same batch number: not sure, never failed', () => {
  // One maker on the real lists used one batch number for five different injections.
  const mine = { name: 'Amodemo', ingredient: 'Amodemo Sulphate', expiry: '' };
  assert.equal(result(mine, { name: 'Gentademo Sulphate Injection IP', brand: 'NA' }), 'not sure');
});

test('the marketing company and no ingredient: not sure, because most entries have no brand name', () => {
  const mine = { maker: 'Big Marketing Company', ingredient: '' };
  assert.equal(result(mine, { brand: 'NA' }), 'not sure');
  assert.equal(result({ ...mine, ingredient: 'Otherine', name: 'Other' }, { brand: 'NA' }), 'not on the list');
});

test('the app never says safe, fake, genuine or 100%, and never tells anyone to stop', () => {
  const list = { month: '2026-11', sample: false };
  const all = ['failed', 'detail missing', 'not sure', 'removed', 'not on the list', "can't check"]
    .map(one => sentence(one, { list, checked: 'x to y', same: { batch: true }, missing: ['maker', 'ingredient'] }));
  for (const text of [...all, expired('Demo Syrup', '2027-01')]) {
    assert.doesNotMatch(text.replace("Don't stop a medicine", ''), /safe|fake|genuine|100%|stop/i);
  }
  assert.match(all[0], /failed list \(November 2026\).*doctor or chemist/);
});

test('the answer names what is the same and what is missing', () => {
  const list = { month: '2026-11', sample: false };
  const words = (mine, listed) => {
    const { result: found, records } = check({ ...strip, ...mine }, [{ ...entry, ...listed }]);
    return sentence(found, { ...records[0], list });
  };
  assert.equal(
    words({ maker: '' }),
    "The batch number, medicine and expiry date are the same as on the government's failed list (November 2026). " +
      'Please add the maker to be sure, because other medicines can have the same batch number. ' +
      "If you can't read that, look on the box or the bill, or ask your chemist.",
  );
  assert.match(
    words({ ...noIngredient, maker: '', expiry: '' }, { brand: 'NA' }),
    /^The batch number is the same as .* Please add the maker and the main ingredient to be sure/,
  );
});
