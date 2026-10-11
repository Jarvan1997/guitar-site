# 谱例库选型验证（wayfinder research ticket #3）

> 问题：浏览器里能否用一个现成库完成 L1 要求的**全部**动作——渲染 Guitar Pro 文件（`.gp3` / `.gp4` / `.gp5` / `.gpx` / `.gp`）、播放、光标跟随、任意变速**不变调**、框选小节循环？
>
> 结论日期：2026-10-12。所有版本号 / 日期取自 npm registry、GitHub API 与官方文档；每条能力主张都附一手来源链接。查不到的写「查不到」。

---

## 0. 头条结论（TL;DR）

- **能。alphaTab 一个库就满足 L1 全部五项。** 它是唯一一个自带 Guitar Pro 3–8 解析器、内置合成器播放、播放光标、按事件重排实现的不变调变速、以及小节范围循环的库。见 §1。
- 其余四个候选**都不满足 L1(1)**（没有一个能直接读 `.gp*` 文件），也**都不满足 L1(2)**（没有内置音频引擎，或播放是付费/停维护的外挂）：
  - **VexFlow**：渲染原语库，无文件解析、无音频、无光标、无播放控制。
  - **OpenSheetMusicDisplay（OSMD）**：MusicXML→版式→光标全套，但输入只吃 MusicXML，播放是**赞助者付费**功能，无调弦标记渲染、无闷音。
  - **Verovio**：wasm 打谱器，原生 MEI，只能**导出 MIDI**（不能播放），推弦根本不渲染。
  - **MusicXML + 自建播放**：GP→MusicXML 转换 + 渲染 + 自建播放引擎三段流水线，比直接用 alphaTab 做更多、风险更大的事，且其中的 GP 解析那一段最终还是要落到 alphaTab 或一个更冷门的解析器。
- 因此，除非有「必须用某个特定 MusicXML 渲染器」的硬性理由，L1 的最短路径就是 **alphaTab 一栈到底**。

---

## 1. alphaTab（首选，L1 全中）

### 1.1 版本 / 维护 / 许可证

| 事实 | 值 | 来源 |
|---|---|---|
| npm 稳定版 | **`@coderline/alphatab` 1.8.4** | <https://registry.npmjs.org/@coderline/alphatab> |
| 1.8.4 发布时间 | **2026-07-05** | 同上 |
| 最近稳定发版节奏 | 1.8.0（2026-01-12）、1.8.1（2026-02-01）、1.8.2（2026-04-10）、1.8.3（2026-05-24）、1.8.4（2026-07-05） | <https://github.com/CoderLine/alphaTab/releases> |
| 下一版 | **1.9.0-alpha.*** 预发布持续中（最新 `1.9.0-alpha.1891`，2026-08-10） | <https://registry.npmjs.org/@coderline/alphatab> |
| 最近提交 | **2026-10-09**（`develop` 分支），★1,864 | `gh api repos/CoderLine/alphaTab`；提交标题如 `fix(musicxml): import harmonics … (#2947)` |
| 许可证 | **MPL-2.0** —— LICENSE 原文：「alphaTab is licensed under MPL-2.0.」 | <https://github.com/CoderLine/alphaTab/blob/develop/LICENSE> |

> 注：GitHub API 对该仓库 `license` 返回 `NOASSERTION`，原因是根 LICENSE 写了「Check the LICENSE files of the individual packages for further details.」；实际授权是 MPL-2.0（README badge 亦同）。

### 1.2 L1 五项逐条

| L1 | alphaTab | 一手来源 |
|---|---|---|
| (1) 渲染 `.gp3/.gp4/.gp5/.gpx/.gp` | **支持**。输入格式官方列表含 Guitar Pro 3–5（`.gp3/.gp4/.gp5`）、GP6（`.gpx`）、GP7/8（`.gp`），另有 MusicXML / CapXML / alphaTex | <https://www.alphatab.net/docs/introduction>；格式专页 <https://github.com/CoderLine/alphaTabWebsite/blob/main/docs/formats/guitar-pro-3-5.mdx>、`guitar-pro-6.mdx`、`guitar-pro-7.mdx`、`guitar-pro-8.mdx` |
| (2) 播放 | **支持**。内置合成引擎 alphaSynth：数据模型转 MIDI，用 SoundFont2/3 发声，输出走 HTML5 Web Audio | <https://github.com/CoderLine/alphaTab/blob/develop/README.md>（「Play the music sheet via built-in Midi+SoundFont2 Synthesizer」）；<https://github.com/CoderLine/alphaTabWebsite/blob/main/docs/tutorial-web/player.mdx> |
| (3) 光标跟随 | **支持**。`player.enableCursor` 默认开，自带小节光标 / beat 光标 / 音符高亮；`player.scrollElement` 指定跟随滚动的容器，`enableAnimatedBeatCursor` 可平滑 | <https://github.com/CoderLine/alphaTabWebsite/blob/main/docs/reference/settings/player/enablecursor.mdx>；`enableanimatedbeatcursor.mdx`；player 教程里的 `.at-cursor-bar` / `.at-cursor-beat` / `.at-highlight` 样式 |
| (4) 任意变速不变调 | **支持**。`api.playbackSpeed`（1.0=原速） | API 文档 <https://github.com/CoderLine/alphaTabWebsite/blob/main/docs/reference/api/playbackspeed.mdx> |
| (5) 框选小节循环 | **支持**。`api.isLooping`（循环）＋ `api.playbackRange = { startTick, endTick }`（按 MIDI tick 指定范围，`null`=全曲）；`player.enableUserInteraction` 默认允许鼠标拖拽框选播放范围 | <https://github.com/CoderLine/alphaTabWebsite/blob/main/docs/reference/api/islooping.mdx>、`reference/api/playbackrange.mdx`、`reference/settings/player/enableuserinteraction.mdx` |

