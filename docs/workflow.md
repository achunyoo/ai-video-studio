# 面向 AI 对话的视频链路

协调 Agent 先读工作区规则 `代码/ai-video-rules/SKILL.md`（视频制作硬约束）和本仓库技能 `skills/vector-video-studio/SKILL.md`（制作流程）；旧 `agents/studio/*.md` 仅供参考，不是当前生效入口。人先选择表达，内容 Agent 负责口播和屏幕信息，导演 Agent 负责构图与运动。默认先验证开头 15 秒，再扩展；不绑定人物、行业、故事或古典音乐风格。

```mermaid
flowchart LR
  A[用户简报与方案讨论] --> B[content.json 内容 Agent]
  B --> C[人工审稿与修改]
  C --> D[direction.json 导演 Agent]
  D --> E[确认剧本后生成 MVP]
  E --> F[人工审片与修改]
  F --> G[确认 MVP 后完整制作]
  G --> H[精修与导出校验]
```

## 文件与职责

| 文件 / 模块 | 职责 |
| --- | --- |
| project.json | 画幅、帧率、MVP 预算、音乐、两个模块入口 |
| content.json | 简报、口播、配音、屏幕标题、对象内容及图表数据 |
| direction.json | 通过 sceneId/contentRef 引用内容；背景、布局、分层、关键帧、相机、转场 |
| studio/cli.mjs | 统一命令入口与阶段编排；参数解析、项目绑定、日志与锁 |
| studio/render.mjs | Remotion 渲染编排：整片/场景/beat、缓存判定、拼接与规格校验 |
| studio/core/project.mjs | 项目加载校验、hash 体系、outputDir/assetDir 定位 |
| studio/core/review.mjs | 审稿单与 approve-script/approve-mvp 绑定校验 |
| studio/core/timeline.mjs | 按实测音频排场景时间线与句级字幕 |
| studio/core/segments.mjs | scene/beat 区间切分与单段缓存键（失效判断） |
| studio/core/cache.mjs | ensureStage 阶段缓存与 mapLimit 并发池 |
| studio/core/workspace.mjs | 工作区绑定、版本化交付与回流 |
| studio/core/media.mjs、io.mjs、runtime.mjs、settings.mjs、quality.mjs | 媒体验收、原子写/锁、子进程与 FFmpeg、并发/浏览器、结构诊断 |
| studio/audio/tts.mjs | 百炼 Qwen TTS（qwen-audio-3.1-tts-next）调用与哈希缓存 |
| studio/audio/prepare.mjs | 音频准备：合成/导入、实测时长、配乐、混音的分阶段编排 |
| studio/audio/music/ | 确定性采样编曲引擎（Python）：plan → score.wav → manifest |
| src/Root.tsx | Remotion Composition 注册（StudioFilm/Gallery/CapabilityLab） |
| src/studio/StudioFilm.tsx | 按项目 JSON 渲染画面：模板、图层、相机、转场；不含题材口播 |
| src/studio/objects.tsx | 可复用对象注册表（text/card/person/bars…）；新增组件只在共享位置实现 |
| src/studio/ui/、motion.ts | 字幕层、设计 token、轨道采样与关键帧插值 |

两个模块分别拥有内容与表现字段；编译器拒绝导演越权或引用不存在的内容对象。现有 JSON 不自动选择 AI 模型或调用 API；Agent 根据提示协议对话、编辑文件并调用统一命令。

## 低成本验证

先通过 review-script 展示文字，不调用 TTS。批准后 mvp 逐场处理实测音频，保留预算内完整场景，最多提前测量一个超预算候选；其后场景不合成。首场超时则报错，要求缩短开头或提高预算。不把语音硬切在第 15 秒。场景少时 MVP 可以短于预算，最终再自然扩展。

默认 mvp.width=540，保持原比例并取偶数尺寸。默认干声，不生成配乐；mvp.music=true 可验证音乐与画面的联动。正式输出确保完整时间线与混音，仅重做失效阶段。TTS 按文本和声音参数哈希，跨项目复用；有效缓存无需鉴权。音频导入必须有一致的口播文本。MVP/final 分开存放，不互相覆盖。

## 人工关口

approve-script 只记录用户明确认可后的当前内容摘要；屏幕文字、口播、配音或内容顺序改变会使确认失效。导演动作改变不影响文字批准。审稿文件修改后要重新生成，以免批准旧稿。

