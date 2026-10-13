import { useState } from 'react'
import { ScorePlayer } from '@/features/score/ScorePlayer'
import smokeUrl from '@/features/score/fixtures/smoke.gp?url'

/**
 * 冒烟页：整个项目技术风险最高的一件事，在这里一次性验完。
 * 这个路由是**永久保留**的——它是最险那块东西的验收面，不该验完就删。
 *
 * 验的是四件事同时成立：出声、光标跟随、拖速度不变调、框选小节循环。
 */
export function DevPlayerPage() {
  const [extraPlayers, setExtraPlayers] = useState(false)

  return (
    <main className="page">
      <h1>播放器冒烟页</h1>
      <p className="page__note">
        验四件事：出声 · 光标跟随 · 拖速度<strong>不变调</strong> · 框选小节循环。
        循环的做法是在谱面上横向拖选小节，再勾「循环」。
      </p>

      <ScorePlayer src={smokeUrl} label="冒烟谱例" />

      <p className="page__note">
        下面这一项验的是「一个页面能有几个 alphaTab 实例」。每个实例自带一份 SoundFont
        解析、一个 AudioContext、一个 Worker，而浏览器对并发 AudioContext 有上限。
        <button type="button" onClick={() => setExtraPlayers((v) => !v)}>
          {extraPlayers ? '收起' : '再挂 2 个实例'}
        </button>
      </p>

      {extraPlayers && (
        <>
          <ScorePlayer src={smokeUrl} label="实例 2" />
          <ScorePlayer src={smokeUrl} label="实例 3" />
        </>
      )}
    </main>
  )
}
