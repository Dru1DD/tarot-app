import { test } from 'node:test'
import assert from 'node:assert/strict'
import { draw, verdict } from './tarot.js'

test('draw: три разные карты, даже при крайних значениях random', () => {
  for (const r of [0, 0.5, 0.999999]) {
    assert.equal(new Set(draw(() => r).map((c) => c.name)).size, 3)
  }
})

test('verdict: крайние расклады', () => {
  const three = (score, reversed = false) => Array(3).fill({ score, reversed })
  assert.equal(verdict(three(2)).answer, 'Да')
  assert.equal(verdict(three(-2)).answer, 'Нет')
  assert.equal(verdict(three(2, true)).answer, 'Нет')
  assert.equal(verdict(three(0)).answer, 'Туманно')
})
