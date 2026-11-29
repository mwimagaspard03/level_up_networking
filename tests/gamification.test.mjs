import test from 'node:test';
import assert from 'node:assert/strict';
import {
  XP_PER_LESSON,
  XP_PERFECT_QUIZ,
  XP_PASSED_QUIZ,
  levelForXp,
  xpForLevel,
  getLevelProgress,
  levelTitle,
} from '../src/lib/gamification/levels.ts';

test('XP rewards stay aligned with the SQL functions', () => {
  assert.equal(XP_PER_LESSON, 10);
  assert.equal(XP_PASSED_QUIZ, 20);
  assert.equal(XP_PERFECT_QUIZ, 35);
});

test('level thresholds match the documented quadratic curve', () => {
  assert.equal(xpForLevel(1), 0);
  assert.equal(xpForLevel(2), 100);
  assert.equal(xpForLevel(3), 300);
  assert.equal(xpForLevel(4), 600);
  assert.equal(xpForLevel(5), 1000);
});

test('levelForXp is the inverse of xpForLevel at every boundary', () => {
  for (let level = 1; level <= 15; level += 1) {
    const threshold = xpForLevel(level);
    assert.equal(levelForXp(threshold), level, `niveau ${level} à ${threshold} XP`);
    if (level > 1) {
      assert.equal(
        levelForXp(threshold - 1),
        level - 1,
        `niveau ${level - 1} juste avant ${threshold} XP`,
      );
    }
  }
});

test('levelForXp clamps invalid and negative values', () => {
  assert.equal(levelForXp(0), 1);
  assert.equal(levelForXp(-50), 1);
  assert.equal(levelForXp(99), 1);
  assert.equal(levelForXp(100), 2);
  assert.equal(levelForXp(Number.NaN), 1);
});

test('getLevelProgress reports the XP earned inside the current level', () => {
  const progress = getLevelProgress(150);

  assert.equal(progress.level, 2);
  assert.equal(progress.currentLevelXp, 100);
  assert.equal(progress.nextLevelXp, 300);
  assert.equal(progress.xpIntoLevel, 50);
  assert.equal(progress.xpForNext, 200);
  assert.equal(progress.percent, 25);
  assert.equal(progress.nextLevel, 3);
});

test('getLevelProgress never exceeds 100 %', () => {
  for (const xp of [0, 10, 100, 299, 300, 1000, 5000]) {
    const progress = getLevelProgress(xp);
    assert.ok(progress.percent >= 0 && progress.percent <= 100);
  }
});

test('levelTitle covers every level and clamps beyond the list', () => {
  assert.equal(levelTitle(1), 'Novice');
  assert.equal(levelTitle(8), 'Maître réseau');
  assert.equal(levelTitle(42), 'Maître réseau');
  assert.equal(levelTitle(0), 'Novice');
});
