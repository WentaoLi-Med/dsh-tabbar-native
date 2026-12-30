# dsh-tabbar-native

[English](README.md) | 简体中文

DeepSeek Harness（DSH）Web UI 的浏览器式会话标签栏：应用顶部每个会话一个标签，点击切换、拖拽排序，
关闭标签不会归档、也不会停止会话。

![会话标签栏：DSH Web UI 顶部三个标签](https://cdn.jsdelivr.net/gh/WentaoLi-Med/dsh-tabbar-native@main/docs/screenshots/light.png)

标签条以一行动态插入到会话栏顶部，自己占位而不覆盖正文。它是 DSH 原生会话存储的一层视图：标签集合跟随原生
会话列表，激活标签跟随当前会话；切换时保持原生会话驻留、不重新拉取对话记录；关闭标签从不触碰会话本身。

## 功能

- 每个标签带实时状态点：运行中、等待提问、等待授权、计划待批准、后台完成。
- 点 `+` 立刻出现占位标签，发出首条消息后自动绑定到该会话。
- 标签跨刷新保留（顺序、已关闭集合、当前激活标签、显示开关）；草稿标签有意不持久化。
- 单击切换、`×` 或中键关闭、拖拽排序。标签右键菜单提供关闭、关闭其他、复制会话 ID、在侧栏定位、归档。
  `Ctrl/Cmd+Shift+T` 恢复最近关闭的标签。
- 标签条右侧有 Plugins、任务板、日程、记忆面板的快捷按钮和侧栏开关；对应的面板或插件不存在时按钮不生效。
- 打开右侧面板时标签条自动收起。要关闭（或重新打开）标签条，使用侧栏底部的开关按钮。

## 安装

```sh
dsh plugin --profile web add dsh-tabbar-native
```

或者在「插件 → 发现」里添加本仓库的索引源，再从列表安装（优先用 jsDelivr 镜像，不可达时用 GitHub raw）：

```text
https://cdn.jsdelivr.net/gh/WentaoLi-Med/dsh-tabbar-native@main/index.json
```

备用：`https://raw.githubusercontent.com/WentaoLi-Med/dsh-tabbar-native/main/index.json`

## 卸载

```sh
dsh plugin --profile web remove dsh-tabbar-native
```

移除包的同时也会从 profile 的 bundle 列表里移除该行。安装、禁用或卸载标签栏都不会改动任何会话、对话记录或侧栏状态。

## 兼容性

- DSH `>=0.3.0-rc.5 <0.5.0-0`。0.3.0-rc.5 于 2026-12-25 在全新 profile 上从 npm 安装后实测（挂载、标签、
  关闭/恢复、刷新、隐藏开关、深色主题、390 px、卸载）。0.4.0-rc.2 于 2026-12-29 在隔离 profile 复测
  （挂载、版本号、打开/切换标签、UI 冒烟，无控制台或页面错误）。
- 仅 Web UI。桌面端（`desktop` profile）不支持：未实测，且 `platform` 声明为 `web`。

## 限制

- 标签条通过注入会话栏 DOM 实现，将来 DSH 布局大改可能需要跟着更新。
- 草稿标签不持久化：没有会话的草稿在刷新后消失。
- 界面文案只有简体中文和英文两种；没有每个插件的设置项。

## 反馈

问题和新想法都欢迎提：<https://github.com/WentaoLi-Med/dsh-tabbar-native/issues/new/choose>

Bug、DSH 兼容问题和功能需求各有模板；提的时候带上 DSH 版本（`dsh --version`）和复现步骤，通常就足够定位和修好了。
下一版改什么，由真实使用中报上来的问题决定。

## 开发

```sh
node --check client.js
node scripts/validate.mjs   # 校验 manifest / index.json / 版本号一致
npm pack --dry-run          # 检查打包文件清单
```

测试矩阵与发布清单见 [TESTING.md](TESTING.md)；每次 push 和 PR 都会由 GitHub Actions 跑语法与 manifest 检查。

## 许可

MIT，见 [LICENSE](LICENSE)。
