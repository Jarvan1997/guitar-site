import { useState } from 'react'
import { ScorePlayer } from '@/features/score/ScorePlayer'
import { bendUnit } from '@/fixtures/units'
import { Crumb, ExerciseRow, LessonBody, Prereqs, RepertoireRow } from './atoms'

/**
 * 技术单元页：讲解 / 练习 / 应用曲目三个面（见 CONTEXT.md）。
 *
 * 整个页面**只挂一个播放器**，练习列表点哪条就换成哪条。
 * 每个练习自带一个播放器会各建一份 SoundFont 解析、一个 AudioContext、一个 Worker，
 * 而且页面上会有多个「播放」按钮抢同一个意思。
 */
export function TechniqueUnitPage() {
  const unit = bendUnit
  const [selected, setSelected] = useState(0)

  return (
    <div className="page-body">
      <Crumb>
        技术轴 · {unit.category} · 单元
      </Crumb>
      <h1 className="page-title">{unit.title}</h1>
      <p className="page-summary">{unit.summary}</p>
      <Prereqs ids={unit.prerequisites} />

      <div className="page-section">
        <h2>讲解</h2>
        <LessonBody paragraphs={unit.lesson} />
      </div>

      <div className="page-section">
        <h2>练习</h2>
        {unit.exercises.map((exercise, i) => (
          <ExerciseRow
            key={exercise.id}
            exercise={exercise}
            index={i}
            selected={i === selected}
            onSelect={() => setSelected(i)}
          />
        ))}
        <ScorePlayer
          src={unit.exercises[selected]!.scoreUrl}
          label={`练习 ${selected + 1} · ${unit.exercises[selected]!.targetTempo} BPM`}
        />
      </div>

      <div className="page-section">
        <h2>应用曲目</h2>
        {unit.repertoire.map((item) => (
          <RepertoireRow key={item.title} item={item} />
        ))}
      </div>
    </div>
  )
}
