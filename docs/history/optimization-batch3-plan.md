# 第三批优化方案（高成本 / 按需）

状态：**已进入代码实施与验证**。2026-12-17 对照代码复核并修订项 7–13、新增项 14–21，随后按用户指令实施。下方“现状/证据”为改造前审计，实施状态以本节及 `optimization-batch3-implementation.md` 为准，不再将其当作当前代码行为。

当前已落地：删除 safe-run/死配置、浏览器与并发解析、离线 TTS、审批来源绑定、节拍/字幕修复、音频阶段缓存、原子产物/锁/分段检查点、scene/beat 渲染与完整覆盖拼接、运动原语及结构诊断、项目绑定/版本化交付、技能清单与文档同步。20 个 Node 测试、4 个 Python 测试、类型检查、隔离全链路/解码对照及一次并发基准已完成，细节与未验证边界见实施记录。

边界仍保留：字幕为短语估时；结构诊断不等于视觉审片；beat 需完整覆盖，不支持压缩 scene 任意截帧补丁；角色动作只在显式选择 person 时使用；保留 SVG 动画原语而未引入新图表依赖；技能目录采用保留参考清单的 A 策略。后续可选项见实施记录。

**用户已明确：删除 `safe-run`。** 本方案不再修补、接入或替换为另一套同类包装器；删除脚本、npm 入口和使用说明。渲染进度、失败记录与阶段恢复由视频引擎直接负责。以下出现的旧实现描述仅作为删除依据。

## 本次复核结论（2026-12-17）

优化方向基本合理，但应先修正确性和重复计算，再投入 beat 粒度和视觉扩展。目前不能把项 10 视为“唯一逻辑 bug”：审批身份、节拍取整、字幕短 cue 和分段恢复也存在明确缺口。

| 原项 | 评估 | 更好的落点 |
|---|---|---|
| 7 beat 重渲 | 目标合理，原 hash 和混合拼接设计不足以实现验收 3 | 先验证 scene 缓存；定义区间依赖和完整覆盖，再试验统一 beat 分块，暂缓任意 scene/beat 混合补丁 |
| 8 死配置/浏览器 | 清理合理；环境变量不会自动穿透所有入口 | 先列出配置消费者，CLI/API 与 Remotion 配置分别接同一解析器 |
| 9 文档同步 | 合理，部分改动必须同时改校验器/审稿输出 | voice 的 prompt-only 目前会被校验器拒绝；不要仅改 starter |
| 10 离线 TTS | 应优先修复 | 维持旧 key 的首版修复，加隔离环境测试和缓存完整性校验 |
| 11 删除 safe-run / 并发 / 进度 | 用户已明确删除 safe-run；16 是目标配置，不能直接当成最优性能结论 | 删除外层包装，由引擎统一负责资源预算、帧进度与阶段恢复 |
| 12 动态表达 | 合理；新图表库和“每拍运动”都不宜直接强制 | 先补数据契约和运动原语，按最长静止区间、叙事可读性验收 |
| 13 技能治理 | 属于维护收益，当前不在生成性能关键路径 | 先只读清单和路径语义，移动操作另行决策 |

证据以文件路径及函数名定位，原有行号仅供参考。此次执行 `npm.cmd run test:studio`：6/6 通过；这只代表现有回归基线，不证明下列新增边界已覆盖。未调用付费 TTS、未渲染视频、未修改生产代码或移动技能。

范围：
- 项 7：`sceneHash` 粒度下沉到 beat，实现真正的单 beat 重渲
- 项 8：删除死配置 `visualConstraints`，Chrome 路径改为探测
- 项 9：文档/示例/技能状态回写，消除本次提交后立刻出现的过期描述
- 项 10：TTS 缓存与离线复用修正，避免缓存命中仍强制要求密钥
- 项 11：删除 safe-run，统一引擎并发、进度与字幕精度
- 项 12：动态表达、角色动作与图表库的视觉债
- 项 13：剩余 vendored 技能目录的边界与清单治理
- 项 14：阶段依赖图与 prepare 增量缓存，消除重复配乐/混音
- 项 15：MVP 审批与实际音频/时间线绑定，防止旧样片被重新批准
- 项 16：修复节拍取整与字幕短 cue，统一音乐/镜头时间语义
- 项 17：分段原子提交、逐段检查点与同项目运行锁
- 项 18：渲染依赖指纹与热缓存快速路径，减少无关失效
- 项 19：TTS 传输、格式与有界并发
- 项 20：输入预检、统一媒体验收与可重复性能基线
- 项 21：工作区项目绑定与交付回流

---

## 项 7：按 beat 重渲（真正的坏点重渲）

### 现状（证据）

- `studio/cli.mjs:41-43` `sceneHash` 的输入是 `{id, recipe, video, bpm, meter, screen, visual, durationInFrames, captions}`——最小缓存/重渲单位是**场景**。
- `studio/cli.mjs:44-68` `renderScenes` 用 `frameRange:[s.startFrame, s.startFrame+s.durationInFrames-1]` 只渲目标场景，命中 `saved.scenes[id]===key` 且文件存在则跳过。
- `studio/core/timeline.mjs:8-10` 场景边界已被 `quantizeFrame(..., direction:'ceil')` 对齐到 BPM 网格；`timeline.mjs:16` 字幕按分句字符比例分配帧。
- `studio/core/motion.mjs:2-5` 已有 `beatFrame(index, fps, bpm) = round(index*fps*60/bpm)` 的纯函数。
- `src/studio/StudioFilm.tsx:22` layer 的 `unit==='beats'` 时用 `beat` 作为采样时间，`beatAccent` 按 `phase=beat%1` 产生脉冲。

### 目标

把重渲/缓存单位从「场景」细化到「场景内的某个 beat」：改一个 beat 的画面，只重渲那一两个 beat 对应的帧区间，其余直接复用。

### 实现路径（推荐分三步）

**复核修订：以下三步作为原提案保留，实现前必须应用本节修订。** 原 `sceneHash + beatIndex` 即使删掉无关字幕，仍包含完整 `screen/visual`，改一个局部轨道就可能使全场 beat 失效；现有 JSON 也没有独立的 beat 画面对象。不能先承诺“任意一拍编辑只影响一拍”。

推荐先做一个场景的实验：以半开区间 `[startFrame,endFrame)` 表示计划，仅调用 `renderMedia` 时转换成闭区间；明确 `--beats` 是全局零基编号，`--scenes` 是过滤条件，拒绝无效/空选择。先选择一种固定粒度完成全覆盖（scene 或 scene 内 beat），不要一开始混合两套成片来源。

局部 hash 必须包含区间内对象及其有效依赖：相邻插值关键帧、从区间外延续的对象状态、场景相机/时长、进出场及重叠转场、**与区间相交**的字幕。字幕相交条件为 `cue.startFrame < endFrame && cue.endFrame > startFrame`。对于无法证明局部独立的轨道，保守使整场失效；相机跨度变化或插值前驱变化不属于“只改一拍”。先输出受影响区间的解释，再决定是否重渲。

只有局部依赖模型和收益验证通过，才做混合补丁：区间计划必须无重叠、无缺口地覆盖 `[0,totalFrames)`。整场基线中未修改的部分也要有明确可复用来源；不能把完整 scene 与它内部的 patch 都追加到 concat。若要从压缩整场文件截取未改部分，必须另行验证截点、时间戳及重编码成本，不能假定 `-c copy` 可以任意帧精确切割。

**第 1 步：抽出 beat 网格与区间函数（低风险）**

