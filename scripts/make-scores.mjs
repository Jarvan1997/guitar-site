/**
 * 用 alphaTex 文本生成 .gp 谱例文件。
 *
 * 存在的理由：谱例的唯一真源是 .gp 文件，而 Linux 上没有原生的 Guitar Pro。
 * 这条路径（文本 → Gp7Exporter → .gp）让一条一小时的短练习不必开 GUI 就能产出，
 * 而产物仍然是 .gp —— 真源没有被动摇。
 *
 * alphaTex 的写法要点（都已实测，别照记忆改）：
 *   :8 5.3        时值 + 品位.弦号（弦号 1 = 高音 E）
 *   (0.6 0.5 0.4) 和弦。**效果写在括号内单个音上**：`(0.6{pm} 0.5 0.4)`
 *   {pm} 掌闷 · {b (0 2)} 推半音 · {b (0 4)} 推全音（单位是四分音）
 *   {v} 揉弦 · {h} 捶弦 · {p} 勾弦 · {sl} 滑音 · {nh} 泛音 · {lr} 保持 · x.3 死音
 *
 * 用法：node scripts/make-scores.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as alphaTab from '@coderline/alphatab'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(here, '..')

/**
 * 每一条产出一份 .gp。
 * `path` 相对于仓库根。
 */
