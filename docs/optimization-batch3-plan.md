# 第三批优化方案（高成本 / 按需）

状态：**仅方案，未实施**。原两项属于高成本改造；提交后审计又补录了 5 组一致性、正确性和工程质量问题。全部只列方案，确认后再逐项动手。

范围：
- 项 7：`sceneHash` 粒度下沉到 beat，实现真正的单 beat 重渲
- 项 8：删除死配置 `visualConstraints`，Chrome 路径改为探测
- 项 9：文档/示例/技能状态回写，消除本次提交后立刻出现的过期描述
- 项 10：TTS 缓存与离线复用修正，避免缓存命中仍强制要求密钥
- 项 11：防卡、并发与字幕精度的工程债
- 项 12：动态表达、角色动作与图表库的视觉债
- 项 13：剩余 vendored 技能目录的边界与清单治理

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
| 字幕 cue 跨多个 beat，切段后字幕被截断 | beatHash 只包含落在该 beat 帧区间内的 caption；渲染时字幕层仍用完整 `captions`（`StudioFilm.tsx:23` 的 `offset` 已处理相对帧），画面连续 |
| 缓存爆炸（beat 文件数量 = 场景数 × 每场景 beat 数） | 只在用户显式 `--beats` 时生成 beat 段；默认仍走 scene 段 |
| `recipeHash` 变化时（改源码）全部失效 | 沿用现有逻辑：`cli.mjs:51` 已删除旧段并清空映射，beat 段同样纳入 |
| 改旁白导致时间线重算 | `prepare.mjs:23` 的 `timelineHash` 会变，`assertPrepared` 要求重跑；beat 段随新时间线作废，符合预期 |

### 验收标准

1. `render-scene --beats=3` 只渲染该 beat 的帧，日志打印 `Rendered beat 3 frames X-Y`。
2. 再次运行同一命令，命中缓存打印 `Cached beat 3`，不再调用 `renderMedia`。
3. 修改某一 beat 的 `visual` 后，只有该 beat 的 hash 变化，其余 beat/scene 缓存命中。
4. `assemble` 后成片帧数、时长、音画同步与整片 `build` 一致（ffprobe 校验通过）。
5. 不改变现有 `--scenes` 行为（回归测试）。

### 工作量估计

- 第 1 步：约 30 行，1 个函数 + 单测。
- 第 2 步：cli.mjs 增加约 40-60 行。
- 第 3 步：assemble 混合拼接约 50-80 行，风险最高，建议单独验证。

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
5. 验证：`npx tsc --noEmit` 通过（死文件不参与编译，但确认无 dangling import）。

**8b. Chrome 路径改探测**
1. `remotion.config.ts` 删除第 6 行 `Config.setBrowserExecutable(...)`。
2. 保留其余配置（视频格式、overwrite、concurrency、renderer）。
3. 验证：`node studio/cli.mjs doctor` 输出的 browser 字段非空且指向存在的 Chrome/Edge。
4. 跑一次 `mvp` 确认渲染正常（config 不再硬编码路径，CLI 用 `browser()` 探测值）。

### 风险与规避

| 风险 | 规避 |
|---|---|
| 删除文件后某处动态 import 未被 grep 捕获 | `tsc --noEmit` + `npm run test:studio` 双重验证 |
| `remotion studio`（非 CLI 渲染）依赖 config 的浏览器路径 | `remotion studio` 用系统默认浏览器即可；如需指定，改用环境变量 `REMOTION_CHROME`（`runtime.mjs:14` 已支持） |
| 无 Chrome 只有 Edge 的机器 | `browser()` 已探测 Edge；`doctor` 会报告实际找到的浏览器 |

### 验收标准

1. `schemas/` 与 `src/lib/visualConstraints.ts` 不存在。
2. `grep -r visualConstraints studio/ src/` 无结果。
3. `remotion.config.ts` 无 `setBrowserExecutable`。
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

### 工作量估计

约 30–45 分钟，中等风险；需补测试避免以后再次耦合。

---

## 项 11：防卡、并发与字幕精度工程债

### 现状（证据）

- `package.json:8` 提供 `safe:run`，`scripts/safe-run.mjs` 已有 heartbeat、日志、完成跳过、失败状态；但全仓除 `package.json:8` 和脚本自身 usage 外没有调用点，`studio/cli.mjs` 未接入。
- `scripts/safe-run.mjs:35-38` 只按 `name` 判断“已完成”并跳过，不比对 `commandParts`、项目哈希或输入文件哈希；同一 name 换命令后可能错误复用旧结果。
- `scripts/safe-run.mjs:15-19` 把状态和日志写到仓库内 `.codebuddy/safe-run/`，当前 `.gitignore` 未忽略该子目录。`.codebuddy` 是项目数据目录，不能为了清理状态而整目录删除。
- 本轮已删除 `safe-run` 默认超时；当前只剩 heartbeat，没有可选的显式超时机制，遇到卡死只能人工发现。不要恢复默认超时，但应支持需要时显式指定。
- `studio/cli.mjs:30`：`renderProject` 使用 `concurrency: mvp ? 2 : 4`。
- `studio/cli.mjs:62`：`renderScenes` 使用 `concurrency:4`。
- `studio/cli.mjs:94`：`gallery` / `capabilities` 使用 `concurrency:4`。
- `remotion.config.ts:5`：`Config.setConcurrency(4)`。
- `studio/audio/prepare.mjs:23`：写入 `subtitleAlignment:'estimated-phrases'`，说明字幕仍是按短语估时，不是逐词对齐。
- 用户稳定偏好：下次渲染直接按 16 核/并发 16；关注真实并行和 CPU 利用率；长任务必须可恢复、可检查。

