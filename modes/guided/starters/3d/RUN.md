# Relay 09

From the Game-Anything checkout, run `node harness/cli/ga.mjs serve <game-dir>` and open the printed URL.
The game needs a browser with WebGL 2. The package serves its own engine files over HTTP.
Add `?lang=en` or `?lang=zh-CN` to choose the language.

Knock out the hovering scout with bolts. Advance down the lane into the keeper's dashed range
ring. When the keeper opens its plates and exposes its core, discharge your one pulse. Stand in
the inner relay ring until the mast rises. The on-screen brief changes with the arena. The maintenance ramp on the left
leads to the raised deck. Approach the copper service hatch on the right to open a second route.

| Input | Action |
| --- | --- |
| W / S or ↑ / ↓ | Move forward / back |
| A / D | Strafe after the opening |
| ← / → | Turn after the opening |
| Space | Bolt |
| E | Pulse, while in range and charged |
| F | Operate the hatch within reach |
| C or ◈ | Switch between shoulder, cutaway and isometric views |
| X | Wait |
| Mouse or click the arena, then move mouse / click | Capture pointer, turn horizontally after the opening, fire |
| Esc | Release pointer lock |
| On-screen pad | The same actions. Tap for a tick or hold to repeat. |

Use × on a portrait bubble to skip the exchange.
The countdown starts on the first command. Restart replays the same seed. Use `?seed=23` for a
different scout pattern. Start in an overview with `?camera=diorama` or
`?camera=isometric`. Use `?quality=low` for a cheaper render. Use `?fast=1` for a harness-owned clock and immediate, single-tick commands.

# 09 号中继站

从 Game-Anything 仓库运行 `node harness/cli/ga.mjs serve <game-dir>`，打开终端显示的链接。
浏览器需要支持 WebGL 2。网址末尾加上 `?lang=zh-CN` 可切换为简体中文，`?lang=en` 为英文。

击落巡逻机，进入守卫的虚线感应圈。等护盾张开、核心露出时发射唯一一次脉冲。
留在中继站内圈，直到天线升起。左侧斜坡通往检修平台，靠近右侧铜色舱门可以开启第二条通路。场地状态会显示在左上角。

| 操作 | 效果 |
| --- | --- |
| W / S 或 ↑ / ↓ | 前进 / 后退 |
| A / D | 开场后左右平移 |
| ← / → | 开场后左右转向 |
| 空格 | 射击 |
| E | 进入感应圈且有电时发射脉冲 |
| F | 靠近时开关舱门 |
| C 或 ◈ | 切换跟随、剖面和等距镜头 |
| X | 等待 |
| 点击「鼠标」或场地，再移动或点击鼠标 | 锁定指针，开场后水平转向，点击射击 |
| Esc | 解除指针锁定 |
| 屏幕按键 | 对应键盘操作，轻触走一步，按住连续操作 |

点击头像气泡上的 × 可跳过对话。
第一次下达指令后开始倒计时。「重来」使用同一种子。`?seed=23` 可更换巡逻路线。
`?fast=1` 由 harness 控制时钟，每条指令立即执行一步。

用 `?camera=diorama` 或 `?camera=isometric` 可直接进入全景镜头。`?quality=low` 可降低渲染分辨率。

## Night watch / 雨夜值守

The default 3D project uses local procedural art. Its palette and composition notes live in
`design/palette.json` and `design/art.md`. Select a built-in interface with an explicit
`--style` at initialization. The title and arena use the same live scene. The ready view keeps
simulation time frozen while rain and floodlights move. Reduced motion freezes the portrait.
Use `?quality=low` to omit the depth pass and dynamic shadows and reduce rain density.

默认 3D 项目使用程序生成的海上平台、救援服和雨幕。配色与构图说明在
`design/palette.json` 和 `design/art.md` 中。初始化时可用 `--style` 选择内置界面风格包。
开场和实战共用同一场景，开始前不消耗游戏时间。开启系统的减少动态效果选项可静止开场画面。

## Renderer options / 渲染选项

WebGL 2 is the default. Use `?post=1` for an in-game vignette or `?renderer=webgpu`
for WebGPU with automatic WebGL fallback. Inspect the renderer on the arena canvas.
The WebGPU path omits the portrait depth pass, shadow maps and vignette.
Use `?sound=off` to mute the camera cue. Combine options with `&`.

默认使用 WebGL 2。用 `?post=1` 开启游戏内暗角，或用 `?renderer=webgpu` 试用 WebGPU。
不支持时会回退到 WebGL。WebGPU 路径省略开场景深、动态阴影和暗角。按 C 切换视角，
用 `?sound=off` 关闭切换提示音。低画质会减少雨量并跳过动态阴影和后处理。

## Traveler’s Lantern

Serve this template and open `/game/traverse/index.html?scene=room&lang=en` on
the same loopback origin. Cross Lantern Hall and climb the stairs to the lantern.
Switch to Pine Ridge at the top of the screen, or open
`/game/traverse/index.html?scene=slope&lang=en`. On the ridge, build speed on the
shelf and hold jump at the edge to cross the gap. Reach the lantern or retry after a fall.

| Desktop | Touch |
| --- | --- |
| WASD moves relative to the camera. | The left stick moves relative to the camera. |
| Hold Shift to run. | Hold Run while moving. |
| Hold Space to jump farther. | Hold Jump to jump farther. |
| Drag the scene to look around. | Swipe the scene to look around. |

Select 简体中文 or add `&lang=zh-CN` for Simplified Chinese. 两条路线可以在右上角切换。
山沟前按住奔跑，接近边缘时按住跳跃。两个场景共用同一套角色、镜头和运动规则。

## Data-driven genre template

Use the Balance the Load template in the [genre catalogue](../../templates/README.md) for a data-driven 3D workshop with seeded loads, a first-minute tutorial, and a headless environment.
