import { Link } from 'react-router-dom'
import { graph, recommendedPath, units } from '@/content/loader'
import { groupUnitsByCategory, contentSummary } from '@/domain/browse'
import { CATEGORY_NOTES } from '@/domain/categories'
import { unitState, useLearner } from '@/features/mastery/store'
import { StateDot } from '@/features/unit/atoms'

/**
 * 分类浏览。
 *
 * 分类是「一个分类维度」，不是单元图上的节点（CONTEXT.md）——所以它是一个**浏览视图**，
 * 不是 18 个可链接的目的地页面。把它做成同级页面会把它抬成和单元一样的公民，而它不是。
 *
 * 这个页面的主要职责之一是让**空分类**看得见：「和声进行」在 v1 就是只有名字的空容器，
 * 这里要把它显示成空，而不是显示成错误或干脆不显示。
 */
export function BrowsePage() {
  const learner = useLearner()
  const groups = groupUnitsByCategory(units, recommendedPath)

  const all = [...groups.theory, ...groups.technique]
  const emptyCount = all.filter((g) => g.units.length === 0).length

  function renderGroup(group: (typeof all)[number]) {
    return (
      <div
        className={group.units.length === 0 ? 'cat cat--empty' : 'cat'}
        key={group.category}
      >
        <h3 className="cat__name">
          {group.category}
          <span className="cat__count">{group.units.length}</span>
        </h3>

        {group.units.length === 0 ? (
          <p className="cat__empty">{CATEGORY_NOTES[group.category] ?? '还没有单元。'}</p>
        ) : (
          <ul className="cat__units">
            {group.units.map((unit) => (
              <li key={unit.id}>
                <StateDot state={unitState(learner, unit)} />
                <Link className="cat__unit" to={`/u/${unit.id}`}>
                  {unit.title}
                </Link>
                <span className="cat__faces">{contentSummary(unit)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <div className="page-body" style={{ maxWidth: 940 }}>
      <h1 className="page-title">分类</h1>
      <p className="page-summary">
        {all.length} 个分类：理论九、技术九。分类不是单元图上的节点——一个单元恰好属于一个分类，
        分类之间没有前置关系。
        {emptyCount > 0 && ` 其中 ${emptyCount} 个还没有单元。`}
      </p>

      <section className="axis">
        <h2 className="axis__title">理论轴</h2>
        <div className="cat-grid">{groups.theory.map(renderGroup)}</div>
      </section>

      <section className="axis">
        <h2 className="axis__title">技术轴</h2>
        <div className="cat-grid">{groups.technique.map(renderGroup)}</div>
      </section>

      <p className="page-readout">
        想按学习次序看，去<Link to="/">推荐路径</Link>；想看结构，去
        <Link to="/?view=graph">单元图</Link>。
        {graph.edges.length > 0 && (
          <span className="player__hint">（图上有 {graph.edges.length} 条前置边。）</span>
        )}
      </p>
    </div>
  )
}