在 `studio/core/motion.mjs` 增加：
- `beatRangeForScene(scene, fps, bpm)`：返回该场景覆盖的 beat 索引数组 `[b0..b1]`，每个 beat 的全局帧区间 `[beatFrame(b), beatFrame(b+1)-1]`，并与场景的 `startFrame / startFrame+durationInFrames` 取交集（首尾 beat 可能只覆盖部分帧）。
- 不改动现有任何函数，纯新增。

**第 2 步：beat 级 hash 与缓存（核心）**

- `cli.mjs` 新增 `beatHash(p, scene, beatIndex, recipe)`：sceneHash 的基础上加入 `beatIndex` 与该 beat 的帧区间，去掉与该 beat 无关的字段（例如只保留落在区间内的 caption）。
- `render-scene` 增加参数 `--beats=3,7`（可 `--scenes` 与 `--beats` 二选一或组合）：把 beat 索引解析成帧区间，调用 `renderMedia` 时传该 `frameRange`，输出到 `segments/beats/<sceneId>-<beatIndex>.mp4`。
- `segments/manifest.json` 的结构从 `{scenes:{id:hash}}` 扩展为 `{scenes:{...}, beats:{ "<sceneId>:<beatIndex>": hash }}`；`assemble` 校验时同时接受 scene 级与 beat 级缓存。

**第 3 步：assemble 的混合拼接（最复杂）**

- 现有 `assemble`（`cli.mjs:69-88`）假设每段是一个完整场景、按场景顺序 concat。beat 级段出现后，一段场景被拆成多个 beat 文件。
- 需要在 `assembleScenes` 里按时间轴重排：对每个场景，若存在该场景的 beat 段，则按帧区间排序拼接这些 beat 文件；否则用整场景段。最终 concat 列表按全局帧顺序展开。
- 校验沿用现有 ffprobe 逻辑（`cli.mjs:83-85`）：总帧数、尺寸、时长必须仍与 `timeline.durationInFrames` 一致。

### 风险与规避

| 风险 | 规避 |
|---|---|
| beat 区间边界与场景边界不对齐（首尾 beat 跨场景） | `beatRangeForScene` 强制与场景帧区间取交集；跨界 beat 归入它所属的场景段，不单独拆 |
| 字幕 cue 跨多个 beat，切段后字幕被截断 | hash 纳入所有相交 cue；渲染保留完整场景 props 与时间坐标，不能把片段时间重置为 0 |
| 缓存文件数量和编码启动成本上升 | 数量约为各场景覆盖 beat 数之和（跨界拆分后略多于全片 beat 数）；实测节省帧数是否足以覆盖逐段启动和编码开销，默认仍走 scene 段 |
| `recipeHash` 变化时（改源码）全部失效 | 沿用现有逻辑：`cli.mjs:51` 已删除旧段并清空映射，beat 段同样纳入 |
| 改旁白导致时间线重算 | `prepare.mjs:23` 的 `timelineHash` 会变，`assertPrepared` 要求重跑；beat 段随新时间线作废，符合预期 |

### 验收标准

1. `render-scene --beats=3` 只渲染该 beat 的帧，日志打印 `Rendered beat 3 frames X-Y`。
2. 再次运行同一命令，命中缓存打印 `Cached beat 3`，不再调用 `renderMedia`。
3. 修改已声明为局部独立的运动事件时，仅依赖它的 beat 失效；修改全场相机、时长、跨界字幕或插值前驱时，所有受影响 beat 均失效。不能复用已过期的整场 scene 文件。
4. `assemble` 后成片帧数、时长、音画同步与整片 `build` 一致（ffprobe 校验通过）。
5. 不改变现有 `--scenes` 行为（回归测试）。
6. 区间计划完整覆盖，无重复帧/缺帧；113 BPM、30fps、非整拍场景首尾及跨 beat 字幕均覆盖。抽取接缝前后各 5 帧对照整片渲染，另核对音频起止及接缝时间戳；帧数/尺寸/时长通过不等于视觉一致。

### 工作量估计

- 不再以新增行数估算成本。依赖模型和全覆盖拼接是主要工作，先安排 1–2 天验证性原型，再据结果估算生产实现；任意混合补丁不包含在此原型承诺内。

---

## 项 8：删除死配置 + Chrome 路径探测

### 现状（证据）

- `schemas/visual-constraints.defaults.json`（43 行）：全仓唯一引用是 `src/lib/visualConstraints.ts:1` 的 import。
- `src/lib/visualConstraints.ts`（85 行）：`visualConstraints` 关键字全仓只出现在自身文件内（grep 确认）；`studio/` 与 `Root.tsx` 均未导入。属于**死代码**。
- `remotion.config.ts:6`：`Config.setBrowserExecutable('C:/Program Files/Google/Chrome/Application/chrome.exe')` 硬编码路径。
- `studio/cli.mjs:24,28,30,54,62,94,105`：每次渲染都显式传 `browserExecutable:browser()`。
- `studio/core/runtime.mjs:14` 的 `browser()` 已从 `REMOTION_CHROME` 环境变量或 PROGRAMFILES 等多路径探测 Chrome/Edge。

结论：config 里的硬编码路径对 CLI 渲染路径**冗余**（每次调用都覆盖），且换机器即失效。

### 实施步骤

**8a. 删除死配置**
1. 删除 `schemas/visual-constraints.defaults.json`。
2. 删除 `src/lib/visualConstraints.ts`。
3. 全仓 grep 确认无残留 import（预期：无）。
4. 若 `schemas/` 目录变空则一并删除目录。
5. 验证：使用本地 TypeScript CLI 做 `tsc --noEmit`，并跑 `npm.cmd run test:studio`。当前 `tsconfig.json` 包含 `src`，因此该死文件仍参与编译；删除前先记录基线，不把已有类型错误误认为删除造成。

**8b. Chrome 路径改探测**
1. 删除硬编码路径。若要 CLI 与 Remotion 命令入口一致，抽出不依赖项目加载和 ffmpeg 的轻量浏览器解析模块，再让两个入口显式使用；是否交给 Remotion 自行下载/查找浏览器应作为另一明确策略，不能与本机 Chrome/Edge 探测混为一谈。
2. 保留其余配置（视频格式、overwrite、concurrency、renderer）。
3. 验证：`node studio/cli.mjs doctor` 输出的 browser 字段非空且指向存在的 Chrome/Edge。
4. 跑一次 `mvp` 确认渲染正常（config 不再硬编码路径，CLI 用 `browser()` 探测值）。

### 风险与规避

| 风险 | 规避 |
|---|---|
| 删除文件后某处动态 import 未被 grep 捕获 | `tsc --noEmit` + `npm run test:studio` 双重验证 |
| 各入口浏览器配置不一致 | `REMOTION_CHROME` 当前仅由自定义 `browser()` 读取；删配置不等于 Remotion CLI 自动读取该变量。分别验证 Node API 渲染、Remotion CLI 渲染和 Studio 预览所需行为，区分打开 UI 的浏览器与无头渲染器 |
| 无 Chrome 只有 Edge 的机器 | `browser()` 已探测 Edge；`doctor` 会报告实际找到的浏览器 |

### 验收标准

1. `schemas/` 与 `src/lib/visualConstraints.ts` 不存在。
2. `grep -r visualConstraints studio/ src/` 无结果。
3. `remotion.config.ts` 无硬编码浏览器路径；允许通过共享解析器调用 `setBrowserExecutable`。显式环境路径无效时给出明确诊断，不静默回退到另一浏览器。
4. `doctor` 返回有效 browser 路径。
5. `mvp` 渲染成功，帧数/时长校验通过。

