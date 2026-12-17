# 通用短视频工作室

本仓库将短视频拆成内容、导演、TTS、节拍音乐、矢量对象库和渲染器。新视频从用户当前主题重新讨论，starter 只演示结构，不固定题材或角色。

## 先验证再扩展

PowerShell：

```powershell
node studio/cli.mjs doctor
node studio/cli.mjs init --id my-first-video --workspace-project 'D:\副业\自媒体\项目\已立项项目'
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

改单个场景后可用 `node studio/cli.mjs render-scene --project projects/<id>/project.json --scenes=hook` 只重渲该场景，再用 `node studio/cli.mjs assemble --project ...` 拼接、复用有效混音并校验；未变化的场景按哈希自动复用。用法与缓存边界见 docs/workflow.md。字幕按句估时，不是逐字对齐。

TTS 用阿里云百炼 `qwen-audio-3.1-tts-next`：voice 写 `prompt`（音色/情绪描述）和 `rate`，结果按内容与声音参数哈希复用。首次合成需 `DASHSCOPE_API_KEY`、`QWEN_TTS_WORKSPACE_ID`；有效缓存可离线复用。用 `npm.cmd run tts:check` 做真实接口自检，产物写入 output。支持 WAV/MP3，raw PCM 不直接作为媒体输入。旧 Edge TTS 已移除。3D 成本受分辨率、帧数、模型与滤镜影响，先做短段实测。

## 增量、进度与交付

直接运行 CLI；safe-run 已删除。`--concurrency 16` 或 `STUDIO_CONCURRENCY=16` 设置帧并发，默认按 CPU 推导并封顶 16；TTS 使用独立的 `STUDIO_TTS_CONCURRENCY`（默认 2），MVP 仍按预算逐场处理。日志位于 `output/studio/<id>/run.log`，状态位于 `run.json`，无默认总任务超时。

prepare 按音乐预检、score、voice、mix 分别缓存并验证产物；改画面不重做混音。MVP/final 资产分别位于 `public/studio/<id>/mvp` 和 `final`。分段成功立即保存检查点，同项目独占写锁；热缓存全部命中时不打包、不启动浏览器。旧版 MVP manifest 需重渲并由用户重新批准。

beat 渲染先用 `render-scene --granularity beat` 建立完整覆盖，再用 `--beats=0,3` 定点重渲（全局零基编号）。局部轨道依赖邻接关键帧；全场数据/相机变化可能使多个 beat 失效。缺段时 assemble 明确报错，不拼接完整 scene 与其内部补丁。

真实生产绑定已存在的四阶段工作区项目；`--isolated` 仅用于测试/引擎示例。build/assemble 成功后自动回流交付；也可显式运行 `export`。成片/字幕/封面、口播及专用音频按版本分别写入工作区对应阶段目录，不覆盖手工修改。

## 验证

```powershell
npm.cmd run typecheck
npm.cmd run test:studio
python -X utf8 studio/audio/music/test_engine.py
node scripts/pipeline-smoke.mjs
```

pipeline-smoke 使用本地生成的测试音频和隔离审批，验证 30fps/并发 16 的整片、场景、beat 与热缓存，不调用 TTS API。`benchmark` 对固定短片比较 4/8/16 并发，结果属于本机样本，不预设 16 最快。
