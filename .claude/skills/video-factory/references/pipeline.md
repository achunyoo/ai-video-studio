# Video Factory 详细链路

## 目录与文件约定

| 类型 | 路径 | 说明 |
|---|---|---|
| storyboard | `storyboards/<story>.json` | 唯一源头：文案、beat、音频参数、视觉约束 |
| story 配置 | `scripts/story-config.mjs` | 注册 composition、音频目录、segment 目录、输出路径 |
| 2D 场景 | `src/kit/crisis120/*` | plate / figure / overlay / Subtitle / Stage |
| 新片场景 | `src/kit/<story>/sceneSpecs.ts` | 只写 beat id 到视觉 spec 的映射 |
| 3D 场景 | `src/kit/three/ThreeStage.tsx`、`DataCity3D.tsx`、`ThreeShot.tsx` | 可复用 3D 舞台、数据柱和 3D beat |
| composition | `src/<Story>.tsx` | 按 beat 选择 2D `Shot` 或 3D `ThreeShot` |
| 注册 | `src/Root.tsx` | `<Composition id=...>` |
| TTS | `audio/<story>/tts/<beat>.mp3` | 每个 beat 一个文件 |
| 音乐 | `audio/<story>/music.wav` | `generate-music.mjs` 生成 |
| 混音 | `audio/<story>/final.wav` | `mix-audio.mjs` 生成 |
| 分段 | `output/<story>-segments/<beat>.mp4` | 静音视频片段 |
| 无声片 | `video silent path in story-config` | concat 产物 |
| 成片 | `video final path in story-config` | 混音后的最终 mp4 |
| 预检报告 | `output/measure/<story>.json` / `.md` | measure 输出 |
| 日志 | `output/*.log` | TTS、fit、music、render、mix 都离不开 |

## 标准命令

在项目根目录 `代码/ai-video-studio` 下执行。

故事注册表目前是空的，没有默认成片。先注册 story，再直接调用底层脚本，并显式传入 `--story=`：

```bash
node scripts/measure-storyboard.mjs --story=<story>
node scripts/generate-tts-edge.mjs --story=<story>
node scripts/fit-beats.mjs --story=<story>
node scripts/generate-music.mjs --story=<story>
node scripts/render-story-segments.mjs --story=<story>
node scripts/mix-audio.mjs --story=<story>
```

单 beat 重跑：

```bash
node scripts/generate-tts-edge.mjs --story=<story> --beats=<id1,id2>
node scripts/render-story-segments.mjs --story=<story> --beats=<id1,id2>
node scripts/mix-audio.mjs --story=<story>
```

旧的分片脚本和写死成片的 npm 别名已删除。Edge TTS、fit、音乐、渲染、混音都走上面的 `scripts/*.mjs`。

## storyboard 最小结构

```json
{
  "id": "story-id",
  "fps": 30,
  "width": 1920,
  "height": 1080,
  "durationInFrames": 2100,
  "baseDurationInFrames": 2100,
  "clock": "speech",
  "audio": {
    "voice": "zh-CN-XiaoxiaoNeural",
    "rate": "-4%",
    "pitch": "-2Hz",
    "voiceVolume": 1.22,
    "musicVolume": 0.17,
    "tailPaddingSeconds": 0.45
  },
  "visualConstraints": {},
  "beats": [
    {
      "id": "beat-id",
      "act": 1,
      "type": "scene",
      "durationInFrames": 150,
      "title": "屏幕大字",
      "subtitle": "辅助说明",
      "narration": "自然口播，一句话一个意思",
      "pauseAfter": 0.3
    }
  ]
}
```

## 剧本规则

- 一个 beat 只讲一个意思；旁白不超过 40 个汉字更稳。
- 结尾不用句号，靠 `pauseAfter` 留停顿。
- 不用“首先、其次、最后”式清单；用人物动作和因果推进。
- 抽象机制要落到可画的东西：收款码、利率单、合同、账本、手机确认键、抵押物。
- 标题负责记忆点，字幕负责同步口播，两者不要重复整句。

