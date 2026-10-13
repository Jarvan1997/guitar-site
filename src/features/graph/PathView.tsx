import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fixtureMastery, graphEdges, graphUnits, masteryLabel, recommendedPath } from '@/fixtures/units'

/**
 * 推荐路径：从单元图里压出来的一条默认次序。
 * 每行带状态点和「还差」——没掌握的前置直接列出来，点一下跳过去补。见 docs/adr/0004。
 */
export function PathView() {
  const [highlight, setHighlight] = useState<string | null>(null)

  const prereqsOf = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const edge of graphEdges) {
      map.set(edge.to, [...(map.get(edge.to) ?? []), edge.from])
    }
    return map
  }, [])

  return (
    <div className="path-list">
      {recommendedPath.map((id) => {
        const unit = graphUnits.find((u) => u.id === id)
        if (!unit) return null
        const prereqs = prereqsOf.get(id) ?? []
        const unmet = prereqs.filter((p) => fixtureMastery[p] !== 'mastered')
        const state = fixtureMastery[id] ?? 'not-started'

        return (
          <div
            key={id}
            className={`path-row path-row--${unit.kind}`}
            style={highlight === id ? { outline: '2px solid var(--accent)' } : undefined}
          >
            <span className="path-row__num" />
            <span className={`state-dot state-dot--${state}`} title={masteryLabel[state]} />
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
                      {graphUnits.find((u) => u.id === p)?.title ?? p}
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
