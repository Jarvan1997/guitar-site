import { isTechniqueCategory, isTheoryCategory } from '@/domain/categories'

/**
 * 内容校验。**故意不依赖 Vite**：它是一个纯函数，好让构建期和测试跑同一份逻辑。
 *
 * 这里是把 ADR-0001 与票据 #4 变成可执行断言的地方——写在文档里的规则会腐坏，
 * 写在校验里的不会。加一个单元不需要多做任何步骤，校验自己会跑。
 */

export interface Problem {
  /** 出问题的单元目录名（路径级问题用空字符串） */
  unitId: string
  message: string
}

export interface RawUnit {
  /** 目录名，也就是单元 id */
  dir: string
  data: unknown
}

export interface ContentInput {
  units: RawUnit[]
  /** 已存在的谱例资产路径，形如 `interval/scores/major-third.gp` */
  assetPaths: Set<string>
  /** recommended-path.json 解析后的内容 */
  pathData: unknown
}

export interface ValidatedUnit {
  id: string
  kind: 'theory' | 'technique'
  category: string
  title: string
  instrument: 'electric-guitar'
  summary: string
  prerequisites: string[]
  scores: { id: string; label: string; file: string; hint?: string }[]
  exercises: { id: string; instruction: string; score: string; defaultTargetTempo: number; cleanReps: number }[]
  repertoire: string[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function strArray(value: unknown): string[] | null {
  if (value === undefined) return []
  if (!Array.isArray(value)) return null
  return value.every((v) => typeof v === 'string') ? (value as string[]) : null
}

/** 校验并规范化一份单元。`problems` 里非空的那些会被调用方汇总。 */
function readUnit(raw: RawUnit, problems: Problem[]): ValidatedUnit | null {
  const where = raw.dir
  const fail = (message: string) => {
    problems.push({ unitId: where, message })
    return null
  }

  if (!isRecord(raw.data)) return fail('unit.json 不是一个对象')

  const id = str(raw.data.id)
  if (!id) return fail('缺少 id')
  if (id !== raw.dir) return fail(`id「${id}」和目录名「${raw.dir}」不一致`)

  const kind = str(raw.data.kind)
  if (kind !== 'theory' && kind !== 'technique') return fail(`kind 只能是 theory 或 technique，现在是「${String(raw.data.kind)}」`)

  const category = str(raw.data.category)
  if (!category) return fail('缺少 category')
  const okCategory = kind === 'theory' ? isTheoryCategory(category) : isTechniqueCategory(category)
  if (!okCategory) return fail(`分类「${category}」不属于${kind === 'theory' ? '理论' : '技术'}轴的九个分类之一`)

  const title = str(raw.data.title) ?? fail('缺少 title')
  if (!title) return null

  const instrument = str(raw.data.instrument)
  if (instrument !== 'electric-guitar') {
    return fail(`instrument 现在只能是 electric-guitar，现在是「${String(raw.data.instrument)}」`)
  }

  const prerequisites = strArray(raw.data.prerequisites)
  if (prerequisites === null) return fail('prerequisites 必须是字符串数组')

  // 排他规则：练习与应用曲目只属于技术单元（见 CONTEXT.md 与 ADR-0003）。
  if (kind === 'theory') {
    if (raw.data.exercises !== undefined) return fail('理论单元不能有 exercises 面')
    if (raw.data.repertoire !== undefined) return fail('理论单元不能有 repertoire 面')
  }

  const scores: ValidatedUnit['scores'] = []
  const rawScores = raw.data.scores
  if (rawScores !== undefined) {
    if (!Array.isArray(rawScores)) return fail('scores 必须是数组')
    for (const entry of rawScores) {
      if (!isRecord(entry)) return fail('scores 里有一项不是对象')
      const sid = str(entry.id)
      const label = str(entry.label)
      const file = str(entry.file)
      if (!sid || !label || !file) return fail('scores 里有一项缺少 id / label / file')
      const hint = entry.hint === undefined ? undefined : (str(entry.hint) ?? undefined)
      scores.push({ id: sid, label, file, ...(hint ? { hint } : {}) })
    }
  }

  const exercises: ValidatedUnit['exercises'] = []
  if (raw.data.exercises !== undefined) {
    if (!Array.isArray(raw.data.exercises)) return fail('exercises 必须是数组')
    for (const entry of raw.data.exercises) {
      if (!isRecord(entry)) return fail('exercises 里有一项不是对象')
      const eid = str(entry.id)
      const instruction = str(entry.instruction)
      const score = str(entry.score)
      const tempo = entry.defaultTargetTempo
      const reps = entry.cleanReps
      if (!eid || !instruction || !score) return fail('exercises 里有一项缺少 id / instruction / score')
      if (typeof tempo !== 'number' || tempo <= 0) return fail(`练习「${eid}」的 defaultTargetTempo 必须是正数`)
      if (typeof reps !== 'number' || reps < 1) return fail(`练习「${eid}」的 cleanReps 必须是 ≥1 的整数`)
      exercises.push({ id: eid, instruction, score, defaultTargetTempo: tempo, cleanReps: reps })
    }
  }

  const repertoire = strArray(raw.data.repertoire)
  if (repertoire === null) return fail('repertoire 必须是字符串数组')

  return {
    id,
    kind,
    category,
    title,
    instrument: 'electric-guitar',
    summary: str(raw.data.summary) ?? '',
    prerequisites,
    scores,
    exercises,
    repertoire,
  }
}

/** 推荐路径的形状：`{ version, notes?, entries: string[] }`。 */
export function readPath(pathData: unknown, problems: Problem[]): string[] {
  if (!isRecord(pathData)) {
    problems.push({ unitId: '', message: 'recommended-path.json 不是一个对象' })
    return []
  }
  const entries = strArray(pathData.entries)
  if (entries === null || entries.length === 0) {
    problems.push({ unitId: '', message: 'recommended-path.json 的 entries 必须是非空字符串数组' })
    return []
  }
  return entries
}

export function validateContent(input: ContentInput): { units: ValidatedUnit[]; entries: string[]; problems: Problem[] } {
  const problems: Problem[] = []
  const units: ValidatedUnit[] = []

  for (const raw of input.units) {
    const unit = readUnit(raw, problems)
    if (unit) units.push(unit)
  }

  const byId = new Map<string, ValidatedUnit>()
  for (const unit of units) {
    if (byId.has(unit.id)) problems.push({ unitId: unit.id, message: '单元 id 重复' })
    byId.set(unit.id, unit)
  }

  // 前置必须解析得到，且理论单元的前置只能是理论单元（ADR-0001）。
  for (const unit of units) {
    for (const prereqId of unit.prerequisites) {
      const prereq = byId.get(prereqId)
      if (!prereq) {
        problems.push({ unitId: unit.id, message: `前置「${prereqId}」找不到对应单元` })
        continue
      }
      if (prereqId === unit.id) {
        problems.push({ unitId: unit.id, message: '单元不能以自己为前置' })
        continue
      }
      if (unit.kind === 'theory' && prereq.kind !== 'theory') {
        problems.push({
          unitId: unit.id,
          message: `理论单元的前置「${prereqId}」是技术单元。跨类型前置边只能从理论指向技术（ADR-0001）`,
        })
      }
    }
  }

  // 谱例：文件要存在，练习要指向本单元真实存在的谱例。
  for (const unit of units) {
    const scoreIds = new Set<string>()
    for (const score of unit.scores) {
      if (scoreIds.has(score.id)) problems.push({ unitId: unit.id, message: `谱例 id「${score.id}」重复` })
      scoreIds.add(score.id)

      const assetPath = `${unit.id}/${score.file}`
      if (!input.assetPaths.has(assetPath)) {
        problems.push({ unitId: unit.id, message: `谱例文件「${score.file}」不存在（找的是 content/units/${assetPath}）` })
      }
    }
    for (const exercise of unit.exercises) {
      if (!scoreIds.has(exercise.score)) {
        problems.push({ unitId: unit.id, message: `练习「${exercise.id}」指向的谱例「${exercise.score}」不在本单元的 scores 里` })
      }
    }
  }

  // 应用曲目：必须指向一个 category 为「曲目」的技术单元。
  for (const unit of units) {
    for (const songId of unit.repertoire) {
      const song = byId.get(songId)
      if (!song) {
        problems.push({ unitId: unit.id, message: `应用曲目「${songId}」找不到对应单元` })
      } else if (song.category !== '曲目') {
        problems.push({
          unitId: unit.id,
          message: `应用曲目「${songId}」的分类是「${song.category}」，应该是「曲目」`,
        })
      }
    }
  }

  // 推荐路径：id 都要在，不能重复，且必须是合法拓扑序。
  const entries = readPath(input.pathData, problems)
  const seen = new Set<string>()
  const order = new Set<string>()
  for (const [i, id] of entries.entries()) {
    const unit = byId.get(id)
    if (!unit) {
      problems.push({ unitId: '', message: `推荐路径第 ${i + 1} 步的「${id}」找不到对应单元` })
      continue
    }
    if (seen.has(id)) {
      problems.push({ unitId: '', message: `推荐路径里「${id}」出现了两次` })
      continue
    }
    const missing = unit.prerequisites.filter((p) => !order.has(p))
    if (missing.length > 0) {
      problems.push({
        unitId: '',
        message: `推荐路径第 ${i + 1} 步「${id}」违反前置：${missing.join('、')} 还没出现在它前面`,
      })
    }
    seen.add(id)
    order.add(id)
  }

  return { units, entries, problems }
}
