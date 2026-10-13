import { Link, useParams } from 'react-router-dom'
import { unitsById } from '@/content/loader'
import { TheoryUnitPage } from '@/features/theory/TheoryUnitPage'
import { TechniqueUnitPage } from '@/features/unit/TechniqueUnitPage'

/**
 * 单元页入口：按单元类型分派。
 *
 * 判断依据是单元的 kind，不写死单元 id——加一个单元不需要碰这个文件。
 */
export function UnitPage() {
  const { unitId } = useParams()
  const unit = unitId ? unitsById.get(unitId) : undefined

  if (!unit) {
    return (
      <div className="page-body">
        <p className="page-summary">
          没有 id 为 <code>{unitId}</code> 的单元。
        </p>
        <Link className="chip" to="/">
          回到推荐路径
        </Link>
      </div>
    )
  }

  return unit.kind === 'theory' ? <TheoryUnitPage unit={unit} /> : <TechniqueUnitPage unit={unit} />
}
