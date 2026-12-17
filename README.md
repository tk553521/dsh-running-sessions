# DSH Running Sessions

**集中查看运行中与近期结束的 DSH 对话，识别结束状态，一键跳转并定位左侧工作区。**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

DeepSeek Harness Web UI 插件。适用于同时执行多个对话、追踪刚刚完成的任务，以及查找异常或等待交互的会话。

## 功能

- 左侧栏底部「运行会话」入口，展示默认最近 24 小时范围内的可见会话数量（包含活动与近期终态）。
- 运行结束后仍保留记录，支持最近 **24 小时 / 3 天 / 7 天**。
- 状态筛选：**全部、运行/等待、已结束、异常/受阻**。
- 会话标题、工作目录、会话 ID、更新时间、结束时间与最多 500 字符的原因摘要。
- 点击整行打开对话，同时展开对应工作区并滚动到已选中的会话。
- 中文/英文文本、DSH 主题、键盘操作、折叠侧栏支持。
- 无额外服务器或构建步骤；Host 使用 Zod 校验生命周期投影。

## 1.2.0：近期活动与结束状态

| 显示状态 | 数据依据 |
| --- | --- |
| 运行中 | DSH 当前 running 状态 |
| 等待交互 | DSH 当前 pendingInteraction |
| 已结束 | `turn/end` 的 `completed` 原因 |
| 异常 | `turn/end` 的 `error`，附错误代码/消息摘要 |
| 已取消 | `aborted`，附取消来源 |
| 受阻 | `blocked` |
| 达到 Token 上限 | `max-tokens` |
| 已中断 | `interrupted` |
| 已分叉 | `forked` |
| 已停止（原因待确认） | 有开始记录、当前不运行，但尚无结束记录 |
| 结束原因未知 | 新的或未识别的结束原因 |

**停止运行不等于成功完成。** 插件只在日志明确记录 `completed` 时标记「已结束」。当前运行/等待状态优先于之前的终态；会话再次运行后，不继续显示上次异常摘要。

范围规则：

- 活动会话始终显示，持续时间超过所选窗口也保留。
- 已停止的会话按最近一次生命周期事件时间进入所选窗口。
- 活动会话优先，其余按最近生命周期事件时间倒序。
- 最多展示 **100 个近期非活动会话**，不限制活动会话数量。
- 同一个会话只展示当前/最近一次状态，不逐个列出历史轮次。
- 同一个会话 ID 的重复记录合并为一行。活动记录优先，其次保留最近活动时间。
- 结束时间来自 `turn/end`，不是根据更新时间推测。
- 默认入口计数使用 24 小时范围；弹窗选择其他时间范围后，其计数随范围更新。

## 安装

声明的 DSH 兼容范围为 `>=0.2.2-rc.3 <0.3.0`。1.2.0 的生命周期与侧栏契约依据 **DSH 0.2.2-rc.5** 核实，其他版本未逐一测试。

```bash
git clone https://github.com/tk553521/dsh-running-sessions.git
cd dsh-running-sessions
npm ci --ignore-scripts
```

在 DSH 的 **插件 / Plugins → 添加插件 / Add plugin** 中，以本地目录方式安装该目录，并启用插件。此项目尚未发布到 npm。

本地链接安装依赖该目录及其依赖，请保留；移动或删除目录前先从 DSH 移除插件。

## 使用

1. 点击左侧栏底部 **运行会话**。
2. 默认查看全部活动会话及最近 24 小时的结束记录。
3. 通过状态、时间窗口和标题/目录/ID 搜索筛选。
4. 点击会话整行，打开对话并定位左侧工作区。
5. 按 Escape、点击关闭或弹窗外部可关闭列表。

### 左侧工作区联动

使用现有工作区控件的 `data-row-key`、`aria-expanded` 与 `aria-selected` 语义属性，不修改 DSH 源码和私有状态。定位时会展开侧栏及所属工作区/嵌套祖先，必要时通过原有按钮清除侧栏搜索、展开更多会话。

MutationObserver 最长等待 5 秒。定位完成或组件卸载时清理；用户切换其他会话时取消旧定位。过滤条件、子会话未出现在工作区树、或 DSH DOM 契约变化可能导致定位提示，对话仍已打开。

