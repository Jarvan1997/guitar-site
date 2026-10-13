import { beforeEach, describe, expect, it } from 'vitest'
import { exportLearner, importLearner, recordRep, setRead } from './store'

/**
 * 这份测试守的是**唯一能毁掉不可再生数据的一条路径**。
 *
 * 练习历史没法从仓库重建：讲解和谱例都在 `content/` 里，但「你练到了哪」只在
 * localStorage 里。所以导入必须是「要么整个成功，要么一个字都不动」。
 *
 * Node 里没有 localStorage，store 的读写都有 try/catch 兜底，所以这里能直接跑——
 * 测试之间用一份空状态互相隔离。
 */

function reset() {
  importLearner(JSON.stringify({ version: 1, exercises: {}, readUnits: [] }))
}

function sample() {
  return {
    version: 1,
    exercises: {
      'bend/half-step': {
        stage: 'learning',
        targetTempo: 66,
        cleanReps: 2,
        lastPracticedAt: '2026-10-14T10:00:00.000Z',
        masteredAt: null,
        reviewBox: 0,
      },
    },
    readUnits: ['interval'],
  }
}

describe('导入学习者状态', () => {
  beforeEach(reset)

  it('能导入一份合法数据', () => {
    importLearner(JSON.stringify(sample()))
    const state = JSON.parse(exportLearner())
    expect(Object.keys(state.exercises)).toEqual(['bend/half-step'])
    expect(state.readUnits).toEqual(['interval'])
    expect(state.exercises['bend/half-step'].targetTempo).toBe(66)
  })

  it('能导出再导入回来，内容一致', () => {
    importLearner(JSON.stringify(sample()))
    const roundTripped = exportLearner()
    importLearner(roundTripped)
    expect(JSON.parse(exportLearner())).toEqual(JSON.parse(roundTripped))
  })
})

describe('导入失败时必须一个字都不动', () => {
  beforeEach(() => {
    reset()
    importLearner(JSON.stringify(sample()))
  })

  const bad: [string, string][] = [
    ['不是 JSON', '{ 这不是 json'],
    ['顶层不是对象', '"一个字符串"'],
    ['是数组', '[1,2,3]'],
    ['版本不认', JSON.stringify({ version: 2, exercises: {}, readUnits: [] })],
    ['缺版本', JSON.stringify({ exercises: {}, readUnits: [] })],
    ['exercises 不是对象', JSON.stringify({ version: 1, exercises: 'nope', readUnits: [] })],
    ['exercises 是数组', JSON.stringify({ version: 1, exercises: [], readUnits: [] })],
    ['readUnits 不是数组', JSON.stringify({ version: 1, exercises: {}, readUnits: 'nope' })],
    ['readUnits 里混了非字符串', JSON.stringify({ version: 1, exercises: {}, readUnits: [1, 2] })],
  ]

  for (const [label, json] of bad) {
    it(`拒收：${label}`, () => {
      const before = exportLearner()
      expect(() => importLearner(json)).toThrow()
      // 关键断言：被拒之后，原来的练习历史必须一字不差。
      expect(exportLearner()).toBe(before)
    })
  }

  it('拒收之后原来的记录仍然读得出来', () => {
    const before = exportLearner()
    expect(() => importLearner('坏数据')).toThrow()
    expect(exportLearner()).toBe(before)
    expect(JSON.parse(before).exercises['bend/half-step'].cleanReps).toBe(2)
  })
})

describe('记录练习', () => {
  beforeEach(reset)

  it('连续干净遍数够了就是已掌握', () => {
    recordRep('bend', 'half-step', 70, true, 3)
    recordRep('bend', 'half-step', 70, true, 3)
    recordRep('bend', 'half-step', 70, true, 3)
    const state = JSON.parse(exportLearner())
    expect(state.exercises['bend/half-step'].stage).toBe('mastered')
    expect(state.exercises['bend/half-step'].cleanReps).toBe(3)
    expect(state.exercises['bend/half-step'].masteredAt).not.toBeNull()
  })

  it('出错会把手数归零——这就是「连续」的意思', () => {
    recordRep('bend', 'half-step', 70, true, 3)
    recordRep('bend', 'half-step', 70, true, 3)
    recordRep('bend', 'half-step', 70, false, 3)
    const state = JSON.parse(exportLearner())
    expect(state.exercises['bend/half-step'].cleanReps).toBe(0)
    expect(state.exercises['bend/half-step'].stage).toBe('learning')
  })
})

describe('读过', () => {
  beforeEach(reset)

  it('能标上也能取消', () => {
    setRead('interval', true)
    expect(JSON.parse(exportLearner()).readUnits).toEqual(['interval'])
    setRead('interval', true) // 重复标记不该出现两条
    expect(JSON.parse(exportLearner()).readUnits).toEqual(['interval'])
    setRead('interval', false)
    expect(JSON.parse(exportLearner()).readUnits).toEqual([])
  })
})
