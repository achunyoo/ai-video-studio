# 可复用配乐引擎

入口是 `studio/audio/music/engine.py`，无需音乐服务或重新安装音频合成软件。它把 JSON 计划转成采样乐器演奏的原创短配乐，输出独立分轨供工作室混音；不包含 TTS 或最终响度归一化。

```powershell
python -X utf8 studio/audio/music/engine.py --plan studio/audio/music/plan.example.json --duration 60 --output output/music-example
```

必须已安装 numpy、scipy。引擎优先使用 `STUDIO_DLS` 指向的 PCM DLS 音色库，否则检测当前 Windows 的 `System32/drivers/gm.dls`。缺少音色库或所需乐器时明确失败，不联网下载、不假装降级成真实乐器。音色库仅本机读取，不复制进项目或输出文件。

## Agent 如何选择

| 预设 | 默认 BPM / 拍号 | 主要声部 | 适用 |
| --- | --- | --- | --- |
| `baroque-bright` | 120 / 4拍 | 大键琴、弦拨、大提琴、木管 | 角色问答、轻快知识解释 |
| `chamber-waltz` | 126 / 3拍 | 钢琴、弦拨、大提琴、小提琴 | 温暖故事、摇摆感镜头 |
| `piano-minimal` | 84 / 4拍 | 钢琴 | 反思、结尾、信息密集段 |
| `tension-strings` | 112 / 4拍 | 弦乐群、大提琴、小提琴 | 压力、危机和反转 |

先根据叙事选预设，再设 BPM、调性和情绪段落。不要为了卡拍删减对白；应先拿到实测语音时长，再把镜头和音轨排到同一节奏网格。`60 / bpm` 是一拍秒数，`fps * 60 / bpm` 是一拍帧数。只有 30fps/120BPM 恰好每拍15帧，不能把15写死给其他速度或帧率。

`instruments` 可覆盖默认声部，名称来自 `catalog.json`；GM program 为零起始编号。`key` 接受标准大写音名和升降号，`mode` 为 major/minor。`bpm` 40–220、时长0.25–600秒、meter为3或4；这些是当前引擎的验证范围，不是音乐理论或渲染框架的极限。固定 `seed` 保证同一计划重复合成得到相同 WAV。

`sections` 使用从0开始的四分音符拍数，段落必须有序且不重叠；`fromBeat` 包含、`toBeat` 不包含。可用 mood：neutral、bright、warm、tension、resolution、driving；energy为0.1–1.5。段落在每小节开头采样，建议边界放在小节线上。tension会转小调和声，energy控制演奏力度；其余 mood 目前作为编排意图记录，精细音型差异由预设承担，不能把标签描述成已经实现任意自动作曲。

## 输出契约

- `score.wav`：48kHz、16bit、双声道，采样帧数严格为 `round(duration * 48000)`。
- `manifest.json`：解析后的 plan、bpm、meter、beatSeconds、durationSeconds、sampleFrames、乐器GM编号、逐音 note events、beatGridSeconds、采样库哈希、峰值/RMS与质量说明。
- 输出文件可复用；先由混音层按对白动态压低音乐，再归一化最终人声混音。音乐单轨峰值控制在约−1.94dBFS，不等于最终混音已达到LUFS或dBTP交付标准。

## 验证与边界

```powershell
python -X utf8 studio/audio/music/test_engine.py
```

测试会实际为四种预设各合成2秒到 `studio/audio/music/samples/<preset>/`，检查采样数、双声道、非静音、峰值和重复确定性，并测试坏计划拒绝。

当前音质是本机 GM DLS 采样的室内乐草稿：支持基础循环、包络和短房间响应，尚未解释完整 DLS articulation 路由，也没有多层力度采样、真实演奏法转换、演奏员呼吸或交响级混响。它适合角色科普背景音乐，不能宣称等同现场交响乐或通用大模型作曲。改善音质可更换合法本地 DLS 音色库或新增独立合成器适配器，保持 plan 和 manifest 契约。原先已认可的影片及旧 `scripts/classical-score.py` 不受改动。
