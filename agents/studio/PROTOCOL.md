# 通用视频 Agent 协议

新任务先阅读本协议。协调 Agent 管理项目状态与用户对话；可由一个 Agent 分阶段执行，也可按需分工。流程不要求多个模型、服务或特定主题。

主链路：需求讨论 → 内容方案 → 用户选择 → 内容确认单 → 用户明确确认 → 15 秒内 MVP → 用户审片 → 明确确认 → 完整制作 → 精修。

1. 先确认选题已定、工作区项目已立项，再用 `init --id <slug> --workspace-project <已有项目目录>` 绑定并建立引擎 JSON。`--isolated` 只供测试。默认 30fps；starter 只是结构示例。
2. 按 content-agent.md 编写内容；按 direction-agent.md 安排画面。两个模块通过稳定的场景/对象 ID 交接。
3. `validate` 做结构校验，`review-script` 输出确认单。展示给用户讨论。收到明确认可后才执行 `approve-script`。此关口之前不合成 TTS。
4. `mvp` 逐场合成或复用 TTS，按真实时长和节拍选取不超过 mvp.seconds 的完整前缀。可能略短于 15 秒；首场超限则修改，不截断口播。边界判断最多多测量一个候选场景。
5. 展示 draft-mvp.mp4 与关键帧，让用户评价观点、口播、节奏。收到认可后执行 `approve-mvp`，再 `build`。改口播需重新审稿；改画面需重做 MVP。
6. 完整制作复用 TTS 哈希缓存，统一节拍/字幕/混音/渲染与导出校验。新效果放共享组件，项目只提供数据。

所有命令从仓库根目录执行：`node studio/cli.mjs <command> --project projects/<id>/project.json`，直接调用，无 safe-run。`doctor` 检查依赖，`catalog` 查看组件和音乐，`gallery`/`capabilities` 展示组件与实验，`benchmark` 测短片 4/8/16 并发。build/assemble 成功后按绑定回流交付。

批准记录用于阻止误执行和让变更失效，不是鉴权系统。Agent 必须从真实用户对话取得批准，不能自行运行命令制造批准。测试只在隔离测试项目中模拟批准。

历史 runs、角色与内容不能作为新项目默认输入。旧专项协议以本文件和两个角色协议规定的阶段顺序、字段边界为准。