### 工作量估计

- 8a + 8b 合计约 20 分钟，属于低风险清理。

---

## 项 9：提交后审计补录——文档/示例/技能状态回写

### 现状（证据）

| 编号 | 位置 | 现状 | 影响 | 建议 |
|---|---|---|---|---|
| 9.1 | `docs/skill-audit.md:1` | 标题仍是 `2026-12-12`，没有记录 2026-12-17 的 TTS 切换和技能清理 | 审计文档看起来仍描述旧状态 | 保留旧报告，追加 `2026-12-17 补充审计` 小节，不直接抹掉历史 |
| 9.2 | `docs/skill-audit.md:8` | 写 `.claude/skills` 仍有 `HyperFrames/media-use` 等“remain separate local integrations” | `media-use` 已从仓库移出，读者会以为它仍随仓库保留 | 改为：`media-use` 与 `cinetic` 已移出；`HyperFrames`、`reverse-any-video`、`slideshow`、`style-sampling` 仍是仓库内 vendored 技能 |
| 9.3 | `docs/skill-audit.md:9` | CLI 命令列表只有 doctor/init/validate/prepare/music/render/build/render-scene/assemble/catalog/gallery/capabilities/benchmark | 漏掉 `review-script`、`approve-script`、`mvp`、`approve-mvp`；这些已是强制人工关口 | 补成当前 CLI help 的完整命令集，并说明关口顺序 |
| 9.4 | `docs/skill-audit.md:7` 与 `skills-lock.json:6` 等 | 审计正文说 vendored 指南在 `.claude/skills/remotion-*`，但 lock 文件里的 `skillPath` 是 `skills/remotion-*` | 实际 `skills/remotion-best-practices/SKILL.md` 不存在，`.claude/skills/remotion-best-practices/SKILL.md` 存在；按 lock 路径找不到文件 | 统一 lock 的 `skillPath` 为真实路径，或在 lock 内增加 `vendoredPath` 并说明 `skills/` 是来源路径而非安装路径 |
| 9.5 | `scripts/install-skills.mjs:5-11` | 安装脚本复制整个 `skills/vector-video-studio` 目录，包含新增的 `references/`；`docs/skill-audit.md:6` 仍只笼统说复制 vector skill | 文档没有明确 reference 会一起安装，后续容易误判副本缺文件 | 审计文档明确“复制整个技能目录（含 references）”，并附安装后校验命令 |
| 9.6 | `AGENTS.md:13-14` | 写“当前会话壳是 PowerShell 7.7 (`pwsh`)”“命令文本会先被 PowerShell 7 解析” | 与 `AGENTS.md:21` 的双兼容要求和本机 CodeBuddy 固定 5.1 的事实冲突；会诱导写出 7 专属命令 | 改成“先探测 `$PSVersionTable.PSEdition`；CodeBuddy 本机为 5.1，Store 版 7 另存”，删除“先被 7 解析”的绝对表述 |
| 9.7 | `projects/studio-starter/content.json:13-16` | 仍保留 `name: zh-CN-YunyangNeural`、`pitch: +0Hz`，同时新增 `prompt` | 新引擎忽略 `pitch`，`name` 只在无 `prompt` 时用于推断音色；`agents/studio/content-agent.md:21` 已改成 prompt 优先示例，两者不一致 | starter 与模板统一：保留 `name` 时注明只是 fallback，或删掉 `pitch` 和 Edge 风格 `name` |
| 9.8 | `studio/audio/tts.mjs:226` | `selfCheck` 默认 voice 仍叫 `zh-CN-XiaoxiaoNeural` | 百炼实际由 `prompt` 驱动，名字只是残留 fallback；会让用户误以为还在用 Edge 音色名 | 自检 voice 改成纯 prompt 结构，例如 `{prompt:'一位女性用清晰自然的语气说', rate:1}` |
| 9.9 | `public/qwen3-tts-sample.wav` | 未跟踪的 130KB 自检/试听产物，全仓无引用 | 每次清理后都会留下一个游离文件；下次提交容易误加 | 确认无保留价值后删除；若作为试听样例则移入受控路径并在 README 说明 |
| 9.10 | `skills/vector-video-studio/SKILL.md:16` | 指向工作区相对路径 `代码/ai-video-rules/SKILL.md` | 已安装的 Codex 副本位于 `~/.codex/skills/...`，只有当前工作区恰好是自媒体工作区时才能解析；换项目会失效 | 在 skill 中区分“工作区规则”和“技能内置规则”，给出绝对路径配置或明确要求工作区含该路径 |
| 9.11 | `public/studio/studio-starter/*.wav` | 本次提交纳入约 9.2MB 生成音频 | starter 可复现，但后续每次换 TTS/音色都会产生大体积二进制 diff | 明确策略：保留 starter 样例，或改成生成后忽略并禁止提交；二选一写进 workflow |

已核对但当前无漂移：`skills/vector-video-studio/SKILL.md`、`references/directing-principles.md`、`references/remotion-technical.md` 与 `C:\Users\81557\.codex\skills\vector-video-studio` 下对应文件 SHA256 一致；后续改任一文件后需重跑 `npm.cmd run skills:install` 并再次比对。

### 实施步骤

1. 在 `docs/skill-audit.md` 末尾新增“2026-12-17 补充审计”，不要直接抹掉 2026-12-12 的历史结论；逐条更正 9.1–9.5、9.11。
2. 改 `AGENTS.md:13-14`：以探测结果为准，不再写死当前壳是 7；保留 5.1/7 双兼容和 BOM 要求。
3. 统一 `projects/studio-starter/content.json` 与 `agents/studio/content-agent.md` 的 voice 示例；二者只能保留一种语义。
4. 清理 `public/qwen3-tts-sample.wav`，并在 `.gitignore` 或 README 写明以后同类试听文件的归属。
5. 修正 `skills-lock.json` 的路径语义；重跑 `npm.cmd run skills:install`，再核对仓库副本与 Codex 副本哈希。
6. 若修改 `SKILL.md` 或 references，同步 `C:\Users\81557\.codex\skills\vector-video-studio`；不要只改仓库副本。

**复核补充：** `validateProject()` 当前强制每个 voice 有非空 `name`，所以 prompt-only 不能只改 JSON；应同步修改校验器，允许有效 `prompt` 或兼容 `name` 至少一个，校验有限数值 rate，并同步 `writeScriptReview()` 展示实际 prompt / 归一化语速，移除未生效 pitch 的误导。否则审稿确认的音色信息与请求不一致。`AGENTS.md` 只描述探测方法，不再换成另一个客户端固定版本断言；本次实际探测为 7.7.0，不能推广为所有客户端的状态。已安装 skill 的 workspace 相对路径用可配置 workspaceRoot/向上发现规则解决，不写死另一台机器无法使用的个人绝对路径。

### 验收标准

1. `docs/skill-audit.md` 中不再把 `media-use` 描述为保留技能，且命令列表与 `studio/cli.mjs:13-18` 一致。
2. `skills-lock.json` 中的每个 `skillPath` 都能在仓库中 `Test-Path` 为真。
3. `AGENTS.md` 不再声称“当前会话壳是 PowerShell 7.7”；脚本约定仍是 5.1/7 双兼容。
4. `projects/studio-starter/content.json` 与 `agents/studio/content-agent.md` 的 voice 字段语义一致。
5. `public/qwen3-tts-sample.wav` 已删除或已纳入受控说明；工作区无无主试听文件。
6. 仓库技能副本与 Codex 已安装副本逐文件哈希一致。

