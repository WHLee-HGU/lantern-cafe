import test from 'node:test';
import assert from 'node:assert/strict';
import {units} from '../docs/academy/lessons.js';
import {companions, companionArt, companionSrc} from '../docs/academy/keepsake-art.js';

test('each unit has a distinct companion with a bilingual name and story', () => {
  assert.equal(companions.length, units.length);
  assert.ok(companions.length >= 23);
  for (const field of ['name','ko','story','storyKo']) {
    assert.equal(new Set(companions.map(c => c[field])).size, units.length, field);
    const alphabet = field === 'ko' || field === 'storyKo' ? /[가-힣]/ : /[A-Za-z]/;
    for (const [i, c] of companions.entries()) assert.match(c[field], alphabet, units[i].title);
  }
});

test('companion stickers are unique, square, self-contained SVGs usable as image URLs', () => {
  const images = new Set();
  for (const i of companions.keys()) {
    const svg = companionArt(i);
    assert.match(svg, /^<svg [^>]*width="480" height="480" viewBox="0 0 160 160"/);
    assert.match(svg, /<\/svg>$/);
    assert.match(svg, /<path /);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|javascript:|\s(?:id|href|on\w+)=|url\(/i);
    for (const [,tag] of svg.matchAll(/<(\w+)\b/g)) assert.ok(['svg','g','ellipse','path'].includes(tag));
    const uri = companionSrc(i);
    assert.match(uri, /^data:image\/svg\+xml;charset=utf-8,/);
    assert.equal(decodeURIComponent(uri.slice(uri.indexOf(',') + 1)), svg);
    assert.equal(companionSrc(i), uri);
    images.add(svg);
  }
  assert.equal(images.size, companions.length);
});

test('invalid unit keys cannot select or inject artwork', () => {
  for (const i of [-1, companions.length, 1.5, '0', null, '<script>']) {
    assert.throws(() => companionArt(i), RangeError);
    assert.throws(() => companionSrc(i), RangeError);
  }
});
