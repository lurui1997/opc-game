# 流光坠 LUMENFALL

俯视星环动作游戏。一缕光穿过正在熄灭的环，六环之后是守望者。也可以不停止，让深渊一直坠下去。

角色、敌人和守望者是能分清轮廓的晶体造像。斩击有拖尾和地面冲击，命中会推镜头。标题和暂停里可以把画质从「高」换成「省」：省档关掉光柱、石拱和调色，方便手机。

在线游玩：<https://lurui1997.github.io/opc-game/>

![标题](docs/screenshots/title.png)

## 怎么玩

三种模式：

- **坠环**：六环。前五环各有自己的机关，第六环是守望者。清完一环，从三道光里带走一道。
- **深渊**：同一套环循环，威胁升高，没有终点。
- **每日挑战**：按当天日期生成固定种子，波次、机关和构筑顺序当天不变。最佳成绩和历史记在本地。

走进场就会自动攻击最近的敌人。操作只有三件：走位、冲刺、清屏大招。小怪很脆，死后爆出星尘经验球，靠近就会飞进体内。经验条满了弹出三选一。曜刃、环星、脉冲、闪电和剑气会叠在一起，越打越密。

精英和守望者有韧性条。自动火力和大招打空韧性后会自动处决。冲刺全程无敌。危险攻击先画出红橙色预警。守望者分三相，阶段切换时会短暂停手。

最高分记在这台浏览器的 localStorage 里，键名 `lumenfall.v1`。没有账号，也没有服务器。

![战斗](docs/screenshots/combat.png)

## 操作

| 动作 | 键盘 / 鼠标 | 触屏 | 手柄 |
| --- | --- | --- | --- |
| 移动 | W A S D 或方向键 | 左侧摇杆 | 左摇杆 |
| 攻击 | 自动，朝向最近的敌人 | 自动 | 自动 |
| 冲刺 | 空格、Shift，或鼠标右键 | 「冲」 | B |
| 清屏大招 | Q。杀敌和吸球充能 | 「大招」 | X |
| 暂停 | Esc | 右上角暂停 | Start |
| 静音 | M | 声音按钮 | |
| 构筑 | 1 2 3 | 点选卡牌 | |

窄屏或触屏只留左侧摇杆、冲刺和大招。大招充满时按钮会脉动。构筑界面的 1、2、3 用来选卡。标题一点就进场。战斗中切到别的标签页会自动暂停。震动可以在标题或暂停里改成关、轻、浓；默认是轻。画质分高、省。无伤、速通、高频连携、处决和每日完成会记成徽章，显示在标题和结算。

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