### 工作量估计

约 40–60 分钟，低风险；主要是文档和示例，不涉及渲染行为。

---

## 项 10：TTS 缓存命中仍强制要求密钥

### 现状（证据）

- `studio/audio/prepare.mjs:10`：先执行 `cacheName(scene.narration, voice)` 计算缓存文件名，随后才 `fs.existsSync(file)` 判断是否命中缓存。
- `studio/audio/tts.mjs:124-127`：`cacheName()` 内部调用 `ttsConfig()`，并把 model、format、sampleRate、channels 写入 hash。
- `studio/audio/tts.mjs:64-72`：`ttsConfig()` 在缺少 `DASHSCOPE_API_KEY` 或 `QWEN_TTS_WORKSPACE_ID` 时直接抛错。
- `.env.example:3-4`：真实密钥和 workspace ID 必须由用户提供；`README.zh-CN.md:38` 也要求调用前设置环境变量。

结论：当前实现把“缓存 key 计算”和“请求鉴权配置”绑在一起。即使缓存音频已经落盘，只要没有密钥，`prepare` 仍会在计算文件名时抛错，无法离线复用已合成音频。

### 目标

把缓存身份与鉴权配置拆开：缓存命中只看文本、voice、engine、model、format、sampleRate、channels；只有真正需要调用百炼 API 时才要求密钥和 workspace ID。

### 实施步骤

1. 在 `studio/audio/tts.mjs` 抽出纯函数 `ttsCacheConfig()`，返回 model/format/sampleRate/channels，不读取 `apiKey` / `workspaceId`。
2. `cacheName()` 改用 `ttsCacheConfig()`；`synthesize()` 内部仍调用 `ttsConfig()` 做鉴权检查。
3. 增加单测：清空 `DASHSCOPE_API_KEY`、`QWEN_TTS_WORKSPACE_ID` 后，`cacheName()` 仍能返回稳定文件名。
4. 增加集成验证：预置一个缓存文件，清空密钥，运行 `prepare`，确认直接复用、不发起网络请求。
5. `tts:check` 保持原语义：真实自检需要密钥，缺密钥时继续给出明确错误，不要悄悄降级。

### 风险与规避

| 风险 | 规避 |
|---|---|
| 缓存 key 变化导致旧缓存全部失效 | 保持 `ENGINE = 'qwen-audio-3.1-v1'` 及 hash 字段不变；发布时说明这是行为修复不是音色变更 |
| 用户误以为无密钥也能首次合成 | 错误信息区分“缓存命中无需密钥”和“首次合成缺少密钥” |
| voice.prompt 变化但缓存未失效 | `cacheName` 已把整个 `voice` 对象纳入 hash，保持不变 |

### 验收标准

1. 无密钥环境下 `cacheName('测试', voice)` 成功返回文件名。
2. 缓存存在时，`prepare` 无网络请求且日志显示复用缓存。
3. 缓存不存在时，`prepare` 因缺少密钥明确失败，错误信息指向 `.env.example`。
4. `npm.cmd run tts:check` 在配置完整时仍能生成自检音频。

**复核补充：** `ttsCacheConfig()` 应是“不要求鉴权”，但若仍读取环境变量就不是真正纯函数；建议拆成环境读取与配置规范化两个函数。首版维持现有字段/ENGINE，避免无必要清空缓存。后续可按最终 `text_prompt`、归一化 rate、model、seed、format、sampleRate、channels 构造版本化语义 key，消除被忽略 pitch 或等价 rate 写法造成的重复缓存，旧 key 可只读迁移。测试要隔离 `.env` 自动加载（注入配置或临时子进程测试入口），仅删当前进程变量并不能证明“无密钥”路径。损坏缓存先探测、隔离并报告；离线时应明确报坏缓存，而非自动重复付费。

### 工作量估计

约 30–45 分钟，中等风险；需补测试避免以后再次耦合。

---

## 项 11：删除 safe-run，统一引擎并发、进度与字幕精度

### 现状（证据）

- `package.json:8` 提供 `safe:run`，`scripts/safe-run.mjs` 已有 heartbeat、日志、完成跳过、失败状态；但全仓除 `package.json:8` 和脚本自身 usage 外没有调用点，`studio/cli.mjs` 未接入。
- `scripts/safe-run.mjs:35-38` 只按 `name` 判断“已完成”并跳过，不比对 `commandParts`、项目哈希或输入文件哈希；同一 name 换命令后可能错误复用旧结果。
- `scripts/safe-run.mjs:15-19` 把状态和日志写到仓库内 `.codebuddy/safe-run/`，当前 `.gitignore` 未忽略该子目录。`.codebuddy` 是项目数据目录，不能为了清理状态而整目录删除。
- 用户已明确要求删除 `safe-run`；此前“接入主链路、修补完成判定、追加超时”的建议作废，不再扩建该脚本。
- `studio/cli.mjs:30`：`renderProject` 使用 `concurrency: mvp ? 2 : 4`。
- `studio/cli.mjs:62`：`renderScenes` 使用 `concurrency:4`。
- `studio/cli.mjs:94`：`gallery` / `capabilities` 使用 `concurrency:4`。
- `remotion.config.ts:5`：`Config.setConcurrency(4)`。
- `studio/audio/prepare.mjs:23`：写入 `subtitleAlignment:'estimated-phrases'`，说明字幕仍是按短语估时，不是逐词对齐。
- 用户稳定偏好：下次渲染直接按 16 核/并发 16；关注真实并行和 CPU 利用率；长任务必须可恢复、可检查。

### 目标

删除 `safe-run` 及其入口；把并发从硬编码改成可配置并可观测，进度和阶段恢复直接落在引擎；明确字幕精度边界，避免口头承诺逐字对齐。

### 实施步骤

1. 增加统一并发解析：优先命令行 `--concurrency`，其次环境变量 `STUDIO_CONCURRENCY`，最后按 `os.cpus().length` 推导并封顶 16；样片阶段显式传 16 验证。
2. 把 `studio/cli.mjs:30,62,94` 与 `remotion.config.ts:5` 改为读取同一个解析函数，避免三处各自硬编码。
3. 删除 `scripts/safe-run.mjs` 与 `package.json` 的 `safe:run` script；检索并移除 README、workflow、技能/协议中的调用示例，不再要求通过包装命令启动渲染。
4. 若存在 `.codebuddy/safe-run/` 遗留状态，先确认无活跃进程使用，再仅清理该子目录；不删除 `.codebuddy` 其他项目数据，不迁移为新的包装器状态目录。
5. CLI 直接输出当前阶段、已渲染帧/总帧、编码进度、耗时和失败原因；记录到既有 `output/`。不以定时 heartbeat 代替真实进度，不新增默认任务超时。
6. 恢复能力采用引擎的阶段 manifest 和逐段检查点（项 14、17），不按命令名称或外层 completed 标记跳过任务；直接重跑原 CLI 命令即可校验并复用有效产物。
7. 渲染日志记录并发数、帧区间、实际耗时、输出帧数；必要时采样 CPU 利用率，证明不是“表面并发”。
8. 字幕保持 `estimated-phrases` 现状直到 TTS 返回词级时间戳；若接口支持 timestamps，再在 `prepare` 中转换为词级 cue，并更新 README 和 `directing-principles.md` 的验收口径。

