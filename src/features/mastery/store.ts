import { useSyncExternalStore } from 'react'
import type { Unit } from '@/domain/model'

/**
 * 学习者的状态。v1 恰好有一个学习者——作者本人。
 *
 * 存储用 **localStorage**，不用 IndexedDB：单用户、单浏览器，数据量是几十个单元各一行
 * （掌握一条练习约 200 字节，五百条也才 100 KB，而预算是 5 MB），同步读取、一个
 * try/catch 就是全部的持久化故事。IndexedDB 的异步会在每次渲染换来一次 loading 态
 * 或水合闪烁，却买不到这里不需要的容量。
 *
 * ⚠️ localStorage 按源隔离，**端口算在源里**——所以 vite.config.ts 里钉死了 strictPort，
 * 免得端口静默漂移把练习历史无声地换到别处。
 *
 * 两个状态是两个东西，别混：
 *   - **掌握**只挂得住练习：目标速度下连续 N 遍不出错，自评。见 CONTEXT.md。
 *   - **读过**只挂得住理论单元：一个更弱的信号。路径的「还差」需要它——
 *     否则依赖理论单元的技术单元会永远显示还差，因为理论单元按定义不可能「已掌握」。
 */

export type MasteryStage = 'not-started' | 'learning' | 'mastered' | 'rusty'

/** 画在单元上的状态。理论单元只会取 not-started 或 read。 */
export type UnitState = 'not-started' | 'read' | 'learning' | 'mastered' | 'rusty'

export const STATE_LABEL: Record<UnitState, string> = {
  'not-started': '未开始',
  read: '读过',
  learning: '在练',
  mastered: '已掌握',
  rusty: '生疏',
}

export interface ExerciseMastery {
  stage: MasteryStage
  /** 目标速度由学习者设定；初值取练习自己的 defaultTargetTempo。 */
  targetTempo: number
  /** 当前连续干净遍数 */
  cleanReps: number
  lastPracticedAt: string | null
  masteredAt: string | null
  /** Leitner 盒号 0–3。「生疏」的浮现靠它，v1 只写不读。 */
  reviewBox: number
}

export interface LearnerState {
  version: 1
  /** key = `${unitId}/${exerciseId}` */
  exercises: Record<string, ExerciseMastery>
  /** 标记为「读过」的理论单元 */
  readUnits: string[]
}

const STORAGE_KEY = 'guitar-site.learner'
const EMPTY: LearnerState = { version: 1, exercises: {}, readUnits: [] }

function load(): LearnerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return EMPTY
    const candidate = parsed as Partial<LearnerState>
    if (candidate.version !== 1) return EMPTY
    return {
      version: 1,
      exercises: candidate.exercises ?? {},
      readUnits: candidate.readUnits ?? [],
    }
  } catch {
    // 数据坏了就退回空状态——练习历史不值得为它让整个站打不开。
    return EMPTY
  }
}

let state: LearnerState = load()
const listeners = new Set<() => void>()

function commit(next: LearnerState) {
  state = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // 存不下（隐私模式 / 配额）也不影响本次会话，只是刷新后会丢。
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useLearner(): LearnerState {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY)
}

export function exerciseKey(unitId: string, exerciseId: string): string {
  return `${unitId}/${exerciseId}`
}

/** 取某条练习的状态，没练过就用单元里的种子值补一个默认。 */
export function masteryOf(
  learner: LearnerState,
  unitId: string,
  exerciseId: string,
  seedTargetTempo: number,
): ExerciseMastery {
  return (
    learner.exercises[exerciseKey(unitId, exerciseId)] ?? {
      stage: 'not-started',
      targetTempo: seedTargetTempo,
      cleanReps: 0,
      lastPracticedAt: null,
      masteredAt: null,
      reviewBox: 0,
    }
  )
}

/**
 * 记一遍。`clean` 为真表示这一遍在目标速度下没出错。
 * 连续干净遍数够了就变成「已掌握」——这就是 CONTEXT.md 里那条自评定义。
 */
