# 流光坠 LUMENFALL

俯视星环动作游戏。一缕光穿过正在熄灭的环，六环之后是守望者。也可以不停止，让深渊一直坠下去。

角色、敌人和守望者是能分清轮廓的晶体造像。斩击有拖尾和地面冲击，命中会推镜头。标题和暂停里可以把画质从「高」换成「省」：省档关掉光柱、石拱和调色，方便手机。

在线游玩：<https://lurui1997.github.io/opc-game/>

![标题](docs/screenshots/title.png)

## 怎么玩

两种模式：

- **坠环**：六环。前五环各教一种敌人，第六环是守望者。清完一环，从三道光里带走一道。
- **深渊**：同一套环循环，威胁升高，没有终点。

三种形态：

- **曜刃**：宽弧三连，技能裂空斩沿瞄准方向突进。
- **环星**：星体绕身旋转，技能短时间再召三颗。
- **脉冲**：按住射击，可射落敌方光矢，技能星潮把周围推开。

冲刺全程无敌。在攻击命中的瞬间冲刺会进入短暂慢动作。学会「顺流」之后，这次闪避还会强化下一次攻击。重击、终结一击和技能可以打破正面的盾。危险攻击都会先画出金线、扇形或圆。

最高分记在这台浏览器的 localStorage 里，键名 `lumenfall.v1`。没有账号，也没有服务器。

![战斗](docs/screenshots/combat.png)

## 操作

| 动作 | 键盘 / 鼠标 | 触屏 | 手柄 |
| --- | --- | --- | --- |
| 移动 | W A S D 或方向键 | 左侧摇杆 | 左摇杆 |
| 瞄准 | 自动锁定最近的敌人。按住鼠标左键改为指向光标 | 攻击键自动锁定；右摇杆可手动 | 默认锁定；推动右摇杆改为手动 |
| 攻击 | 按住鼠标左键，或 J / Z | 推动右摇杆，或点「斩」 | A 或 RT，推动右摇杆也会射击 |
| 重击 | 鼠标右键，或 K / X | 「重」 | Y |
| 冲刺 | 空格或 Shift | 「冲」 | B |
| 技能 | Q | 「技」 | X |
| 暂停 | Esc | 右上角暂停 | Start |
| 静音 | M | 声音按钮 | |
| 构筑 | 1 2 3 | 点选卡牌 | |

窄屏或触屏会显示摇杆和圆形按钮。不按住鼠标时，攻击自动朝向最近的敌人，目标脚下有一圈锁定；松开鼠标后立刻回到自动锁定。没有敌人时朝移动方向。按住鼠标左键，或推动右侧摇杆，改为手动瞄准。桌面左下角的斩、重、冲、技可以点，效果和对应按键相同。战斗中切到别的标签页会自动暂停。震动可以在标题或暂停里改成关、轻、浓；默认是轻。系统开启减少动态效果时会再减弱。

![手机](docs/screenshots/mobile.png)

![守望者](docs/screenshots/boss.png)

![构筑](docs/screenshots/upgrade.png)

## 技术栈

- [Vite](https://vite.dev/) 8 与 TypeScript。`base` 为 `./`，构建结果用相对路径，可以直接放在 GitHub Pages 的项目站点 `/opc-game/` 下。
- [Three.js](https://threejs.org/) r187。自定义晶体、地面和天空着色器，`EffectComposer` + `UnrealBloomPass` + `OutputPass`。辉光阈值高于 1，只吃晶体边缘。界面是 HTML，不进后期。
- 模拟固定 1/60 秒。命中停顿期间不吃掉冲刺、重击和技能的按键沿。
- 音效和音乐是 WebAudio，没有音频文件。
- 字体：站酷小薇（子集）、Syne、Outfit，均为 SIL OFL 1.1。
- 记录画质：触屏降低辉光和粒子；帧时间持续超过 34ms 会再降一档，必要时关掉辉光。

本地：

```bash
npm install
npm test
npm run dev
npm run build
npm run preview
```

部署由 `.github/workflows/pages.yml` 完成：推到 `main` 后安装依赖、跑测试、构建，再用 `actions/upload-pages-artifact` 和 `actions/deploy-pages` 发布。Pages 来源是 GitHub Actions。

## 调研

引擎和作品的取舍写在 [docs/RESEARCH.md](docs/RESEARCH.md)。主要参照是 Three.js、Phaser、PixiJS、Babylon.js、PlayCanvas，以及 voxel-musou、LittleJS、HexGL、space-truckers 的工程做法。Suroi 和 Mindustry 只作为可读性和系统深度的对照，许可证是 GPL，本仓库没有使用它们的代码。

## 许可证与素材

游戏代码 MIT。three.js MIT。三款字体 OFL。画面和声音全部程序化生成。详情见 [docs/LICENSES.md](docs/LICENSES.md)。
