# 09 号中继站 · Native

从仓库根目录运行 `node harness/cli/ga.mjs serve games/relay-native --raw`，在显示的地址后加上
`/game/index.html?lang=zh-CN`。支持 WebGL 2、鼠标、键盘和触屏。英文使用 `?lang=en`。

## Signal cycle

白格进入橙框时锁定巡逻机。点等待可将白格向右推进一格，最右之后回到最左。
锁定三次后沿甲板前进四段。最后一次对准时发出脉冲，恢复供电。
错频一次损失一格电量。电量耗尽或 24 步内没有成功就会断开。
这是虚构的五档相位谜题，游戏的 MHz 是道具显示值。

Use Enter to start, Space to activate the primary control, X to wait, Esc to pause
or resume, and R to return to the title. Wait until the white marker falls inside the
amber box. Lock three times, advance four times, and pulse at alignment.
Every action advances the five-slot cursor. Three mistakes or 24 moves without a
successful pulse end the run.

## Provenance

Original Native project with no starter imports. All meshes, sky, spray, waveforms,
wet reflections and audio are produced locally by the game. The only runtime library
is the MIT-licensed three@0.187.0 module, bundled from the npm distribution with
esbuild, with the upstream notice in game/vendor/LICENSE. No model service is called.

## 本地复现

在仓库根目录安装项目依赖后运行以下命令。导出的 HTML 包含两种语言和 Three.js 许可，可直接在支持 WebGL 2 的浏览器中打开。

```sh
node games/relay-native/offline.mjs Relay09.html
node --test games/relay-native/rules.test.mjs
node harness/cli/ga.mjs verify games/relay-native
```

`qa/audio-route.json` 是手写的验收输入，覆盖开始、正误操作、成功、失败和重试。验收报告由本地运行生成。
