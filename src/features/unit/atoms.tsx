import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  fixtureMastery,
  graphUnits,
  masteryLabel,
  type FixtureExercise,
  type FixtureRepertoire,
} from '@/fixtures/units'

/** 单元 id → 标题。前置只存 id，显示时要查名字。 */
export function unitTitle(id: string): string {
  return graphUnits.find((u) => u.id === id)?.title ?? id
}

/**
 * 极小的行内标记渲染：只认 `**加粗**`。
 * 真内容那一步会换成正经的 Markdown 渲染（票据 #7 定讲解的引用语法）。
 */
export function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      <span key={i}>{part}</span>
    ),
  )
}

export function LessonBody({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div className="lesson">
      {paragraphs.map((p, i) => (
        <p key={i}>{inline(p)}</p>
      ))}
    </div>
  )
}

export function Crumb({ children }: { children: ReactNode }) {
  return <p className="page-crumb">{children}</p>
}

export function Prereqs({ ids }: { ids: string[] }) {
  if (ids.length === 0) return null
  return (
    <p className="page-prereqs">
      前置
      {ids.map((id) => (
        <Link className="chip" key={id} to={`/u/${id}`}>
          {unitTitle(id)}
        </Link>
      ))}
    </p>
  )
}

export function ExerciseRow({
  exercise,
  index,
  selected,
  onSelect,
}: {
  exercise: FixtureExercise
  index: number
  selected: boolean
  onSelect: () => void
}) {
  return (
    <div className="exercise">
      <span className="exercise__num">{index + 1}</span>
      <div className="exercise__main">
        <p className="exercise__instruction">{inline(exercise.instruction)}</p>
        <div className="exercise__meta">
          <span>
            目标速度 <b>{exercise.targetTempo}</b> BPM
          </span>
          <span>
            连续 <b>{exercise.cleanReps}</b> 遍不出错
          </span>
          <button type="button" className="chip" onClick={onSelect} disabled={selected}>
            {selected ? '正在练这条' : '练这条'}
          </button>
        </div>
      </div>
    </div>
  )
}

export function RepertoireRow({ item }: { item: FixtureRepertoire }) {
  return (
    <div className="repertoire">
      <div>
        <p className="repertoire__title">{item.title}</p>
        <p className="repertoire__note">{item.note}</p>
      </div>
      <span className="chip">打开</span>
    </div>
  )
}

export function StateDot({ unitId }: { unitId: string }) {
  const state = fixtureMastery[unitId] ?? 'not-started'
  return <span className={`state-dot state-dot--${state}`} title={masteryLabel[state]} />
}
