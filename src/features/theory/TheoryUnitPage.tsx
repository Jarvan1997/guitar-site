import { useState } from 'react'
import { ScorePlayer } from '@/features/score/ScorePlayer'
import { intervalUnit } from '@/fixtures/units'
import { Crumb, LessonBody, Prereqs } from '@/features/unit/atoms'

/**
 * 理论单元页：讲解 + 可点听谱例 + 听音小测。见 docs/adr/0003。
 *
 * 第二、第三个面都不产生掌握状态——`CONTEXT.md` 里「掌握」只挂得住练习，
 * 而理论单元没有练习面。这是刻意的，不要以后补上。
 */
export function TheoryUnitPage() {
  const unit = intervalUnit
  const scores = unit.scores

  const [demoIndex, setDemoIndex] = useState(0)
  const [quizIndex, setQuizIndex] = useState(scores.length > 1 ? 1 : 0)
  const [answer, setAnswer] = useState<number | null>(null)

  const quizScore = scores[quizIndex]!
  const revealed = answer !== null

  function nextRound() {
    // 刻意避开刚考过的那个：换回同一份谱例的话 alphaTab 不会重新加载，也就不会再播一遍。
    let next = quizIndex
    while (next === quizIndex) next = Math.floor(Math.random() * scores.length)
    setQuizIndex(next)
    setAnswer(null)
  }

  return (
    <div className="page-body">
      <Crumb>
        理论轴 · {unit.category} · 单元
      </Crumb>
      <h1 className="page-title">{unit.title}</h1>
      <p className="page-summary">{unit.summary}</p>
      <Prereqs ids={unit.prerequisites} />

      <div className="page-section">
        <h2>讲解</h2>
        <LessonBody paragraphs={unit.lesson} />
      </div>

      <div className="page-section">
        <h2>听一下</h2>
        <div className="demo-strip">
          {scores.map((score, i) => (
            <button
              key={score.id}
              type="button"
              className={i === demoIndex ? 'chip chip--on' : 'chip'}
              onClick={() => setDemoIndex(i)}
            >
              {score.label}
            </button>
          ))}
        </div>
        <ScorePlayer src={scores[demoIndex]!.url} label={scores[demoIndex]!.label} autoPlay />
        {scores[demoIndex]!.hint && <p className="page-readout">{scores[demoIndex]!.hint}</p>}
      </div>

      {/* 只有一段谱例就出不了题——选项得有得选。 */}
      {scores.length >= 2 && (
        <div className="page-section">
          <h2>辨一辨</h2>
          <div className="quiz">
            <p className="quiz__prompt">
              下面放一个音程，谱面先藏起来。听完再选它是什么——选完才揭晓。
            </p>

            <ScorePlayer
              src={quizScore.url}
              hideScore={!revealed}
              autoPlay
              label={revealed ? quizScore.label : '正在播放（谱面已藏）'}
            />

            <div className="quiz__options">
              {scores.map((score, i) => (
                <button
                  key={score.id}
                  type="button"
                  className={answer === i ? 'chip chip--on' : 'chip'}
                  disabled={revealed}
                  onClick={() => setAnswer(i)}
                >
                  {score.label}
                </button>
              ))}
              <button type="button" className="chip" onClick={nextRound}>
                再来一个
              </button>
            </div>

            {revealed && (
              <p
                className={
                  answer === quizIndex
                    ? 'quiz__verdict quiz__verdict--right'
                    : 'quiz__verdict quiz__verdict--wrong'
                }
              >
                {answer === quizIndex
                  ? `对了，是${quizScore.label}。`
                  : `不对，这是${quizScore.label}。谱面在上面，对着再听一遍。`}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
