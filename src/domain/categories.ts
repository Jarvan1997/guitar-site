/**
 * 18 个分类。见票据 #4 与 CONTEXT.md。
 *
 * 分类是单元上的一个分类维度：一个单元恰好属于一个分类，分类切分单元集合、互不重叠。
 * 分类**不是单元图上的节点**——分类之间没有前置关系。
 *
 * 数据上允许一个分类没有任何单元：
 *   - 和声进行：v1 就只有名字，是个空容器。
 *   - 音色与效果器：整块出界，永远不会有单元。
 */

export const THEORY_CATEGORIES = [
  '音与音名',
  '音程',
  '音阶与调式',
  '和弦构成',
  '和声进行',
  '节奏与拍号',
  '记谱符号',
  '指板与指型',
  '乐器构造与调弦',
] as const

export const TECHNIQUE_CATEGORIES = [
  '基本姿势与发声',
  '右手拨弦',
  '左手按弦与换把',
  '闷音',
  '表现技巧',
  '节奏吉他',
  '主奏吉他',
  '曲目',
  '音色与效果器',
] as const

export type TheoryCategory = (typeof THEORY_CATEGORIES)[number]
export type TechniqueCategory = (typeof TECHNIQUE_CATEGORIES)[number]
export type Category = TheoryCategory | TechniqueCategory

/**
 * 分类的补充说明。只有需要解释的才写——主要是让空分类能说清**为什么**是空的，
 * 因为「和声进行还没内容」和「音色与效果器永远不会有内容」是两件事，
 * 一个是要做的事，一个是已经做完的取舍。
 */
export const CATEGORY_NOTES: Partial<Record<Category, string>> = {
  和声进行: 'v1 留空容器：分类先建好，内容等走到那一步再写。它按 ADR-0001 的判据还依赖不到任何技术单元。',
  音色与效果器: '整块出界，永远不会有单元。',
}

export function isTheoryCategory(value: string): value is TheoryCategory {
  return (THEORY_CATEGORIES as readonly string[]).includes(value)
}

export function isTechniqueCategory(value: string): value is TechniqueCategory {
  return (TECHNIQUE_CATEGORIES as readonly string[]).includes(value)
}
