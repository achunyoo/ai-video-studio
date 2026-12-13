# 狗熊岭：谁喝了俺的养老蜜？

竖屏短片，目标 60 秒、30 fps。熊二以为年轻时交的蜂蜜要留到老了再喝，于是把空罐当成失窃现场。光头强把同一张账翻成两路，熊大在结尾拿着那罐真正用来吃的蜂蜜出场。

| 时间 | 配音 | 画面与声音 |
| --- | --- | --- |
| 00–03 | 熊二：俺的养老蜜，谁喝了？！ | 倒举空罐，罐口冲着镜头。最后一滴没落下来，音乐突然停。 |
| 03–08 | 熊二：俺这些年一直在交，咋一滴都没给俺剩？ | 逆推到瞪眼熊二，地上是他围起来的证据圈。 |
| 08–13 | 光头强：你把养老保险当成存蜂蜜啦！来看这两笔账。 | 光头强把工资单啪地按到镜前。小字标明「企业职工基本养老保险」。 |
| 13–19 | 光头强：你在蜂蜜厂上班，厂里交的那份，进统筹基金。 | 蜂蜜厂的付款签条滑进大罐。只上屏「单位缴费 → 统筹基金」。 |
| 19–25 | 光头强：现在的统筹基金，给现在退休的人发一部分养老金。 | 顺着大罐出口切到退休的熊大接碗。箭头与递碗动作同拍。 |
| 25–31 | 光头强：你自己交的，记在个人账户。退休时，再按规定算另一份。 | 匹配切到盖章账页，两路在「月领基本养老金」处合流。 |
| 31–37 | 熊二：那要是交钱的越来越少，领钱的倒越来越多呢？ | 同一机位对比两排身影，一侧变短、一侧变长。角标「示意」。 |
| 37–43 | 光头强：账就更紧了。基金支付不足，财政会补。 | 进出流量失衡后由财政补助流入。一声低鼓转为简短账本音。 |
| 43–50 | 光头强：就业多了，效率提高也能带动工资增长，缴费基础就更扎实。 | 同样一排工位，每拍装满更多蜂蜜，随后落到「就业」「工资」两个关键词。 |
| 50–56 | 熊二：俺懂了。今天的缴费帮现在的老人，俺也在攒自个儿的养老权益。 | 熊大端碗和熊二记账同框，轻拉远到狗熊岭的傍晚。 |
| 56–60 | 熊二：那这罐真蜂蜜，咱今天就喝？ | 熊大从背后掏出一只真的蜂蜜罐。罐盖弹响，接回开场罐口的视角。 |

按短句拆字幕，换镜与动作触点优先对齐实际 TTS 时间。头三秒直接交给角色讲话，金币流向、账本盖章和人数变化各用一个独立声音。关键数字采用示意，不出现缴费比例、领取年龄和缴费年限。

## 渲染框架调研

目标为 1080 × 1920、30 fps、60 秒，共 1,800 帧。三套框架都可交付这个规格。主要差别在于如何组织矢量画面、中文字体、字幕与外部合成的配音。

