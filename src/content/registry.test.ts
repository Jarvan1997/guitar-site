import { describe, expect, it } from 'vitest'
import { findCycle, firstPathViolation } from '@/domain/graph'
import { TECHNIQUE_CATEGORIES, THEORY_CATEGORIES } from '@/domain/categories'
import { contentProblems, graph, recommendedPath, units } from './loader'

/**
 * 这份文件是把写在文档里的规则变成**可执行断言**的地方。
 *
 * 它不给作者增加任何步骤——加一个单元不用管这里，校验自己会跑。
 * 而 ADR-0001 与票据 #4 的两条硬规则一旦被无意破坏，构建会直接失败。
 */

describe('内容校验', () => {
  it('没有任何问题', () => {
    // 失败时把每条问题原样打出来，省得去猜。
    expect(contentProblems.map((p) => `${p.unitId || '(路径)'}: ${p.message}`)).toEqual([])
  })

  it('单元 id 唯一', () => {
    expect(new Set(units.map((u) => u.id)).size).toBe(units.length)
  })
})

describe('单元图（ADR-0001）', () => {
  it('无环', () => {
    expect(findCycle(graph)).toBeNull()
  })

  it('理论单元的前置只可能是理论单元', () => {
    const violations: string[] = []
    for (const unit of units) {
      if (unit.kind !== 'theory') continue
      for (const prereqId of unit.prerequisites) {
        if (graph.units.get(prereqId)?.kind !== 'theory') {
          violations.push(`${unit.id} ← ${prereqId}`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('每条跨类型边的方向都是 理论 → 技术', () => {
    const wrong = graph.edges
      .filter((e) => e.crossType)
      .filter((e) => graph.units.get(e.from)?.kind !== 'theory')
      .map((e) => `${e.from} → ${e.to}`)
    expect(wrong).toEqual([])
  })

  it('每条前置边都指向真实存在的单元', () => {
    const dangling = graph.edges.filter((e) => !graph.units.has(e.to)).map((e) => e.to)
    expect(dangling).toEqual([])
  })
})

describe('单元的面', () => {
  it('理论单元没有练习面，也没有应用曲目面', () => {
    const wrong = units
      .filter((u) => u.kind === 'theory')
      .filter((u) => 'exercises' in u || 'repertoire' in u)
      .map((u) => u.id)
    expect(wrong).toEqual([])
  })

  it('每个单元的分类都属于自己那一轴的九个分类', () => {
    const bad: string[] = []
    for (const unit of units) {
      const pool: readonly string[] = unit.kind === 'theory' ? THEORY_CATEGORIES : TECHNIQUE_CATEGORIES
      if (!pool.includes(unit.category)) bad.push(`${unit.id}: ${unit.category}`)
    }
    expect(bad).toEqual([])
  })

  it('应用曲目指向的都是 category 为「曲目」的单元', () => {
    const bad: string[] = []
    for (const unit of units) {
      if (unit.kind !== 'technique') continue
      for (const songId of unit.repertoire) {
        if (graph.units.get(songId)?.category !== '曲目') bad.push(`${unit.id} → ${songId}`)
      }
    }
    expect(bad).toEqual([])
  })
})

describe('推荐路径', () => {
  it('是一条合法拓扑序', () => {
    expect(firstPathViolation(recommendedPath, graph)).toBeNull()
  })

  it('没有重复', () => {
    expect(new Set(recommendedPath).size).toBe(recommendedPath.length)
  })

  it('每一步都指向真实存在的单元', () => {
    expect(recommendedPath.filter((id) => !graph.units.has(id))).toEqual([])
  })
})

describe('谱例', () => {
  it('每段谱例都解析出了资产地址', () => {
    const missing: string[] = []
    for (const unit of units) {
      for (const score of unit.scores) {
        if (!score.url) missing.push(`${unit.id}/${score.id}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('每个练习都指向一段真实谱例', () => {
    const broken: string[] = []
    for (const unit of units) {
      if (unit.kind !== 'technique') continue
      for (const exercise of unit.exercises) {
        if (!exercise.scoreUrl) broken.push(`${unit.id}/${exercise.id}`)
      }
    }
    expect(broken).toEqual([])
  })
})
