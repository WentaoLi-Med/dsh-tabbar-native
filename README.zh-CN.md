# dsh-tabbar-native

[English](README.md) | 简体中文

DeepSeek Harness（DSH）Web UI 的浏览器式会话标签栏：应用顶部每个会话一个标签，点击切换、拖拽排序，
关闭标签不会归档、也不会停止会话。

和那些用 DOM 覆盖层硬贴一条标签带的插件不同，这个是原生会话模型的一层视图：标签直接读原生会话列表和状态存储，
所以切换不重新拉取会话，关闭也从不触碰会话本身。

## 功能

- 每个标签带实时状态点：运行中、等待提问、等待授权、计划待批准、后台完成。
- 点 `+` 立刻出现占位标签，发出首条消息后自动绑定到该会话。
- 标签跨刷新保留（顺序、已关闭集合、当前激活标签）；草稿标签有意不持久化。
- 单击切换、`×` 关闭、中键关闭、拖拽排序。重命名和归档仍在侧栏；标签右键菜单提供关闭、关闭其他、在侧栏定位、归档。
- 打开右侧面板时标签栏会自动收起，也可以从自身工具栏手动隐藏。

## 安装

```sh
dsh plugin --profile web add dsh-tabbar-native
```

或者在「插件 → 发现」里添加本仓库的索引源，再从列表安装（优先用 jsDelivr 镜像，不可达时用 GitHub raw）：

```text
https://cdn.jsdelivr.net/gh/WentaoLi-Med/dsh-tabbar-native@main/index.json
```

备用：`https://raw.githubusercontent.com/WentaoLi-Med/dsh-tabbar-native/main/index.json`

## 兼容性

- DSH `>=0.2.3-alpha.2 <0.4.0-0`。已在 0.2.3-alpha.2、0.2.3-alpha.4 与 0.3.0-rc.4/rc.5 上实测（标签、切换、关闭、刷新恢复、
  草稿换绑、390 px 窄屏、深色主题、卸载）。
- 仅 Web UI。桌面端（`desktop` profile）不支持：未实测，且 `platform` 声明为 `web`。

## 限制

- 标签条通过注入主区 DOM 实现，将来布局大改可能需要跟着更新。
- 草稿标签不持久化：没有会话的草稿在刷新后消失。
- 界面文案只有简体中文和英文两种；没有每个插件的设置项。

## 开发

```sh
npm pack --dry-run   # 检查打包文件清单
node --check client.js
```

发布清单与测试矩阵随插件自带的测试实例维护；每个 DSH 新版本发布后都要重跑同一套冒烟检查，
通过后才放宽支持范围。

## 许可

MIT，见 [LICENSE](LICENSE)。
