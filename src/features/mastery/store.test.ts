import { beforeEach, describe, expect, it } from 'vitest'
import type { Unit } from '@/domain/model'
import {
  answerReview,
  dueForReview,
  exportLearner,
  importLearner,
  masteryOf,
  recordRep,
  setRead,
} from './store'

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

// ── 复习 ─────────────────────────────────────────────────────

const DAY = 24 * 60 * 60 * 1000

/** 一个最小的技术单元，用来喂 dueForReview。 */
const bendUnit: Unit = {
  kind: 'technique',
  id: 'bend',
  title: '推弦',
  instrument: 'electric-guitar',
  summary: '',
  prerequisites: [],
  lesson: null,
  scores: [],
  category: '表现技巧',
  exercises: [
    { id: 'half-step', instruction: '半音推弦推到位', scoreUrl: '', defaultTargetTempo: 70, cleanReps: 3 },
  ],
  repertoire: [],
}

const vibratoUnit: Unit = {
  ...bendUnit,
  id: 'vibrato',
  title: '揉弦',
  exercises: [
    { id: 'hold', instruction: '揉出均匀的宽度', scoreUrl: '', defaultTargetTempo: 60, cleanReps: 3 },
  ],
}

const units = [bendUnit, vibratoUnit]

function daysAgo(n: number): string {
  return new Date(Date.now() - n * DAY).toISOString()
}

function seedMastered(unitId: string, exerciseId: string, days: number, box = 0) {
  importLearner(
    JSON.stringify({
      version: 1,
      exercises: {
        [`${unitId}/${exerciseId}`]: {
          stage: 'mastered',
          targetTempo: 70,
          cleanReps: 3,
          lastPracticedAt: daysAgo(days),
          masteredAt: daysAgo(days),
          lastReviewedAt: null,
          reviewBox: box,
        },
      },
      readUnits: [],
    }),
  )
}

describe('该复习了', () => {
  beforeEach(reset)

  it('还没到间隔就不问', () => {
    seedMastered('bend', 'half-step', 2) // 档位 0 = 3 天
    expect(dueForReview(JSON.parse(exportLearner()), units)).toEqual([])
  })

  it('过了间隔就问', () => {
    seedMastered('bend', 'half-step', 4)
    const due = dueForReview(JSON.parse(exportLearner()), units)
    expect(due).toHaveLength(1)
    expect(due[0]!.unitTitle).toBe('推弦')
    expect(due[0]!.daysSince).toBe(4)
  })

  it('只问已掌握的——在练的东西不需要提醒', () => {
    recordRep('bend', 'half-step', 70, true, 3) // 只连对一遍，还是在练
    expect(dueForReview(JSON.parse(exportLearner()), units)).toEqual([])
  })

  it('档位越高，问得越稀', () => {
    seedMastered('bend', 'half-step', 10, 0) // 档位 0 = 3 天 → 该问
    expect(dueForReview(JSON.parse(exportLearner()), units)).toHaveLength(1)

    seedMastered('bend', 'half-step', 10, 1) // 档位 1 = 7 天 → 该问
    expect(dueForReview(JSON.parse(exportLearner()), units)).toHaveLength(1)

    seedMastered('bend', 'half-step', 10, 2) // 档位 2 = 21 天 → 还不到
    expect(dueForReview(JSON.parse(exportLearner()), units)).toEqual([])
  })

  it('最久没碰的排前面', () => {
    importLearner(
      JSON.stringify({
        version: 1,
        exercises: {
          'bend/half-step': { stage: 'mastered', targetTempo: 70, cleanReps: 3, lastPracticedAt: daysAgo(5), masteredAt: daysAgo(5), lastReviewedAt: null, reviewBox: 0 },
          'vibrato/hold': { stage: 'mastered', targetTempo: 60, cleanReps: 3, lastPracticedAt: daysAgo(30), masteredAt: daysAgo(30), lastReviewedAt: null, reviewBox: 0 },
        },
        readUnits: [],
      }),
    )
    const due = dueForReview(JSON.parse(exportLearner()), units)
    expect(due.map((d) => d.unitId)).toEqual(['vibrato', 'bend'])
  })
})

