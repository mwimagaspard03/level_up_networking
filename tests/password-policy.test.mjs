import assert from 'node:assert/strict';
import test from 'node:test';
import {
  passwordChecks,
  passwordScore,
  passwordStrengthLabel,
  passwordStrengthTone,
} from '../src/lib/auth/password-policy.ts';

test('password checks report length, case, digit and symbol', () => {
  const checks = passwordChecks('Abcdef1!', 8);
  assert.deepEqual(
    checks.map((check) => [check.id, check.met]),
    [
      ['length', true],
      ['variety', true],
      ['digit', true],
      ['symbol', true],
    ],
  );
  assert.equal(passwordScore(checks), 4);
});

test('short passwords stay weak even with varied characters', () => {
  const checks = passwordChecks('Abcdef1!', 12);
  assert.equal(checks.find((check) => check.id === 'length')?.met, false);
  assert.equal(passwordScore(checks), 3);
  assert.equal(passwordStrengthLabel(checks), 'Trop court');
  assert.equal(passwordStrengthTone(checks), 'weak');
});

test('strength labels follow the number of met criteria', () => {
  assert.equal(passwordStrengthLabel(passwordChecks('abcdefgh')), 'Faible');
  assert.equal(passwordStrengthLabel(passwordChecks('Abcdefgh')), 'Faible');
  assert.equal(passwordStrengthLabel(passwordChecks('Abcdefg1')), 'Moyen');
  assert.equal(passwordStrengthLabel(passwordChecks('Abcdef1!')), 'Bon');
});

test('tones separate weak, medium and strong passwords', () => {
  assert.equal(passwordStrengthTone(passwordChecks('abcdefgh')), 'weak');
  assert.equal(passwordStrengthTone(passwordChecks('Abcdefg1')), 'medium');
  assert.equal(passwordStrengthTone(passwordChecks('Abcdef1!')), 'strong');
});
