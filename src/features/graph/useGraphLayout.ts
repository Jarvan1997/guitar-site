import { useMemo } from 'react'
import type { PrerequisiteEdge } from '@/domain/graph'
import type { Unit } from '@/domain/model'

/**
 * 单元图的布局。见 docs/adr/0004。
 *
 * 不需要图布局库：ADR-0001 把图钉成严整两层（跨类型边只从理论指向技术），
 * 所以最长路分层二十来行就够——横坐标是层号，纵坐标就是类型。
 */

export const NODE_W = 148
export const NODE_H = 40
const COL_GAP = 30
const ROW_GAP = 84
/** 同层同深度上会有好几个单元，它们只能竖着摞起来，不能共用坐标。 */
const STACK_GAP = 12
const MARGIN_X = 16
const TOP_Y = 22

export type LaidOutNode = Unit & { x: number; y: number }

export interface LaidOutEdge {
  from: string
  to: string
  cross: boolean
  path: string
}

/** 标题要能塞进方框。中文字比西文宽，按「显示宽度」估：全角算 1，半角算 0.55。 */
function charWidth(ch: string): number {
  return /[　-鿿＀-￯]/.test(ch) ? 1 : 0.55
}

export function fitTitle(title: string, budget = 11): string {
  let width = 0
  for (const ch of title) width += charWidth(ch)
  if (width <= budget) return title

  let out = ''
  let used = 0
  for (const ch of title) {
    const w = charWidth(ch)
    if (used + w > budget - 1) break
    out += ch
    used += w
  }
  return `${out}…`
}

export function useGraphLayout(allUnits: readonly Unit[], allEdges: readonly PrerequisiteEdge[]) {
  return useMemo(() => {
    const depth = new Map<string, number>(allUnits.map((u) => [u.id, 0]))
    const indegree = new Map<string, number>(allUnits.map((u) => [u.id, 0]))
    const next = new Map<string, string[]>(allUnits.map((u) => [u.id, []]))

    for (const edge of allEdges) {
      next.get(edge.from)?.push(edge.to)
      indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1)
    }

    // 最长路分层：每个单元落在它最深的那个前置的右边一列。
    const queue = allUnits.filter((u) => indegree.get(u.id) === 0).map((u) => u.id)
    while (queue.length > 0) {
      const id = queue.shift()!
      for (const child of next.get(id) ?? []) {
        depth.set(child, Math.max(depth.get(child) ?? 0, (depth.get(id) ?? 0) + 1))
        const left = (indegree.get(child) ?? 0) - 1
        indegree.set(child, left)
        if (left === 0) queue.push(child)
      }
    }

    const maxDepth = Math.max(...[...depth.values()], 0)

    // 先按「类型 + 深度」分组，同组的竖着摞起来。
    const groups = new Map<string, Unit[]>()
    for (const unit of allUnits) {
      const key = `${unit.kind}:${depth.get(unit.id) ?? 0}`
      groups.set(key, [...(groups.get(key) ?? []), unit])
    }

    /** 某一类型最高的一摞有多高——两层之间的间距由它决定。 */
    function bandHeight(kind: Unit['kind']): number {
      let tallest = 1
      for (const [key, members] of groups) {
        if (key.startsWith(`${kind}:`)) tallest = Math.max(tallest, members.length)
      }
      return tallest * NODE_H + (tallest - 1) * STACK_GAP
    }

    // 理论在下、技术在上——ADR-0001 的原话就是这么写的，图上也照这个画。
    const techniqueH = bandHeight('technique')
    const theoryY = TOP_Y + techniqueH + ROW_GAP
    const bandY = (kind: Unit['kind']) => (kind === 'technique' ? TOP_Y : theoryY)
    const bandH = (kind: Unit['kind']) =>
      kind === 'technique' ? techniqueH : bandHeight('theory')

    const nodes: LaidOutNode[] = []
    for (const members of groups.values()) {
      const kind = members[0]!.kind
      const d = depth.get(members[0]!.id) ?? 0
      const stackH = members.length * NODE_H + (members.length - 1) * STACK_GAP
      const startY = bandY(kind) + (bandH(kind) - stackH) / 2
      members.forEach((unit, i) => {
        nodes.push({
          ...unit,
          x: MARGIN_X + d * (NODE_W + COL_GAP),
          y: startY + i * (NODE_H + STACK_GAP),
        })
      })
    }

    const byId = new Map(nodes.map((n) => [n.id, n]))
    const laidOutEdges: LaidOutEdge[] = allEdges.map((edge) => {
      const a = byId.get(edge.from)!
      const b = byId.get(edge.to)!
      const cross = a.kind !== b.kind
      if (cross) {
        // 理论（下）→ 技术（上）：从源的上边中点出发，到目标的下边中点。
        const x1 = a.x + NODE_W / 2
        const y1 = a.y
        const x2 = b.x + NODE_W / 2
        const y2 = b.y + NODE_H
        const mid = (y1 + y2) / 2
        return { ...edge, cross, path: `M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}` }
      }
      // 同层：从源右边到目标左边。
      const x1 = a.x + NODE_W
      const y1 = a.y + NODE_H / 2
      const x2 = b.x
      const y2 = b.y + NODE_H / 2
      const mid = (x1 + x2) / 2
      return { ...edge, cross, path: `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}` }
    })

    return {
      nodes,
      edges: laidOutEdges,
      width: MARGIN_X * 2 + (maxDepth + 1) * (NODE_W + COL_GAP) - COL_GAP,
      height: theoryY + bandH('theory') + 26,
    }
  }, [allUnits, allEdges])
}
