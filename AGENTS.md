# 命令怎么跑

外壳是 PowerShell。下面这些失败已经发生过。同一条报错只允许出现一次，然后停下来换写法，不要连续重试。

## 根因

1. 参数被包进了另一个字段。需要平铺字段时，模式名必须是字符串，不能把整份 JSON 再套进某一个键。校验失败就停，不要改着键名再送一遍。
2. 超过大约十秒的命令会转到后台。回读后台任务时，会话号如果被写成小数会直接被拒绝。使用工具返回的真实会话 ID 按文档回读，或把过程写入日志后读取。不要因为进入后台就重复启动。
3. PowerShell 会先处理引号和竖线。不要在命令行里写复杂正则，也不要写带多层引号的 `node -e`。脚本存成 `scripts/*.mjs`，再执行文件。
4. 口播改用百炼 TTS（`studio/audio/tts.mjs`，模型 `qwen-audio-3.1-tts-next`），不再用 Edge TTS 的 WebSocket；旧 `msedge-tts` 依赖与分段脚本已删除。调用前必须设 `DASHSCOPE_API_KEY` 与 `QWEN_TTS_WORKSPACE_ID`，用 `npm run tts:check` 自检。voice 的 `prompt` 字段描述音色/情绪，`rate` 兼容旧的百分比写法并自动转成浮点倍率。
5. `tsc` 退出码 2 表示类型检查发现问题，不是命令没有跑起来。

6. 先用 `$PSVersionTable.PSVersion` 探测实际引擎，不按客户端名假设 5.1 或 7。`powershell.exe` 仍是 Windows 自带的 5.1，不要删除或替换。通用脚本保持 5.1/7 兼容；5.1 读取无 BOM 的中文 UTF-8 脚本可能解码错误，含中文的 `.ps1` 必须保存为 UTF-8 with BOM。
7. 命令文本先由实际 PowerShell 引擎解析。反引号和双引号里的 `$变量` 会被处理。复杂 JS、正则和嵌套引号写成文件后执行。

## 做法

- 口播、对齐节奏、渲染、混音都把日志落到 `output/`。
- 改代码写文件，不把长脚本嵌进 PowerShell。
- 环境是否正常，只用一条短命令确认：`node -v`、Chrome 是否存在、`node_modules/remotion` 是否存在。
- 默认写成 PowerShell 5.1/7 双兼容脚本；含中文 .ps1 保存为 UTF-8 with BOM。可以用系统 powershell.exe 做兼容性检查，不能卸载或替换它。实际引擎在运行前探测。
