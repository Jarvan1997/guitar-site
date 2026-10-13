/**
 * 小节号 ↔ tick 的换算。
 *
 * 只依赖 alphaTab 的两个字段（`MasterBar.start` 绝对 tick、`calculateDuration()`），
 * 用一个最小接口描述它们——这样 domain 层不依赖 alphaTab，能在纯 Node 里跑测试。
 */

/** alphaTab `MasterBar` 里我们真正用到的那两个成员。 */
export interface MasterBarLike {
  /** 绝对 tick */
  start: number
  calculateDuration(): number
}

/** 1-based、闭区间。`{ startBar: 1, endBar: 2 }` 表示第 1 到第 2 小节。 */
export interface BarRange {
  startBar: number
  endBar: number
}

export interface TickRange {
  startTick: number
  endTick: number
}

/**
 * 把小节范围换算成 `api.playbackRange` 要的 tick 范围。
 * 越界或顺序颠倒时返回 `null`，由调用方决定怎么提示——不抛异常，
 * 因为这个值可能来自用户输入。
 */
export function barRangeToTicks(
  masterBars: readonly MasterBarLike[],
  range: BarRange,
): TickRange | null {
  const { startBar, endBar } = range
  if (startBar < 1 || endBar < startBar || endBar > masterBars.length) return null

  const first = masterBars[startBar - 1]
  const last = masterBars[endBar - 1]
  if (!first || !last) return null

  // calculateDuration() 默认尊重弱起（anacrusis），这正是「第 1 小节有多长」的答案。
  return { startTick: first.start, endTick: last.start + last.calculateDuration() }
}

/**
 * tick 落在第几小节（1-based）。用于把 alphaTab 拖选出来的 tick 范围显示成人看得懂的小节号。
 * 返回 0 表示 tick 在小节之前（理论上不出现）。
 */
export function tickToBar(masterBars: readonly MasterBarLike[], tick: number): number {
  for (let i = masterBars.length - 1; i >= 0; i--) {
    const bar = masterBars[i]
    if (bar && tick >= bar.start) return i + 1
  }
  return 0
}
