import { useSearchParams } from 'react-router-dom'
import { graph, recommendedPath } from '@/content/loader'
import { ReviewQueue } from '@/features/mastery/ReviewQueue'
import { GraphView } from './GraphView'
import { PathView } from './PathView'

/**
 * 推荐路径与单元图同一页可切换，默认进推荐路径。见 docs/adr/0004。
 * 理由：路径回答「我现在该练什么」，图回答「结构长什么样」，
 * 两者要频繁互相参照，分页会把参照变成来回跳转。
 *
 * 视图状态放在 URL 的 `?view=` 里：两种视图因此都能直接链接与收藏，
 * 刷新和前进后退也不会把视图丢掉。
 */
export function GraphPage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'graph' ? 'graph' : 'path'

  function show(next: 'path' | 'graph') {
    setParams(next === 'graph' ? { view: 'graph' } : {})
  }

  return (
    <div className="page-body" style={view === 'graph' ? { maxWidth: 1040 } : undefined}>
      {/* 复习队列浮在最上面：它比「继续往下学」更急，因为不复习就是往回退。 */}
      <ReviewQueue />

      <h1 className="page-title">{view === 'path' ? '推荐路径' : '单元图'}</h1>

      <div className="toggle-row">
        <button
          type="button"
          className={view === 'path' ? 'chip chip--on' : 'chip'}
          onClick={() => show('path')}
        >
          推荐路径
        </button>
        <button
          type="button"
          className={view === 'graph' ? 'chip chip--on' : 'chip'}
          onClick={() => show('graph')}
        >
          单元图
        </button>
      </div>

      {view === 'path' ? (
        <>
          <p className="page-summary">
            一条默认次序，跟着走就行。图才是真实结构，这条路只是其中一条。
            点「还差」里的前置能跳回去补。
          </p>
          <PathView graph={graph} entries={recommendedPath} />
        </>
      ) : (
        <>
          <p className="page-summary">
            理论在下、技术在上，边只从下往上走。虚线是跨类型前置——{graph.edges.filter((e) => e.crossType).length}{' '}
            条，它们是最容易把人卡住的地方。点节点进单元。
          </p>
          <GraphView graph={graph} />
        </>
      )}
    </div>
  )
}
