import assert from 'node:assert/strict';
import test from 'node:test';
import {
  matchesQuery,
  normalizeForSearch,
  searchRank,
} from '../src/lib/search.ts';

test('search normalization ignores case, accents and apostrophes', () => {
  assert.equal(normalizeForSearch('  Réseaux  '), 'reseaux');
  assert.equal(normalizeForSearch('Sécurité'), 'securite');
  assert.equal(normalizeForSearch("d'affilée"), 'd affilee');
  assert.equal(normalizeForSearch('IPv4 & subnetting'), 'ipv4 & subnetting');
});

test('search matching finds accented and unaccented spellings', () => {
  assert.equal(matchesQuery('reseaux', 'Les bases des réseaux informatiques'), true);
  assert.equal(matchesQuery('réseaux', 'reseaux informatiques'), true);
  assert.equal(matchesQuery('SECURITE', 'Sécurité réseau'), true);
  assert.equal(matchesQuery('ipv6', 'IPv4 & subnetting'), false);
  assert.equal(matchesQuery('', 'n’importe quoi'), true);
});

test('search ranking puts title starts above title matches and context', () => {
  assert.equal(searchRank('reseaux', 'Réseaux informatiques'), 3);
  assert.equal(searchRank('reseaux', 'Les bases des réseaux'), 2);
  assert.equal(searchRank('reseaux', 'Cours avancé', ['Un parcours réseaux']), 1);
  assert.equal(searchRank('reseaux', 'Cours avancé', ['Sans rapport']), 0);
  assert.equal(searchRank('', 'Cours avancé'), 1);
});
