---
name: video-factory
description: This skill should be used when producing or revising a Remotion video in ai-video-studio, especially economic explainers that need a new script, storyboard, visual constraints, deterministic 2D/3D scenes, Edge TTS narration, music, beat-level rendering, audio mixing, and QA.
---

# Video Factory

## Purpose

固定 `ai-video-studio` 从剧本到成片的完整生产链路，避免每次做片都重新发现命令、顺序和坑。把 storyboard 作为唯一源头，先定剧本和形式约束，再生成音频、分段渲染、混音和 QA。

## When to use

在以下场景触发：

- 新建一条经济科普/金融危机/叙事类视频；
- 旧视频要换剧本、换旁白、换配乐或重做部分 beat；
- 需要把 2D SVG 场景和 3D Three.js 场景结合起来；
- 需要只重渲单个 beat 或坏点，而不是整片重跑；
- 需要把渲染前预检、日志、checkpoint 和 QA 固定下来。

## Non-negotiables

1. **Storyboard 是源头。** 文案、镜头、beat 时长、视觉约束、音频参数都写在 `storyboards/*.json`。
2. **先约束后画面。** 渲染前运行 `measure-storyboard.mjs`；不通过就不渲染。
3. **音频与视频解耦。** 先 TTS，再 fit beat，再生成音乐；视频分段静音渲染，最后统一混音。
4. **30fps 先出样片。** 除非用户明确要求，先用 30fps 验证节奏和画面。
5. **16 并发。** 渲染使用 `--concurrency=16` 或 `RENDER_TABS=16`，并写日志到 `output/`。
6. **按 beat 重渲。** 使用 `render-story-segments.mjs --beats=<ids>`；禁止一处改动就整片重渲。
7. **3D 必须确定性。** 使用 `ThreeCanvas` + `useCurrentFrame()`；禁止 `useFrame()`、`Math.random()`、`Date.now()`、CSS transition 和实时时钟。
8. **长任务可检查。** 安装、TTS、渲染和混音都写日志；卡住时先看日志和落盘状态，不盲目重跑。
9. **没有默认成片。** 故事注册表是空的。命令必须带 `--story=<name>`，先在 `scripts/story-config.mjs` 注册，再调用底层脚本。

## Workflow

### 1. 定剧本

- 新片不要复用旧片的句子。先写一句核心问题，再拆成 12–18 个 beat。
- 每个 beat 只承担一个意思；旁白一句话，屏幕大字一句，字幕跟着旁白。
- 中文旁白避免长句和连续句号，结尾用自然停顿，不用生硬降调。
- 把叙事写成“人物 → 机制 → 后果 → 问题”，不要罗列知识点。

### 2. 建 storyboard

- 新建 `storyboards/<story>.json`，并在 `scripts/story-config.mjs` 注册 composition、音频目录和输出路径。不要复用已删除的旧片。
- 写入 `fps`、`width`、`height`、`audio`、`visualConstraints`、`beats`。
- 口播驱动片使用 `"clock": "speech"`，让 TTS 决定时长。
- `visualConstraints` 至少检查：
  - `cuts`：剪点节奏与硬切；
  - `motion`：运动密度与静态上限；
  - `information`：单镜文字块、字符数、元素数与停留时间；
  - `scene3d`：若启用，必须是 `three + webgl + frame-driven + staticFile-only`。

### 3. 建画面

- 2D 场景复用 `src/kit/crisis120/*` 的 plate、figure、overlay 系统；新片只写新的 `sceneSpecs.ts`。
- 3D 场景复用 `src/kit/three/ThreeStage.tsx`、`DataCity3D.tsx` 和 `ThreeShot.tsx`；不要在业务 composition 里散写 R3F。
- 2D 与 3D 混排时，在 beat 上写 `"visual": "three"`，composition 按字段选择渲染器。
- 新 composition 注册到 `src/Root.tsx`，story-config 中的 `composition` 必须同名。

### 4. 预检

运行 measure，确认报告写入 `output/measure/`：

```bash
node scripts/measure-storyboard.mjs --story=<story-name>
npm run measure:all
```

预检不通过时优先改 storyboard，不改 measure 阈值来“消警”。

### 5. 生成口播

```bash
node scripts/generate-tts-edge.mjs --story=<story-name>
# 或 story 封装命令：npm run tts:<story-name>
```

默认声音：`zh-CN-XiaoxiaoNeural`，rate `-4%`，pitch `-2Hz`。TTS 文件落在 `audio/<story>/tts/`。失败时先看 `output/tts.log`，只重跑失败 beat：

```bash
node scripts/generate-tts-edge.mjs --story=<story-name> --beats=<id1,id2>
```

### 6. 对齐 beat

```bash
node scripts/fit-beats.mjs --story=<story-name>
# 或 npm run fit:<story-name>
```

`fit-beats.mjs` 必须保持幂等：以 `baseDurationInFrames` 为基准，不重复压缩。`clock: speech` 时按语音时长重建 `durationInFrames`。

### 7. 生成配乐

```bash
node scripts/generate-music.mjs --story=<story-name>
# 或 npm run music:<story-name>
```

危机/金融题材用 `crisis-score`；音乐在 `audio/<story>/music.wav`。配乐在 fit 之后生成，确保时长对齐。

### 8. 分段渲染

```bash
node scripts/render-story-segments.mjs --story=<story-name>
# 或 npm run render:<story-name>
```

只重渲坏点：

```bash
node scripts/render-story-segments.mjs --story=<story-name> --beats=<id1,id2>
# 或 npm run render:<story-name> -- --beats=<id1,id2>
```

渲染使用 16 tabs，分段文件落在 `output/<story>-segments/`，无声片由 concat 生成。

### 9. 混音

```bash
node scripts/mix-audio.mjs --story=<story-name>
# 或 npm run audio:mix:<story-name>
```

混音会从每个 beat 的 TTS、`final.wav` 和无声片生成最终 mp4。改旁白只重跑 TTS + fit + music + audio:mix；画面没变时不要重渲视频。

### 10. QA 与交付

- `ffprobe` 检查时长、fps、分辨率、音轨；
- 抽取 beat 中点帧和关键转场帧；
- 检查字幕是否被裁切、3D 是否黑屏、音乐是否盖过人声；
- 失败 beat 只重渲对应 beat；
- 成片写入 `视频最终产出/`，日志和 QA 图写入 `output/`。

## References

- 详细命令、文件约定和故障处理见 `references/pipeline.md`。