### 目标

把并发从硬编码改成可配置并可观测；把现有 `safe-run` 真正接到渲染主链路；明确字幕精度边界，避免口头承诺逐字对齐。

### 实施步骤

1. 增加统一并发解析：优先命令行 `--concurrency`，其次环境变量 `STUDIO_CONCURRENCY`，最后按 `os.cpus().length` 推导并封顶 16；样片阶段显式传 16 验证。
2. 把 `studio/cli.mjs:30,62,94` 与 `remotion.config.ts:5` 改为读取同一个解析函数，避免三处各自硬编码。
3. 修正 `safe-run` 的完成判定：状态里记录 `commandHash` 与输入文件哈希，重跑时只有全部一致才跳过；否则进入新运行状态。
4. 把 `safe-run` 状态和日志迁到 `output/safe-run/`，或在 `.gitignore` 精确忽略 `.codebuddy/safe-run/`；清理时只处理 `safe-run` 子目录，不删除 `.codebuddy`。
5. 增加可选显式超时参数（如 `--timeout-ms`），默认关闭； heartbeat 继续写入状态和日志，超时只在用户显式要求时触发。
6. 在 `render` / `render-scene` / `assemble` 外层提供 `safe:run` 包装脚本，保留 heartbeat、已完成跳过和失败状态；不要另写一套并行 wrapper。
7. 渲染日志记录并发数、帧区间、实际耗时、输出帧数；必要时采样 CPU 利用率，证明不是“表面并发”。
8. 字幕保持 `estimated-phrases` 现状直到 TTS 返回词级时间戳；若接口支持 timestamps，再在 `prepare` 中转换为词级 cue，并更新 README 和 `directing-principles.md` 的验收口径。

### 验收标准

1. `$env:STUDIO_CONCURRENCY='16'` 时，`renderProject`、`renderScenes`、`gallery` 都实际使用 16，日志可核对。
2. 不设置环境变量时，并发由 CPU 数推导，不再出现三个互不相干的固定值 4。
3. `npm.cmd run safe:run -- build -- node studio/cli.mjs build --project projects/<id>/project.json` 能写出状态文件、日志和 heartbeat；中断后重跑同命令可跳过已完成步骤。
4. 同一 name 改命令或改 `--project` 后不会错误命中旧完成状态。
5. 未显式传超时参数时没有默认超时；显式传 `--timeout-ms` 后能按设定终止并写失败状态。
6. `output/safe-run/` 被忽略，或 `.codebuddy/safe-run/` 被精确忽略；`.codebuddy` 其他内容不被清理。
7. README / workflow 明确字幕是短语估时，逐字对齐属于后续能力。

### 工作量估计

约 1–2 小时，中等风险；会改变渲染入口，需要至少一次 30fps 短样片验证。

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

## 实施顺序建议

1. **先做项 8 和项 9**（低风险、立即可验证）：清理误导性上下文，让后续任务基于准确文档。
2. **项 10**（TTS 缓存正确性）：这是当前唯一明确的逻辑 bug；修完再谈离线复用和批量重跑。
3. **项 11**（并发/防卡）：下一轮 30fps 样片前完成，直接按 16 并发验证。
4. **项 7 分三步逐步实施**，每步单独验证；第 3 步 assemble 混合拼接最复杂，建议放在最后并准备回滚（git 单步提交）。
5. **项 12** 先做 30fps 短样片验证，不要在未确认视觉方向前提高规格。
6. **项 13** 需要用户先选 A/B/C，未选择前不移动任何技能。

## 与其他批次的关系

- 第一批（低成本高收益）：并发数可配置、safe-run 接入渲染主链路、语音 rate 降速；其中前两项在本文档项 11 中细化为可执行方案。
- 第二批（中等改造）：去掉 comparison 分栏、layer 入场/退场通道、开源图表库替换手写 bars；对应本文档项 12，并补充角色动作和生成前检查。
- 第三批原范围（高成本）：beat 级重渲、死配置清理；对应项 7 和项 8。
- 提交后审计补录：项 9（文档一致性）、项 10（TTS 缓存正确性）、项 13（技能目录治理）。这些不是新功能，而是本次提交后暴露的未闭环问题。

批次之间不强阻塞，但推荐顺序是：文档先准确 → 缓存先正确 → 并发/防卡先可观测 → 再动视觉和 beat 级渲染。这样做可以减少“方案基于过期现状”和“大改后无法定位坏点”两类返工。
