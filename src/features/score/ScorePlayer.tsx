import { synth } from '@coderline/alphatab'
import { useEffect, useMemo, useRef, useState } from 'react'
import { barRangeToTicks, tickToBar } from '@/domain/barRange'
import './alphatab.css'
import { useAlphaTab, type ScoreSource } from './useAlphaTab'

/** 倍速范围。上限刻意停在 120%：练习要么原速要么放慢，加速上瘾是另一回事。 */
const SPEED_MIN = 0.4
const SPEED_MAX = 1.2

interface Props {
  /** 仓库里的 .gp 文件地址 */
  src?: string
  /** 运行时拼的 alphaTex。与 src 二选一，只用于临时演示。 */
  tex?: string
  label?: string
  /** 谱面就绪就自动播——用于「点一下就听」的演示。 */
  autoPlay?: boolean
  /** 藏起谱面但保留播放。听音辨音程那种小测要靠它。 */
  hideScore?: boolean
  /** 隐藏速度与循环控件，只留播放/暂停。 */
  minimal?: boolean
  className?: string
}

export function ScorePlayer({
  src,
  tex,
  label,
  autoPlay = false,
  hideScore = false,
  minimal = false,
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)

  // 必须 memo：每次渲染新建对象会让下面的换谱 effect 每渲染一次就触发一次。
  const source = useMemo<ScoreSource | null>(() => {
    if (src) return { kind: 'url', value: src }
    if (tex) return { kind: 'tex', value: tex }
    return null
  }, [src, tex])

  const { api, ready, playerState, scoreInfo, playbackRange, error, loadCount } = useAlphaTab(
    containerRef,
    source,
    { autoPlay },
  )

  const [speed, setSpeed] = useState(1)

  // 换谱后 alphaTab 会把倍速重置回 1，所以每次加载完都要重新施加。
  useEffect(() => {
    if (api && loadCount > 0) api.playbackSpeed = speed
    // speed 故意不进依赖——拖滑块时下面的 handler 已经即时生效了，
    // 这里只需要在「换谱」这个时机补一次。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, loadCount])

  const playing = playerState === synth.PlayerState.Playing
  const effectiveBpm = scoreInfo ? Math.round(scoreInfo.tempo * speed) : null

  function changeSpeed(next: number) {
    setSpeed(next)
    if (api) api.playbackSpeed = next
  }

  function toggleLoop() {
    if (!api) return
    const next = !api.isLooping
    api.isLooping = next
    // 开着循环但没有选区时，默认框第 1-2 小节——否则 isLooping 没有范围可循环。
    if (next && !api.playbackRange && api.score) {
      const ticks = barRangeToTicks(api.score.masterBars, { startBar: 1, endBar: 2 })
      if (ticks) api.playbackRange = ticks
    }
  }

  const rangeBars =
    playbackRange && api?.score
      ? {
          from: tickToBar(api.score.masterBars, playbackRange.startTick),
          to: tickToBar(api.score.masterBars, playbackRange.endTick - 1),
        }
      : null

  return (
    <section className={className ? `player ${className}` : 'player'}>
      {(label || scoreInfo) && (
        <header className="player__head">
          {label && <h3 className="player__label">{label}</h3>}
          {scoreInfo && (
            <p className="player__meta">
              {scoreInfo.title} · {scoreInfo.bars} 小节 · 谱面 {scoreInfo.tempo} BPM
              {scoreInfo.renderMs !== null && <> · 首屏渲染 {scoreInfo.renderMs} ms</>}
            </p>
          )}
        </header>
      )}

      <div className="player__controls">
        <button type="button" onClick={() => api?.playPause()} disabled={!ready}>
          {playing ? '暂停' : '播放'}
        </button>
        <button type="button" onClick={() => api?.stop()} disabled={!ready}>
          停止
        </button>

        {!minimal && (
          <>
            <label className="player__speed">
              速度 {Math.round(speed * 100)}%
              {effectiveBpm !== null && <span className="player__hint">≈ {effectiveBpm} BPM</span>}
              <input
                type="range"
                min={SPEED_MIN}
                max={SPEED_MAX}
                step={0.05}
                value={speed}
                onChange={(e) => changeSpeed(Number(e.target.value))}
                disabled={!ready}
              />
            </label>

            <label className="player__loop">
              <input
                type="checkbox"
                checked={api?.isLooping ?? false}
                onChange={toggleLoop}
                disabled={!ready}
              />
              循环
              <span className="player__hint">
                {rangeBars ? `第 ${rangeBars.from}–${rangeBars.to} 小节` : '在谱面上拖选小节'}
              </span>
            </label>
          </>
        )}

        {!hideScore && !ready && <span className="player__hint">加载中…</span>}
      </div>

      {error && <p className="player__error">alphaTab 报错：{error}</p>}

      <div
        ref={containerRef}
        className={hideScore ? 'player__score player__score--hidden' : 'player__score'}
      />
    </section>
  )
}
