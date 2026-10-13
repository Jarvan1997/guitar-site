/**
 * ⚠️ 临时数据。写死在代码里，不是内容的最终归宿。
 *
 * 真内容会走 `content/` 目录 + 构建期加载器（票据 #7 定目录约定，第 5 步落地）。
 * 在这一步之前，下面这份数据让三个选中的页面能真的跑起来。
 *
 * 数据本身是认真按 `CONTEXT.md` 与 ADR-0001 写的，不是占位文字：
 * 音程与推弦两个单元、以及那张 19 个单元的图，都照着已定的分类法与前置规则来。
 * 注意图里**不含**「强力和弦 ← 音程」——票据 #4 把那条判为「用得上」而非「练不动」，不收。
 */
import bendFullStep from './scores/bend-full-step.gp?url'
import bendHalfStep from './scores/bend-half-step.gp?url'
import bendVibrato from './scores/bend-vibrato.gp?url'
import majorThird from './scores/interval-major-third.gp?url'
import minorThird from './scores/interval-minor-third.gp?url'
import octave from './scores/interval-octave.gp?url'
import perfectFifth from './scores/interval-perfect-fifth.gp?url'

export interface FixtureScore {
  id: string
  label: string
  url: string
  /** 一句话说明这段谱例要听什么。理论单元里这是主角。 */
  hint?: string
}

export interface FixtureExercise {
  id: string
  instruction: string
  scoreUrl: string
  targetTempo: number
  /** 练习要连续几遍不出错才算过——`CONTEXT.md` 里那个待定的 N。 */
  cleanReps: number
}

export interface FixtureRepertoire {
  title: string
  note: string
}

export interface FixtureTheoryUnit {
  kind: 'theory'
  id: string
  category: string
  title: string
  summary: string
  prerequisites: string[]
  lesson: string[]
  scores: FixtureScore[]
}

export interface FixtureTechniqueUnit {
  kind: 'technique'
  id: string
  category: string
  title: string
  summary: string
  prerequisites: string[]
  lesson: string[]
  demo: FixtureScore
  exercises: FixtureExercise[]
  repertoire: FixtureRepertoire[]
}

/** 理论单元样板：「音程」。它的面只有讲解 + 可看可听的谱例。 */
export const intervalUnit: FixtureTheoryUnit = {
  kind: 'theory',
  id: 'interval',
  category: '音程',
  title: '音程',
  summary: '两个音之间的距离。用「度」和「音数」两把尺子量它。',
  prerequisites: ['音与音名'],
  lesson: [
    '两个音之间的距离，叫音程。衡量它有两把尺子，缺一不可。',
    '第一把是**度**：把两个音的名字按字母顺序数一遍，包含头尾。C 到 E 是 C、D、E 三个字母，所以是**三度**。这把尺子只数名字，不管中间隔了多远。',
    '第二把是**音数**：数中间隔了几个半音。C 到 E 隔了 4 个半音。同样是三度，隔 3 个半音是小三度，隔 4 个是大三度——**「大小」说的就是这把尺子**。',
    '两把尺子一起用，一个音程才说得准。只说「三度」不够，因为大三度和小三度的听感完全不同：大三度明亮，小三度发暗。',
  ],
  scores: [
    {
      id: 'major-third',
      label: '大三度 C–E',
      url: majorThird,
      hint: '先听两个音先后响，再听它们叠在一起。明亮的那组。',
    },
    {
      id: 'minor-third',
      label: '小三度 C–E♭',
      url: minorThird,
      hint: '只比大三度低一个半音，颜色就暗下来了。',
    },
    {
      id: 'perfect-fifth',
      label: '纯五度 C–G',
      url: perfectFifth,
      hint: '7 个半音。最稳的一个音程，强力和弦就是它去掉三度。',
    },
    {
      id: 'octave',
      label: '纯八度 C–C',
      url: octave,
      hint: '12 个半音。听起来像「同一个音」，只是高低不同。',
    },
  ],
}

/** 技术单元样板：「推弦」。它有讲解 + 练习 + 应用曲目三个面。 */
export const bendUnit: FixtureTechniqueUnit = {
  kind: 'technique',
  id: 'bend',
  category: '表现技巧',
  title: '推弦',
  summary: '左手把弦推起来，让音高升到目标音。推的是音高，不是「用力」。',
  prerequisites: ['音程'],
  lesson: [
    '推弦是左手把弦往上一推，让音高升上去。它不是装饰——在电吉他上，推弦就是**唱腔**。',
    '要害只有一句：**推的是音高，不是力气**。推到什么位置停，由目标音决定，不由手感决定。',
    '所以推弦的前置是音程：不知道一个全音是两个半音，推上去停在哪里就只能靠猜。',
    '练法是先弹目标音，再推上去对。耳朵先拿到参照，推弦才有对错可言。',
  ],
  demo: { id: 'bend-demo', label: '半音推弦 vs 全音推弦', url: bendFullStep },
  exercises: [
    {
      id: 'half-step',
      instruction: 'G 弦第 7 品，无名指推半音到第 8 品的音高。听到目标音就松，别提前放。',
      scoreUrl: bendHalfStep,
      targetTempo: 70,
      cleanReps: 3,
    },
    {
      id: 'full-step',
      instruction: '同一位置推全音（到第 9 品的音高）。推的过程中盯住目标音，不要只看手。',
      scoreUrl: bendFullStep,
      targetTempo: 60,
      cleanReps: 3,
    },
    {
      id: 'bend-vibrato',
      instruction: '推到位之后加揉弦。先慢揉，揉出均匀的宽度再提速。',
      scoreUrl: bendVibrato,
      targetTempo: 66,
      cleanReps: 3,
    },
  ],
  repertoire: [
    { title: "Knockin' on Heaven's Door（GNR）", note: '两个 solo 基本由半音/全音推弦和宽揉弦构成。' },
    { title: 'Highway to Hell（AC/DC）', note: 'solo 的推弦与手感，是这首歌公认最难的部分。' },
  ],
}

