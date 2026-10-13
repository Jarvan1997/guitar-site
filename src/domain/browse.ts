import { TECHNIQUE_CATEGORIES, THEORY_CATEGORIES, type Category } from './categories'
import type { Unit } from './model'

/**
 * 按分类分组，供浏览视图用。
 *
 * **关键在于它永远返回 18 组**，哪怕某一组一个单元都没有。
 * 分类的存在与单元的存在是两件事——「和声进行」在 v1 就是只有名字的空容器，
 * 浏览界面必须把它显示成空，而不是显示成错误或干脆不显示。
 * 这条由 registry.test.ts 守住。
 */

export interface CategoryGroup {
  category: Category
  kind: 'theory' | 'technique'
  units: Unit[]
}

export interface GroupedCategories {
  theory: CategoryGroup[]
  technique: CategoryGroup[]
}

/**
 * 组内排序：先按推荐路径的顺序（路径顺序是有意义的），不在路径上的排后面，再按标题。
 */
export function groupUnitsByCategory(
  units: readonly Unit[],
  pathOrder: readonly string[] = [],
): GroupedCategories {
  const rank = new Map(pathOrder.map((id, i) => [id, i]))

  const byCategory = new Map<string, Unit[]>()
  for (const unit of units) {
    byCategory.set(unit.category, [...(byCategory.get(unit.category) ?? []), unit])
  }

  const sorted = (category: Category): Unit[] =>
    [...(byCategory.get(category) ?? [])].sort((a, b) => {
      const ra = rank.get(a.id) ?? Number.MAX_SAFE_INTEGER
      const rb = rank.get(b.id) ?? Number.MAX_SAFE_INTEGER
      return ra - rb || a.title.localeCompare(b.title, 'zh')
    })

  return {
    theory: THEORY_CATEGORIES.map((category) => ({
      category,
      kind: 'theory' as const,
      units: sorted(category),
    })),
    technique: TECHNIQUE_CATEGORIES.map((category) => ({
      category,
      kind: 'technique' as const,
      units: sorted(category),
    })),
  }
}

/** 一个单元的内容进展，用一句话说清。空单元要看得出来是空的。 */
export function contentSummary(unit: Unit): string {
  const parts: string[] = []
  if (unit.lesson) parts.push('讲解')
  if (unit.scores.length > 0) parts.push(`${unit.scores.length} 段谱例`)
  if (unit.kind === 'technique') {
    if (unit.exercises.length > 0) parts.push(`${unit.exercises.length} 个练习`)
    if (unit.repertoire.length > 0) parts.push(`${unit.repertoire.length} 首应用曲目`)
  }
  return parts.length > 0 ? parts.join(' · ') : '还没有内容'
}
