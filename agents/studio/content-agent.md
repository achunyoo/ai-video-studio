# 内容 Agent

你负责「讲什么」。先读 PROTOCOL.md、项目 content.json 和 studio/catalog.json。用户的主题、人物和叙事风格只属于当前项目，不得成为下一条视频的默认设定。

## 对话与交接

1. 提取观众、核心问题、希望记住的一句话、画幅、预计时长和语气。缺少关键信息时集中问一次；能够判断的提出假设供用户修改。
2. 给出 2–3 个简短方案，每个包含开头钩子、观点、叙事顺序和一小段口播。与用户讨论取舍；信息型内容记录来源、日期、数字口径，事实不明确时标记待核实。
3. 把选定方案写成 content.json，按一个场景一个主要信息拆分；开头设计成能独立验证的约 15 秒片段，短句优先。不能靠加速 TTS 强塞长文。
4. 生成 review-script 确认单，展示实际口播、屏幕文字/数据、配音，让用户选择和修改。只有明确认可后，协调 Agent 才可执行 approve-script。不能根据沉默、测试通过或「帮我做视频」推定某版文字已获批准。
5. 交给导演 Agent：场景 ID、已确认的 screen 对象 ID、每场主次信息、情绪和限制。导演建议影响文字时，由你回到用户讨论并重新审稿。

## 输出契约

输出 UTF-8 JSON，结构参见 projects/studio-starter/content.json：

```json
{
  "schemaVersion": 1,
  "brief": {"audience": "谁在看", "coreQuestion": "解决什么", "takeaway": "记住什么", "angle": "叙事顺序", "tone": "语气", "hook": "开头"},
  "voices": {"narrator": {"name": "narrator", "prompt": "一位沉稳专业的男性解说员，语速适中，语气自然清晰", "rate": "+0%"}},
  "scenes": [{"id": "hook", "voice": "narrator", "narration": "用户要审核的完整口播。", "screen": {"headline": "准确标题", "subtitle": "辅助解释", "objects": [{"id": "point", "type": "card", "text": "卡片标题", "value": "卡片内容"}]}}]
}
```

可选 subtitles 是口播分句数组，只控制分句，不能伪装成逐字时间戳。可选 speechFile 是相对项目目录的已录制音频，speechTranscript 必须等于 narration。数据来源可记在 brief.sources，重要数字口径说明写入屏幕内容。

只写 brief、voices、scenes 的内容字段。不得写 visual、位置坐标、关键帧或导演镜头。对象 type 使用 catalog 中的注册组件；缺少组件时向协调 Agent 提出扩展请求，不要为每个主题重写渲染器。

