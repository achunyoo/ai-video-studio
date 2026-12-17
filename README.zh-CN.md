# 通用短视频工作室

本仓库将短视频拆成内容、导演、TTS、节拍音乐、矢量对象库和渲染器。新视频从用户当前主题重新讨论，starter 只演示结构，不固定题材或角色。

## 先验证再扩展

PowerShell：

```powershell
node studio/cli.mjs doctor
node studio/cli.mjs init --id my-first-video
node studio/cli.mjs validate --project projects/my-first-video/project.json
node studio/cli.mjs review-script --project projects/my-first-video/project.json
```

先与内容 Agent 讨论方案，选定后编辑 content.json；导演 Agent 将镜头计划写入 direction.json。review-script 展示逐场口播、配音和屏幕信息。用户明确同意后才执行：

```powershell
node studio/cli.mjs approve-script --project projects/my-first-video/project.json
node studio/cli.mjs mvp --project projects/my-first-video/project.json
```

MVP 默认 15 秒上限、540 像素宽、干声。按真实语音时长选择完整场景，可能略短于预算；不截句，且只生成所需 TTS。首场超预算时缩短开头。用户审片并明确认可后再运行 approve-mvp 和 build。改口播、声音、屏幕文字或内容顺序要重新审稿；改镜头要重做 MVP。mvp.music=true 可开启配乐预览，默认关闭。

## 可复用模块

- content.json：受众、核心问题、观点、口播、声音、屏幕对象和图表内容。
- direction.json：背景、构图、对象进出场、关键帧、相机和转场。
- studio/core：模块边界校验、人工关口、时间线、节拍。
- studio/audio：百炼 TTS（`qwen-audio-3.1-tts-next`）哈希缓存、录音导入、原创配乐和混音。
- src/studio/objects.tsx：text/card/shape/icon/person/bars/arrow 组件库。
- src/studio/StudioFilm.tsx：项目数据驱动的场景、动画与字幕。

查 studio/catalog.json 复用组件；gallery 查看对象，capabilities 输出实验性动效/程序 3D。3D 尚未作为普通 direction 图层接入；复杂绑定人物、跨镜头叠化、逐字字幕需另行实现和基准。音乐是确定性采样编曲，不是生成式音频模型。

改单个场景后可用 `node studio/cli.mjs render-scene --project projects/<id>/project.json --scenes=hook` 只重渲该场景，再用 `node studio/cli.mjs assemble --project ...` 拼接、混音并校验；未变化的场景按哈希自动复用。用法与缓存边界见 docs/workflow.md。字幕按句估时，不是逐字对齐。

TTS 用阿里云百炼 `qwen-audio-3.1-tts-next`：在 `content.json` 的 voice 里写 `prompt`（音色/情绪描述）和 `rate`，接口据此合成，结果按内容与声音参数哈希复用。调用前设环境变量 `DASHSCOPE_API_KEY`、`QWEN_TTS_WORKSPACE_ID`；用 `npm run tts:check` 自检。旧 Edge TTS 已移除。3D 成本受分辨率、帧数、模型与滤镜影响，先做短段实测。能力边界见 docs/capabilities-research.md；流程见 docs/workflow.md 与 agents/studio/PROTOCOL.md。

## 验证

```powershell
npx.cmd tsc --noEmit
npm.cmd run test:studio
python -X utf8 studio/audio/music/test_engine.py
```
