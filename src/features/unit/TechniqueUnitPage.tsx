import { useState } from 'react'
import { Link } from 'react-router-dom'
import { unitsById } from '@/content/loader'
import type { TechniqueUnit } from '@/domain/model'
import { masteryOf, recordRep, setTargetTempo, useLearner } from '@/features/mastery/store'
import { ScorePlayer } from '@/features/score/ScorePlayer'
import { Crumb, ExerciseProgress, Inline, LessonBody, Prereqs, RepertoireRow } from './atoms'

/**
 * 技术单元页：讲解 / 练习 / 应用曲目三个面（CONTEXT.md）。
 *
 * 整个页面**只挂一个播放器**，练习列表点哪条就换成哪条。每条练习自带一个播放器
 * 会各建一份 SoundFont 解析、一个 AudioContext、一个 Worker，而且页面上会有好几个
 * 「播放」按钮抢同一个意思。
 */
export function TechniqueUnitPage({ unit }: { unit: TechniqueUnit }) {
  const learner = useLearner()
  const [selected, setSelected] = useState(0)

  const exercise = unit.exercises[selected]
  const mastery = exercise
    ? masteryOf(learner, unit.id, exercise.id, exercise.defaultTargetTempo)
    : null

  return (
    <div className="page-body">
      <Crumb>
        技术轴 · <Link to="/browse">{unit.category}</Link> · 单元
      </Crumb>
      <h1 className="page-title">{unit.title}</h1>
      {unit.summary && (
        <p className="page-summary">
          <Inline text={unit.summary} />
        </p>
      )}
      <Prereqs ids={unit.prerequisites} />

      {unit.lesson && (
        <div className="page-section">
          <h2>讲解</h2>
          <LessonBody markdown={unit.lesson} />
        </div>
      )}

      <div className="page-section">
        <h2>练习</h2>
        {unit.exercises.length === 0 ? (
          <p className="page-readout">
            这个单元还没有练习谱例。在它写出来之前，依赖它的单元会一直显示「还差」——
            这是<strong>内容还没写</strong>，不是出了错。
          </p>
        ) : (
          <>
            {unit.exercises.map((item, i) => {
              const itemMastery = masteryOf(learner, unit.id, item.id, item.defaultTargetTempo)
              return (
                <div className="exercise" key={item.id}>
                  <span className="exercise__num">{i + 1}</span>
                  <div className="exercise__main">
                    <p className="exercise__instruction">
                      <Inline text={item.instruction} />
                    </p>
                    <div className="exercise__meta">
                      <span>
                        目标速度 <b>{itemMastery.targetTempo}</b> BPM
                      </span>
                      <ExerciseProgress unitId={unit.id} exercise={item} learner={learner} />
                      <button
                        type="button"
                        className="chip"
                        onClick={() => setSelected(i)}
                        disabled={i === selected}
                      >
                        {i === selected ? '正在练这条' : '练这条'}
                      </button>
                      <span className="exercise__mark">
                        练完一遍：
                        <button
                          type="button"
                          className="chip"
                          onClick={() => recordRep(unit.id, item.id, item.defaultTargetTempo, true, item.cleanReps)}
                        >
                          没出错
                        </button>
                        <button
                          type="button"
                          className="chip"
                          onClick={() => recordRep(unit.id, item.id, item.defaultTargetTempo, false, item.cleanReps)}
                        >
                          出错了
                        </button>
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}

            {exercise && mastery && (
              <ScorePlayer
                src={exercise.scoreUrl}
                // 标题不重复指令：指令可能含 Markdown，按字符截断会把语法露出来
                // （`**加粗**` 截一半就剩两个星号）。播放器就在列表正下方，
                // 当前那条已经高亮，标题只需要说明「这是第几条」。
                label={`练习 ${selected + 1} · ${unit.title}`}
                targetTempo={mastery.targetTempo}
                onTargetTempoChange={(bpm) =>
                  setTargetTempo(unit.id, exercise.id, exercise.defaultTargetTempo, bpm)
                }
              />
            )}
          </>
        )}
      </div>

      <div className="page-section">
        <h2>应用曲目</h2>
        {unit.repertoire.length === 0 ? (
          <p className="page-readout">还没有挂在这条技术上的曲子。</p>
        ) : (
          unit.repertoire.map((songId) => {
            const song = unitsById.get(songId)
            if (!song) return null
            return <RepertoireRow key={songId} id={songId} title={song.title} summary={song.summary} />
          })
        )}
      </div>
    </div>
  )
}