**复核修订：**

- 并发显式配置先验证为正整数，16 保留为用户目标；默认推导与内存预算结合。场景任务数 × 每任务帧并发不能无界叠加；TTS、Python 编曲、浏览器渲染分别计量。CPU 利用率只能辅助诊断，性能验收以同场景总耗时、峰值内存和失败率为准。现有 `benchmark` 只渲单帧，不足以证明 16 帧并发有效（见项 20）。
- 删除包装层后，由引擎 manifest 作为阶段与产物复用的唯一依据；产物被删除/损坏或依赖变化均必须失效，不再维护第二套完成状态。
- 接入 `renderMedia` 的真实帧/编码进度及阶段事件。当前 `run()` 使用 `spawnSync`；需要实时子进程进度与可中断能力的调用可逐步改为异步 spawn，直接转发/解析输出并保留退出码检查，不为此保留外层 safe-run。
- Ctrl+C 应终止 Windows 子进程树，等待退出、标记 interrupted/failed，并释放运行锁；仅终止 CLI Node 不等于清理 Chrome/FFmpeg/Python。默认仍不设置总任务超时。
- 不把“恢复整个 build”写成已经实现的阶段续跑。逐段检查点依赖项 17；其余阶段恢复依赖项 14。字幕词级能力需先核实当前实际接口，拿不到原生时间戳时可另评估离线强制对齐的准确率/成本，不能将增加 timestamps 参数当成已确认能力。

### 验收标准

1. `$env:STUDIO_CONCURRENCY='16'` 时，`renderProject`、`renderScenes`、`gallery` 都实际使用 16，日志可核对。
2. 不设置环境变量时，并发由 CPU 数推导，不再出现三个互不相干的固定值 4。
3. `scripts/safe-run.mjs` 不存在，package.json 无 `safe:run` 入口，活动流程文档中无要求调用它的命令；历史审计可注明“已删除”。
4. 直接运行 `node studio/cli.mjs build --project projects/<id>/project.json` 能输出阶段与实际渲染进度；重跑仅复用经引擎校验的有效产物。
5. 没有默认总任务超时；中断时记录阶段失败/中断状态，释放锁并处理本次启动的子进程。
6. 不再生成 `.codebuddy/safe-run/` 或新的 safe-run 状态目录；遗留清理不影响 `.codebuddy` 其他内容。
7. README / workflow 明确字幕是短语估时，逐字对齐属于后续能力。

### 工作量估计

删除脚本/入口与文档约半小时；引擎并发/进度改造另行估算，恢复能力计入项 14/17。需验证直接 CLI 入口与一次 30fps 短样片。

---

## 项 12：动态表达与视觉组件债

### 现状（证据）

- `src/studio/StudioFilm.tsx:14`：`comparison` 模板把对象固定到 `x=.28/.72`、`y=.55`，是典型左右分栏；与用户“不要 PPT 式左右分栏”的偏好冲突。
- `src/studio/objects.tsx:8`：`person` 是一个静态 SVG，只有固定姿态，没有 idle / walk / point / react 等动作状态。
- `src/studio/objects.tsx:9`：`bars` 是手写静态 SVG，数值直接映射成矩形，没有图表库、缓动或数据叙事。
- `skills/vector-video-studio/references/directing-principles.md` 已写入“故事优先、0.8–2.2s beat、连续运动、转场承接、字作为事件、一次只讲一件事、声画同步、审美红线、自检”，但只是生成规范，尚未变成渲染层的强制检查或可复用组件。
- `docs/capabilities-research.md:27-31` 说明二维特效和三维能力边界，但没有把“动态表达”落到 starter 场景模板。

### 目标

把“动态而不是罗列”的偏好从文字规则变成 starter 里可直接使用的模板和组件，同时保持 Remotion 帧驱动、确定性动画。

### 实施步骤

1. 停用或重写 `comparison` 模板：用推镜、遮罩承接、对象依次入场代替左右并列；保留旧 ID 时只在兼容层映射，不再作为推荐布局。
2. 给 `person` 增加 `action` 字段与帧驱动动作状态：idle 呼吸、walk 平移、point 指向当前字幕对象、react 响应重拍；动作仍由 `useCurrentFrame` / `interpolate` 派生，不引入 CSS keyframes。
3. 评估图表库：优先选择可输出 SVG/React、无 Canvas 依赖、能被 Remotion 逐帧驱动的方案（如 d3-scale + 手写路径或 visx 风格原语），替换 `objects.tsx:9` 的手写 bars；先用 30fps 短样片比较。
4. 增加生成前检查：每个 beat 至少有一个“运动事件”（相机、转场、对象入场/退场、角色动作、图表增长），否则在 `review-script` 或 MVP 自检提示。
5. 保留 `directing-principles.md` 的自检清单，并把检查结果写入 review 摘要，避免只停留在 skill 文本里。

### 验收标准

1. starter 默认场景不再出现 `template:'comparison'` 的左右分栏。
2. `person` 至少具备 3 种可由数据选择的动作状态，并在 30fps 样片中可见。
3. bars 由可复用图表/动画原语驱动，数值变化有帧连续缓动，不是静态矩形列表。
4. 随机抽查 3 个 beat，每个都有明确运动事件和声画对应关系。
5. 所有动画仍满足 `references/remotion-technical.md`：只用帧驱动 `interpolate`，不在渲染层引入不可预测的 CSS 动画。

**复核修订：** 不要求为了 bars 引入图表库。当前复用 SVG 原语加数值插值已可实现增长；多坐标轴/复杂图表需求出现后再评估依赖。先同步 `ObjectData`、项目校验、catalog 和导演协议，加入 action / targetRef / progress / enter / exit 的明确字段及时间语义，未知字段应报错或警告，防止“写进 JSON 却没有渲染”。现有 `characters.tsx` 等组件先盘点可复用程度，再决定扩展还是新写。

“每 beat 有事件”只做建议，连续运动也可以跨多个 beat；更适合的检查是实际运动覆盖区间和最长静止时长（工作区规则为不超过 2 秒），同时检查字幕可读性。微小呼吸或不可见轨道不能自动等价于有效表达。确定性来自帧驱动的纯计算，当前 `sample()` 也是有效实现，不必将所有动画强制改成某个函数名。人物动作仅作为按需组件，默认沿用工作区禁止卡通人物的约束，不自动加入 starter。

### 工作量估计

约半天到 1 天，高成本；建议先做 30fps 短样片，确认方向后再提高规格或扩展组件库。

---

## 项 13：剩余 vendored 技能目录治理

### 现状（证据）

- `.claude/skills/` 仍有 17 个目录：`figma`、`hyperframes`、`hyperframes-cli`、`hyperframes-registry`、`remotion-best-practices`、`remotion-create`、`remotion-interactivity`、`remotion-license`、`remotion-maps`、`remotion-markup`、`remotion-multimedia`、`remotion-render`、`remotion-saas`、`remotion-to-hyperframes`、`reverse-any-video`、`slideshow`、`style-sampling`。
- 用户使用 Codex / CodeBuddy，不使用 Claude Code；`.claude/skills` 是当前客户端不会自动加载的 vendored 目录。
- `media-use` 已确认不需要：用户只使用“文生文”模型，没有外部媒体审美/素材工作流。
- `cinetic` 只保留提炼后的导演原则；kit 与完整 reference 不适合当前纯代码生成管线。
- `skills-lock.json` 锁定 9 个 Remotion 技能；`scripts/install-skills.mjs:5-11` 只安装仓库自有的 `vector-video-studio`。
- `docs/skill-audit.md:8` 对剩余技能的措辞仍停留在旧盘点，未区分“保留兼容”“待评估”“不需要”。

