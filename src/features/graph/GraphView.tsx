import { useNavigate } from 'react-router-dom'
import { fixtureMastery } from '@/fixtures/units'
import { fitTitle, NODE_H, NODE_W, useGraphLayout } from './useGraphLayout'

const STATE_COLOR: Record<string, string> = {
  'not-started': '#3a4049',
  learning: '#d29922',
  mastered: '#3fb950',
  rusty: '#f85149',
}

/** 单元图：理论在下、技术在上，虚线是跨类型前置。见 docs/adr/0004。 */
export function GraphView() {
  const { nodes, edges, width, height } = useGraphLayout()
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
                fill={STATE_COLOR[fixtureMastery[node.id] ?? 'not-started']}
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
        <span>
          <i className="state-dot state-dot--mastered" /> 已掌握
        </span>
        <span>
          <i className="state-dot state-dot--learning" /> 在练
        </span>
        <span>
          <i className="state-dot state-dot--rusty" /> 生疏
        </span>
        <span>
          <i className="state-dot state-dot--not-started" /> 未开始
        </span>
      </div>
    </>
  )
}
