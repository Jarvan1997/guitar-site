import { buildGraph } from '@/domain/graph'
import type { Exercise, Score, Unit } from '@/domain/model'
import { validateContent, type Problem, type RawUnit } from './validate'

/**
 * 内容加载器。这是**唯一**接触 `import.meta.glob` 的地方。
 *
 * 走构建期打包，不走运行期 fetch（见 docs/adr 与票据 #7 的结论）：
 * 静态站没有目录列表，运行期发现内容就得再维护一份清单文件——
 * 而那份清单正是「加一个单元要多改一个地方」的来源。glob 就是那份清单，且不用人写。
 *
 * `.gp` 用 `?url` 导出成独立资产：构建期确定地址、运行期由 alphaTab 取，
 * 不把整份谱例塞进入口 chunk。
 */

const unitModules = import.meta.glob('../../content/units/*/unit.json', {
  eager: true,
  import: 'default',
})
const lessonModules = import.meta.glob('../../content/units/*/lesson.md', {
  eager: true,
  query: '?raw',
  import: 'default',
})
const scoreModules = import.meta.glob('../../content/units/*/scores/*.{gp,gp3,gp4,gp5,gpx}', {
  eager: true,
  query: '?url',
  import: 'default',
})
const pathModule = import.meta.glob('../../content/recommended-path.json', {
  eager: true,
  import: 'default',
})

const PREFIX = '../../content/units/'

/** `../../content/units/interval/unit.json` → `interval` */
function unitDirOf(key: string): string | null {
  if (!key.startsWith(PREFIX)) return null
  const rest = key.slice(PREFIX.length)
  const slash = rest.indexOf('/')
  return slash === -1 ? null : rest.slice(0, slash)
}

/** `../../content/units/interval/scores/x.gp` → `interval/scores/x.gp` */
function assetPathOf(key: string): string | null {
  return key.startsWith(PREFIX) ? key.slice(PREFIX.length) : null
}

const rawUnits: RawUnit[] = Object.entries(unitModules).flatMap(([key, data]) => {
  const dir = unitDirOf(key)
  return dir ? [{ dir, data }] : []
})

const lessonsByUnit = new Map<string, string>()
for (const [key, markdown] of Object.entries(lessonModules)) {
  const dir = unitDirOf(key)
  if (dir && typeof markdown === 'string') lessonsByUnit.set(dir, markdown)
}

const scoreUrls = new Map<string, string>()
for (const [key, url] of Object.entries(scoreModules)) {
  const assetPath = assetPathOf(key)
  if (assetPath && typeof url === 'string') scoreUrls.set(assetPath, url)
}

const pathData = Object.values(pathModule)[0]

const { units: validated, entries, problems } = validateContent({
  units: rawUnits,
  assetPaths: new Set(scoreUrls.keys()),
  pathData,
})

/** 内容里的问题。非空时不该构建通过——见 registry.test.ts。 */
export const contentProblems: Problem[] = problems

export const units: Unit[] = validated.map((unit) => {
  const scores: Score[] = unit.scores.map((score) => ({
    id: score.id,
    label: score.label,
    url: scoreUrls.get(`${unit.id}/${score.file}`) ?? '',
    ...(score.hint ? { hint: score.hint } : {}),
  }))

  const common = {
    id: unit.id,
    title: unit.title,
    instrument: unit.instrument,
    summary: unit.summary,
    prerequisites: unit.prerequisites,
    lesson: lessonsByUnit.get(unit.id) ?? null,
    scores,
  }

  if (unit.kind === 'theory') {
    return { ...common, kind: 'theory', category: unit.category as never }
  }

  const scoreIdToUrl = new Map(scores.map((s) => [s.id, s.url]))
  const exercises: Exercise[] = unit.exercises.map((exercise) => ({
    id: exercise.id,
    instruction: exercise.instruction,
    scoreUrl: scoreIdToUrl.get(exercise.score) ?? '',
    defaultTargetTempo: exercise.defaultTargetTempo,
    cleanReps: exercise.cleanReps,
  }))

  return {
    ...common,
    kind: 'technique',
    category: unit.category as never,
    exercises,
    repertoire: unit.repertoire,
  }
})

export const unitsById = new Map(units.map((unit) => [unit.id, unit]))

export const graph = buildGraph(units)

/** 推荐路径：从单元图里压出来的一条默认次序。 */
export const recommendedPath: string[] = entries

export function unitTitle(id: string): string {
  return unitsById.get(id)?.title ?? id
}