approve-mvp 绑定项目、剧本、实际 TTS 配置、导入音频内容、样片时间表/混音、共享代码和视频摘要。任一变化都要求重做和重审 MVP；仅重新批准剧本不能批准旧视频。确认文件是误操作保护，不是权限鉴别；不能替代用户实际审阅。首次创建测试项目时可以在隔离测试中模拟批准，真实项目不得代批。

## 扩展与实际边界

已有通用 text/card/shape/icon/person/bars/arrow 对象，七类内容对象与五种轨道可组合。`layers` 是当前标准模板；`comparison` 仅保留旧项目的顺序聚焦兼容行为。跨场叠化、视频素材剪辑适配、GLTF 骨骼人物、强制逐字对齐尚未接入通用 JSON；需要作为新能力集中实现并测试。

Three.js 程序 3D 已在 CapabilityLab 独立合成验证，不代表导演 JSON 可以直接写任意 3D。扩展先制作代表性 1–2 秒样段，再决定渲染并发、模型复杂度与输出分辨率。历史验证记录见 `history/capabilities-research.md`。

## 按场景增量渲染

改某一个场景后不必整片重渲。先用常规流程走到 `approve-mvp`（`render-scene` 与 `assemble` 与 `build` 同级，要求 MVP 审批），再按场景渲染与拼接：

```powershell
node studio/cli.mjs render-scene --project projects/<id>/project.json --scenes=hook,mechanism
node studio/cli.mjs assemble --project projects/<id>/project.json
```

- `render-scene`：用完整 `StudioFilm` 合成、以 `frameRange` 切出目标区间；静音渲染到按配方版本隔离的 segments 目录。不传 `--scenes` 表示全部场景。每段按有效画面/字幕/时长/画幅/BPM 及邻接轨道关键帧计算 key，输出 hash 一致才复用；`--force` 强制重渲。每段成功并校验后立即保存 manifest，不预先删除旧配方目录。全命中时不打包或启动浏览器。
- `assemble`：校验每段哈希与源码配方一致后，用 ffmpeg concat 拼接、混入 `mix.wav`，再用 ffprobe 核对帧数/尺寸/时长，写出带 `pipeline: segmented` 的 `render-manifest.json`。
- 改旁白或任何场景内容会使 `prepare` 阶段重算时间线，进而使受影响场景的 key 失效；只需重渲变化的场景再 `assemble`，音频与视频段解耦。
- 配乐变化后，在重新满足审批要求的前提下，prepare 仅更新失效音频阶段，assemble 可复用有效画面段；BPM/meter 或字幕/时长变化也影响画面段，不能当作纯混音修改。

## Beat 区间与恢复

先执行 `render-scene --granularity beat` 建立完整 beat 覆盖；后续可用 `render-scene --beats=0,3` 定点处理（可配合 `--scenes`）。编号为全局零基音乐拍；每个区间与 scene 边界取交集。局部关键帧修改只使其插值依赖区间失效，全场相机/对象数据改变会保守失效整场。跨区间字幕按相交条件纳入 hash。

一个 scene 在 assemble 中采用完整 scene 或完整 beat 集合；首次只渲染几个 beat 不足以拼出整场，会明确提示缺段。区间必须连续覆盖全片，无重复帧或缺帧。当前不支持从旧压缩 scene 任意帧裁剪作为补丁底片，也未实现跨场叠化。

## 运行与回流

safe-run 已删除。直接执行 CLI，通过 `--concurrency` / `STUDIO_CONCURRENCY` 设置帧并发；TTS 单独设置 `STUDIO_TTS_CONCURRENCY`。阶段日志、实际帧/编码进度和失败状态写到 output；无默认总任务超时。项目写锁避免并行互相覆盖，陈旧锁必须核对 PID 后再处理，不能盲目删除。

生产项目须绑定已建立的 `workspaceProject`（含四阶段目录）；引擎 fixture/demo 可用 `--isolated`。`build`/`assemble` 成功后回流版本化成片、字幕、封面、口播与专用音频；`export` 可重试交付。输出缓存与工作区交付分开，清理缓存不会删除已交付成片。

字幕是句级长度估时，不是逐字对齐。音乐是确定性的采样编曲，不是大模型音频生成。

