# 面向 AI 对话的视频链路

协调 Agent 使用 agents/studio/PROTOCOL.md。人先选择表达，内容 Agent 负责口播和屏幕信息，导演 Agent 负责构图与运动。默认先验证开头 15 秒，再扩展；不绑定人物、行业、故事或古典音乐风格。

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
| studio/core | 模块合并、结构校验、审稿确认摘要、时间线、节拍 |
| studio/audio | 百炼 TTS（`tts.mjs`，qwen-audio-3.1-tts-next）缓存、音频导入、配乐引擎、混音 |
| src/studio/objects.tsx | 可复用对象注册表；新增组件只在共享位置实现 |
| src/studio/StudioFilm.tsx | 根据项目数据渲染；不包含题材口播 |
| studio/cli.mjs | 阶段编排、渲染与媒体规格检查 |

两个模块分别拥有内容与表现字段；编译器拒绝导演越权或引用不存在的内容对象。现有 JSON 不自动选择 AI 模型或调用 API；Agent 根据提示协议对话、编辑文件并调用统一命令。

## 低成本验证

先通过 review-script 展示文字，不调用 TTS。批准后 mvp 逐场处理实测音频，保留预算内完整场景，最多提前测量一个超预算候选；其后场景不合成。首场超时则报错，要求缩短开头或提高预算。不把语音硬切在第 15 秒。场景少时 MVP 可以短于预算，最终再自然扩展。

默认 mvp.width=540，保持原比例并取偶数尺寸。默认干声，不生成配乐；mvp.music=true 可验证音乐与画面的联动。正式输出重新走完整时间线和混音，但不重做已缓存 TTS。TTS 按文本和声音参数哈希，跨项目复用；音频导入必须有一致的口播文本。

## 人工关口

approve-script 只记录用户明确认可后的当前内容摘要；屏幕文字、口播、配音或内容顺序改变会使确认失效。导演动作改变不影响文字批准。审稿文件修改后要重新生成，以免批准旧稿。

approve-mvp 记录项目、共享代码和已渲染视频摘要。项目、组件或视频文件改变都要求重做和重审 MVP。确认文件是误操作保护，不是权限鉴别；不能替代用户实际审阅。首次创建测试项目时可以在隔离测试中模拟批准，真实项目不得代批。

## 扩展与实际边界

已有通用 text/card/shape/icon/person/bars/arrow 对象，七类内容对象与五种轨道可组合。模板目前主要提供布局默认值，不代表每个名字都有独立的高级渲染器。跨场叠化、视频素材剪辑适配、GLTF 骨骼人物、强制逐字对齐尚未接入通用 JSON；需要作为新能力集中实现并测试。

Three.js 程序 3D 已在 CapabilityLab 独立合成验证，不代表导演 JSON 可以直接写任意 3D。扩展先制作代表性 1–2 秒样段，再决定渲染并发、模型复杂度与输出分辨率。详见 capabilities-research.md。

## 按场景增量渲染

改某一个场景后不必整片重渲。先用常规流程走到 `approve-mvp`（`render-scene` 与 `assemble` 与 `build` 同级，要求 MVP 审批），再按场景渲染与拼接：

```powershell
node studio/cli.mjs render-scene --project projects/<id>/project.json --scenes=hook,mechanism
node studio/cli.mjs assemble --project projects/<id>/project.json
```

- `render-scene`：用完整 `StudioFilm` 合成、以 `frameRange` 切出目标场景的帧区间，保证单段画面与整片逐帧一致；静音渲染到 `output/studio/<id>/segments/<sceneId>.mp4`。不传 `--scenes` 表示全部场景。每段按“源码配方哈希 + 该场景画面/字幕（相对本场景的帧时间）/时长/画幅/BPM”计算 key，未变且文件存在则跳过；`--force` 强制重渲。配方（源码）变化会清空旧段。
- `assemble`：校验每段哈希与源码配方一致后，用 ffmpeg concat 拼接、混入 `mix.wav`，再用 ffprobe 核对帧数/尺寸/时长，写出带 `pipeline: segmented` 的 `render-manifest.json`。
- 改旁白或任何场景内容会使 `prepare` 阶段重算时间线，进而使受影响场景的 key 失效；只需重渲变化的场景再 `assemble`，音频与视频段解耦。
- 音频单独变化（如只重新配乐）时运行 `node studio/cli.mjs prepare` 后直接 `assemble`，画面段无需重渲。

字幕是句级长度估时，不是逐字对齐。音乐是确定性的采样编曲，不是大模型音频生成。