## 工作原理与数据边界

Host 注册 `dshRunningSessionsLifecycle` 会话摘要投影，从已提交的 `turn/start` / `turn/end` 纯增量折叠生命周期状态。DSH 负责缓存、检查点、冷读取重放和向 Client 发布摘要。

Client 通过 `useSessions` / `useSessionStatus` 使用摘要和实时状态：不自行折叠完整会话日志、不扫描磁盘、不为列表保留每个会话。过期时间用一次性边界定时器处理，不轮询 DSH。

新安装后，历史状态需等待 DSH 发布或重放该会话的投影摘要；摘要缺失的闲置会话不会被猜测为成功完成。检查点可以帮助重启后的恢复，但可见性仍以 Host 实际提供的摘要为准。

只覆盖当前 DSH Host 会话目录，不汇总其他独立 Host。继承自父会话的日志不会被当作子会话自己的活动。插件不修改对话、不取消任务、不调整模型或权限。

错误摘要来自会话日志，可能包含任务相关信息；分享截图时请自行检查内容。

## 开发与测试

```bash
npm ci --ignore-scripts
npm run check
npm test
```

23 项回归测试覆盖活动筛选、实时状态优先级、重复会话 ID 合并、工作区归属、嵌套祖先、日志重放、不同终态、异常后重启、继承隔离、过期窗口、历史上限、投影回退和注册清理。

验证边界：语法及纯逻辑测试已通过。真实浏览器渲染、结束状态推送、键盘焦点、侧栏联动与明暗主题仍需在已认证的 DSH 页面实测；插槽注册不等于这些交互已验证。

```text
dsh-running-sessions/
├── client.js              # UI、近期选择、筛选和侧栏联动
├── index.js               # Host 投影注册
├── lifecycle.js           # 纯日志生命周期折叠
├── cordis.patch.yml       # DSH bundle 注册
├── package.json
├── package-lock.json
├── locale/{en,zh}.json
├── icon.svg
├── test/client.test.cjs
├── test/lifecycle.test.mjs
├── LICENSE
└── README.md
```

## 更新

```bash
git pull --ff-only
npm ci --ignore-scripts
```

更新后重启 DSH，确保 Host 投影和 Client 都加载新模块，再检查插件启用状态。仅修改本地文件不保证当前页面加载新版。

## 反馈与贡献

欢迎提交 [Issues](https://github.com/tk553521/dsh-running-sessions/issues) 或 Pull Request。报告问题时提供 DSH 版本、复现步骤及预期/实际结果；发布日志或截图前移除私人内容。

## 开源协议

[MIT License](LICENSE) © 2026 tk553521。

---

## English

**Live and recently ended DSH conversations, with reliable outcomes and one-click sidebar navigation.**

Version 1.2.0 keeps recent terminal records for 24 hours, 3 days or 7 days. Active conversations never expire from the list; up to 100 inactive records are shown. Filter by active, ended or error/blocked state, or search titles, directories and IDs.

Terminal states come from committed DSH `turn/end` reasons: completed, error, cancelled, blocked, token limit, interrupted and forked. A stopped running flag alone is never called successful completion. A new running turn overrides the previous outcome. A session shows its latest state, not an entry per historical turn.

Duplicate records with the same session ID merge into one row. An active record wins. Otherwise, the record with the latest activity time wins.

The Host uses an incremental lifecycle projection with Zod validation. DSH owns checkpointing, replay and summary delivery. The Client does not load every session or poll DSH. Historical outcomes become visible once DSH publishes the relevant projection summary.

### Install / update

```bash
git clone https://github.com/tk553521/dsh-running-sessions.git
cd dsh-running-sessions
npm ci --ignore-scripts
```

Install and enable the local directory through DSH **Plugins → Add plugin**. Keep the directory and dependencies. This package is not published to npm. Restart DSH after upgrades.

Declared compatibility: `>=0.2.2-rc.3 <0.3.0`; lifecycle and sidebar contracts were checked against **0.2.2-rc.5**. Real-browser rendering, pushed status transitions and sidebar interactions still require verification in an authenticated DSH page.

### Development

```bash
npm run check
npm test
```

23 regression tests. Licensed under [MIT](LICENSE) © 2026 tk553521.
