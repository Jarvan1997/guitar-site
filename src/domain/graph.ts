import type { Unit, UnitId } from './model'

/**
 * 单元图：单元与前置关系构成的有向无环图。见 CONTEXT.md 与 ADR-0001。
 *
 * 两条硬性质：
 *   1. 理论单元的前置只可能是另一个理论单元；跨类型前置边只能从理论指向技术。
 *      所以图的严整两层与无环性都是结构性的，不靠检查。
 *   2. 一个单元不能同时属于理论与技术（否则练习/应用曲目那两面的归属就没有答案）。
 */

export interface PrerequisiteEdge {
  /** 前置。必须是先掌握的那个。 */
  from: UnitId
  /** 依赖方 */
  to: UnitId
  /** 是否跨类型（理论 → 技术）。图上画成虚线。 */
  crossType: boolean
}

export interface UnitGraph {
  units: Map<UnitId, Unit>
  edges: PrerequisiteEdge[]
}

/**
 * 直接从「每个单元自己声明自己的前置」推出整张图。
 * 没有第二份需要同步的边表——这是「加一个单元不必改别处」的关键。
 */
export function buildGraph(units: readonly Unit[]): UnitGraph {
  const byId = new Map(units.map((u) => [u.id, u]))
  const edges: PrerequisiteEdge[] = []

  for (const unit of units) {
    for (const prereqId of unit.prerequisites) {
      const prereq = byId.get(prereqId)
      if (!prereq) continue // 由 validate 报出来，这里只负责跳过
      edges.push({
        from: prereqId,
        to: unit.id,
        crossType: prereq.kind !== unit.kind,
      })
    }
  }

  return { units: byId, edges }
}

/** 每个单元的直接前置。路径视图要靠它显示「还差」。 */
export function prereqsOf(graph: UnitGraph): Map<UnitId, UnitId[]> {
  const map = new Map<UnitId, UnitId[]>()
  for (const edge of graph.edges) {
    map.set(edge.to, [...(map.get(edge.to) ?? []), edge.from])
  }
  return map
}

/**
 * 拓扑序检查：一条推荐路径必须是合法次序，否则学习者会按着一条走不通的路练。
 * 返回违反前置的第一个位置（null 表示合法）。
 */
export function firstPathViolation(
  entries: readonly UnitId[],
  graph: UnitGraph,
): { at: number; unitId: UnitId; missing: UnitId[] } | null {
  const seen = new Set<UnitId>()
  for (let i = 0; i < entries.length; i++) {
    const unitId = entries[i]!
    const unit = graph.units.get(unitId)
    if (!unit) return { at: i, unitId, missing: [] }
    const missing = unit.prerequisites.filter((p) => !seen.has(p))
    if (missing.length > 0) return { at: i, unitId, missing }
    seen.add(unitId)
  }
  return null
}

/** 无环性。ADR-0001 让它在结构上成立，这里独立验一次，防止以后有人加反向边。 */
export function findCycle(graph: UnitGraph): UnitId[] | null {
  const state = new Map<UnitId, 0 | 1 | 2>() // 0 未访问 1 在栈上 2 已完成
  const stack: UnitId[] = []
  const next = new Map<UnitId, UnitId[]>()
  for (const edge of graph.edges) {
    next.set(edge.from, [...(next.get(edge.from) ?? []), edge.to])
  }

  function visit(id: UnitId): UnitId[] | null {
    const s = state.get(id) ?? 0
    if (s === 1) return [...stack.slice(stack.indexOf(id)), id]
    if (s === 2) return null
    state.set(id, 1)
    stack.push(id)
    for (const child of next.get(id) ?? []) {
      const cycle = visit(child)
      if (cycle) return cycle
    }
    stack.pop()
    state.set(id, 2)
    return null
  }

  for (const id of graph.units.keys()) {
    const cycle = visit(id)
    if (cycle) return cycle
  }
  return null
}