const SCORES = [
  {
    path: 'src/features/score/fixtures/smoke.gp',
    tex: `
\\title ('冒烟测试')
\\tempo (100)
\\ts (4 4)
:8 0.6 0.6 3.6 3.6 5.6 5.6 3.6 3.6 |
:8 0.5 0.5 3.5 3.5 5.5 5.5 3.5 3.5 |
:4 (0.6{pm} 0.5 0.4) (0.6{pm} 0.5 0.4) (2.6{pm} 2.5 2.4) (2.6{pm} 2.5 2.4) |
:4 0.6 0.6 0.6 0.6
`,
  },

  // ── content/units/interval 的演示谱例 ────────────────────────────────
  // 每份都是：第 1 小节先后弹（听出距离），第 2 小节同时弹（听出色彩）。
  // 全部落在 B 弦上，只动一个手指，视线不用跑。
  { path: 'content/units/interval/scores/major-third.gp', tex: intervalTex('大三度 C–E', 5) },
  { path: 'content/units/interval/scores/minor-third.gp', tex: intervalTex('小三度 C–E♭', 4) },
  { path: 'content/units/interval/scores/perfect-fifth.gp', tex: intervalTex('纯五度 C–G', 8) },
  { path: 'content/units/interval/scores/octave.gp', tex: intervalTex('纯八度 C–C', 13) },

  // ── content/units/bend 的练习谱例 ────────────────────────────────
  // 每条都是「先弹目标音，再推上去」——耳朵先拿到参照，推弦才有对错可言。
  {
    path: 'content/units/bend/scores/half-step.gp',
    tex: bendTex('半音推弦', 2, 8),
  },
  {
    path: 'content/units/bend/scores/full-step.gp',
    tex: bendTex('全音推弦', 4, 9),
  },
  {
    path: 'content/units/bend/scores/with-vibrato.gp',
    tex: `
\\title ('推弦加揉弦')
\\tempo (72)
\\ts (4 4)
:2 7.3{b (0 4)}{v} 7.3{b (0 4)}{v} |
:1 7.3{b (0 4)}{v}
`,
  },
  // ── content/units/power-chord 的练习谱例 ──
  {
    path: 'content/units/power-chord/scores/e5.gp',
    tex: `
\\title ('E5')
\\tempo (63)
\\ts (4 4)
:2 (0.6 2.5 2.4) (0.6 2.5 2.4) |
:2 (0.6 2.5 2.4) (0.6 2.5 2.4)
`,
  },
  {
    path: 'content/units/power-chord/scores/moving-shape.gp',
    tex: `
\\title ('同一个形状走三个位置')
\\tempo (60)
\\ts (4 4)
:2 (0.6 2.5 2.4) (0.6 2.5 2.4) |
:2 (3.6 5.5 5.4) (3.6 5.5 5.4) |
:2 (5.6 7.5 7.4) (5.6 7.5 7.4)
`,
  },
  {
    path: 'content/units/power-chord/scores/downstrokes.gp',
    tex: `
\\title ('下拨八分音符')
\\tempo (72)
\\ts (4 4)
:8 (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4) |
:8 (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4) (0.6 2.5 2.4)
`,
  },
  // ── content/units/open-chords 的练习谱例 ──
  // 一条一个和弦，慢慢拨。练的是「形状按对了没有」，不是切换——
  // 切换是另一个单元（chord-change）。
  {
    path: 'content/units/open-chords/scores/e-major.gp',
    tex: `
\\title ('E 和弦')
\\tempo (60)
\\ts (4 4)
:2 (0.6 2.5 2.4 1.3 0.2 0.1) (0.6 2.5 2.4 1.3 0.2 0.1) |
:2 (0.6 2.5 2.4 1.3 0.2 0.1) (0.6 2.5 2.4 1.3 0.2 0.1)
`,
  },
  {
    path: 'content/units/open-chords/scores/a-major.gp',
    tex: `
\\title ('A 和弦')
\\tempo (60)
\\ts (4 4)
:2 (0.5 2.4 2.3 2.2 0.1) (0.5 2.4 2.3 2.2 0.1) |
:2 (0.5 2.4 2.3 2.2 0.1) (0.5 2.4 2.3 2.2 0.1)
`,
  },
  {
    path: 'content/units/open-chords/scores/g-major.gp',
    tex: `
\\title ('G 和弦')
\\tempo (60)
\\ts (4 4)
:2 (3.6 2.5 0.4 0.3 0.2 3.1) (3.6 2.5 0.4 0.3 0.2 3.1) |
:2 (3.6 2.5 0.4 0.3 0.2 3.1) (3.6 2.5 0.4 0.3 0.2 3.1)
`,
  },
  // ── content/units/notation 的演示谱例 ──
  // 这个单元教的是「读」，大部分内容没有声音。所以演示只挑三处
  // 「符号本身就对应一个可听的现象」的地方。
  {
    path: 'content/units/notation/scores/single-vs-chord.gp',
    tex: `
\\title ('单音与和弦')
\\tempo (72)
\\ts (4 4)
:4 5.6 5.5 5.4 5.3 |
:4 (5.6 5.5 5.4) (5.6 5.5 5.4) (7.6 7.5 7.4) (7.6 7.5 7.4)
`,
  },
  {
    path: 'content/units/notation/scores/hammer-pull.gp',
    tex: `
\\title ('击弦与勾弦')
\\tempo (66)
\\ts (4 4)
:4 5.3{h} 7.3 7.3{h} 5.3 |
:4 5.3{h} 7.3 7.3{h} 5.3
`,
  },
  {
    path: 'content/units/notation/scores/slide.gp',
    tex: `
\\title ('滑音')
\\tempo (66)
\\ts (4 4)
:4 5.3{sl} 7.3 7.3 5.3 |
:4 5.3{sl} 7.3 7.3{sl} 5.3
`,
  },
  // ── content/units/note-names 的演示谱例 ──
  // 三条都落在 B 弦上，只动左手一根手指，视线不用跑；
  // 而且它们彼此听得出区别——这个单元的小测靠的就是这一点。
  {
    path: 'content/units/note-names/scores/semitone-vs-tone.gp',
    tex: `
\\title ('半音与全音')
\\tempo (66)
\\ts (4 4)
:2 1.2 2.2 |
:2 1.2 3.2
`,
  },
  {
    path: 'content/units/note-names/scores/octave.gp',
    tex: `
\\title ('八度')
\\tempo (66)
\\ts (4 4)
:2 1.2 13.2 |
:2 13.2 1.2
`,
  },
  {
    path: 'content/units/note-names/scores/enharmonic.gp',
    tex: `
\\title ('C♯ 与 D♭ 是同一个音')
\\tempo (66)
\\ts (4 4)
:2 2.2 6.3 |
:2 (2.2 6.3) (2.2 6.3)
`,
  },
  // ── content/units/instrument-tuning 的演示谱例 ──
  {
    path: 'content/units/instrument-tuning/scores/standard-tuning.gp',
    tex: `
\\title ('标准音的空弦')
\\tempo (60)
\\ts (4 4)
\\tuning (e4 b3 g3 d3 a2 e2)
:4 0.6 0.5 0.4 0.3 |
:2 0.2 0.1
`,
  },
  {
    path: 'content/units/instrument-tuning/scores/half-step-down.gp',
    tex: `
\\title ('降半音的空弦')
\\tempo (60)
\\ts (4 4)
\\tuning (eb4 bb3 gb3 db3 ab2 eb2)
:4 0.6 0.5 0.4 0.3 |
:2 0.2 0.1
`,
  },
  // ── content/units/posture 的练习谱例 ──
  // 这两条刻意写得极简单：要盯的是手，不是音符。音一复杂，注意力就跑了。
  {
    path: 'content/units/posture/scores/right-hand-relax.gp',
    tex: `
\\title ('右手别攥紧')
\\tempo (56)
\\ts (4 4)
:4 0.6 0.6 0.6 0.6 |
:4 0.5 0.5 0.5 0.5
`,
  },
  {
    path: 'content/units/posture/scores/left-hand-stand.gp',
    tex: `
\\title ('左手立起来')
\\tempo (56)
\\ts (4 4)
:4 5.6 5.5 5.4 5.3 |
:4 5.3 5.4 5.5 5.6
`,
  },
  // ── content/units/single-note 的练习谱例 ──
  {
    path: 'content/units/single-note/scores/open-strings.gp',
    tex: `
\\title ('空弦单音')
\\tempo (60)
\\ts (4 4)
:4 0.6 0.5 0.4 0.3 |
:4 0.2 0.1 0.1 0.2
`,
  },
  {
    path: 'content/units/single-note/scores/two-strings.gp',
    tex: `
\\title ('两根弦之间来回')
\\tempo (63)
\\ts (4 4)
:8 0.6 0.5 0.6 0.5 0.6 0.5 0.6 0.5 |
:8 0.5 0.6 0.5 0.6 0.5 0.6 0.5 0.6
`,
  },
  {
    path: 'content/units/single-note/scores/four-frets.gp',
    tex: `
\\title ('同一根弦上的四个音')
\\tempo (66)
\\ts (4 4)
:4 0.6 1.6 2.6 3.6 |
:4 3.6 2.6 1.6 0.6
`,
  },
  {
    path: 'content/units/vibrato/scores/plain-vs-vibrato.gp',
    tex: `
\\title ('平音与揉弦')
\\tempo (66)
\\ts (4 4)
:2 7.3 7.3{v} |
:2 7.3{v} 7.3{v}
`,
  },
]

