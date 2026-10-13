import { useState } from 'react'
import { Link } from 'react-router-dom'
import { prereqsOf, type UnitGraph } from '@/domain/graph'
import { isPrereqMet, unitState, useLearner } from '@/features/mastery/store'
import { StateDot } from '@/features/unit/atoms'

/**
 * 推荐路径：从单元图里压出来的一条默认次序。
 *
 * 每行带状态点和「还差」——没跟上的前置直接列出来，点一下跳过去补。
 * 「跟上」对技术单元是**已掌握**，对理论单元是**读过**：理论单元按定义不可能已掌握，
 * 不加这条区分的话，依赖理论单元的技术单元会永远显示还差。
 */
export function PathView({ graph, entries }: { graph: UnitGraph; entries: string[] }) {
  const learner = useLearner()
  const [highlight, setHighlight] = useState<string | null>(null)
  const prereqs = prereqsOf(graph)

  return (
    <div className="path-list">
      {entries.map((id) => {
        const unit = graph.units.get(id)
        if (!unit) return null
        const unmet = (prereqs.get(id) ?? []).filter((p) => !isPrereqMet(learner, graph.units.get(p)))

        return (
          <div
            key={id}
            className={`path-row path-row--${unit.kind}`}
            style={highlight === id ? { outline: '2px solid var(--accent)' } : undefined}
          >
            <span className="path-row__num" />
            <StateDot state={unitState(learner, unit)} />
            <Link className="path-row__title" to={`/u/${id}`}>
              {unit.title}
            </Link>
            <span className="path-row__cat">
              {unmet.length > 0 && (
                <>
                  还差
                  {unmet.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className="chip"
                      style={{ marginLeft: 4 }}
                      onClick={() => setHighlight(p)}
                    >
                      {graph.units.get(p)?.title ?? p}
                    </button>
                  ))}
                </>
              )}
            </span>
            <span className="path-row__cat">{unit.category}</span>
          </div>
        )
      })}
    </div>
  )
}
