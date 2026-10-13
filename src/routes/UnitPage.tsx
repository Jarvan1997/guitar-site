import { useParams } from 'react-router-dom'
import { TheoryUnitPage } from '@/features/theory/TheoryUnitPage'
import { TechniqueUnitPage } from '@/features/unit/TechniqueUnitPage'

/**
 * 单元页入口。按单元类型分派到两个页面。
 *
 * 现在只有两个样板单元（音程 / 推弦）是真内容，其余 id 会落到占位。
 * 第 5 步接上内容加载器之后，这里改成从 `content/` 查单元。
 */
export function UnitPage() {
  const { unitId } = useParams()

  if (unitId === 'interval') return <TheoryUnitPage />
  if (unitId === 'bend') return <TechniqueUnitPage />

  return (
    <div className="page-body">
      <p className="page-summary">
        单元 <code>{unitId}</code> 还没有内容。样板单元目前只有「音程」和「推弦」。
      </p>
    </div>
  )
}
