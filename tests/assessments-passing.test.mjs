import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EXAM_PASSING_SCORE,
  QUIZ_PASSING_SCORE,
  passingScoreFor,
} from '../src/lib/assessments/passing.ts';

test('quiz and exam use distinct passing thresholds', () => {
  assert.equal(passingScoreFor(0), QUIZ_PASSING_SCORE);
  assert.equal(passingScoreFor(1800), EXAM_PASSING_SCORE);
  assert.equal(QUIZ_PASSING_SCORE, 60);
  assert.equal(EXAM_PASSING_SCORE, 82);
});
