import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSeoKeywords, normalizeSeoKeywords } from './seoKeywords.js';

test('generateSeoKeywords builds SEO keywords immediately from product name', () => {
  const result = generateSeoKeywords({
    name: 'Tile Adhesive Silver',
    brand: 'Myk Laticrete',
    categoryName: 'Tile Adhesives'
  });

  assert.ok(result.startsWith('Tile Adhesive Silver, Myk Laticrete Tile Adhesive Silver'));
  assert.ok(result.includes('Tile Adhesive Silver price'));
  assert.ok(result.includes('NS Stone Chemicals'));
});

test('generateSeoKeywords clears when name becomes empty', () => {
  assert.equal(generateSeoKeywords({ name: '' }), '');
});

test('normalizeSeoKeywords cleans duplicate entries', () => {
  assert.equal(normalizeSeoKeywords('epoxy, Epoxy , grout '), 'epoxy, grout');
});
