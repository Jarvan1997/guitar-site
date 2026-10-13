import type { TechniqueCategory, TheoryCategory } from './categories'

/**
 * 领域模型。术语一律以 CONTEXT.md 为准，不要在这里另起同义词。
 *
 * 两种单元是**判别联合**：技术单元不可能被当成理论单元用，
 * 所以 `unit.exercises` 写在一个理论单元上是编译错误，不是运行时检查。
 */

export type UnitId = string

/** 乐器是一等公民，不是硬编码假设。v1 只有电吉他。 */
export type InstrumentId = 'electric-guitar'

/** 文件里的形状（content/units/<id>/unit.json）。 */
export interface UnitJson {
  id: string
  kind: string
  category: string
  title: string
  instrument: string
  summary?: string
  prerequisites?: string[]
  scores?: ScoreJson[]
  exercises?: ExerciseJson[]
  repertoire?: string[]
}

export interface ScoreJson {
  id: string
  label: string
  /** 相对单元目录：`scores/major-third.gp` */
  file: string
  hint?: string
}

export interface ExerciseJson {
  id: string
  instruction: string
  /** 指向本单元 scores[].id */
  score: string
  defaultTargetTempo: number
  /** 「连续若干遍不出错」里的 N */
  cleanReps: number
}

/** 应用里的形状：谱例已解析出资产 URL。 */
export interface Score {
  id: string
  label: string
  /** 构建期确定的资产地址 */
  url: string
  hint?: string
}

export interface Exercise {
  id: string
  instruction: string
  scoreUrl: string
  /** 目标速度的种子值；学习者改过之后以存储里的为准。 */
  defaultTargetTempo: number
  cleanReps: number
}

interface UnitCommon {
  id: UnitId
  title: string
  instrument: InstrumentId
  summary: string
  /** 「必须先掌握 A 才练得动 B」的有向依赖。能力断言，不是教学顺序。 */
  prerequisites: UnitId[]
  /** 讲解原文（Markdown）。没写讲解的容器单元是 null。 */
  lesson: string | null
  /** 一段谱例都没有也是合法的——容器单元就是这样。 */
  scores: Score[]
}

export interface TheoryUnit extends UnitCommon {
  kind: 'theory'
  category: TheoryCategory
  // 没有 exercises / repertoire —— 这两面只属于技术单元，类型层面就拒绝。
}

export interface TechniqueUnit extends UnitCommon {
  kind: 'technique'
  category: TechniqueCategory
  exercises: Exercise[]
  /** 应用曲目。指向 category 为「曲目」的技术单元。 */
  repertoire: UnitId[]
}

export type Unit = TheoryUnit | TechniqueUnit
