import { Link } from 'react-router-dom'
import { units } from '@/content/loader'
import { Inline } from '@/features/unit/atoms'
import { answerReview, dueForReview, useLearner } from './store'

/**
 * 该复习了——浮在首页顶上，只在真有东西该复习时出现。
 *
 * 它存在的意义是让「掌握由你自己判断」这件事看得见：系统**不会**因为久了没练
 * 就偷偷把状态降级，它只问一句。答「还稳」下次就隔得更久再问；答「生疏了」
 * 才退回在练。没有第三个选项。
 */
export function ReviewQueue() {
  const learner = useLearner()
  const due = dueForReview(learner, units)

  // 没什么该复习的时候整块不出现——空状态放一块「暂无」只会占地方。
  if (due.length === 0) return null

  return (
    <section className="review">
      <h2 className="review__title">该复习了</h2>
      <p className="review__hint">
        这些练过、也标成掌握了，但有一阵没碰。现在还稳吗？——答案由你给，系统不替你判断。
      </p>

      <ul className="review__list">
        {due.map((item) => (
          <li className="review__item" key={`${item.unitId}/${item.exerciseId}`}>
            <div className="review__main">
              <p className="review__what">
                上次练 <Link to={`/u/${item.unitId}`}>{item.unitTitle}</Link> 是{' '}
                <b>{item.daysSince}</b> 天前。
              </p>
              <p className="review__instruction">
                <Inline text={item.instruction} />
              </p>
            </div>
            <div className="review__actions">
              <button
                type="button"
                className="chip chip--on"
                onClick={() => answerReview(item.unitId, item.exerciseId, item.seedTargetTempo, true)}
              >
                还稳
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => answerReview(item.unitId, item.exerciseId, item.seedTargetTempo, false)}
              >
                生疏了
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
