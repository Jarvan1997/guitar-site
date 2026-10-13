import { useNavigate } from 'react-router-dom'
import { useLearner, unitState, STATE_LABEL, type UnitState } from '@/features/mastery/store'
import type { UnitGraph } from '@/domain/graph'
import { fitTitle, NODE_H, NODE_W, useGraphLayout } from './useGraphLayout'

/**
 * 状态颜色。理论单元只会用到 not-started / read（它按定义不可能「已掌握」），
 * 所以「读过」有自己的颜色而不是借用「已掌握」的绿。
 */
const STATE_COLOR: Record<UnitState, string> = {
  'not-started': '#3a4049',
  read: '#6ea8fe',
  learning: '#d29922',
  mastered: '#3fb950',
  rusty: '#f85149',
}

const LEGEND: UnitState[] = ['not-started', 'read', 'learning', 'mastered', 'rusty']

/** 单元图：理论在下、技术在上，虚线是跨类型前置。见 docs/adr/0004。 */
export function GraphView({ graph }: { graph: UnitGraph }) {
  const learner = useLearner()
  const units = [...graph.units.values()]
  const { nodes, edges, width, height } = useGraphLayout(units, graph.edges)
  const navigate = useNavigate()

  return (
    <>
      <div className="graph-wrap">
        <svg
          className="graph"
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          role="img"
          aria-label="单元图：理论在下、技术在上，虚线是跨类型前置边"
        >
          {edges.map((edge) => (
            <path
              key={`${edge.from}->${edge.to}`}
              className={edge.cross ? 'gedge gedge--cross' : 'gedge'}
              d={edge.path}
            />
          ))}

          {nodes.map((node) => (
            <g
              key={node.id}
              className={`gnode gnode--${node.kind}`}
              transform={`translate(${node.x} ${node.y})`}
              onClick={() => navigate(`/u/${node.id}`)}
            >
              <rect className="gnode__box" width={NODE_W} height={NODE_H} rx={6} />
              <circle
                className="gnode__state"
                cx={NODE_W - 12}
                cy={12}
                r={4}
                fill={STATE_COLOR[unitState(learner, node)]}
              />
              <text className="gnode__title" x={12} y={19}>
                <title>{node.title}</title>
                {fitTitle(node.title)}
              </text>
              <text className="gnode__cat" x={12} y={32}>
                {fitTitle(node.category, 12)}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="graph-legend">
        <span>
          <i className="legend-line legend-line--solid" /> 同类前置
        </span>
        <span>
          <i className="legend-line" /> 跨类型前置（理论 → 技术）
        </span>
        {LEGEND.map((state) => (
          <span key={state}>
            <i className={`state-dot state-dot--${state}`} /> {STATE_LABEL[state]}
          </span>
        ))}
      </div>
    </>
  )
}
