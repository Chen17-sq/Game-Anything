import {test} from 'node:test'
import assert from 'node:assert/strict'
import {episode} from './game/rules.js'

test('receiver alignment solves every positive seed residue within the budget', () => {
  const game = episode(()=>{})
  for (let seed=1; seed<=15; seed++) {
    game.reset(seed)
    while (game.status()==='playing') {
      const {phase,band} = game.state()
      const action = game.phase()
      assert.ok(game.step(action==='walk'||phase===band ? action : 'wait'))
    }
    assert.equal(game.status(),'won')
    assert.equal(game.state().power,3)
    assert.equal(game.state().turn,15)
    assert.deepEqual(game.legalActions(),[])
  }
})

test('invalid actions are inert, restore replays a miss, reset recovers a loss', () => {
  const game = episode(()=>{})
  const first = game.reset()
  assert.equal(game.step('pulse'),false)
  assert.deepEqual(game.state(),first)
  game.step('wait')
  const before = game.snapshot()
  game.step('lock')
  assert.equal(game.state().power,2)
  game.restore(before)
  for (let i=0;i<3;i++) game.step('lock')
  assert.equal(game.status(),'lost')
  assert.equal(game.state().power,0)
  assert.equal(game.step('wait'),false)
  assert.deepEqual(game.reset(),first)
})

test('waiting alone exhausts the turn budget without spending power', () => {
  const game = episode(()=>{})
  game.reset()
  for (let i=0;i<24;i++) assert.ok(game.step('wait'))
  assert.equal(game.status(),'lost')
  assert.equal(game.state().power,3)
})
