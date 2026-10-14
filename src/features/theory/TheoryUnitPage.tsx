import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { TheoryUnit } from '@/domain/model'
import { setRead, useLearner } from '@/features/mastery/store'
import { ScorePlayer } from '@/features/score/ScorePlayer'
import { Crumb, Inline, LessonBody, Prereqs } from '@/features/unit/atoms'

/**
 * 理论单元页：讲解 + 可点听谱例 + 听音小测。见 docs/adr/0003。
 *
 * 后两个面都不产生**掌握**状态——掌握只挂得住练习，而理论单元按定义没有练习面。
 * 这里只提供「读过」这个更弱的信号，供推荐路径的「还差」判断用。
 */
export function TheoryUnitPage({ unit }: { unit: TheoryUnit }) {
  const learner = useLearner()
  const scores = unit.scores

  const [demoIndex, setDemoIndex] = useState(0)
  const [quizIndex, setQuizIndex] = useState(scores.length > 1 ? 1 : 0)
  const [answer, setAnswer] = useState<number | null>(null)

  const read = learner.readUnits.includes(unit.id)
  const quizScore = scores[quizIndex]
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
        理论轴 · <Link to="/browse">{unit.category}</Link> · 单元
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
          <p className="page-readout">
            <button type="button" className={read ? 'chip chip--on' : 'chip'} onClick={() => setRead(unit.id, !read)}>
              {read ? '已读过' : '标记为读过'}
            </button>
            <span className="player__hint">
              理论单元没有练习面，所以不产生「掌握」——「读过」是给推荐路径用的进度信号。
            </span>
          </p>
        </div>
      )}

      {scores.length > 0 && (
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
          {scores[demoIndex]!.hint && (
            <p className="page-readout">
              <Inline text={scores[demoIndex]!.hint} />
            </p>
          )}
        </div>
      )}

      {/*
        小测要**至少三个**选项。两个是抛硬币，不是测试——答对了也说明不了什么。
        另外它还有个前提：这个单元的内容得能用耳朵区分。音程可以（大三度和小三度
        一耳朵的事），定音不行（不给参照音，谁也听不出是标准音还是降半音）。
        「乐器构造与调弦」因此只有两段演示、不出小测。见 ADR-0003。
      */}
      {scores.length >= 3 && quizScore && (
        <div className="page-section">
          <h2>辨一辨</h2>
          <div className="quiz">
            <p className="quiz__prompt">下面放一个音程，谱面先藏起来。听完再选它是什么——选完才揭晓。</p>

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
