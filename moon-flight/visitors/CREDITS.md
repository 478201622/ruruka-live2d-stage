# 八景移动试演 · 三位 VRM 旅客

模型来自 [Polygonal Mind 的 100Avatars R3](https://github.com/PolygonalMind/100Avatars/releases/tag/v24.02.1)。原始文件由 [Open Source Avatars 的 R3 目录](https://github.com/ToxSam/open-source-avatars/blob/main/data/avatars/100avatars-r3.json) 定位。以下三个 VRM 0.x 文件的元数据均注明 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，允许修改与再分发。原文件作者字段为 `0xded150f6c599b08950919cfb0b97516b6235a36b`，版本为 1.1。

| 来源 | 本地原文件名 | 离线试演文件 | 原文件 SHA-256 |
| --- | --- | --- | --- |
| [270 Anna](https://arweave.net/RqDioyluCcxDNHFPoXLUlbEQjhP1Fy9HtaGzLFVh0mE) | Anna.vrm | anna.bin | 8694d2a0c09014524d5bc7fdf870f55b6efb8dbd5b399d91bde353b779502779 |
| [289 Lady Fawn](https://arweave.net/irXzuViKMyT1wGa5tqWQZCCqZPb_uVzU23Wgl1pHC_0) | LadyFawn.vrm | fawn.bin | 404e6549cfff0734ac0279af55ce9b262747c1a78430516a23f8a01ba7879283 |
| [295 Blue Pixie](https://arweave.net/9_oVPJdbbWifb1GfWa_TpGuGJ0dXQ2ryY6fqM_qt2vk) | BluePixie.vrm | pixie.bin | 6560fcb630f19ceca6a7647728a9b6fd693fa5a29e7c6095a4ef20f746bef677 |

游戏直接使用已经转换的本地文件。三个原文件只在重做资源时需要，放入 `moon_flight/outputs/八景试演_VRM`，安装 NumPy 和带 WebP 的 Pillow，在 `moon_flight` 运行 `python -B tools/passage/prepare.py`。程序先比对原文件摘要、许可字段和绑定姿态，保留原有网格、四权重蒙皮、骨架、眨眼与微笑表情，合并指骨、等比缩放并将贴图转为 WebP。行走、转身与振翅由本项目根据步点生成。此转换工具只适用于表内三份源文件。
