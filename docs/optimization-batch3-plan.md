# 第三批优化方案（高成本 / 按需）

状态：**仅方案，未实施**。本批两项属于高成本改造，确认后再逐项动手。

范围：
- 项 7：`sceneHash` 粒度下沉到 beat，实现真正的单 beat 重渲
- 项 8：删除死配置 `visualConstraints`，Chrome 路径改为探测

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

## 实施顺序建议

1. **先做项 8**（低风险、立即可验证，清理误导性上下文）。
2. **项 7 分三步逐步实施**，每步单独验证；第 3 步 assemble 混合拼接最复杂，建议放在最后并准备回滚（git 单步提交）。
3. 两项都完成后，重新评估第一批（并发可配置、防卡接入主链路、语音降速）的优先级。

## 与其他批次的关系

- 第一批（低成本高收益）：并发数可配置、safe-run 接入渲染主链路、语音 rate 降速。
- 第二批（中等改造）：去掉 comparison 分栏、layer 入场/退场通道、开源图表库替换手写 bars。
- 第三批（本文档）：beat 级重渲、死配置清理。

三批互不阻塞，可独立实施。