| 框架 | 矢量画面 | 中文配音、字幕与导出 |
| --- | --- | --- |
| Remotion | 直接在 React 中绘制 SVG。用 `useCurrentFrame()` 驱动角色、道具和镜头，指定帧即可抽查画面。 | `Composition` 直接锁定尺寸、帧率与总帧数。`Sequence` 可按帧安排音频或字幕，中文字形由浏览器字体排版处理。`renderMedia` 支持 H.264 导出。 [SVG](https://www.remotion.dev/docs/figma) · [Composition](https://www.remotion.dev/docs/composition) · [Sequence](https://www.remotion.dev/docs/sequence) · [renderMedia](https://www.remotion.dev/docs/renderer/render-media) |
| Motion Canvas | 提供 `SVG` 图形和 `Txt` 文字节点，运动由 TypeScript 场景生成器和 Time Events 组织。 | 可导入配音或混音作为项目音轨，按时间事件切中文文本，并设定分辨率、帧率和渲染区间。内置导出图片序列，官方 FFmpeg 插件可输出含音频的视频。迁入本项目要改写图层组件与场景时序。 [SVG](https://github.com/motion-canvas/motion-canvas/blob/main/packages/2d/src/lib/components/SVG.ts) · [Txt](https://github.com/motion-canvas/motion-canvas/blob/main/packages/2d/src/lib/components/Txt.ts) · [Time Events](https://motioncanvas.io/docs/time-events/) · [音频](https://motioncanvas.io/docs/media/) · [渲染](https://motioncanvas.io/docs/rendering/) · [视频导出](https://github.com/motion-canvas/motion-canvas/blob/main/packages/docs/docs/getting-started/quickstart.mdx) |
| Manim Community | `SVGMobject` 可导入 SVG，`Text` 用 Pango 配合系统字体绘制中文字形。适合路径、图形和公式的过程演示。 | `Scene.add_sound()` 接收外部生成的配音，`add_subcaption()` 写独立字幕，烧录字幕可用场景文字。CLI 可设 1080 × 1920、30 fps 并生成 MP4。要锁定 1,800 帧，需要将各段 `play` 和 `wait` 时长约束到帧级，并重写为 Python 场景。 [SVG](https://docs.manim.community/en/stable/reference/manim.mobject.svg.svg_mobject.SVGMobject.html) · [文字](https://docs.manim.community/en/stable/guides/using_text.html) · [声音与字幕](https://docs.manim.community/en/stable/reference/manim.scene.scene.Scene.html) · [CLI](https://docs.manim.community/en/stable/guides/configuration.html) |

本片保留 Remotion 作为渲染引擎。新增 `PensionReboot` 和独立分镜，重写竖屏画面、时间轴、中文配音、字幕、配乐与音效。按实际语音时长排帧，从新合成生成成片。Remotion 已在现有工程中可用，React SVG 和浏览器字体也能直接承担分层动画与中文排版。切换框架会增加迁移和重新校验字幕的工作量，对这支片的叙事、画面与声音没有直接收益。

## 查证与样片参考

- 《社会保险法》第十一至十五条规定基本养老保险的筹资来源、职工与单位缴费的不同去向、政府补贴职责，以及统筹养老金与个人账户养老金这两部分。片中字幕用「个人账户」，避免和另外一项制度「个人养老金」混淆。蜂蜜用于示意资金流向，个人缴费画成记账动作。 [全国人大常委会公报（2018 年修正）](https://wb.flk.npc.gov.cn/flfg/PDF/83b885a4998e4f34a6a8769abff572d2.pdf#page=2) · [北京市政府公布的法律全文](https://www.beijing.gov.cn/zhengce/zhengcefagui/qtwj/201901/t20190117_780532.html)
- 财政部的报告确认财政补助、全国统筹调剂是不同机制。剧本仅在此镜点出财政补助。就业和工资是缴费基础，效率镜以工资增长为传导条件。 [财政部《2022年中国财政政策执行情况报告》](https://bgt.mof.gov.cn/diaochayanjiu/202303/t20230327_3874982.htm) · [OECD《Financing of Social Protection》](https://www.oecd.org/en/publications/financing-of-social-protection_b384fd31-en.html)
- 派大和小葵的养老金视频以「30年后我们的社保还撑得住么」把制度转成有后果的问题。2026 年 12 月 12 日，B 站视频详情接口显示约 95.5 万播放。本片把问题变成熊二亲眼看到的空罐，借角色追问把话题带到收支压力。 [《中国劳动力断崖式下跌，30年后我们的社保还撑得住么？》](https://www.bilibili.com/video/BV1rout6gE2x/)
- 小Lin竖着说的养老金短视频直接以观众退休后的收入提问。2026 年 12 月 12 日，B 站视频详情接口显示约 99.5 万播放。借用这种直接提问的方式，再用悬疑、两笔账和结尾回扣压缩到一分钟。 [《退休之后，到底能领多少养老金？》](https://www.bilibili.com/video/BV1P3SkBSEVJ/)
- 短视频的开场、转场、突出字幕与音响设计参考 TikTok 的创意指南。B 站样片的参考限于可访问的视频详情。 [TikTok Creative Codes](https://ads.tiktok.com/business/en-US/creative-codes)
