import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { unitTitle } from '@/content/loader'
import type { Exercise } from '@/domain/model'
import { masteryOf, STATE_LABEL, type LearnerState, type UnitState } from '@/features/mastery/store'

/**
 * 单元页的公用件。
 *
 * `CONTEXT.md` 的 `_Avoid_` 里那些词不许用——「教程 / 文章 / 章节 / 习题 / 歌曲」都是。
 * 命名一律以术语表为准。
 */

export function LessonBody({ markdown }: { markdown: string }) {
  return (
    <div className="lesson">
      {/* remark-gfm 是必需的：表格、删除线、任务列表都是 GFM 扩展，
          react-markdown 默认不认——不挂它，一张表格会原样吐出竖线。 */}
      <Markdown remarkPlugins={[remarkGfm]}>{markdown}</Markdown>
    </div>
  )
}

/**
 * 短句里的行内 Markdown。
 *
 * **所有短文本字段都走它**——单元简介、练习指令、谱例说明。理由是同一份仓库里
 * 不能有两套行内文本渲染：只给讲解支持加粗、其余当纯文本，作者就得记住哪个字段
 * 认星号哪个不认，而记错的后果是屏幕上出现两个光秃秃的星号。
 */
export function Inline({ text }: { text: string }) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      components={{
        // 行内用，所以段落不能包成 <p>——否则会嵌进已有的 <p> 里。
        p: ({ children }) => <>{children}</>,
      }}
    >
      {text}
    </Markdown>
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

export function StateDot({ state }: { state: UnitState }) {
  return <span className={`state-dot state-dot--${state}`} title={STATE_LABEL[state]} />
}

/** 应用曲目的一行。曲子本身也是一个单元，所以这里只显示它的标题。 */
export function RepertoireRow({ id, title, summary }: { id: string; title: string; summary: string }) {
  return (
    <div className="repertoire">
      <div>
        <p className="repertoire__title">{title}</p>
        {summary && (
          <p className="repertoire__note">
            <Inline text={summary} />
          </p>
        )}
      </div>
      <Link className="chip" to={`/u/${id}`}>
        打开
      </Link>
    </div>
  )
}

/** 练习的进度：连续几遍不出错，到 N 就是「已掌握」（自评）。 */
export function ExerciseProgress({
  unitId,
  exercise,
  learner,
}: {
  unitId: string
  exercise: Exercise
  learner: LearnerState
}) {
  const mastery = masteryOf(learner, unitId, exercise.id, exercise.defaultTargetTempo)

  return (
    <span>
      连续 <b>{mastery.cleanReps}</b> / {exercise.cleanReps} 遍不出错
      {mastery.stage === 'mastered' && <b className="exercise__mastered">已掌握</b>}
    </span>
  )
}
