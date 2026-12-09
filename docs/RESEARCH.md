# 调研：浏览器电子游戏，2026-12-09

目标是在 GitHub Pages 上放一款纯静态、可玩、画面统一的游戏。下面按引擎、作品和取舍记录当时公开仓库的情况。星标是当天通过 GitHub API 读到的整数，会继续变。

## 引擎

| 项目 | 许可证 | 星标 | 适合拿来做什么 |
| --- | --- | --- | --- |
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | MIT | 120741 | WebGL 场景、自定义着色器、后期 |
| [pixijs/pixijs](https://github.com/pixijs/pixijs) | MIT | 49064 | 大批量 2D 精灵，渲染很稳 |
| [phaserjs/phaser](https://github.com/phaserjs/phaser) | MIT | 40991 | 完整 2D 游戏框架：场景、物理、输入、音频 |
| [BabylonJS/Babylon.js](https://github.com/BabylonJS/Babylon.js) | Apache-2.0 | 26612 | PBR、GLTF、检视器，适合写实场景 |
| [playcanvas/engine](https://github.com/playcanvas/engine) | MIT | 17454 | WebGL2 / WebGPU 与编辑器工作流 |
| [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) | Zlib | 3054 | 选择性辉光等后期，效果细，但多一个依赖 |

Three.js 的体积和可控性最适合「程序化晶体 + 少量发光」。Babylon 的 PBR 和 PlayCanvas 的编辑器管线，在没有美术资产、又要塞进 Pages 的前提下，收益小于成本。Phaser 和 Pixi 的 2D 手感很好，但俯视 3D 晶体用 Three 更直接。后期只用 Three 自带的 `UnrealBloomPass` 和 `OutputPass`，把辉光阈值抬高，只让晶体边缘发光，界面留在 HTML 里，避免整屏被辉光糊掉。

## 作品里真正有用的部分

- [mike007jd/voxel-musou](https://github.com/mike007jd/voxel-musou)（MIT，185）。固定 60Hz 模拟、命中停顿、辉光、程序化 WebAudio、画质降级、攻击预兆。这是手感清单，不是内容来源。本仓库没有复制它的代码、关卡或三国题材。
- [KilledByAPixel/LittleJS](https://github.com/KilledByAPixel/LittleJS)（MIT，4443）。程序化音效、粒子和「果汁」可以不靠外部素材成立。
- [BKcore/HexGL](https://github.com/BKcore/HexGL)（MIT，1758）。早期浏览器 3D 的教训：辉光和调色板要克制，否则信息会糊在光里。
- [jelster/space-truckers](https://github.com/jelster/space-truckers)（BSD-3-Clause，60）。用 Babylon 把计划、驾驶、结算拆开。本游戏同样把标题、构筑和结算做成完整流程。
- [HasangerGames/suroi](https://github.com/HasangerGames/suroi)（GPL-3.0，522）。只参考俯视双摇杆的可读性：危险方向要先画出来。没有使用它的任何代码。
- [Anuken/Mindustry](https://github.com/Anuken/Mindustry)（GPL-3.0，30084）。系统深度的参照：单位职责不同、建造会叠。它不是网页技术栈，也没有使用它的代码。
- [MaxBittker/sandspiel](https://github.com/MaxBittker/sandspiel)（MIT，3239）。程序化画面本身可以是美术。
- [pixijs/open-games](https://github.com/pixijs/open-games)。Bubbo Bubbo、Puzzling Potions 等说明：浏览器游戏要有开始、说明、失败和再来，而不是一个场景演示。

Kenney 的 CC0 包考虑过，最后没有用。晶体、地面、弹道和音效全部在运行时生成，避免风格被通用素材带跑。

物理引擎（Rapier 等）没有引入。斩击、冲刺和扇形预警用运动学判定更清楚，包也更小。

手感上采用了两篇公开文章里的做法，没有照搬代码：Jan Willem Nijman，*The Art of Screenshake*（2013），震动幅度先平方再衰减；Glenn Fiedler，*Fix Your Timestep*，模拟用固定步长，渲染用可变帧时间。

## 选定的方向

《流光坠》是俯视星环动作游戏。六环各自教一件事：靠近、冲刺穿过金线、劈掉弹道、绕开或打破护盾、离开落点、以及把这些合在守望者身上。三种形态和十五个可叠层的构筑让同一套操作打出不同的局。深渊模式把同一套环循环下去并提高威胁。

画面是暗色观测台：墨色地面、金环、晶体边缘发光。界面用 HTML，不进辉光链。音效是 WebAudio 正弦垫音、五声音阶和噪声，没有外部音频文件。
