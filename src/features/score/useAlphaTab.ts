import { AlphaTabApi, synth } from '@coderline/alphatab'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { makeSettings } from './alphaTabSettings'

/**
 * 谱例的来源。
 * `url` 是仓库里提交的 .gp 文件（唯一真源）；
 * `tex` 是运行时拼出来的 alphaTex 文本，只用于「点了就听一下」这种临时演示，
 * 不落盘、不进内容管线。
 */
export type ScoreSource = { kind: 'url'; value: string } | { kind: 'tex'; value: string }

export interface ScoreInfo {
  title: string
  bars: number
  /** 谱面自带的初始 BPM。注意是「初始」——带变速的曲子它只是个近似值。 */
  tempo: number
  tracks: number
  /** 从加载到第一次渲染完成用了多少毫秒。研究里标着「查不到」的那个数，只能自己量。 */
  renderMs: number | null
}

export interface UseAlphaTabResult {
  api: AlphaTabApi | null
  ready: boolean
  playerState: synth.PlayerState
  scoreInfo: ScoreInfo | null
  playbackRange: synth.PlaybackRange | null
  error: string | null
  /** 每换一次谱就 +1。用来在换谱后重新施加倍速之类的设置。 */
  loadCount: number
}

interface Options {
  /** 谱面就绪后自动开始播放。用于「点一下听这个音程」这种演示。 */
  autoPlay?: boolean
}

/**
 * alphaTab 实例的 React 生命周期。
 *
 * 两个 effect 是刻意分开的，这是这里唯一要紧的设计：
 *   - 第一个只建一次实例，卸载时 destroy()。一个页面因此只有一个
 *     alphaSynth / AudioContext / Worker。
 *   - 第二个换谱走 api.load() / api.tex()，不重建实例。所以「一个页面一个播放器、
 *     练习列表点哪条就换成哪条」是能落地的，不是一句口号。
 */
export function useAlphaTab(
  containerRef: RefObject<HTMLDivElement | null>,
  source: ScoreSource | null,
  { autoPlay = false }: Options = {},
): UseAlphaTabResult {
  const [api, setApi] = useState<AlphaTabApi | null>(null)
  const [ready, setReady] = useState(false)
  const [playerState, setPlayerState] = useState<synth.PlayerState>(synth.PlayerState.Paused)
  const [scoreInfo, setScoreInfo] = useState<ScoreInfo | null>(null)
  const [playbackRange, setPlaybackRange] = useState<synth.PlaybackRange | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadCount, setLoadCount] = useState(0)
  const [pendingAutoPlay, setPendingAutoPlay] = useState(false)

  // 本次加载的起点，用来量「到首屏渲染」的耗时。
  const loadStartedAt = useRef(0)
  const firstRenderPending = useRef(false)
  // 用 ref 读 autoPlay，免得它一变就重建整个实例。
  const autoPlayRef = useRef(autoPlay)
  autoPlayRef.current = autoPlay

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const instance = new AlphaTabApi(el, makeSettings(el))

    const offReady = instance.playerReady.on(() => setReady(true))
    const offState = instance.playerStateChanged.on((e) => setPlayerState(e.state))
    const offRange = instance.playbackRangeChanged.on(() => setPlaybackRange(instance.playbackRange))
    const offScore = instance.scoreLoaded.on((score) => {
      setError(null)
      setLoadCount((n) => n + 1)
      setScoreInfo({
        title: score.title || '（无标题）',
        bars: score.masterBars.length,
        tempo: score.tempo,
        tracks: score.tracks.length,
        renderMs: null,
      })
      if (autoPlayRef.current) setPendingAutoPlay(true)
    })
    // renderFinished 在开 lazy loading 时会分块触发，只记第一块——
    // 那对应「页面上第一次出现谱面」，是要量的那个数。
    const offRender = instance.renderFinished.on(() => {
      if (!firstRenderPending.current) return
      firstRenderPending.current = false
      const elapsed = Math.round(performance.now() - loadStartedAt.current)
      setScoreInfo((prev) => (prev ? { ...prev, renderMs: elapsed } : prev))
    })
    const offError = instance.error.on((e) => {
      setError(e.message || String(e))
      console.error('[alphaTab]', e)
    })

    setApi(instance)

    return () => {
      offReady()
      offState()
      offRange()
      offScore()
      offRender()
      offError()
      // 必须销毁。少了这一句就是 Worker + AudioWorklet + AudioContext 一起泄漏，
      // 而且在 React StrictMode 的双次 effect 下会立刻变成两个实例。
      instance.destroy()
      setApi(null)
      setReady(false)
      setScoreInfo(null)
      setPlaybackRange(null)
    }
  }, [containerRef])

  // 换谱前先停掉上一份，否则会听到两段声音叠在一起。
  useEffect(() => {
    if (!api || !source) return
    loadStartedAt.current = performance.now()
    firstRenderPending.current = true
    api.stop()
    if (source.kind === 'url') api.load(source.value)
    else api.tex(source.value)
  }, [api, source])

  // 自动播放要等 playerReady——谱面就绪不代表合成器就绪。
  useEffect(() => {
    if (!api || !ready || !pendingAutoPlay) return
    setPendingAutoPlay(false)
    api.play()
  }, [api, ready, pendingAutoPlay])

  return { api, ready, playerState, scoreInfo, playbackRange, error, loadCount }
}