**为什么 (4) 不变调（源码级证据）**：alphaTab 的播放是「MIDI 事件 → 合成」，`playbackSpeed` 只缩放时间轴、不动音高——`MidiFileSequencer` 里 `currentTime = this._currentState.currentTime / this.playbackSpeed`，以及 `modifiedTempo = syncPointTempo * playbackSpeed`。音高来自 MIDI note number，因此变速天然不改变音高。
来源：<https://github.com/CoderLine/alphaTab/blob/develop/packages/alphatab/src/synth/MidiFileSequencer.ts>（约 128/139/146/159–165 行）。

### 1.3 吉他专属记法保真度

在官方 **Guitar Pro 3–5 格式能力表**里，以下每项均为 **model / reading / render / audio 全部 Supported**（我逐行核对了状态）：

| 记法 | 状态 | 来源 |
|---|---|---|
| 推弦 Bends | model ✅ / reading ✅ / render ✅ / audio ✅ | [guitar-pro-3-5.mdx](https://github.com/CoderLine/alphaTabWebsite/blob/main/docs/formats/guitar-pro-3-5.mdx) |
| 滑音 Slides | 全 ✅ | 同上 |
| 闷音 Palm Mute | 全 ✅ | 同上 |
| 泛音 Natural / Artificial Harmonics、Beat Harmonics (GP3) | 全 ✅ | 同上 |
| 力度 Dynamics | 全 ✅ | 同上 |
| 调弦标记 String Tuning / Indicate Tuning on the Score | 全 ✅（audio 也 ✅） | 同上 |

- 泛音模型在源码里是完整的枚举（自然 / 人工 / 拨片 pinch / 点弦 tap / 半谐半 `sh` / 反馈 `fh`）：
  <https://github.com/CoderLine/alphaTab/blob/develop/packages/alphatab/src/model/HarmonicType.ts>
- 渲染 showcase 亦逐项演示推弦、滑音、闷音、whammy、tremolo picking、vibrato、力度、tuning：
  <https://github.com/CoderLine/alphaTabWebsite/blob/main/docs/showcase/effects.mdx>
- 官方格式表对 GP7/GP8 同样列 Natural / Artificial Harmonics。
- 注：GP3–5 表里少数条目（如 page setup 的纸张尺寸/页边距）是 Ignored，属于版式而非记法，与本票无关。

### 1.4 播放引擎

- **引擎**：内置合成器（README 称 alphaSynth），核心基于 TinySoundFont / SFZero 的合成。仅需一个 **SoundFont2/3** 文件；**不是纯采样播放器**，也不要求 Web MIDI。来源：README「Thanks to… Bernd Schelling (TinySoundFont) and Steve Folta (SFZero) for providing the core of the synthesis engine」。
- **音色可换**：可换。`api.loadSoundFont(data, /*append*/ true)` / `loadSoundFontFromUrl(url, append)`；官方有「按需加载多个 SoundFont」的指南（用 Polyphone 切分）。
  来源：<https://github.com/CoderLine/alphaTabWebsite/blob/main/docs/guides/multiple-soundfonts.mdx>；API `loadsoundfontfromurl.mdx`。
- **自带音色库大小**：仓库 `dist/soundfont/` 内 `sonivox.sf2` = **1,351,896 B（约 1.35 MB）**、`sonivox.sf3` = **977,208 B（约 0.98 MB）**。来源：jsDelivr 文件表 <https://data.jsdelivr.com/v1/packages/npm/@coderline/alphatab@1.8.4>。
- **延迟**：`player.bufferTimeInMilliseconds` 默认 **500 ms**（缓冲越大，音量等设置生效越滞后；越小越易爆音），运行时可改；输出模式 `player.outputMode` 默认 `WebAudioAudioWorklets`（走 AudioWorklet，不走已废弃的 ScriptProcessorNode）。
  来源：<https://github.com/CoderLine/alphaTabWebsite/blob/main/docs/reference/settings/player/buffertimeinmilliseconds.mdx>、`reference/settings/player/outputmode.mdx`。
- 官方 documented 的首音符端到端延迟数字：**查不到**。

### 1.5 与 Vite + React + TypeScript 的集成成本

- **官方 Vite 插件**：`@coderline/alphatab-vite`，npm **1.8.4**（MPL-2.0，2026-07-05）。加 `plugins: [alphaTab()]` 即可；插件负责把 Bravura 字体与 SONiVOX SoundFont 拷到产物 `/font/`、`/soundfont/`，并正确配置 **Web Worker 与 Audio Worklet**。peerDependencies `vite: ^7 || ^8`，engines `node >=20.19.0`。
  来源：<https://github.com/CoderLine/alphaTabWebsite/blob/main/docs/getting-started/installation-vite.mdx>；<https://registry.npmjs.org/@coderline/alphatab-vite>。
- **是否需要 wasm**：**不需要**。dist 内没有任何 `.wasm` 文件；渲染/音频靠 Web Worker + Audio Worklet（纯 JS）。
- **是否需要 Web Worker**：**默认需要**（渲染与音频生成都在 worker 里，`core.useWorkers` 默认 true）。关掉会强迫主线程同步渲染，官方原话「responsiveness and generally experienced performance might be degraded heavily」。
- **官方 React + TS + Vite 样例**：<https://github.com/CoderLine/alphaTabSamplesWeb/tree/main/src/vite-react>。用 `useRef<HTMLDivElement>` 挂载、`new AlphaTabApi(el, settings as json.SettingsJson)`、清理时 `api.destroy()`——TS 类型是一手提供的。
- **包体积**（实测，jsDelivr 文件表 + 本地 gzip）：
  - 主 JS：`alphaTab.core.mjs` **2.35 MB 原始 / 449 KB gzip**；`alphaTab.core.min.mjs` **1.12 MB 原始 / 279 KB gzip / 224 KB brotli**。
  - 运行时资产（非 JS bundle，运行期 fetch）：Bravura 字体 `woff2` **313 KB**；SoundFont `sonivox.sf2` **1.35 MB**。npm tarball unpacked 总计 13.67 MB（含所有构建目标）。
- TypeScript：自带类型（`AlphaTabApi`、`json.SettingsJson` 等），无需 `@types`。

### 1.6 已知坑与性能边界

- **Vite 8（rolldown）打包会崩**：`@coderline/alphatab-vite` 1.8.3 / 1.8.4 在 Vite 8 上 `vite build` 报 rolldown native-binding 错误；1.9.0-alpha 修掉了原始崩溃，但暴露出第二处 rolldown 版本兼容缺口。
  来源：issue <https://github.com/CoderLine/alphaTab/issues/2768>（维护者 Danielku15 的回复）。**规避**：vite 锁 7.x，或用 1.9.0-alpha。官方 CI 有 Vite 7/8 打包测试。
- **Angular 不能用 Vite 插件**（官方明确说 Angular 需改用 webpack）。
- **渲染放 worker、异步**，大谱面配合 `core.enableLazyLoading`（分块渲染、只把视口内子块挂 DOM）以降低浏览器负载。
  来源：<https://github.com/CoderLine/alphaTabWebsite/blob/main/docs/reference/settings/core/enablelazyloading.mdx>。
- **5 分钟多声部曲子的具体渲染耗时：查不到。** 官方文档没有任何毫秒级 benchmark；仓库有一个渲染性能 PR（`perf(rendering): improve render performance`，issue #2751）但没有公开的数值基准。这类数字需要在目标机器上实测（可用官方 playground / `browser-advanced-esm` 样例）。
- 渲染是异步分块的，首屏与滚动另有分支逻辑；不要假设「一次 render 同步返回」。

---

## 2. VexFlow（渲染原语，L1 全不自足）

### 2.1 版本 / 维护 / 许可证

| 事实 | 值 | 来源 |
|---|---|---|
| npm 稳定版 | **`vexflow` 5.0.0**，发布 **2025-03-05**，MIT，**0 依赖** | <https://registry.npmjs.org/vexflow> |
| 仓库活动 | `main` 分支最近提交 **2026-09-16**；但 `main` 的 package.json 已写成 `"version": "5.1.0"`（**未发布**） | <https://github.com/vexflow/vexflow/commits/main>、<https://github.com/vexflow/vexflow/blob/main/package.json> |
| 许可证 | MIT（LICENSE, «Copyright (c) 2023-2026 VexFlow contributors»） | <https://github.com/vexflow/vexflow/blob/main/LICENSE> |

（即：仓库仍在维护，但**已发布 npm 版本距今约 19 个月**。）

### 2.2 L1 五项

| L1 | VexFlow | 依据 |
|---|---|---|
| (1) 渲染 GP 文件 | **否**。没有 GP 解析器。VexFlow 是 API——你用代码构造 `StaveNote` / `TabNote`，不是喂文件。官方 FAQ 说 MusicXML 导入「not officially supported by vexflow itself」 | <https://raw.githubusercontent.com/wiki/0xfe/vexflow/Import-MusicXML.md> |
| (2) 播放 | **否**。纯渲染库 | <https://raw.githubusercontent.com/wiki/0xfe/vexflow/FAQ.md> |
| (3) 光标 | **否（自建）**。无 cursor 类 | 源码内无相关类；OSMD 的 cursor 存在正因为 VexFlow 没有 |
| (4) 变速不变调 | **N/A**（无音频） | — |
| (5) 循环 | **N/A / 自建**（无传输控制） | — |

### 2.3 吉他和弦记法（VexFlow 的长处，但只是原语）

源码里有真实吉他原语：`TabNote`（`positions: {str, fret}`，「fret: 'X' indicates an unused/muted string」）、`TabStave`、`Bend`（`Bend.UP/DOWN`）、`TabSlide`、`TabTie.createHammeron/Pulloff`、`Vibrato`、`TextDynamics`。
来源：<https://github.com/vexflow/vexflow/tree/main/src>（`tabnote.ts` / `bend.ts` / `tabslide.ts` / `tabtie.ts` / `vibrato.ts` / `textdynamics.ts`）。
- **闷音 / 吉他泛音专属符号：查不到**（源码 grep 无 `palm`、无独立 guitar harmonic 类）。
- **调弦数据模型 / 调弦标记：查不到**（无 tuning 支持）。
- VexTab 是**另一个项目**（0xfe/vextab），不在 `vexflow` npm 包内。

### 2.4 播放引擎
无。无合成器、无 SoundFont、无 MIDI 输出（唯一的音频钩子是透传任意数据的 `getPlayNote()`/`setPlayNote()`）。

### 2.5 Vite + React + TS 集成
- 无 wasm、无 Web Worker。ESM+CJS+自带 `.d.ts`。
- 体积：`build/cjs/vexflow.js` **1.10 MB**（含 7 套字体/glyph）；瘦身路径 `import ... from 'vexflow/core'` = **329 KB**，字体运行期加载（woff2/otf）。
  来源：jsDelivr <https://data.jsdelivr.com/v1/package/npm/vexflow@5.0.0/flat>；<https://github.com/vexflow/vexflow/blob/main/entry/vexflow-core.ts>。

### 2.6 坑 / 性能
版式（formatting）是开销大头；大谱面需要 `Voice.Mode.SOFT`、限制 `maxIterations` 等（注：这条性能建议来自第三方分析 <https://deepwiki.com/0xfe/vexflow/5.2-performance-optimization>，非官方文档，按二手看待）。分页/换行/光标/播放同步全要自建。

---

## 3. OpenSheetMusicDisplay（OSMD）

### 3.1 版本 / 维护 / 许可证

| 事实 | 值 | 来源 |
|---|---|---|
| npm | **`opensheetmusicdisplay` 2.2.0**，发布 **2026-10-02**，**BSD-3-Clause** | <https://registry.npmjs.org/opensheetmusicdisplay> |
| 依赖 | `vexflow 1.2.93`（**钉在旧版 VexFlow**）、`jszip`、`loglevel`、`@types/vexflow` | 同上 |
| 活动 | 非常活跃，`develop` 分支提交到 **2026-10-11** | <https://github.com/opensheetmusicdisplay/opensheetmusicdisplay/releases> |

### 3.2 L1 五项

| L1 | OSMD | 依据 |
|---|---|---|
| (1) 渲染 GP 文件 | **否（不直接）**。输入只有 MusicXML（`load()` 接受 url / MusicXML 根节点 / `.xml`/`.mxl` 字符串 / blob）。对「Guitar Pro 5 导出的 MusicXML」有专门兼容处理，但**没有 `.gp*` 二进制解析器** | <https://github.com/opensheetmusicdisplay/opensheetmusicdisplay/blob/develop/src/OpenSheetMusicDisplay/OpenSheetMusicDisplay.ts>；`MusicSheetReader.ts` 中对 `"Guitar Pro 5"` 的 dynamics 特判 |
| (2) 播放 | **核心否；官方播放器是赞助者付费**。README 图注「OSMD on its own does not support playback」，Key Features 写「Soon: Audio Playback (work in progress, early access build available for Github sponsors)」 | <https://github.com/opensheetmusicdisplay/opensheetmusicdisplay/blob/develop/README.md> |
| (3) 光标跟随 | **有**（`Cursor` 类：`next()/previous()/nextMeasure()/reset()/update()/NotesUnderCursor()`；`followCursor` 选项）。但**要你自己从播放回调里驱动**，自动滚动有已知 bug | <https://opensheetmusicdisplay.github.io/classdoc/classes/Cursor.html>；issue <https://github.com/opensheetmusicdisplay/opensheetmusicdisplay/issues/1343>、<https://github.com/opensheetmusicdisplay/opensheetmusicdisplay/issues/849> |
| (4) 变速不变调 | 只能靠外部播放器（如 `osmd-audio-player` 的 `setBpm`，走重排调度→不变调），但该包停维护且钉死旧 OSMD 0.8.x | <https://github.com/jimutt/osmd-audio-player/blob/master/src/PlaybackEngine.ts> |
| (5) 循环小节 | **否**。`osmd-audio-player` 的 Roadmap 仍把「Repeat support」列为未做 | <https://github.com/jimutt/osmd-audio-player/blob/master/README.md> |

### 3.3 吉他记法（MusicXML 元素层面，已核对源码）
- **Tab**：`<technical><string>/<fret>` → `TabNote`；**推弦**：`<bend><bend-alter>`（+ `<release>` 方向向下）；**滑音/glissando**：`<slide>`/`<glissando>` → `Glissando`；**hammer-on / pull-off**：`<technical><hammer-on>/<pull-off>`；**力度**：`<dynamics>`（含 MusicXML 4.0 的 `pf/sfzp/n`）。
  来源：<https://github.com/opensheetmusicdisplay/opensheetmusicdisplay/tree/develop/src/MusicalScore/VoiceData/TabNote.ts>、`ScoreIO/VoiceGenerator.ts`、`ArticulationReader.ts`。
- **调弦标记：不支持。** `<staff-details>` 只读 `<staff-lines>`（弦数），不读 `<tuning>/<tuning-step>`。
- **闷音：不支持**（无 `palm` 处理）。
- **泛音：仅映射为 `naturalharmonic`**，无人工/拨片泛音区分。专属吉他泛音支持：查不到。

### 3.4 播放引擎
核心无音频。官方播放器**付费/赞助门槛**。第三方 `osmd-audio-player@0.7.0`（最后一次发布 **2021-12-30**，已停维护）依赖 `soundfont-player`（不内置合成器，外接 SoundFont 采样，默认 MusyngKite/mp3）。在-advance 调度导致「切换乐器时有相当大的延迟」（其 README 自述）。
来源：<https://registry.npmjs.org/osmd-audio-player>；<https://github.com/jimutt/osmd-audio-player>。

### 3.5 Vite + React + TS 集成
- 无 wasm、无 Web Worker。TS 自带类型。
- 体积：`build/opensheetmusicdisplay.min.js` **1.35 MB**（内含其自带的 VexFlow 1.2.93，不必另加 VexFlow）。注意 CJS 在 Vite 里的 `optimizeDeps` 与 `jszip` 引入。
  来源：<https://data.jsdelivr.com/v1/package/npm/opensheetmusicdisplay@2.2.0/flat>。

### 3.6 坑 / 性能
README 自述「Rendering takes some time for long scores」「Not all MusicXML tags and attributes are (fully) supported」。长谱有增量渲染选项 `drawFromMeasureNumber`/`drawUpToMeasureNumber`、`renderNext()`。2.2.0 声称「about 10% faster」，CHANGELOG 提到对长曲有 7%–40% 的修正。**5 分钟多声部渲染的具体耗时：查不到。**

---

## 4. Verovio

### 4.1 版本 / 维护 / 许可证

| 事实 | 值 | 来源 |
|---|---|---|
| npm | **`verovio` 6.3.0**，发布 **2026-08-19** | <https://registry.npmjs.org/verovio> |
| 许可证 | **LGPL-3.0-or-later**（GitHub 报 LGPL-3.0） | 同上；`gh api repos/rism-digital/verovio` |
| 活动 | `develop` 分支 pushed **2026-10-09**；发版节奏 6.0.0（2026-01-28）… 6.3.0（2026-08-19） | <https://github.com/rism-digital/verovio/releases> |
| 定位 | 「Music notation engraving library for MEI with MusicXML and Humdrum support」 | <https://github.com/rism-digital/verovio> |

### 4.2 L1 五项

| L1 | Verovio | 依据 |
|---|---|---|
| (1) 渲染 GP 文件 | **否**。原生输入是 MEI，另支持 MusicXML / Humdrum / PAE / ABC / CMME / G-ABC——列表里**没有** Guitar Pro；源码也没有 GP importer | <https://book.verovio.org/toolkit-reference/input-formats.html> |
| (2) 播放 | **否（只导出 MIDI）**。官方原文：「MIDI playback is not built-in to the web browser, nor available directly in Verovio」；输出格式里有 MIDI，`renderToMIDI()` 返回 base64 MIDI 字符串，播放要自加 player（官方教程用第三方 MIDIjs） | <https://book.verovio.org/interactive-notation/playing-midi.html>；<https://book.verovio.org/toolkit-reference/output-formats.html> |
| (3) 光标 | **无内置，只给数据**。`tk.getElementsAtTime(ms)` 返回当前发声元素 id，配 timemap 自己画高亮/滚动。历史 bug：忽略 tempo（#508）、只返回 note 不返回 chord/小节（#2237） | <https://book.verovio.org/toolkit-reference/toolkit-methods.html>；issue <https://github.com/rism-digital/verovio/issues/508>、<https://github.com/rism-digital/verovio/issues/2237> |
| (4) 变速不变调 | 只有**导出期**静态倍率 `midiTempoAdjustment`（0.2–4.0），**无运行时实时变速 API**；但因为是符号 MIDI，变速天然不变调 | <https://github.com/rism-digital/verovio/blob/develop/src/options.cpp>（`m_midiTempoAdjustment.Init(1.0, 0.2, 4.0)`）；<https://book.verovio.org/toolkit-reference/toolkit-options.html> |
| (5) 循环小节 | **否**。只有 `tk.select({measureRange:"1-10"})` 做渲染/高亮选择，循环传输要自建 | <https://book.verovio.org/interactive-notation/content-selection.html> |

### 4.3 吉他记法
有 tablature 子系统（`TabGrp` / `Course` / `Tuning` / `Fing` / `Gliss` / `Harm` …）。时间线：3.4.0（2021）初步 tablature → 6.x 仍在修（2026 年多个 TAB bug）。
- 滑音（`<gliss>`）：**渲染 ✅**；泛音：**渲染 ✅**（SMuFL `E614_stringsHarmonic`）；力度 `<dynam>/<hairpin>`：**✅**；调弦 `<tuning>/<course>`：**✅**（MIDI 输出也遵守）。
- **推弦：完全不渲染。** MEI 自己的 `<bend>` 元素未实现（无 `Bend` 类、`iomei.cpp` 无处理），MusicXML `<bend>` 虽被解析成 articulation，但 `artic.cpp` 里对应 glyph 分支是**注释掉的**（`// case ARTICULATION_bend;`）。
- **闷音 / hammer-on / pull-off：未处理**（源码无对应匹配；`ARTICULATION_tap` 的 glyph 同样被注释）。
来源：<https://github.com/rism-digital/verovio/blob/develop/src/iomusxml.cpp>、`src/artic.cpp`、`CHANGELOG.md`。
> L1 里点名要的「推弦、滑音、闷音、泛音、力度、调弦」六项，Verovio 只覆盖滑音/泛音/力度/调弦，**推弦与闷音缺失**。

### 4.4 播放引擎
无内置合成器、无 SoundFont/Sample 引擎；只写 MIDI 文件（用 craigsapp 的 Midifile 库）。音色/延迟归外部 player，Verovio 侧无 SoundFont API。**官方 latency 数字：查不到。**

### 4.5 Vite + React + TS 集成
- **是 wasm toolkit**。ESM 用法：`import createVerovioModule from 'verovio/wasm'; import { VerovioToolkit } from 'verovio/esm';`；官方明确推荐 bundler（**点名 Vite、React**）。
  来源：<https://book.verovio.org/installing-or-building-from-sources/javascript-and-webassembly.html>。
- 体积：npm unpacked **27 MB**；`verovio-toolkit-wasm.js` ≈ **7.3 MB**（Emscripten `SINGLE_FILE=1` 内联 wasm），gzip 约 **2.17 MB**（issue #4360）。Humdrum 版更大（约 +1/3）。
- **Web Worker：官方文档从未提及**（查不到）。生态里靠 wrapper（vue-verovio-canvas 提供 `createWorkerVerovioToolkit`，且需 Vite `worker:{format:'es'}`）。工具包调用是同步的，不自己包 worker 会阻塞主线程。
- **TypeScript：published package.json 无 `types` 字段**——官方 TS 类型查不到，需自备 `.d.ts` 或用社区 wrapper。

### 4.6 坑 / 性能
- **内存**：每个 wasm module 有固定下限；维护者在讨论里说「Each instance has a fixed (or at least minimum) size of 250 MB」，建议**一个 toolkit 复用**，不要一谱一实例，否则 `WebAssembly.instantiate(): Out of memory`。<https://github.com/rism-digital/verovio/discussions/3162>。
- **官方 render benchmark**：issue #4342「Improve render performance」——22 首整谱语料 **10.91 s → 7.95 s（-27.1%）**、峰值 RSS ~381 MiB → ~349 MiB。注意这是 **C++ CLI** 基准，不是浏览器 wasm。<https://github.com/rism-digital/verovio/issues/4342>。
- **浏览器里 5 分钟多声部曲子的渲染耗时：查不到**（文档无任何性能预算/谱面尺寸上限）。

---

## 5. 「MusicXML + 自建播放」这条路

### 5.1 GP 解析器现状（这条路的第一段就要解决的问题）

| 方案 | 语言 / 能跑浏览器 | 覆盖格式 | 版本 / 最近活动 | 许可证 | 来源 |
|---|---|---|---|---|---|
| `@coderline/alphatab` | TS，浏览器 ✅ | GP3–8（.gp3/.gp4/.gp5/.gpx/.gp） | 1.8.4（2026-07-05），活跃 | MPL-2.0 | <https://registry.npmjs.org/@coderline/alphatab> |
| `guitarpro-parser` | TS，浏览器 ✅（零原生依赖） | .gp/.gpx/.gp5/.gp3——**没有 .gp4** | 1.2.0（2026-02-28），★1 | Apache-2.0 | <https://github.com/emilienbev/guitarpro-parser> |
| `@jbfullstack/score-parser` | TS，浏览器 ✅ | 用 alphaTab 解析，另出 `scoreToMusicXML()`（v4.0） | 1.0.1（2026-03-26），★1 | MIT | <https://www.npmjs.com/package/@jbfullstack/score-parser> |
| `PyGuitarPro` | **Python（非浏览器）** | 仅 GP3/4/5（无 .gpx/.gp） | PyPI 0.11，★370 | LGPL-3.0-only | <https://github.com/Perlence/PyGuitarPro> |
| `slundi/guitarpro` | **Rust（非浏览器，无 wasm 发布）** | gp3/4/5/gpx/gp + MusicXML 双向 | 2026-08-28，★49 | MIT | <https://github.com/slundi/guitarpro> |
| `pablot/GuitarProParser` | JS | GP | 最后一次提交 **2014** | MIT | <https://github.com/pablot/GuitarProParser> |

- **alphaTab 不能导出 MusicXML**：官方 exporter 只有 `Gp7Exporter`（1.2.0+）与 `AlphaTexExporter`（1.7.0+）。<https://www.alphatab.net/docs/guides/exporter>。
- **成熟的、浏览器侧专用 GP→MusicXML 转换器：查不到。** 唯一浏览器可行路径是 `@jbfullstack/score-parser` 的 `scoreToMusicXML()`（★1，v1.0.1，已知不展开 volta 反复记号）。其余要么是 Python/Rust 服务端（PyGuitarPro / slundi），要么是 MuseScore CLI（`mscore -o out.musicxml in.gp5`，其当前手册是否仍列 GP 扩展名——查不到）。来源：<https://handbook.musescore.org/appendix/command-line-usage.md>。

### 5.2 播放引擎选型（自建这段）

| 库 | 版本 / 日期 | 许可证 | 引擎 | SoundFont | 状态 |
|---|---|---|---|---|---|
| `soundfont-player` | 0.12.0（2020-01-27） | MIT | Web Audio | MIDI.js 格式（逐音 ogg/mp3），**非 sf2/sf3** | **仓库已 archived**（改推 `smplr`），最后提交 2023-05-16 |
| `smplr` | 活跃（2026-09-28，★327） | MIT | Web Audio | MIDI.js fonts + **SF2** | soundfont-player 的现代替代 |
| `@tonejs/midi` | 2.0.28（2022-02-04） | MIT | **仅解析，无播放** | n/a | 最后提交 2023 |
| `Tone.js` | 15.1.22（2025-04-27） | MIT | Web Audio 框架 | 无原生 sf2/sf3，自建 Sampler/Synth | unpacked 5.40 MB |
| `spessasynth_lib` | 4.3.14（2026-08-18，★53） | Apache-2.0 | **AudioWorklet 合成器**（独立线程，主线程卡顿也继续播）+ 可选 Worker | **SF2/SF3/SFOGG/DLS** | 活跃 |
| fluidsynth-wasm | — | — | Emscripten FluidSynth → Web Audio | sf2 | **查不到**规范的 fluidsynth-wasm 仓库；最近的一手来源是 npm `js-synthesizer` 1.13.0（2026-04-20） |

来源：<https://github.com/danigb/soundfont-player>、<https://github.com/danigb/smplr>、<https://github.com/Tonejs/Midi>、<https://github.com/Tonejs/Tone.js>、<https://github.com/spessasus/spessasynth_lib>、<https://registry.npmjs.org/js-synthesizer>。

### 5.3 变速不变调在这条路上的实现（关键陷阱）

- **Web Audio 的 `playbackRate` 会变调**（它做重采样）：MDN 原文「the `AudioBufferSourceNode` resamples the audio before sending it to the output」。**`preservesPitch` 只有 `HTMLMediaElement`（`<audio>`/`<video>`）才有，`AudioBufferSourceNode` 上没有**。Tone.js `Player.playbackRate` 文档也直说「The pitch will change with the playback rate」。
  来源：<https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/playbackRate>、<https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/preservesPitch>、<https://tonejs.github.io/docs/15.1.22/classes/Player.html>。
- **正确做法：重排 note 事件，别碰 `playbackRate`。** alphaTab 正是这么做（见 §1.2 源码证据）；MDN 的 Web Audio 高级教程也以 `nextNoteTime += 60.0 / tempo` 的 lookahead 调度器改速度；Tone.js 用 `Transport.bpm` 重定时。
  来源：<https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques>、<https://tonejs.github.io/docs/r12/Transport>。
- 若坚持「渲染成一段 buffer + playbackRate」，则必须再加时间伸缩（WSOLA/相位声码器）或颗粒合成（`Tone.GrainPlayer` 的 `detune` 可独立于 playbackRate 调音高），否则不满足 L1(4)。
  来源：<https://tonejs.github.io/docs/15.1.22/classes/GrainPlayer.html>。

### 5.4 集成成本与坑
- Vite+React+TS 下要自己接 worker/worklet、`?worker&url`/`?url` 资产、把 SoundFont（**1 MB ~ ~38 MB**；如 MuseScore_General.sf3 约 38 MB）当静态资源下发。
- **流水线越长，失败面越大**：GP 解析 + MusicXML 转换 + MusicXML 渲染 + 自建播放，每一段各有各的 bug；alphaTab 是一体栈，把这四段合成一处。
- **GP 专属语义会在 MusicXML 上丢**：`@jbfullstack/score-parser` 明确写「Volta brackets not expanded」；alphaTab 直到 2026-10-09 才补上 MusicXML 的泛音导入（#2947）。GP→MusicXML→渲染→播放这条链要把推弦/滑音/闷音/let-ring/泛音/连音/反复重新建模，否则丢失。
- 依赖的低维护风险：guitarpro-parser（★1 单人）、score-parser（★1，v1.0.1）、soundfont-player（**已 archived**）、@tonejs/midi（2023 起无提交）——这条路踩在多个低 bus-factor / 休眠依赖上。

---

## 6. 汇总判定表

| L1 能力 | alphaTab 1.8.4 | VexFlow 5.0.0 | OSMD 2.2.0 | Verovio 6.3.0 | MusicXML + 自建 |
|---|---|---|---|---|---|
| (1) 直接渲染 `.gp3/.gp4/.gp5/.gpx/.gp` | ✅ 全支持 | ❌ 无解析器 | ❌ 仅 MusicXML | ❌ 无 GP importer | ⚠️ 需外部转换；浏览器侧成熟方案查不到 |
| (2) 播放 | ✅ 内置合成器 | ❌ 无 | ❌ 核心无；官方播放器付费；外挂停维护 | ❌ 只导出 MIDI | ⚠️ 自接 Tone.js/smplr/spessasynth + SoundFont |
| (3) 光标跟随 | ✅ 内置 | ❌ 自建 | ⚠️ 有 Cursor 类，但需自驱 + 滚动有 bug | ❌ 只有数据（getElementsAtTime/timemap） | ⚠️ 自建 |
| (4) 变速不变调 | ✅ `playbackSpeed`（源码级不变调） | N/A | ⚠️ 靠外部播放器 | ⚠️ 仅导出期静态倍率 | ⚠️ 必须重排事件，不能只改 playbackRate |
| (5) 框选小节循环 | ✅ `isLooping` + `playbackRange` + 拖拽选择 | ❌ | ❌（roadmap 未做） | ❌ | ⚠️ 自建 |
| 吉他记法（推弦/滑音/闷音/泛音/力度/调弦） | ✅ 六项全 ✅（GP3–5 表 render+audio） | ⚠️ 有 bend/slide/vibrato/dynamics 原语；闷音/泛音/调弦查不到 | ⚠️ bend/slide/hammer/dynamics；**无调弦标记、无闷音** | ⚠️ 滑音/泛音/力度/调弦 ✅；**推弦不渲染、闷音未处理** | 取决于所选渲染器，通常有损 |
| 许可证 | MPL-2.0 | MIT | BSD-3-Clause | LGPL-3.0-or-later | 视组合而定 |
| 浏览器 wasm 需求 | 无 | 无 | 无 | **有**（~7.3 MB / gzip ~2.17 MB） | 视播放引擎而定 |

---

## 7. 明确「查不到」的项（对本票有价值）

1. **alphaTab 渲染一首 5 分钟多声部曲子的具体耗时**：官方无公开毫秒级基准（只有异步/worker/`enableLazyLoading` 的机制描述，和一个无数据的性能 PR #2751）。需自测。
2. alphaTab 首音符端到端**延迟**数字：文档只给 `bufferTimeInMilliseconds` 默认 500 ms 这个可调项，没有实测延迟。
3. VexFlow 的**闷音 / 吉他泛音符号 / 调弦数据模型**：查不到（源码无对应类）。
4. OSMD/VexFlow 长谱**具体渲染耗时**：查不到。
5. Verovio 浏览器环境（wasm）**5 分钟多声部渲染耗时**：查不到（只有 C++ CLI 基准 #4342）。
6. Verovio 的**官方 Web Worker 指引**与**官方 TypeScript 类型**：查不到。
7. **浏览器侧成熟的 GP→MusicXML 专用转换器**：查不到（最近的是 ★1 的 score-parser）。
8. 旧 CoderLine 独立 `guitarpro` 解析库（`github.com/CoderLine/guitarpro`、npm `guitarpro`）：均 404，查不到（已删除/改名）。
9. MuseScore 当前手册是否仍列 Guitar Pro 扩展名：查不到（历史手册列过 `.GTP/.GP3/.GP4/.GP5/.GPX`）。
10. 规范的 `fluidsynth-wasm` 仓库：查不到（最近的替代是 `js-synthesizer`）。

---

## 8. 给下一票的影响（不构成决策）

- L1 的「一个现成库全套」问题，答案是 **alphaTab 单独就够**；其余候选都需要「GP 解析 + 播放引擎」两块自建，而这正是 alphaTab 已经做掉的两块。
- 需要实测才能定的两件事：(a) 目标机器上 5 分钟多声部谱的渲染/首帧/滚动表现；(b) 用 `sonivox.sf2`（1.35 MB）的电吉他音色是否够用，还是要换更大/更专业的 SoundFont（`loadSoundFontFromUrl` 可换）。
- 与 #7（播放器行为规格）直接相关：`playbackRange` + `isLooping` + `enableUserInteraction` 已经覆盖「框选小节循环」；变速用 `playbackSpeed`（不变调）。这些是 alphaTab 现成 API，行为规格可以在此基础上写。
- 与 #6（内容作者工作流）相关：谱例真源 `.gp*` 可被 alphaTab 直接吃；但 alphaTab **不导出 MusicXML**，若工作流里需要中间格式要注意。

---

### 一手来源清单（去重）
- alphaTab：<https://github.com/CoderLine/alphaTab> · <https://registry.npmjs.org/@coderline/alphatab> · <https://github.com/CoderLine/alphaTab/releases> · <https://github.com/CoderLine/alphaTab/blob/develop/LICENSE> · <https://github.com/CoderLine/alphaTab/blob/develop/packages/alphatab/src/synth/MidiFileSequencer.ts> · <https://github.com/CoderLine/alphaTab/blob/develop/packages/alphatab/src/model/HarmonicType.ts> · 官方文档源 <https://github.com/CoderLine/alphaTabWebsite/tree/main/docs>（`introduction` / `tutorial-web/player` / `getting-started/installation-vite` / `reference/api/*` / `reference/settings/player/*` / `formats/*` / `showcase/effects` / `guides/multiple-soundfonts`）· Vite 插件 <https://github.com/CoderLine/alphaTab/tree/develop/packages/vite> · issue #2768 · React+TS 样例 <https://github.com/CoderLine/alphaTabSamplesWeb/tree/main/src/vite-react>
- VexFlow：<https://registry.npmjs.org/vexflow> · <https://github.com/vexflow/vexflow> · wiki FAQ / Import-MusicXML
- OSMD：<https://registry.npmjs.org/opensheetmusicdisplay> · <https://github.com/opensheetmusicdisplay/opensheetmusicdisplay> · <https://opensheetmusicdisplay.github.io/classdoc/classes/Cursor.html> · <https://github.com/jimutt/osmd-audio-player>
- Verovio：<https://registry.npmjs.org/verovio> · <https://github.com/rism-digital/verovio> · <https://book.verovio.org/toolkit-reference/input-formats.html> · <https://book.verovio.org/interactive-notation/playing-midi.html> · issue #4342
- 自建路线：<https://github.com/emilienbev/guitarpro-parser> · <https://github.com/Perlence/PyGuitarPro> · <https://github.com/slundi/guitarpro> · <https://github.com/spessasus/spessasynth_lib> · <https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/playbackRate>