### 目标

给剩余技能一个明确清单和处置策略，避免以后每次审计都重新猜测；所有移出操作保持可恢复，不做不可逆删除。

### 实施步骤

1. 先做清单决策，三选一：
   - A：全部保留，只更新审计文档说明“不加载、不参与当前流程”。
   - B：移出非 Remotion 技能（`figma`、`hyperframes*`、`reverse-any-video`、`slideshow`、`style-sampling`），保留 9 个 Remotion 技能。
   - C：只保留 `remotion-best-practices`，其余 Remotion 技能也移出。
2. 若选 B/C，使用可回滚移动到 `C:\Users\81557\.codex\removed-skills\2026-12-17-skill-inventory\`，不要直接 `Remove-Item -Recurse -Force`。
3. 增加 `skills:list` 或审计脚本，输出 `.claude/skills`、`skills/vector-video-studio`、`~/.codex/skills/vector-video-studio` 三处实际清单和哈希，替代口头判断。
4. 更新 `docs/skill-audit.md` 和 `skills-lock.json` 的路径语义，使清单成为唯一事实来源。
5. 不恢复 `media-use`；不恢复 `cinetic` kit，只保留 `references/directing-principles.md` 中的导演原则。

### 验收标准

1. 三项策略中明确选定一项，并记录理由。
2. `.claude/skills` 实际目录数与审计文档一致。
3. 所有已移出技能在 `C:\Users\81557\.codex\removed-skills\` 下有对应可恢复副本。
4. `docs/skill-audit.md` 不再出现“media-use 仍保留”的旧描述。
5. Codex 已安装技能与仓库副本哈希一致。

### 工作量估计

决策 10 分钟；执行 20–40 分钟；风险低，但必须先拿到用户对 A/B/C 的选择。

---

## 项 14：阶段依赖图与 prepare 增量缓存（P1，优先于 beat 重渲）

### 现状与影响

`studio/cli.mjs` 的 `build/render/render-scene/assemble` 都无条件调用 `prepare()`。`studio/audio/prepare.mjs` 只有 TTS 文件存在性缓存；每次重新 ffprobe、复制语音、运行 Python 编曲、生成 voice、混音及响度分析。只改画面甚至仅 assemble，仍做这整套音频工作。当前 `timing.json` 还包含 visual，不能直接以整份 timelineHash 作为音频依赖，否则改画面仍会误失效。

### 推荐设计

将 prepare 拆为可独立复用的阶段，明确输入与产物：

| 阶段 | 输入身份 | 产物 |
|---|---|---|
| speech | 文本、有效 TTS 配置/引擎版本；导入音频按文件内容 | 语音文件、实测时长 |
| timing | speech 时长、顺序、pause、fps、BPM、meter/对齐策略、目标时长、字幕 | 时间表、SRT；不要包含 visual |
| score | 完整解析后的音乐计划、总时长、seed、引擎/catalog/DLS 内容版本 | score.wav、音乐 manifest |
| voice | 语音文件内容、场景起点、总时长、音频格式 | voice.wav |
| mix | voice/score 内容、混音滤镜及实际所用工具版本 | mix.wav、响度报告 |
| video | 视觉依赖、字幕、画幅/fps、渲染配置 | 静音视频段 |
| mux | 静音视频、mix、编码/封装配置 | 成片、交付 manifest |

1. 增加 `ensurePrepared()`：输入身份和产物校验均命中则复用，缺失/损坏时只重做必要阶段。用规范化配置 hash；阶段输入不能依赖自己生成的 manifest。
2. `music` 命令目前等同完整 prepare；应明确为确保 score 阶段，或改文档说明其含义，避免名称误导。render/build 可继续自动确保必要依赖，失败提示具体失效阶段。
3. MVP/final 使用独立阶段目录与 manifest；现状二者共写 `public/studio/<id>`，重新试样片会覆盖 final 的 timing/mix/prepare 状态。共用不可变 speech 缓存即可。
4. 分阶段缓存写入遵循项 17 的原子提交与锁；输出日志说明 hit/miss 原因和耗时。

### 验收与成本

只改视觉时：TTS、编曲、voice、mix 均命中；只改音乐时：仅 score/mix/mux 重做；只改一句口播时：只有该句重新合成，时间变化再传播到受影响阶段。重复 assemble 不启动 Python、TTS 或混音。缺失 mix 仅恢复必要阶段；切换 MVP/final 不覆盖彼此状态。约 1–3 天，分阶段交付；收益需由项 20 计时确认。

---

## 项 15：MVP 审批绑定实际内容与音轨（P0，正确性）

### 证据与复现条件

`project.mjs::renderHash()` 删除 voices 以及场景 narration/subtitles/speechFile/speechTranscript；`review.mjs::approveMvp/requireMvpApproval()` 只比较 renderHash、recipeHash 和视频文件 hash。`mvp-manifest` 虽有 projectHash，审批检查未使用，也没有已选场景的 speech/timing/mix 身份。

复现：先生成 MVP → 改口播或 voice.prompt → 重新 review-script/approve-script → 保留旧 MVP，再执行 approve-mvp。仅改这些被排除字段时，当前逻辑可能接受旧样片。改导入音频内容但不改路径也未被当前项目摘要捕获。`requireScriptApproval` 能拦住未重新批准的剧本，却不能证明旧视频包含新剧本。

### 推荐设计与验收

先做保守修复：MVP manifest 记录 scriptDigest、项目身份、实际选中 scene IDs、语音资产内容 hash、时间表/mix hash、视觉配方和视频 hash；approve 与 require 两处均校验。**仅补 projectHash 不足以检测同路径音频替换，也不足以检测环境 TTS 模型变化。** 以实际产物的来源 manifest 为准。

后续再细化“只改未出现在 MVP 中的后续场景是否需要重审”的范围策略；首版保持现有审批强度，不自动代批、不把缓存命中当成人工批准。测试覆盖：改文字、prompt、字幕、同路径 speechFile、实际模型配置或样片文件均不能重用旧批准；重新渲染并明确批准后恢复。约半天到 1 天。

---

## 项 16：节拍量化、字幕短 cue 与规则一致性（P0/P1）

### 16a. 已在拍位的帧被 ceil 推迟（P0）

`core/motion.mjs::quantizeFrame()` 先用 `frame/(fps*60/bpm)` 求拍数再 `ceil`，但 `beatFrame()` 先四舍五入到整数帧，两种舍入不互逆。例如 30fps/113 BPM，`beatFrame(1)=16`，`quantizeFrame(16,{direction:'ceil'})=32`，本已对齐却被推迟一拍。现有测试只覆盖默认 nearest，不覆盖 ceil。

改法：在整数 beatFrame 网格上寻找满足 `beatFrame(b) >= frame` 的最小 b（floor 对称）；可用估计索引加邻点比较，不要简单随意减 epsilon。显式区分“对齐到当前或下一拍”和“严格下一拍”。验收覆盖 beatFrame 的 ceil/floor 幂等、网格前后 1 帧、多个非整除 BPM/fps 和长片末尾，且不截断语音。约半天。

### 16b. cue 分配与淡入淡出边界（P0）

`timeline.mjs` 按字符比例向下取整，仅验证 `spoken >= phrases.length`；长度分布不均时仍可能产生零帧 cue。例：spoken=3、分句长度 `[1,100]`，第一句 endFrame 与 startFrame 都为 0。`ui/captions.tsx` 对短 cue 固定 4 帧入场/3 帧出场，可能生成不递增的 interpolate 输入区间。

先给每句保留最小帧，再按剩余权重分配，或合并短句；不足则明确失败。淡入淡出长度根据 cue 实际长度缩短，极短 cue 使用无淡化分支，确保传入采样区间严格递增。测试 1–8 帧 cue、极不均衡短句、边界帧显示和 SRT 无零长/重叠区间。约半天。

### 16c. 不要把 beat、镜头和场景混为一谈（P1）

工作区规则要求重拍切镜、镜头 2–6 秒、静止不超过 2 秒、字幕≤20 字且 2.5–4 秒；导演 reference 的 0.8–2.2 秒 beat 是叙事/运动事件，未必是音乐拍或一个镜头。当前 `buildTimeline()` 只量化到普通拍且没有镜头/字幕质量检查，`SceneView` 的 beat 从场景局部时间重新计数，非完整拍帧舍入后也可能与全片音乐相位有偏差。

将 `musicBeat`、`storyBeat`、`shot/scene` 命名和时间基准明确化；音乐相位默认从全局帧和统一起拍偏移推导，动作可显式使用局部帧。切镜按配置的重拍网格检查，不为强制 2 秒而裁语音；语音场景过长时增加场景内镜头，而不是无限补静音。发现字幕规则与实测口播冲突时提示合句/改稿，不能仅拉长字幕并声称同步。先做诊断报告，再考虑阻断规则。约半天到 1 天。

---

## 项 17：原子产物、逐段恢复与同项目运行锁（P0/P1）

### 现状与影响

`cli.mjs::renderScenes()` 在所有目标结束后才写 manifest；中途第 N 段失败，前面本次成功段的 hash 没有持久化。`overwrite:true` 直接覆盖目标 mp4，通用 `writeJson()` 直接覆盖 JSON；同 project id 的两个命令共用 assets/segments/timing/mix，没有锁。`recipeHash` 改变还会先删除旧 mp4，再开始新渲染。恢复依据必须是引擎检查点；safe-run 已确定删除。

### 改法与验收

1. 输出到同目录带 runId 的临时文件（视频保留 `.mp4` 扩展），完成媒体校验后发布，再原子更新 manifest。Windows 上应验证已存在目标替换、文件占用和失败清理，不宣称多文件事务天然原子。
2. 每段成功立即提交检查点，记录区间、inputHash、帧数、媒体属性及可校验的输出身份；崩溃后只复用已提交且通过校验的段。未登记临时文件不可视为成功。
3. 使用按 recipe/输入版本隔离的缓存目录，不在新版本成功前破坏最后可用版本；另提供按大小/最近使用时间的清理策略，避免缓存无限增长。
4. 同项目独占写锁（MVP/final 若完全隔离可分别锁），共享 TTS 按 key 去重；记录 PID/runId/启动身份并提供可核查的陈旧锁处理。不同项目也要防止相同 id 意外写入同一目录，见项 21。

验收：渲完第二段后模拟退出，重启仅补未完成段；磁盘写失败、损坏 mp4、部分 JSON 均不能误命中；重复启动同项目被清楚拒绝；中断后无继续写目标的孤儿子进程。约 1–2 天，优先于 beat 缓存扩展。

---

## 项 18：依赖指纹与热缓存快速路径（P1）

### 证据

`project.mjs::recipeHash()` 递归扫描整个 `src/` 和 `studio/`，把测试、音乐样例 WAV 和 TTS 自检默认目录 `studio/audio/output/` 都算入同一个配方；锁文件、渲染环境和 `public` 视觉素材却未显式覆盖。`requireMvpApproval()` 多次计算 recipeHash。`renderScenes()` 在检查各段命中前先 bundle/selectComposition，全部命中也付出浏览器启动成本。

### 改法与验收

- 按职责拆分 visual/audio/mux 指纹。明确列出运行源码、catalog、依赖锁/实际安装版本和相关配置；排除测试、文档、生成文件、样例音频。不要简单忽略整个 studio，其中 motion/runtime/CLI 的有效变化仍可能影响输出。
- 将视觉素材/字体内容身份计入受影响渲染缓存；记录实际浏览器、字体及编码器配置。不要为了完整性每个 beat 反复全仓扫描，一次运行生成依赖快照并复用，提交前检测输入漂移。
- 先计算 miss 计划，全命中时不 bundle、不启动浏览器。真正渲染时每个任务复用一次 bundle；浏览器跨 select/still/media 的复用须以当前安装版本支持为准，确保 finally 关闭，不能自行假定 API 参数。
- 单独验证并发/日志等运行配置是否改变画面；不改变内容时不要让其无必要地使所有媒体失效。

验收：改测试、文档、试听文件不会使视觉缓存失效；改对象源码、被引用素材、字体或渲染依赖版本会正确失效；全命中日志能证明 bundle/render 调用次数为 0。约半天到 1 天。

---

## 项 19：TTS 传输可靠性、格式与有界并发（P1）

### 证据

`tts.mjs::fetchWithTimeout()` 在 `fetch()` 返回后就清掉 timer，但响应体随后由 `res.text()/arrayBuffer()` 读取；当前超时不覆盖整个正文消费。`downloadAudio()` 只按大小≥600 字节判断音频，同 key 固定 `.part` 文件，无下载重试；POST 重试可能重复请求。配置允许 pcm，但 `prepare()` 的 `seconds(file)` 未传 raw PCM 解码参数。语音在 `prepare()` 中逐场串行生成。

### 推荐步骤

1. 保持现有请求超时策略，扩展为覆盖响应正文读取，给下载添加有限退避；区分请求失败、下载失败和媒体校验失败。重试下载不应无条件重新 POST；临时 URL 过期时才明确决定是否重合成。供应商是否支持幂等请求需核实，不能自行假设请求 ID 能去重。
2. 下载到唯一临时路径，探测真实 codec、采样率、声道、时长后发布缓存；格式不符即失败。首版统一内部 WAV（MP3 可显式转码）；若保留 raw PCM，需要补齐 sample format/采样率/声道参数和封装转换，不能直接按有容器音频 probe。
3. 先做按 key 的 in-flight 去重，再为正式阶段增加可配置的小型任务池，按原场景顺序汇合。TTS 并发与渲染 16 分离，遇限流退避。MVP 保留预算内逐场合成策略，不能为了并发预合成整片，增加用户成本。
4. 记录请求次数、命中数、下载重试、合成时长和文本量；不打印密钥或临时签名音频 URL。

验收覆盖：响应头正常但正文挂起、下载中断、错误格式的大文件、同 key 双请求、限流、无密钥缓存命中。正式 TTS 池实测收益后再调大；MVP 超预算不继续合成后续场景。约 1–2 天。

---

## 项 20：输入预检、统一媒体验收与性能基线（P1）

### 20a. 先失败，后付费/重计算

`project.mjs::validateProject()` 接受 BPM 30–300 和任意正整数 meter；Python `engine.py::validate_plan()` 实际只接受 BPM 40–220、meter 3/4，并验证调性/乐器/sections。当前不少音乐错误或 DLS 缺失要等 TTS 完成才暴露。`doctor()` 仅导入 Python 包并找浏览器/ffmpeg，不证明所选计划与音色库可用。

把音乐计划预检与实际渲染拆开，在 TTS 前用 Python 的同一验证函数做无音频生成检查，避免再抄一套最终漂移。同步检查导入语音、输出可写、浏览器及字体、相关工具能力。项目校验还需覆盖 action/camera、数字边界及 catalog/类型不一致；例如校验器允许的 track 与 TypeScript/渲染器实际采样字段应一致。报错包含 JSON 字段路径，未知字段至少给出警告。

验收：非法 BPM/meter、缺 DLS、无效导入音频在网络请求次数=0时失败；合法导入+离线缓存不被无关鉴权拦截。预检仅检查本次所需阶段，干声 MVP 不应强制要求编曲依赖。

### 20b. 合并媒体验收

`cli.mjs` 整片与 assemble 两套校验不一致：前者检查 fps/pix_fmt，后者未检查；整片 manifest 直接访问 `audio.codec_name`，静音 MVP 的容错分支又允许无 audio，分支逻辑不闭合。提取统一 `verifyMedia(expected)`，检查流、帧数、帧率、像素格式、音频布局与时长，并为允许无音频的场景写合法 manifest。

拼接前验证各段相同编码参数、时间基及区间长度；拼接后检查时间戳连续性、首尾音画和接缝抽帧。当前固定 0.03 秒误差口径应区分视频帧级误差与音频编码封装误差，依据 fps/采样率定义。不能仅比较 MP4 文件字节 hash 判断两种编码路径画面相同，应解码抽帧比较并报告允许误差。图文溢出、字体缺失、字幕安全区检查加入 MVP 报告，自动筛查后仍保留人工审片。

### 20c. 用真实链路指标决定优化顺序

`benchmark` 当前每规格只 `renderStill` 一帧。增加固定代表性 30fps 短片（文字、SVG、相机运动，可另设 3D 组），在固定浏览器/分辨率下对比 4/8/16 并发，记录冷/热两种状态的 TTS、prepare 各阶段、bundle、浏览器启动、帧渲染、编码、mux、验证耗时，以及峰值内存、输出规格/大小和失败率。区分冷媒体缓存与冷打包缓存，不以一次 CPU 截图作结论。

至少比较四个场景：首次正式生成、原样重跑、只改画面、只改一句口播；用本机实测结果给出阶段耗时占比和优化前后差值，不提前承诺提速倍数或“16 必定更快”。该项约 1–2 天，可先完成日志与基线，再逐步增强验收。

---

## 项 21：工作区项目绑定与交付回流（P1，链路闭环）

### 证据与边界

`cli.mjs::init` 只创建引擎内 `projects/<id>` 并复制三份 JSON，没有检查工作区立项目录；`loadProject()` 将素材/输出固定到引擎 `public/studio/<id>`、`output/studio/<id>`；审稿、成片和 SRT 未自动回流到工作区 `项目/<项目>`。同 id 的两个项目文件即使位于不同目录，也会命中同一写目录。测试夹具/引擎 starter 可保留隔离模式，真实生产必须遵守“先选题、再立项、后渲染”。

### 改法与验收

增加显式 workspaceProject 绑定：生产入口检查项目已有四个阶段目录及立项记录，配置/导入只绑定已有项目，不能在选题未定时自动创建真实项目。引擎内部缓存继续独立管理；成功验收后用 `export` 阶段原子交付，脚本/口播进 `01_思路口播`，专用素材进 `02_素材`，成片/字幕/封面进 `04_成片`，附来源 manifest。明确选用复制或引用策略，防止缓存清理删掉交付文件。

内部项目身份结合规范化 projectFile/显式稳定 UUID，不能仅以显示 id 决定所有可写路径；校验绑定路径和重复身份。交付清单和文件 hash 一致才记成功，同名已有交付采用版本目录，不静默覆盖用户手工修改。

验收：两个相同 slug 不串用资产；真实项目未绑定时不启动生产；导出文件可从工作区直接打开，重跑不重复复制未变文件；中断不留下被标记成功的半份交付。约半天到 1 天。

---

## 实施顺序建议（以本次复核为准）

1. **先删 safe-run，再补基线和正确性边界**：项 11 中删除脚本、npm 入口及调用说明可独立完成，不等待阶段恢复重构；随后项 20c 的阶段计时与复现实例 → 项 10（离线缓存）→ 项 15（旧 MVP 审批）→ 项 16a/16b（节拍/字幕）。修复后保持现有人审关口。
2. **先失败、可恢复**：项 20a（输入预检）与项 17（原子段/检查点/锁），配合项 11 的日志、帧进度和显式中断。默认不开总任务超时。
3. **消除重复计算**：项 14（prepare 分阶段缓存）→ 项 18（依赖指纹与全命中快速路径）。这两项预计比直接拆成 beat 更低风险，收益由实测确认。
4. **完成常规维护和交付闭环**：项 8/9 与项 21；其中 voice 示例修改必须和校验器/审稿输出一起交付。文档小修可提前，不应阻塞正确性修复。
5. **调吞吐及表达**：项 11 的 4/8/16 并发实测、项 19 的 TTS 可靠性/任务池、项 12 的运动原语和视觉样片。先按目标 16 验证，再根据数据调整，不将帧并发套用到付费 TTS。
6. **最后评估 beat**：项 7 必须先证明 scene 增量链路正确，再完成区间依赖和全覆盖原型；收益不足则维持 scene 粒度。项 13 可先做只读清单，移动处置另行确认。

上述成本为粗估工作日/工时，并非承诺；测试夹具、接口限制或历史数据迁移可能扩大范围。建议拆成可独立回归的小提交，不把本轮审计直接变成一次全链路大改。

## 与其他批次的关系

- 第一批：保留并发数可配置和语音 rate 降速方向；原“safe-run 接入主链路”已按用户要求撤销，改为项 11 的删除计划与引擎原生进度，阶段恢复由项 14/17 负责。
- 第二批（中等改造）：去掉 comparison 分栏、layer 入场/退场通道、开源图表库替换手写 bars；对应本文档项 12，并补充角色动作和生成前检查。
- 第三批原范围（高成本）：beat 级重渲、死配置清理；对应项 7 和项 8。
- 提交后审计补录：项 9（文档一致性）、项 10（TTS 缓存正确性）、项 13（技能目录治理）。这些不是新功能，而是本次提交后暴露的未闭环问题。

新增的项 14–21 来自本次代码复核，属于跨批次的链路补全。正确性、阶段依赖和可恢复性是 beat 优化的前置条件；技能清理与新图表库不作为性能优化的前置条件。

## 本次核验范围与后续实施要求

- 已核对：`studio/cli.mjs`、`studio/core/{project,contracts,review,timeline,motion,runtime}.mjs`、`studio/audio/{prepare,tts}.mjs`、音乐引擎校验、`src/studio/{StudioFilm,objects,motion}`、字幕组件、Root、safe-run、package/tsconfig、工作流和工作区规则。
- 已运行：现有 `test:studio` 6 个测试通过；纯函数探针确认节拍 ceil 边界、零长字幕和 narration 变化不影响 renderHash。探针不生成真实审批记录。
- 尚未验证：实际 API 的词级时间戳/幂等能力、16 并发性能、音画接缝质量、各 Remotion 入口的浏览器行为和动态库引入。外部文档检索本次未取得可用结果，以上均应在实施时核对当前安装版本/API 后决定，不作为现有能力承诺。
- 上轮只更新方案；本轮已按用户要求修改代码并进入验证。是否通过以实施记录中的实际检查结果为准，不由方案文字推断。测试仅使用本地音频与隔离审批，不调用付费 TTS、不代批真实项目。