// ── 单元图 ────────────────────────────────────────────────────
// 严格照 ADR-0001：跨类型前置边只有 理论 → 技术。
// 图里刻意**不含**「强力和弦 ← 音程」——票据 #4 明确把这条判为「用得上」而非「练不动」，不收。

export interface GraphUnit {
  id: string
  title: string
  kind: 'theory' | 'technique'
  category: string
}

export interface GraphEdge {
  /** 前置 */
  from: string
  /** 依赖方 */
  to: string
}

export const graphUnits: GraphUnit[] = [
  // 理论轴
  { id: 'note-names', title: '音与音名', kind: 'theory', category: '音与音名' },
  { id: 'interval', title: '音程', kind: 'theory', category: '音程' },
  { id: 'scale-mode', title: '音阶与调式', kind: 'theory', category: '音阶与调式' },
  { id: 'chord-construction', title: '和弦构成', kind: 'theory', category: '和弦构成' },
  { id: 'rhythm-meter', title: '节奏与拍号', kind: 'theory', category: '节奏与拍号' },
  { id: 'notation', title: '记谱符号', kind: 'theory', category: '记谱符号' },
  { id: 'fretboard', title: '指板与指型', kind: 'theory', category: '指板与指型' },
  { id: 'instrument-tuning', title: '乐器构造与调弦', kind: 'theory', category: '乐器构造与调弦' },

  // 技术轴
  { id: 'posture', title: '持琴与持拨', kind: 'technique', category: '基本姿势与发声' },
  { id: 'single-note', title: '单音拨弦', kind: 'technique', category: '右手拨弦' },
  { id: 'alternate-picking', title: '交替拨弦', kind: 'technique', category: '右手拨弦' },
  { id: 'open-chords', title: '开放和弦', kind: 'technique', category: '左手按弦与换把' },
  { id: 'chord-change', title: '换和弦', kind: 'technique', category: '左手按弦与换把' },
  { id: 'power-chord', title: '强力和弦', kind: 'technique', category: '节奏吉他' },
  { id: 'palm-mute', title: '掌闷', kind: 'technique', category: '闷音' },
  { id: 'bend', title: '推弦', kind: 'technique', category: '表现技巧' },
  { id: 'lead-phrase', title: '主奏乐句', kind: 'technique', category: '主奏吉他' },
  { id: 'song-smoke', title: 'Smoke on the Water', kind: 'technique', category: '曲目' },
  { id: 'song-sandman', title: 'Enter Sandman 主歌 riff', kind: 'technique', category: '曲目' },
]

export const graphEdges: GraphEdge[] = [
  // 理论 → 理论
  { from: 'note-names', to: 'interval' },
  { from: 'interval', to: 'scale-mode' },
  { from: 'interval', to: 'chord-construction' },
  { from: 'note-names', to: 'fretboard' },

  // 理论 → 技术（v1 活的三条；第四条「视奏 ← 记谱符号」的视奏单元还归不进分类，先不画）
  { from: 'interval', to: 'bend' },
  { from: 'rhythm-meter', to: 'palm-mute' },
  { from: 'scale-mode', to: 'lead-phrase' },

  // 技术 → 技术
  { from: 'posture', to: 'single-note' },
  { from: 'single-note', to: 'alternate-picking' },
  { from: 'posture', to: 'open-chords' },
  { from: 'open-chords', to: 'chord-change' },
  { from: 'single-note', to: 'power-chord' },
  { from: 'single-note', to: 'bend' },
  { from: 'power-chord', to: 'palm-mute' },
  { from: 'alternate-picking', to: 'lead-phrase' },

  // 曲目
  { from: 'power-chord', to: 'song-smoke' },
  { from: 'single-note', to: 'song-smoke' },
  { from: 'power-chord', to: 'song-sandman' },
  { from: 'palm-mute', to: 'song-sandman' },
  { from: 'chord-change', to: 'song-sandman' },
]

/** 推荐路径：一条走得到 Enter Sandman 的合法拓扑序。两条支路在开头就分叉，都要走。 */
export const recommendedPath: string[] = [
  'note-names',
  'interval',
  'fretboard',
  'instrument-tuning',
  'notation',
  'rhythm-meter',
  'posture',
  'single-note',
  'open-chords',
  'chord-change',
  'power-chord',
  'bend',
  'palm-mute',
  'alternate-picking',
  'scale-mode',
  'song-smoke',
  'lead-phrase',
  'song-sandman',
]

/** 临时的掌握状态，好让路径视图上的四种状态有东西可画。真正的存储在票据 #6 定。 */
export const fixtureMastery: Record<string, 'not-started' | 'learning' | 'mastered' | 'rusty'> = {
  'note-names': 'mastered',
  interval: 'mastered',
  notation: 'mastered',
  posture: 'mastered',
  'single-note': 'mastered',
  'open-chords': 'learning',
  'rhythm-meter': 'rusty',
  fretboard: 'mastered',
  'instrument-tuning': 'mastered',
  'chord-change': 'learning',
  'power-chord': 'learning',
  bend: 'learning',
  'palm-mute': 'not-started',
  'alternate-picking': 'not-started',
  'scale-mode': 'not-started',
  'song-smoke': 'not-started',
  'lead-phrase': 'not-started',
  'song-sandman': 'not-started',
}

export const masteryLabel: Record<string, string> = {
  'not-started': '未开始',
  learning: '在练',
  mastered: '已掌握',
  rusty: '生疏',
}