export function recordRep(
  unitId: string,
  exerciseId: string,
  seedTargetTempo: number,
  clean: boolean,
  cleanRepsTarget: number,
): void {
  const key = exerciseKey(unitId, exerciseId)
  const current = state.exercises[key] ?? {
    stage: 'not-started' as MasteryStage,
    targetTempo: seedTargetTempo,
    cleanReps: 0,
    lastPracticedAt: null,
    masteredAt: null,
    reviewBox: 0,
  }

  const cleanReps = clean ? current.cleanReps + 1 : 0
  const mastered = cleanReps >= cleanRepsTarget
  const now = new Date().toISOString()

  commit({
    ...state,
    exercises: {
      ...state.exercises,
      [key]: {
        ...current,
        cleanReps,
        stage: mastered ? 'mastered' : 'learning',
        lastPracticedAt: now,
        masteredAt: mastered ? (current.masteredAt ?? now) : current.masteredAt,
      },
    },
  })
}

export function setTargetTempo(
  unitId: string,
  exerciseId: string,
  seedTargetTempo: number,
  bpm: number,
): void {
  const key = exerciseKey(unitId, exerciseId)
  const current = masteryOf(state, unitId, exerciseId, seedTargetTempo)
  commit({
    ...state,
    exercises: { ...state.exercises, [key]: { ...current, targetTempo: bpm } },
  })
}

/** 理论单元的「读过」。它不是掌握，只是一个够用的进度信号。 */
export function setRead(unitId: string, read: boolean): void {
  const has = state.readUnits.includes(unitId)
  if (read === has) return
  commit({
    ...state,
    readUnits: read ? [...state.readUnits, unitId] : state.readUnits.filter((id) => id !== unitId),
  })
}

/** 一个单元在图上/路径上显示成什么状态。 */
export function unitState(learner: LearnerState, unit: Unit): UnitState {
  if (unit.kind === 'theory') {
    return learner.readUnits.includes(unit.id) ? 'read' : 'not-started'
  }

  const stages = unit.exercises.map(
    (exercise) => masteryOf(learner, unit.id, exercise.id, exercise.defaultTargetTempo).stage,
  )
  if (stages.length === 0) return 'not-started'
  if (stages.includes('rusty')) return 'rusty'
  if (stages.every((s) => s === 'mastered')) return 'mastered'
  if (stages.some((s) => s !== 'not-started')) return 'learning'
  return 'not-started'
}

/**
 * 前置跟上了没有——「还差」用的就是这个。
 * 技术单元要「已掌握」，理论单元「读过」就算跟上（它按定义不可能已掌握）。
 */
export function isPrereqMet(learner: LearnerState, unit: Unit | undefined): boolean {
  if (!unit) return false
  const s = unitState(learner, unit)
  return s === 'mastered' || s === 'read'
}

/** 导出/导入：数据里唯一不可再生的是练习历史，给一条逃生通道。 */
export function exportLearner(): string {
  return JSON.stringify(state, null, 2)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * 导入。**严格校验，且在 commit 之前全部做完**——它是唯一能毁掉
 * 这个站不可再生数据的一条路径，所以宁可拒收，不可半收。
 * 任何一条校验不过都直接抛，原状态一个字都不动。
 */
export function importLearner(json: string): void {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error('不是合法的 JSON')
  }
  if (!isRecord(parsed)) throw new Error('顶层不是一个对象')
  if (parsed.version !== 1) throw new Error(`版本不认（读到 ${String(parsed.version)}，期望 1）`)
  if (!isRecord(parsed.exercises)) throw new Error('exercises 不是一个对象')
  if (!Array.isArray(parsed.readUnits) || parsed.readUnits.some((id) => typeof id !== 'string')) {
    throw new Error('readUnits 不是字符串数组')
  }

  commit({
    version: 1,
    exercises: parsed.exercises as Record<string, ExerciseMastery>,
    readUnits: parsed.readUnits as string[],
  })
}
