import { useState, type ChangeEvent } from 'react'
import { exportLearner, importLearner, useLearner } from './store'

/**
 * 数据：导出 / 导入学习者状态。
 *
 * 存在的理由只有一个：**练习历史是这个站唯一不可再生的东西**。
 * localStorage 一被清（清缓存、换浏览器、端口变了）就归零，而它没法从仓库重建。
 * 所以这个入口放在顶栏、不藏在设置里。
 *
 * 导出用的是 Blob + `<a download>`，导入走文件选择器——不依赖剪贴板权限，
 * 也不依赖任何后端。
 */
export function DataPage() {
  const learner = useLearner()
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const records = Object.values(learner.exercises)
  const mastered = records.filter((m) => m.stage === 'mastered').length
  const lastPracticed = records
    .map((m) => m.lastPracticedAt)
    .filter((value): value is string => value !== null)
    .sort()
    .at(-1)

  function handleExport() {
    const stamp = new Date().toISOString().slice(0, 10)
    const blob = new Blob([exportLearner()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `guitar-site-learner-${stamp}.json`
    link.click()
    URL.revokeObjectURL(url)
    setMessage({ kind: 'ok', text: `已导出 ${records.length} 条练习记录。` })
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      importLearner(text)
      setMessage({ kind: 'ok', text: `已导入 ${file.name}，覆盖了之前的记录。` })
    } catch (error) {
      setMessage({ kind: 'err', text: `导入失败：${(error as Error).message}。原来的记录没被动。` })
    } finally {
      // 清掉，否则连续选同一个文件不会触发 change。
      event.target.value = ''
    }
  }

  return (
    <div className="page-body">
      <h1 className="page-title">数据</h1>
      <p className="page-summary">
        练习历史存在这个浏览器里，没有后端。仓库里没有它的备份，而浏览器数据一清就归零——
        所以想换浏览器、清缓存之前，先导出一份。
      </p>

      <div className="page-section">
        <h2>现在记着什么</h2>
        <dl className="facts">
          <div>
            <dt>有记录的练习</dt>
            <dd>{records.length} 条</dd>
          </div>
          <div>
            <dt>已掌握</dt>
            <dd>{mastered} 条</dd>
          </div>
          <div>
            <dt>标记为读过的理论单元</dt>
            <dd>{learner.readUnits.length} 个</dd>
          </div>
          <div>
            <dt>最后练习</dt>
            <dd>{lastPracticed ? new Date(lastPracticed).toLocaleString('zh-CN') : '还没有'}</dd>
          </div>
        </dl>
      </div>

      <div className="page-section">
        <h2>导出</h2>
        <p className="page-readout">
          存成一个 JSON 文件。
          <button type="button" className="chip" style={{ marginLeft: 10 }} onClick={handleExport}>
            导出
          </button>
        </p>
      </div>

      <div className="page-section">
        <h2>导入</h2>
        <p className="page-readout">
          选一个之前导出的文件。
          <label className="chip" style={{ marginLeft: 10, cursor: 'pointer' }}>
            选择文件
            <input type="file" accept="application/json,.json" onChange={handleImport} hidden />
          </label>
        </p>
        <p className="page-readout">
          ⚠️ 导入会<strong>整个覆盖</strong>当前记录，不是合并。格式不对或版本不认时，原来的记录不会被动。
        </p>
      </div>

      {message && (
        <p className={message.kind === 'ok' ? 'page-note page-note--ok' : 'page-note page-note--err'}>
          {message.text}
        </p>
      )}
    </div>
  )
}