describe('回答复习提问', () => {
  beforeEach(reset)

  it('答「还稳」→ 档位 +1，且立刻不再问', () => {
    seedMastered('bend', 'half-step', 4, 0)
    const before = JSON.parse(exportLearner())
    expect(dueForReview(before, units)).toHaveLength(1)

    answerReview('bend', 'half-step', 70, true)
    const after = JSON.parse(exportLearner())
    expect(after.exercises['bend/half-step'].reviewBox).toBe(1)
    expect(after.exercises['bend/half-step'].stage).toBe('mastered')
    expect(dueForReview(after, units)).toEqual([])
  })

  it('档位到顶之后再答「还稳」，也不会立刻又被问一遍', () => {
    // 这是最容易写错的一处：如果复习基准只看 lastPracticedAt，
    // 档位停在最后一档时基准不动，它就会永远显示「该复习了」。
    seedMastered('bend', 'half-step', 70, 3)
    expect(dueForReview(JSON.parse(exportLearner()), units)).toHaveLength(1)

    answerReview('bend', 'half-step', 70, true)
    const after = JSON.parse(exportLearner())
    expect(after.exercises['bend/half-step'].reviewBox).toBe(3) // 到顶不再涨
    expect(dueForReview(after, units)).toEqual([])
  })

  it('答「生疏了」→ 变成「生疏」（不是回到「在练」）、遍数归零、档位归零', () => {
    seedMastered('bend', 'half-step', 40, 2)
    answerReview('bend', 'half-step', 70, false)
    const after = JSON.parse(exportLearner())
    // 「生疏」和「在练」必须分得开：前者是「本来会的丢了」，后者是「正在练」。
    expect(after.exercises['bend/half-step'].stage).toBe('rusty')
    expect(after.exercises['bend/half-step'].cleanReps).toBe(0)
    expect(after.exercises['bend/half-step'].reviewBox).toBe(0)
    // 生疏之后就不再进复习队列了——它已经回到了路上该被看见的地方
    expect(dueForReview(after, units)).toEqual([])
  })

  it('生疏之后再练一遍就回到「在练」', () => {
    seedMastered('bend', 'half-step', 40, 2)
    answerReview('bend', 'half-step', 70, false)
    recordRep('bend', 'half-step', 70, true, 3)
    const after = JSON.parse(exportLearner())
    expect(after.exercises['bend/half-step'].stage).toBe('learning')
    expect(after.exercises['bend/half-step'].cleanReps).toBe(1)
  })

  it('真去练一遍也会把时钟重置——基准取「练习」与「确认」里更近的那个', () => {
    seedMastered('bend', 'half-step', 40, 0)
    expect(dueForReview(JSON.parse(exportLearner()), units)).toHaveLength(1)

    recordRep('bend', 'half-step', 70, true, 3)
    const after = JSON.parse(exportLearner())
    expect(after.exercises['bend/half-step'].stage).toBe('mastered')
    expect(dueForReview(after, units)).toEqual([])
  })

  it('老记录缺 lastReviewedAt 也能读——加字段不该需要写迁移', () => {
    importLearner(
      JSON.stringify({
        version: 1,
        // 故意漏掉 lastReviewedAt，模拟这个字段存在之前存下来的记录
        exercises: {
          'bend/half-step': { stage: 'mastered', targetTempo: 70, cleanReps: 3, lastPracticedAt: daysAgo(4), masteredAt: daysAgo(4), reviewBox: 0 },
        },
        readUnits: [],
      }),
    )
    const state = JSON.parse(exportLearner())
    expect(masteryOf(state, 'bend', 'half-step', 70).lastReviewedAt).toBeNull()
    expect(dueForReview(state, units)).toHaveLength(1)
  })
})
