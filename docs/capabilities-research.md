# 视频能力与扩展边界

2026-12-12。当前依赖：Remotion 4.0.549、React Three Fiber 8.18.0、Three.js 0.178.0。本文区分已经写成可运行代码、父任务将实际渲染的项目，以及需要额外素材或制作管线的能力。

## 本次可运行实验

`src/studio/capabilities/CapabilityLab.tsx` 导出 `CapabilityLab`（1920×1080、30fps、720帧/24秒）和 `CapabilityBench3D`（使用合成实际尺寸、30fps、60帧/2秒）。父任务负责注册合成、真实导出和记录速度；本文件不把代码通过类型检查等同于渲染实测。

| 时间 | 画面 | 已实现能力 |
| --- | --- | --- |
| 0–4s | 四张动态对照卡 | wipe、dissolve、iris、split |
| 4–8s | 森林中的蜂蜜罐 | 缓动推近，远中近景分别横移，产生2.5D视差 |
| 8–12s | 路径、节点与液面 | 路径描边渐进、clipPath文字裁切、液面填充 |
| 12–16s | 四个重点跟拍 | 120BPM/30fps/每拍15帧的形变、轻跳、重拍强调 |
| 16–24s | 真正三维的蜂蜜罐 | LatheGeometry参数建模、材质、灯光、阴影、相机绕行、线框切换 |

所有动画只由帧号计算；三维相机在 `useLayoutEffect` 中将当前帧派生状态写入Three对象，不累积上一帧状态，不使用 `useFrame` 推动动画。旋转体轮廓、分段数、材质、盖子与装饰是可编辑代码参数，不是从位图假装3D。

## 能力范围

## 本机实测记录（2026-12-12）

完整 `CapabilityLab` 已输出并由 FFprobe 检查：1920×1080、30/1 fps、24.000 秒。固定 `CapabilityBench3D` 的第30帧分别在 1080×1920、1920×1080、3840×2160 导出 PNG，各一次约 1.24、1.42、1.39 秒。本次机器为 Intel Core i9-13900H（14核）与 NVIDIA GeForce RTX 4060 Laptop GPU，Chrome 及 Remotion 的 ANGLE 路径。1080p 纵屏、横屏和4K单帧均成功。

这些是热启动后的单帧图像计时，不是全片视频编码速度；不同面积下相近的单帧耗时也不构成吞吐结论。对某项目承诺时长前，需针对项目实际复杂度导出连续30–60帧、重复计时并记录中位数、并发与机器负载。

- **剪辑与二维特效**：在当前React/SVG/CSS管线内，可实现剪切、叠化、擦除、几何遮罩、路径揭示、缩放/推拉/摇移、景深层次和确定性粒子。复杂场景的主要约束是浏览器布局、每帧栅格化、内存、滤镜成本与编码吞吐，不是只能用几种固定效果。
- **三维**：当前ThreeCanvas连接WebGL与React Three Fiber，支持Three的几何体、网格、材质、灯光、相机、纹理和已有GLTF模型。骨骼动画可通过逐帧设定AnimationMixer时间重现；该适配器尚未在本次工程中实现或测试，不能称为已交付功能。
- **程序建模**：适合罐子、工厂、图表、低多边形树木、产品剖面等。复杂人物面部、骨骼权重、拓扑、毛发梳理与布料不是写一个通用组件就能自动获得的能力，需要模型、绑定、表演与材质资产。
- **高级离线制作**：Blender可用来制作/绑定复杂角色，导出GLB到Three，或离线渲染成RGBA序列再由Remotion剪辑。当前仅保留代码矢量风格；如果未来用户授权外部3D资产/离线渲染，再增加相应适配。WebGL常规实时材质不等于Cycles式路径追踪，不应把高成本毛发、流体与电影级光追直接承诺为现有能力。
- **分辨率与帧率**：Composition允许配置4K、60fps等，但应通过实际短段基准测试决定并发、设备像素负载和缓存。像素数量、帧数、模型复杂度和滤镜成本共同决定等待时间；不能以1080p样片可导出推断4K/60实时。

## 后续基准建议

保持同一个 `CapabilityBench3D` 场景与帧区间，分别测1080p/30与4K/30的真实导出秒数和编码规格；可另测同尺寸不同并发。报告记录浏览器、OpenGL后端、并发、帧区间、渲染设置和通过/失败结果。硬件和后台负载变化会影响结果，短样本只能估计相似场景，不是所有影片的上限。

## 官方资料与版本注意

Context7本次查询返回 `fetch failed`，网页读取也未返回可用正文，因此下面列出官方参考入口，不能视为本次已在线核实的证据。实现参考了本机安装依赖和工程中已有的ThreeCanvas代码，并通过类型检查。在线主分支文档可能高于本机4.0.549；使用新增API前应核对本机依赖。

- Remotion官方源码中的ThreeCanvas文档： https://github.com/remotion-dev/remotion/blob/main/packages/docs/docs/three-canvas.mdx
- Remotion API与useCurrentFrame： https://www.remotion.dev/docs/api 、 https://www.remotion.dev/docs/use-current-frame
- Three.js旋转体： https://threejs.org/docs/#api/en/geometries/LatheGeometry
- Three.js GLTFLoader： https://threejs.org/docs/#examples/en/loaders/GLTFLoader
- Three.js WebGLRenderer： https://threejs.org/docs/#api/en/renderers/WebGLRenderer
- Blender官方渲染文档： https://docs.blender.org/manual/en/latest/render/index.html

当前代码以Remotion帧号声明动画，并传入合成实际画布尺寸。后续接入外部模型、纹理与异步资源时，应补齐资源就绪等待和失败处理，并验证随机帧渲染的一致性；本次模型完全由同步几何体构造，不加载外部模型或纹理。