## visualConstraints 规则

- `cuts`：口播片一般 `minSeconds >= 1.5`、`maxSeconds <= 8`、`style: hard`。
- `motion`：3D 或动态 2D 片把 `minDensity` 提到 0.3 以上；静态段不能连太久。
- `information`：中文旁白单 beat 不超过约 160 字符；文字块不超过 4。
- `scene3d`：启用时必须 `three / webgl / frame-driven / staticFile-only`。

## 2D 场景规则

- 复用 `Shot` 和 `sceneSpecs`，不要在新片里重写 plate。
- 新 spec 只引用合法 plate key：`city/bank/desk/window/street/paper/graphite/room/trading/machine/archive/night/door/queue/shutter/factory/notebook`。
- overlay 必须匹配 `types.ts` 中的 union；无效字段会触发 `tsc` 错误。
- 字幕由 `Subtitle` 根据 beat.narration 自动断句，不要在 sceneSpec 里重复塞整句旁白。

## 3D 场景规则

- 依赖钉版：`@remotion/three@4.0.549`、`three@0.178.0`、`@react-three/fiber@8.18.0`、`@types/three@0.178.0`。
- 只用 `ThreeCanvas`；显式传 `width/height`。
- 动画只由 `useCurrentFrame()` 计算；禁止 `useFrame()`、墙钟、随机源。
- `Sequence` 在 Canvas 内必须 `layout="none"`。
-  必须启用 `gl: 'angle'`；CLI 在 `remotion.config.ts`，SSR 在 `render-story-segments.mjs`。
- 3D 失败先查黑屏：看 `--gl=angle` 是否生效；仍黑屏尝试 `--gl=swangle --concurrency=1`。

## fit-beats 规则

- 以 `baseDurationInFrames` 为基准，保证重复运行幂等。
- `clock: speech` 时不用压缩旁白，按语音长度 + gap + pauseAfter 重建时长。
- 非 speech 模式压缩到 target 时，不能让任何 beat 短于 `need`。
- 新 story 不要使用旧版写死的 hold id 补时逻辑；现在已改为通用轮询补时。

## QA 命令

使用 Remotion 捆绑的 ffprobe/ffmpeg：

```bash
NODE_MODULES/node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe \
  -v error -show_entries format=duration:stream=codec_type,codec_name,width,height,r_frame_rate \
  -of default=nw=1 "<final.mp4>"
```

抽关键帧：

```bash
NODE_MODULES/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe \
  -y -ss 12.5 -i "<final.mp4>" -frames:v 1 output/qa/frame.png
```

 bundled ffmpeg 是精简版，很多 filter 不可用；优先用 `-ss` 单帧提取，不要依赖 `select/tile`。

## 故障与恢复

| 症状 | 先看 | 处理 |
|---|---|---|
| TTS 失败 | `output/tts.log` | 只重跑失败 beat，确认 `audio/<story>/tts/` 是否落盘 |
| fit 报帧数不够 | fit 日志 | 缩短 narration 或增大 `baseDurationInFrames` |
| measure 失败 | `output/measure/<story>.json` | 改 storyboard，不先改阈值 |
| 3D 黑屏 | still 日志与 `--gl` | 确认 ANGLE；必要时 swangle 单并发 |
| 渲染卡住 | `output/render-<story>.log` 与 segment 目录 | 只重渲缺失/坏 beat，不重跑全片 |
| 混音后没人声 | `audio/<story>/final.wav` 与 TTS 文件 | 检查 ttsExt、voiceVolume、final.wav 是否存在 |
| 字幕被裁切 | beat 中点帧 | 改 spec 的 x/y/width/size，只重渲该 beat |

## 防卡原则

- 长命令写日志到 `output/`，不要前台无反馈等待。
- 渲染前确认上一步产物存在：TTS、music、measure report。
- 不在失败后立刻重试同一条命令；先确认卡点和已落盘文件。
- 一处改动只影响一个 beat 时，只重渲那个 beat，再重新 concat 和混音。