/** 音程演示：第 1 小节先后弹，第 2 小节同时弹。起点是 B 弦 1 品的 C。 */
function intervalTex(title, targetFret) {
  return `
\\title ('${title}')
\\tempo (76)
\\ts (4 4)
:2 1.2 ${targetFret}.2 |
:2 (1.2 ${targetFret}.2) (1.2 ${targetFret}.2)
`
}

/** 推弦练习：目标音 → 推上去 → 目标音 → 推上去。`quarterTones` 2 = 半音，4 = 全音。 */
function bendTex(title, quarterTones, targetFret) {
  const bend = `7.3{b (0 ${quarterTones})}`
  return `
\\title ('${title}')
\\tempo (70)
\\ts (4 4)
:2 ${targetFret}.3 ${bend} |
:2 ${targetFret}.3 ${bend}
`
}

let failures = 0

for (const { path, tex } of SCORES) {
  const outFile = join(repoRoot, path)
  const settings = new alphaTab.Settings()
  const importer = new alphaTab.importer.AlphaTexImporter()
  importer.logErrors = false

  let score
  try {
    importer.initFromString(tex, settings)
    score = importer.readScore()
  } catch (error) {
    console.error(`💥 ${path} — ${error.message}`)
    failures++
    continue
  }

  const diagnostics = [
    ...importer.lexerDiagnostics.items,
    ...importer.parserDiagnostics.items,
    ...importer.semanticDiagnostics.items,
  ]
  const fatal = diagnostics.filter((d) => d.severity === alphaTab.AlphaTexDiagnosticSeverity.Error)
  if (fatal.length > 0) {
    console.error(`❌ ${path}`)
    for (const d of fatal) console.error(`     ${d.message}`)
    failures++
    continue
  }

  const bytes = new alphaTab.exporter.Gp7Exporter().export(score, settings)
  mkdirSync(dirname(outFile), { recursive: true })
  writeFileSync(outFile, bytes)

  const warningCount = diagnostics.length
  console.log(
    `✅ ${path.padEnd(46)} ${String(bytes.length).padStart(5)}B  ` +
      `${score.masterBars.length} 小节  标题「${score.title}」` +
      (warningCount > 0 ? `  (${warningCount} 条提示)` : ''),
  )
}

if (failures > 0) {
  console.error(`\n${failures} 条谱例没生成成功。`)
  process.exit(1)
}
console.log(`\n共 ${SCORES.length} 条谱例生成完毕。`)
