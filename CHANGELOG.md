# Changelog

本项目的所有重要版本演进、客户端漂移适配、汉化扩充、macOS 专属精简与安全加固均记录于此文件。

---

## [v6.3.16-macos-slim] - 2026-12-12

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity **`2.40.0+`** / `2.39.x` / `2.38.x` / `2.37.x` / `2.36.x` / `2.35.x` / `2.34.0+` 及 macOS Insiders `1.0.20261208+`）  
> **变更定位**：同步上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) **`v6.3.11` ~ `v6.3.16`**（`bc32b75` ~ `3c52b45`，10 个提交 / 6 个版本）全部 macOS 适用更新，并完整保留 PR #13 精简低内存架构与安全红线（主动跳过仅服务已移除在线热升级器的 **`v6.3.13`** 及全部 Windows / Linux / Amark 专属代码）。

### Added & Fixed（零 `:has()` 与 O(1) PDF 性能根治 + `agy` 流式解析与按消耗智能刷新 + `2.40.0` 右键透传 + `4,391` 条零冲突词典）
- **彻底清零全表 `:has()` 与 `THEME_ONLY_CSS` 位置伪类，落地 O(1) 分层 PDF 预览隔离（`src/styles/` / `src/runtime/` / `scripts/build.mjs` / `core/daemon.mjs`，同步上游 `v6.3.11` ~ `v6.3.12` / #84 / #86 / PR #87）**：
  - **永久构建门禁与零 `:has()` / 零位置伪类**：`scripts/build.mjs` 新增永久硬门禁，禁止编译后 `core/theme.css` 出现任何活跃 `:has()`，并禁止 `THEME_ONLY_CSS` 出现 `:nth-*(...)` 或 `:empty` 位置失效伪类；移除 `.pdf-sdk-root` 字体变量覆写与 `:not([data-markdown-root] *)` 祖先回溯，拆分 `#antigravity\.agentSidePanelInputBox` 与 `.surface-composer` 提升 Blink Bloom 过滤 O(1) 拒绝率；
  - **以零开销属性同步替代全部 5 类 `:has()`**：通过 `@keyframes ag-composer-host-probe` / `ag-composer-shelf-probe` / `ag-mono-icon-probe` 与作用域观察器实时维护 `data-ag-composer-tray`、`data-ag-closed-shelf-wrap`、`data-ag-slash-wrap-row`、`data-ag-ctx-open`、`data-has-copy-btn` 与 `data-ag-mono-icon="token-analytics"`（仅限 Token 统计，零 Amark）；
  - **统一 O(1) 分层 `isPdfSubtree` 与 `pdfSentinelObs`**：`00-bootstrap.js` 新增双层 `WeakMap` 缓存（正/负命中 0 次 `closest()`）与大 `<canvas>` 预览容器自动识别/失活，`02-stylesheets.js` / `03-host-guards.js` / `05-settings-switcher.js` / `06-metrics-pill.js` / `07-i18n-engine.js` / `08b-sidebar-quota.js` 全部接入 O(1) PDF 短路（2,000+ PDF 文本节点滚动零全表扫描、0 次 canvas 遍历、0 次强制布局），`core/daemon.mjs` 自动将 10 个 PDF 选择器追加至旧配置 `excludeI18n` 迁移。
- **官方 `agy usage --json` 流式提前返回、90s 会话级冷启动水合与默认关闭的「按消耗自动刷新」（`plugins/chuanban-token-analytics/sidecars/token_analytics/quota_cli.mjs` / `core/daemon.mjs` / `src/runtime/{00-bootstrap,05-settings-switcher,08b-sidebar-quota}.js` / `src/styles/05-sidebar-quota.css`，同步上游 `v6.3.14` ~ `v6.3.15` / PR #85 / #82 / #83 / #91）**：
  - **macOS 流式 `spawn` + `StringDecoder` + 单实例收尾互斥锁**：Sidecar 与守护进程均从阻塞 `execFile` 升级为流式 `spawn` + `StringDecoder`（防多字节 UTF-8 切分乱码）+ `AGY_CLI_DISABLE_AUTO_UPDATE: "true"`：收到首个完整 `SUCCESS` JSON 即刻返回并让子进程在后台 `6.5s` 宽限期内自然退场（超时后 `SIGTERM` → `1.5s` `SIGKILL` 升级回收，并发调用经单实例 drain guard 串行化防止僵死进程堆积；纯 POSIX/macOS 实现，零 `cmd.exe`/`taskkill`）；
  - **会话级 90s 冷启动水合（与智能刷新解耦，#91）**：仅当用户主动开启 `modules.quotaBar: true` 且窗口前台可见、缓存为空或超过 `90s` 时，在 `2.5s` 防抖后自动拉取 1 次初始配额（多开窗口共享缓存不重复拉取，客户端退出或无宿主目标持续 `5s` 后自动重置会话状态）；
  - **默认关闭的「按消耗自动刷新（`quotaBarSmartRefresh: false`）」用量蓄水池**：开启后基于本地 SQLite `gen_metadata` 增量监控等效消耗（`5×输出 + 1×新增输入 + 0.1×缓存 ≥ 60,000` 或调用 `≥ 8` 次），叠加密集生成期 `8s` 静默防抖、`180s` 全局冷却、配额重置线（`resetSec + 5s`）满血刷新与前台可见性挂起，并支持三语文案、外观设置开关、损坏/只读配置安全回滚及 `modules.metrics: false` 下的按需 `node:sqlite` 懒加载独立运行。
- **全面适配 Antigravity `2.40.0`、零冲突词典扩充至 `4,391` 条与 `doctor` 独立 `i18n` 诊断段（`src/i18n/base-zh-CN.json` / `src/runtime/{00-bootstrap,07-i18n-engine,08-context-menu}.js` / `core/daemon.mjs` / `install.mjs`，同步上游 `v6.3.16` / #89 / #94）**：
  - **`2.40.0` 右键菜单无损透传与免翻漂移**：`08-context-menu.js` 调整 `Shift + 右键` 与 13 项 `PASS_THROUGH_SEL`（编辑器、终端、树形栏等）逻辑为关闭自绘浮窗后直接 `return`，不再调用 `preventDefault()` / `stopImmediatePropagation()`，恢复 Antigravity `2.40.0` Electron 原生菜单与 Monaco/xterm 右键菜单；同步将 `2.40.0` 新增 `[data-testid="sidebar-agent-row-provisioning-status"]` 纳入四端免翻隔离；
  - **词典翻倍精校至 `4,391` 条（0 大小写碰撞，#89 / #94）**：同步上游扩充词库（4,370 基础词条 + 21 增量词条 = `4,391` 条，修正遥测隐私文案并剔除错位/品牌词陷阱），新增 `CONTROL_SCOPED_SHORT_WORDS` 控件作用域短词守卫；新增 Issue #89 全部 9 类 React 分段权限按钮（`#text + <strong> + #text`）零 DOM 改写无损翻译与还原、权限/项目/侧栏状态动态模板以及 `More options for <name>` / `Open Subagent:` 属性规则；
  - **`install.mjs doctor` 独立 `i18n` 体检段**：`inspectLiveWindow` 新增 `i18nObserverActive` 探针，`doctor` 新增 `i18n` 诊断段精准区分 `active`、`disabled_by_user`、`english_edition`、`window_not_running`、`daemon_not_injected` 与 `dict_empty_or_observer_stopped`；同步补充 5 套自动化验证脚本（总计 15 套全绿通过）。
- **安全与生命周期深度加固（9 项高/中危边界闭环，见 `scripts/verify-security-and-lifecycle-hardening.mjs`）**：
  - **安装与回滚完整性闭环（Fail-Closed）**：`install.mjs install` 不再原地重算覆写源码 `core/manifest.json`，改为先严格校验源端 4 文件 SHA-256 及拷贝后目标完整性；`install.mjs rollback` 通过共享 `verifyCoreDirIntegrity()` 拒绝缺失核心文件或 SHA-256 失配的残缺备份，并采用暂存目录原子切换与失败自动复原；
  - **升级尊重 LaunchAgent 关闭态 & 卸载精准还原**：`install --no-service` 持久化 `serviceMode: "manual"`，正常注册持久化 `serviceMode: "launchagent"` 并维护 `.cache/install-state.json` 在役安装标记（区分「在役升级手动删 plist」与「直接克隆首次安装 / 卸载后重装」），显式 `--register-service` 时自动执行 `launchctl enable` 自愈禁用态；`runUninstall()` 先执行免写 `user/config.json` 的 `daemon.mjs --cleanup-only` 即时卸载实机样式，再精准回滚 `argv.json` 调试端口（兼容行尾/块级 JSONC 注释与次行注释）并清空 `.cache/`；
  - **损坏配置 Fail-Safe 与只读目录保护**：`core/daemon.mjs`（`readUserConfigStrict`）、`install.mjs`（`runInstall` / `doctor`）在既有 `user/config.json` 解析失败或 `--cleanup-only` 时自动进入安全关闭态（`enabled=false`、`metrics=false`、`quotaBar=false`、`cdpAutoRelaunch=false`、`quotaBarSmartRefresh=false` 且跳过加载 `node:sqlite`），绝不静默恢复默认开启或触发客户端重启/宿主配置写入；全部 7 个配置持久化函数、`CACHE_DIR`、`tightenPermissions()` 与 `runInstall()` / 旧配额清理全面遵守只读 `user/` 目录保护（未变更配置跳过落盘，只读目录遇 `EACCES`/`EPERM`/`EROFS` 告警继续不中断）；
  - **CDP 来源与主帧上下文强校验、禁用零重注与图标配置统一**：`isAllowedOrigin()` 在守护进程与安装器双方改为严格 URL 协议/主机/端口/路径边界解析（阻断 `http://localhost.evil.com`、`http://localhost@evil.com` 与非标准分隔符绕过），`attachTarget()` 解耦 `Page.getFrameTree` 与 `!pageEnabled` 并以 `Map` 缓存活跃默认/隔离上下文，确保 `Runtime.enable` 先行或冷启动 `pendingProbe` 下 `mainDefaultContextId` 与 `preloadIsolatedContextId` 均精确就绪，所有 `Runtime.bindingCalled` 实施 Fail-Closed 强校验；`checkAndInject()` 在禁用态核对 `PATCH_VERSION + '-disabled'` 消除每 15s 反复下发完整清理脚本问题；`tokenIconStyle` 在安装器/守护进程/运行时统一规范值 `"color"` 并兼容旧别名 `"original"`。

### Skipped & Security（保持 macOS 精简低内存与安全边界）
- **显式跳过上游 `v6.3.13`（PR #88 `resolveUpgradeNodeExecPath`）**：该改动仅服务于 `core/daemon.mjs` 的在线热升级器 `runHotUpgrade`，本仓库已在 `v6.3.10-macos-slim`（PR #13）彻底移除在线自更新子系统；LaunchAgent 持久 Node 路径解析已由本仓 `install.mjs` 内置的 `resolveStableNodeExecPath()`（含严格 `realpathSync` 校验）完整覆盖。
- **严守 macOS-only、零 Amark 与运行时低内存安全基线**：持续零引入 Windows / Linux / WSL2 / `taskkill` / `cmd.exe` / Amark / `user/custom.js` / 私有配额 RPC 代码；保留 `core/manifest.json` Fail-Closed SHA-256（`version: "6.3.16"`, `platform: "darwin"`）、`0700`/`0600` 属主独占权限（持久化写入与权限收紧均尊重用户只读 `user/` 目录锁定不强改写权限）、`--no-service` 无常驻模式（升级自动延续）、按需裁剪与懒加载 `node:sqlite` 内存优化，以及 Antigravity 原生划词浮窗（`引用 ⌘L | 支线提问 ⌘E`）。

---

## [v6.3.10-macos-slim] - 2026-12-09

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity **`2.39.0+`** ~ `2.34.0+` 及 macOS Insiders `1.0.20261208+`）  
> **变更定位**：仓库代码精简与运行时内存占用深度优化（完整保留全部 8 套 SSoT 主题、多源字体下载器、2,438 条汉化、Token 统计 Sidecar、底栏指标胶囊、自定义右键菜单、默认关闭的官方 CLI 侧栏配额卡片、LaunchAgent LWCR 自愈与全部安全加固红线；同时确认 Antigravity 划词浮窗 `引用 ⌘L | 支线提问 ⌘E` 为官方客户端原生能力，本补丁仅作中文翻译予以保留）。

### Slimmed & Optimized（代码瘦身 `-11,190` 行 · 运行时载荷与内存全面减负）
- **移除在线自更新与发行打包子系统（更新统一走 `git pull && node install.mjs install`）**：
  - 彻底移除 `install.mjs upgrade`、`install.mjs pack`、后台 24h 在线更新检测与定时轮询、`__agUpdateAction` CDP 绑定、外观设置页版本更新行/抽屉/红点（`src/runtime/05-settings-switcher.js` / `src/styles/03-settings-widgets.css` / `00-bootstrap.js` / `04-preset-state.js` / `user/config.json`）、以及 `scripts/verify-step4-upgrade.mjs` 与 `scripts/verify-insiders-update.mjs`；
  - 清理 `src/runtime/08-context-menu.js` 中 `v6.3.8` 后已无任何调用方的死代码 `openTokenAnalyticsInAuxPane`（保留旧版 `#ag-token-analytics-nav-btn` 清理）；
  - 核心文件瘦身：`install.mjs` **`-30.5%`**（`5,808 → 4,037` 行）、`core/runtime.js` **`-22.6%`**（`620.5 → 480.2 KB`）、`core/daemon.mjs` **`-18.2%`**（`8,699 → 7,115` 行）、仓库追踪代码总计净减 **`11,190` 行**。
- **构建期预编译与无损压缩（`scripts/lib-css-optimize.mjs` / `scripts/build.mjs`）**：
  - 将原先常驻在 `core/daemon.mjs` 运行期执行的 `optimizeCssForBlinkBuckets()`（~555 行）整体前移至构建期，并叠加保留全部 `/* __AG_* */` 哨兵且避免误插空白的无损 CSS 压缩器，消除守护进程启动/重载时的 CSS 解析 CPU 与堆峰值；
  - `core/i18n.json` 改为紧凑 JSON 输出（`150.8 → 141.2 KB`，`-6.3%`）；`scripts/build.mjs` 新增模板字符串与正则字面量安全的 `compactRuntimeJs()` 剥离缩进与纯注释行并经 `vm.Script` 双重校验。
- **渲染进程、守护进程与 Sidecar 运行时内存占用优化与热切换加固**：
  - **按模块开关与目标类型动态裁剪注入载荷**：`core/daemon.mjs` 在默认 `modules.quotaBar: false` 时直接剥离 `08b-sidebar-quota.js` 与 `05-sidebar-quota.css`（外观界面实时开启时经 `cachedBundleQuotaBar` 状态追踪自动重建并热重注，零重启生效；同时修复外观页开关回调对 `MODULES` 闭包的陈旧引用，连续多次热切绝不卡死）；`modules.metrics: false` 时剥离 `06-metrics-pill.js` 并以 `sqliteLoadState = 'idle'` 延迟跳过 `node:sqlite`（不影响 `tokenAnalytics`，热开启 `metrics: true` 时在 `sync()` 内按需动态加载并自动重建）；Swarm 子 `iframe` 切掉 `/* __AG_WIDGETS_CSS_START__ */` 之后的全部组件 CSS 并剥离 5 个主窗专属 JS 模块（`data-ag-page-type="plugin"` 与 `perfShield` `data-ag-window-hidden` 监听前移至 `02-stylesheets.js`，确保裁剪 `06-metrics-pill.js` 后 Swarm 排版与后台省电仍 100% 生效；热关闭 `metrics` 时完整清理 `__ag_metrics_route_watcher` 定时器与全部全局闭包钩子）；
  - **实测单窗口/子帧注入载荷缩减**：默认主窗口 **`939.4 → 641.0 KB（-31.8%）`**，关闭底栏指标主窗口 **`-37.4%`**，每个 Swarm 子 `iframe` **`865.3 → 437.1 KB（-49.5%）`**；
  - **渲染进程 V8 闭包与字典内存释放**：`src/runtime/02-stylesheets.js` 在 `<style>` 挂载后于 IIFE 内立即置空 `boot.cssText` 与 `boot.customCss`，不再在顶层闭包中常驻 ~150 KB+ 样式源码；`src/runtime/07-i18n-engine.js` 复制词典后立即释放 `boot.i18nDict = null`，并将 `DICT_APOS` 与 `DICT_CI` 二级索引改为首次精确命中失败时按需懒构建；
  - **守护进程常驻堆收敛（`-64.5%`）**：`cachedIframeInjectScript` 改为按需调用 `getIframeInjectScript()` 懒构建（manifest 异常时 fail-closed 拒注空壳），在 `attachingTargetIds.size === 0` 且无 Swarm `iframe` 附着时自动释放（0 iframe 稳态缓存脚本 **`1,804.4 → 641.0 KB`**）；`MAX_METRICS_CACHE_SIZE` 由 `30` 收紧至 `10`，客户端关闭或禁用 `metrics` 时自动清空会话缓存；
  - **Token 统计 Sidecar 空闲内存回收**：`sqlite_reader.mjs` 导出 `evictIdleMemoryCaches()`，`main.mjs` 在 `/api/analytics` 空闲 `120s` 后经 `.unref()` 定时器自动释放内存中的 `dbCache` 与 `summariesCache`（保留 `.cache/sidecar-token-analytics-index.json` 磁盘索引，再次打开 ~5 ms 极速重载）。

---

## [v6.3.10-macos-hardened] - 2026-12-08

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity **`2.39.0+`** / `2.38.x` / `2.37.x` / `2.36.x` / `2.35.x` / `2.34.0+` 及 macOS Insiders `1.0.20261208+`，`minInsidersBuild: "20261101000000"`）  
> **变更定位**：同步上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) **`v6.3.4` ~ `v6.3.10`**（`fe9292d` ~ `bc32b75`，9 个提交）全部 macOS 适用与跨平台更新（完整保留 macOS-only 精简架构、零 `custom.js`、零 Amark 与运行时安全加固；上游 **`v6.3.6`（#75）已 100% 彻底移除 React Fiber 与私有配额 RPC `retrieveUserQuotaSummary` 改由官方公开 `agy usage --json` CLI 驱动**，侧栏实时配额卡片现已合规纳入且保持 `modules.quotaBar: false` 默认关闭；直接忽略全部 Windows / Linux / Amark 专属代码）

### Added & Fixed（Antigravity `2.39.0+` / Insiders 全链路适配 + LaunchAgent LWCR 自愈 + 合规 CLI 侧栏配额卡片 + 插件设置分区 + Token Sidecar 实时主题联动 + `2,438` 条词典）
- **全面适配 Antigravity `2.39.0+` / Insiders 与 `2,438` 条零冲突词典（`src/i18n/base-zh-CN.json` / `src/runtime/00-bootstrap.js` / `02-stylesheets.js` / `07-i18n-engine.js` / `08-context-menu.js` / `src/styles/01-typography-and-surfaces.css` / `02-composer-and-perf.css`，同步上游 `v6.3.4` ~ `v6.3.10` / #74 / #78）**：
  - **`2.39.0+` / Insiders 漂移修复**：将新标签页按钮兜底选择器升级为大小写不敏感 `button[aria-label*="New tab" i]`；在 `00-bootstrap.js`、`07-i18n-engine.js` 与 `core/daemon.mjs` 配置迁移中同步将 4 个新增动态文本属性（`sidebar-agent-row-summary`、`conversation-hover-card-machine-name`、`mobile-deployment-name`、`breadcrumb-collapsible-label`）及 3 项新增设置行纳入免翻隔离；
  - **词典零冲突扩充至 `2,438` 条（`+28` 条，0 大小写碰撞）**：补齐/重译 `/` 斜杠命令词条（#74，重译 3 条 + 新增 8 条）、Project / SSH 管理词条（#78，6 条）以及 `2.39+` / Insiders 新增与改写界面文案（`AI Credits`、`Guided model selection`、`Wake now`、`Relaunch`、`API Keys` 等 14 条）；
  - **`/` 斜杠命令双行折行、内凹槽光影与原版字体栈补齐**：`02-stylesheets.js` + `02-composer-and-perf.css` 为 `/` 斜杠命令候选菜单启用清晰双行描述折行（#74）并新增内凹槽（Recessed Well Bevel）光影细节；`native` 原版配色模式 `--editor-font-family` 补齐 `Google Sans Code` 与 `PingFang SC`，并为胶囊/悬停卡/右键头补齐 CJK 回退字体栈。
- **外观界面「插件设置」绿框分区、单色 Token 图标与底栏配额按钮开关（`src/runtime/05-settings-switcher.js` / `06-metrics-pill.js` / `08-context-menu.js` / `src/styles/03-settings-widgets.css` / `04-metrics-and-ctxmenu.css` / `core/daemon.mjs`，同步上游 `v6.3.5` ~ `v6.3.8` / #76）**：
  - **统一收纳「插件设置 / Plugin Settings」绿框容器**：在「系统设置 → 外观界面」底部新增独立绿框分组，统一承接 **Token 统计图标样式（`tokenIconStyle`: `"monochrome"` 单色线条 / `"original"` 原色多彩，默认 `"monochrome"`，Issue #76）**、**底栏配额按钮开关（`modules.metricsOfficialBtn`，默认 `true`）**、**侧栏配额卡片开关（`modules.quotaBar`，默认 `false`）** 与底部版本/热升级行；所有开关均经 CDP 绑定通过 `0600` 原子写入落盘 `user/config.json` 并实时广播至所有窗口；
  - **精简导航入口与胶囊触感微调**：移除设置导航栏早期冗余的 `Token 统计 ↗` 注入按钮及 450ms 轮询（保留 Antigravity 左侧扩展栏原生图标，热重载自动清理旧 `#ag-token-analytics-nav-btn`）；底栏融合胶囊支持通过 `modules.metricsOfficialBtn` 动态显隐官方配额按钮，新增悬停/按压/展开态触感反馈，并移除上下文条高水位红黄覆写色保持界面克制一致。
- **合规重构后的「侧栏实时配额卡片」（默认关闭 `modules.quotaBar: false` · `src/runtime/08b-sidebar-quota.js` / `src/styles/05-sidebar-quota.css` / `core/daemon.mjs` / `install.mjs`，同步上游 `v6.3.6` #75 / `v6.3.8` ~ `v6.3.10` #80 / #81）**：
  - **100% 剔除私有配额 RPC，全面改由官方公开 CLI `agy usage --json` 驱动（#75）**：上游 `v6.3.6` 彻底移除了早先 `v6.3.2` 遍历 React Fiber 树与调用内部 `cloudCodeService.retrieveUserQuotaSummary` / `authService` 的不合规路径，改由守护进程经无 Shell `execFile` 调用官方公开命令 `agy usage --json`（经 CDP 绑定 `__agQueryOfficialQuota` 回传，仅手动点击/悬停卡片触发，`15s`/`30s` 冷却防抖，零后台轮询）；本仓在逐行安全审计后合规纳入并默认保持关闭（可在外观界面「插件设置」一键启用）；
  - **2.39+ 侧栏行容器自适应、Card Fade 视觉修复与旧 CSS 试验块安全清理（#80 / #81）**：自动跳过 `2.39+` / Insiders `flex items-center min-w-0` 水平包裹层挂载至外层垂直 `flex-col` 容器（支持热升级迁移与 `ResizeObserver` 窄栏紧凑模式）；补全卡片悬停光脊与按压态选择器特异性守卫（F-W6310-2）；`install` 自动以 `0700`/`0600` 备份并清理 `user/custom.css` 中早期遗留的旧配额试验块，守护进程同步在内存中静默过滤防冲突（仅作用于 `user/custom.css`，完整保留用户自写 CSS，零裸 `log()` 调用）。
- **根治「Token 统计」Sidecar 连续切换主题失效与内联样式污染（`plugins/chuanban-token-analytics/sidecars/token_analytics/{app.js,styles.css,quota_cli.mjs}` / `src/runtime/04-preset-state.js` / `00-bootstrap.js`，同步上游 `v6.3.4` ~ `v6.3.8` / #71）**：
  - 完整升级 Sidecar 色彩解析器支持 CSS Color 4 `oklch()` / `oklab()` / `lab()` / `lch()` / `color()` 与 Canvas 亮度计算，在 `styles.css` 补全 `[data-theme="dark"]` 兜底表面色令牌与 `html, body` `!important` 覆盖保护；
  - 宿主通过私有消息 `ag-sidecar-theme` 与晚挂载握手 `ag-sidecar-theme-request` 在昼夜切换、同极性预设切换及 `enabled: false` 卸载复位时实时推送并清理变量（严格校验 `event.source === window.parent`、拦截 `url(...)` 与零透明值且不触发官方 `/preload.js` 报错）；`quota_cli.mjs` 补充 `stdoutIsJson` 守卫与额外 `cli_outdated` 识别短语。
- **macOS LaunchAgent LWCR / `78: EX_CONFIG` 自动自愈与重启前目标预检（`install.mjs`，同步上游 `v6.3.9` #79）**：
  - 针对 Homebrew 就地升级 `node` 后软链二进制签名变更导致 launchd 缓存 LWCR cdhash 失效（`spawn failed` / `last exit code = 78: EX_CONFIG` / `needs LWCR update`）且 `kickstart -k` 无法恢复的顽疾，新增 `parseDarwinLaunchctlPrint()`、`ensureDarwinLaunchAgentRunning()` 与 `inspectDarwinLaunchAgent()`：在 `registerSystemService()` 与 `runRollback()` 中确认进程真正存活（废弃 `.loaded` 假阳性兜底），一旦探测到失效自动执行 `bootout` → `bootstrap` 自愈；`doctor` 新增 `launchAgent` 诊断段并在 `spawnFailed` 时如实报错并给出修复命令；
  - `executeClientRelaunchCore()` 将目标 `.app` 解析与存在性预检前移至停进程之前，防止目标缺失时误杀运行中的 Antigravity；同步新增 5 套自动化回归校验脚本（`verify-darwin-launchagent.mjs`、`verify-insiders-239-drift.mjs`、`verify-legacy-quota-cleanup.mjs`、`verify-sidebar-quota-mount.mjs`、`verify-token-analytics-theme-sync.mjs`）。

### Security & Ignored（严守 macOS-only、零 Amark 与运行时安全红线）
- **侧栏配额卡片合规性闭环**：确认 `src/runtime/08b-sidebar-quota.js` 与 `core/daemon.mjs` 100% 不含 `retrieveUserQuotaSummary` / `cloudCodeService` / `authService` / React Fiber 配额窃取，仅在用户主动开启 `modules.quotaBar: true` 并手动点击/悬停时通过无 Shell `execFile` 调用官方公开 `agy usage --json` CLI；额外清理了上游遗留的死代码 `normalizeAccountInfo` 及注释中对 `user/custom.js` 的描述。
- **严格排除全部 Windows / Linux / Amark 专属代码并保持安全基线**：直接忽略上游 `v6.3.4` ~ `v6.3.10` 中全部 Windows / Win32 变更（#70 自定义盘符 `Antigravity.exe` 发现、`--app-exe`、`WIN32_HOST_EXE_*`、`patchWin32TokenSidecarCommand`、`verify-win32-host-exe.mjs` 等）与全部 Amark 变更（图标样式、`_host_theme_state.json`、`SKILL.md` Amark 引导与自动发送桥接）；持续保持 Fail-Closed `core/manifest.json` SHA-256 强校验（`version: "6.3.10"`, `platform: "darwin"`, `minInsidersBuild: "20261101000000"`）、本仓 GitHub Releases 隔离热升级、零 `user/custom.js` / `new Function` / `window.__AG_PATCH_CTX__`、`0700`/`0600` 属主独占权限收敛与 `--no-service` 无常驻模式。

---

## [v6.3.3-macos-hardened] - 2026-12-04

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity **`2.38.0+`** / `2.37.0+` / `2.36.0+` / `2.35.x` / `2.34.0+` 及 macOS Insiders `1.0.20261101+`，`minInsidersBuild: "20261101000000"`）  
> **变更定位**：同步上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) **`v6.2.2` ~ `v6.3.3`**（`e5dadbc` ~ `fe9292d`，27 个提交）全部 macOS 适用与跨平台更新（完整保留 macOS-only 精简架构、零 `custom.js` 与运行时安全加固；依据「坚决不加入任何调用私有配额接口、自动发送消息/操控对话流」核心安全红线，**主动排除上游 `v6.3.2` 通过 React Fiber 调用 `cloudCodeService.retrieveUserQuotaSummary` 私有 RPC 的左下角侧栏配额卡片 `08b-sidebar-quota.js` 与 Amark 对话流桥接**，并直接忽略全部 Windows / Linux 专属代码）

### Added & Fixed（Antigravity `2.38.0` 全链路适配 + 底栏融合胶囊与官方配额弹窗桥接 + `2,410` 条零冲突词典）
- **全面适配 Antigravity `2.38.0` 并修复飘雪遮挡、PDF 侧栏卡顿、后台流光晃动与右键复制换行（`src/styles/` / `src/runtime/` / `src/i18n/base-zh-CN.json`，同步上游 `v6.3.0` / `v6.3.3` / #61 / #64 / #65 / #69）**：
  - **修复 `2.38.0` 冬季飘雪彩蛋层遮挡输入框（#64）**：为 5 条输入框顶栏托盘与顶部控件选择器追加 `:not(:where([data-testid^="holiday-"], .pointer-events-none.absolute.inset-0))`，避免 `holiday-snow-overlay` 被误涂实色盖住输入框或削平圆角；
  - **根治侧栏 PDF（`.pdf-sdk-root`）打开卡顿（#61）**：移除 `body` 根级 `:not(:has([data-plugin-theme-wallpaper="chat"]))` 改为由 `01-theme-bridge.js` 同步普通属性 `body[data-ag-has-chat-wallpaper="1"]`（辅以零开销 `@keyframes ag-chat-wp-probe` 哨兵与 `yield` 模式路由卸载同步），消除全文档 `:has()` 失效风暴并将 `.pdf-sdk-root` 纳入免翻隔离；
  - **修复切后台三层流光标题晃动与右键复制代码多余换行空格（#65 / #69）**：在 `data-ag-window-hidden="1"` 隐藏态暂停规则中同步补齐 `.shimmer-text-mask` 与 `2.38.0` 新增中间层 `.shimmer-text-track`；右键复制选中文本优先走原生 `document.execCommand('copy')`（失败再回退 `copyText`）；修复模型选择器思考强度汉化呼吸间距；
  - **补齐 `2.38.0` 汉化与防误译白名单（总词典 `2,410` 条，`+18` 条）**：新增 `[data-testid="context-usage-panel"]` 与 `[data-testid="banked-resets-*"]` 作用域精准汉化（修正 `Conversation` 误译为 `对话上下文`、`Free` → `剩余可用`、`% used` → `% 已用`），补齐 `Seasonal touches` / `Banked Resets` / `Hide name and email` / 自动化 `Runs in` 等 18 条词条，并将 7 个 `2.38.0` 用户路径/URI/命令 `data-testid` 纳入免翻隔离。
- **输入框底栏融合胶囊、无干扰绿阶数字与原生官方配额弹窗桥接（`core/daemon.mjs` / `install.mjs` / `src/runtime/06-metrics-pill.js` / `src/styles/04-metrics-and-ctxmenu.css`，同步上游 `v6.3.0` ~ `v6.3.3`）**：
  - **单一融合胶囊 + 上下文三段拆解条 + 点击唤起原生官方配额弹窗**：底栏胶囊精简为 `{tok/s} · {已用}/{上限} [○]`（自动省略重复 `k` 单位，右侧圆环紧邻发送区，`step_type = 23` 压缩后附 `已压 / Cmp` 徽标），数字采用浅绿→中绿→深绿无干扰渐进色阶；悬停弹出**上下文窗口三段拆解条**（`指令与工具` / `对话上下文` / `剩余可用`）与缓存/速度/耗时卡片；左键点击胶囊则将零占位官方 `[data-testid="context-usage-indicator"]` 锚点对齐至胶囊中心并透传唤起 Antigravity 原生配额弹窗（按输入框粒度 `data-ag-pill-visible="1"` 接管，Remote SSH 与空白新对话自动退让保留原生底栏）；
  - **默认安全开启宿主官方上下文与配额指示器（`ensureHostContextUsageIndicatorDefault`）**：`install` 时仅当 `~/.gemini/config/config.json` 未设置 `userSettings.contextUsageIndicatorEnabled` 时原子开启 `true`（解析软链不破坏 dotfiles、保留原文件权限、以 `0600` 写入 `.cache/host-config-changes.json` 留痕；若用户已手动关闭 `false` 则严格尊重绝不覆写，`uninstall` 时精准回滚由补丁开启的默认值，`doctor` 新增 `contextUsageIndicator` 体检段，支持 `modules.autoEnableContextUsageIndicator: false` 关闭）。
- **升级「Token 统计」原生 Sidecar（多彩图标、多端统计、多日并集筛选、Gemini 4 官方费率、按需官方 CLI 配额与独立浏览器模式 · `plugins/chuanban-token-analytics/` / `install.mjs`，同步上游 `v6.2.2` ~ `v6.3.3` / #59 / #62 / #67）**：
  - **多彩图标、`step_type = 23` 压缩计价、CLI 容器与属主独占持久化索引**：新增 `assets/logo.svg` 多彩看板图标；新增 `All / App / Stable / Insiders / CLI` 多端数据源切换与 `step_type = 23` 自动压缩计价；新增持久化磁盘索引并安全加固至 `~/.gemini/antigravity/theme-patch/.cache/sidecar-token-analytics-index.json`（强制 `0700`/`0600` 属主独占权限，拒绝公共 `/tmp`）；
  - **免修饰键多日期并集联动筛选（#62）与 2026-12-01 Gemini 4 官方 API 费率（#67）**：26 周热力图与近 14 天柱图支持直接点选/反选多个日期做并集交叉筛选（顶栏自动折叠连续区间并支持一键清除）；内置费率更新为 2026-12-01 官方公开标准单价（`Gemini 4 Carbon / Argon` `\$4.00 / \$0.20 / \$20.00`、`Gemini 4 Neon` `\$3.00 / \$0.15 / \$15.00`、`Gemini 4 Hydrogen` `\$1.50 / \$0.075 / \$7.50`）并将价签明确为「API 参考价 / API Estimate」；
  - **按需官方公开 CLI 实时配额（`quota_cli.mjs`）与独立浏览器模式（`node install.mjs token-analytics`）**：默认 100% 离线零请求、零后台轮询；仅在用户主动点击顶栏「实时配额」时经 macOS 无 Shell `execFile` 执行官方公开命令 `agy usage --json`（`60s` 缓存 + `15s` 防抖 + Loopback Host/Origin CSRF 校验）展示双池余量；新增 `node install.mjs token-analytics [--port <port>] [--no-open]` 与 `main.mjs --standalone --open`（`/usr/bin/open`）独立浏览器一键直开看板。
- **macOS M1 + M2 自动接管状态机重构 & Insiders 时间戳构建号分通道更新校验（`core/daemon.mjs` / `install.mjs` / `src/runtime/05-settings-switcher.js` / `src/runtime/08-context-menu.js`，同步上游 `v6.2.2` / `v6.3.0` / #60）**：
  - **终端 `install` 空闲自动接管与三态进程树守卫**：新增 macOS `detectAntigravityHostSessionContext()` 与 `executeClientRelaunchCore()`：外部终端执行 `install` 且客户端空闲缺 CDP 参数时自动接管重启（`--no-service` 与 `--no-auto-relaunch` 下不自动重启），内建底部终端异步派发 `1.2s` 独立接力，AI Agent 会话内自动暂缓绝不中断对话；
  - **消除 `.db-wal` 冷启动永久拉黑与自适应接管时间窗**：新增 `hasSustainedConversationWalActivity()` 跨拍增量追踪（豁免冷启动前 `4.5s` 单次恢复触碰，流式活跃期仅 `defer` 绝不永久拉黑 PID）与 `computeColdStartTakeoverWindowSec()`（常规 `35s` / 守护复活 `65s` / 更新重启 `90s` / 开机早期 `120s`）；熔断改为「5 分钟内连续未确认失败 `3` 次」才触发（正常高频重启零误伤），双通道独立 M2 接力并自动清理从 `v6.2.0` 升级残留的 `__/` 旧路由侧栏标签；
  - **Antigravity Insiders 构建号独立下限校验（#60）**：`core/manifest.json` 与 `latest.json` 显式声明 `minInsidersBuild: "20261101000000"`，区分正式版 semver（`2.34.0+`）与 macOS Insiders 时间戳构建号（`1.0.YYYYMMDDHHMMSS`）独立校验；`install.mjs upgrade` 新增 `--channel auto|stable|insiders` 参数并在设置页精准展示阻塞通道的最低版本/构建要求。

### Security & Ignored（严守安全红线：排除私有配额 RPC 模块与非 macOS 专属项）
- **主动排除上游 `v6.3.2` 左下角内置侧栏配额卡片（`08b-sidebar-quota.js` / `05-sidebar-quota.css` / `modules.quotaBar`）**：经逐行源码审计，该模块在渲染进程遍历 React Fiber 树（`__reactContainer$` / `__reactFiber$`）提取内部 `services.cloudCodeService`、`services.authService` 与 `userStatus`（含邮箱与订阅等级），并直接调用内部私有 RPC `services.cloudCodeService.retrieveUserQuotaSummary(Boolean(force))`，直接违反本仓库「**坚决不加入任何调用私有配额接口**」安全红线。本仓予以完整排除；用户可继续通过**底栏融合胶囊点击唤起 Antigravity 原生官方配额弹窗**，或在「Token 统计」看板中**手动点击调用官方公开 `agy usage --json` CLI** 安全查看实时额度。
- **持续排除 Amark 与全部 Windows / Linux 专属项并保持运行时安全基线**：继续零妥协排除上游 Amark 对话流自动发送桥接、零 `user/custom.js` / `new Function` / `window.__AG_PATCH_CTX__`、零外部 Python 脚本、Fail-Closed `core/manifest.json` SHA-256 强校验（`version: "6.3.3"`, `platform: "darwin"`, `minInsidersBuild: "20261101000000"`）、本仓 GitHub Releases 隔离热升级、`0700`/`0600` 属主独占权限收敛与 `--no-service` 无常驻模式；直接忽略上游 `v6.2.2` ~ `v6.3.3` 中全部 Windows / Linux 专属变更（含 Win32 注册表右键/协议修补 `#63`、Windows `PT1M` 计划任务、Win32 CP936/GBK Sidecar 日志诊断 `#68`、PowerShell/WSL/`cmd.exe`/`taskkill`/`windowsHide` 等）。

---

## [v6.2.1-macos-hardened] - 2026-12-02

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity `2.37.0+` / `2.36.0+` / `2.35.x` / `2.34.0+`，向下完全兼容 `2.33.x` / `2.32.x` / `2.31.x` / `2.30.0`）  
> **变更定位**：同步上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) **`v6.1.4` ~ `v6.2.1`**（`89f2f7c` ~ `e5dadbc`，9 个提交）全部 macOS 适用与跨平台更新（完整保留 macOS-only 精简架构、零 `custom.js` 与运行时安全加固；依据「坚决不加入任何自动发送消息/操控对话流」安全红线，**整块排除上游 Amark 提示词注入与自动点击发送桥接**，同时忽略全部 Windows / Linux 专属代码）

### Architecture Overhaul & Added（`2.37.0` 三层同源 SSoT 架构 + 零 CDP 原生双入口 Token 统计 Sidecar + 离线 API 估价与 `/btw` 去重 + `2,392` 条零冲突词典）
- **全面重构为「同源令牌 SSoT + 双态原生变量注入 (`bridge` ↔ `yield`) + 原生双插件协同」三层架构（`tokens/` / `src/` / `plugins/` / `scripts/` / `core/`，同步上游 `v6.2.0`）**：
  - **Layer 1 同源主题插件（`tokens/themes/*.json` → `plugins/chuanban-antigravity-themes/`）**：将 8 套皮肤（浅色 5 槽：`morandi` 莫兰迪矿灰、`absolutely` Absolutely!、`claude-desktop-purewhite` 素绢浅雾、`vintage-deep` 敦煌古壁、`meadow` 草墨石砚；深色 3 槽：`onyx` 深海石青、`claude-warm` 暖纸深色、`forest-night` 幽林深色）统一定义为对齐 `exa.cortex_pb.PluginThemeItem` 的 **18 槽 `seeds` + 18 槽 `syntax` + `2560×1792` 草墨石砚 WebP 壁纸** 单一事实源（覆盖 41 个历史预设别名，老用户 `user/config.json` 100% 无缝继承），经 `scripts/build.mjs` 自动编译为合规官方主题插件与 `src/generated/chuanban-themes-bundle.json`；
  - **Layer 3 零静态色表 & 双态变量注入引擎（`core/theme.css` 精简至 `~79 KB`，`-68%`）**：彻底移除旧版 ~190 KB 硬编码静态色表与按皮肤重复规则（清零全部右端 `*` 通配选择器）；前端新增 `src/runtime/01-theme-bridge.js`，在 `bridge` 态通过单张 `#ag-theme-bridge-vars` 原子注入 18 槽官方变量、Onyx 阶梯与 18 槽 `--syntax-*`（切回「原版配色」一键卸载零残留），并在检测到 `jetski.pluginThemePresetCache.v1` 与当前主题匹配时自动退让至 `yield` 态仅保留火漆输入框等补丁微调变量；
  - **深度对齐 Antigravity `2.37.0` 容器特性**：原生联动 `jetski.contrast = "2"` / `body[data-agy-contrast="strong"]` 强对比度 4 槽色板与草墨石砚壁纸 `55%` 遮罩面纱（`data-strong-contrast-veil`）；实时监听 `body[data-has-*-browser-hole]` 在三层 WCV 内置浏览器开孔时自动撤离壁纸并直读 `--background` 零延迟同步 `wcvBrowser.setThemeColor`；补齐 `2.37.0` 新增 21 条界面词条并加入大小写碰撞构建门禁（总词典 **`2,392` 条**）。
- **「Token 统计」升级为零 CDP 官方原生双入口 Sidecar UI Plugin（`plugins/chuanban-token-analytics/` / `install.mjs` / `core/daemon.mjs` / `src/runtime/08-context-menu.js`，同步上游 `v6.1.4` / `v6.1.7` / `v6.2.0` / `v6.2.1` / #57）**：
  - **纯只读本地 SQLite 原生双视图插件（零 CDP 注入、零磁盘写入、零子进程、零网络外连）**：完整迁出 `core/daemon.mjs` 旧 Section 4.5（净减 `~47 KB`）与 `core/runtime.js` 旧弹窗状态机，在 `sidecar.json` 注册互不为前缀的 `/pane`（`SIDECAR_UI_ENTRYPOINT_AUX_PANE` 对话内右侧辅助边栏）与 `/global`（`SIDECAR_UI_ENTRYPOINT_SIDEBAR` 主界面全宽 4 列看板 + 左侧扩展栏常驻入口），设置左侧栏提供首击瞬达的 **「`Token 统计 ↗`」** 快捷入口（对话页秒弹右侧栏，主界面 `/` 自动无刷新跳转 `/view/sidecar/...:/global`），并在 `main.mjs` 内置磁盘更新自动优雅退位热载守卫；
  - **100% 离线官方 API 参考估价与 `/btw` 支线快照去重（#57）**：保留 5 档时间（`今天 / 7天 / 30天 / 90天 / 全部`）、4 档口径（`等效成本 / 总 Token / 净增消耗 / 调用次数`）、26 周热力图、近 14 日趋势、`#ag-ta-cursor-tip` 零特效跟随气泡、实时搜索、`Shift+点击` 无缓存重扫与外观 `[ EN | 中文 ]`（含 `modules.i18n: false`）自动同步；内置 2026 年公开参考单价表并支持通过 `user/config.json` 的 `tokenPricing` 自定义覆盖；单库解析与全局聚合双层拦截 `/btw` 快照（`trajectory_type = 22`、`kv.cascade_id !== dbId`、`request_id` 去重），倒序解析 `parent_references` 将 `/btw` 精准挂载至父主会话子行而不污染「子 Agent」KPI；
  - **全生命周期原生插件纳管（`install.mjs`）**：`core/manifest.json` 新增 `bundledPlugins` 声明，`dist/core-update-v6.2.1.zip` 与全量包同步纳入 `plugins/`；`install`、`upgrade`、`uninstall` 与 `doctor`（新增 `officialPlugins` 状态段）采用符号链接安全与 `0700`/`0600` 属主独占权限的 `syncDirInPlace` / `removeDirSafe` 自动同步或卸载 `~/.gemini/config/plugins/{chuanban-antigravity-themes,chuanban-token-analytics}`（`modules.tokenAnalytics: false` 时自动停用并移除 Token Sidecar）。

### Optimized & Fixed（主页弹出零迟滞 + CSS 选择器二期深挖减税 + 悬浮输入框精修 + M2 更新后冷却锁修复）
- **主页发起对话零迟滞与 CSS 选择器二期深挖减税（`src/styles/` / `src/runtime/`，同步上游 `v6.1.4`）**：
  - 将主页输入框顶栏选择器直接锚定 `div.agy-home` 并移除根级 `<html data-ag-page-type>` 路由翻转，消除主页跳入对话页的全树重算；清零全部 `.select-text:not([role="dialog"] *)` 祖先回溯与泛化 `[class*=]` 子串扫描，将弹窗 `.select-text` 重置移入冷样式表 `#ag-ui-widgets-settings`；
  - 扩展 `modules.perfShield` 覆盖 `2.36.0/2.37.0` `[data-split-sized]` / `[data-peek-surface]` 过渡（收敛二段停顿并在滑动期冻结胶囊搬移），收窄草墨石砚/幽林深色实色菜单选择器，修复输入 `/` 或 `@` 时光标下方出现空白方框的问题。
- **修复最大化副栏展开态悬浮输入框 / 语音听写框边角与投影细节（`src/styles/02-composer-and-perf.css`，同步上游 `v6.1.5`）**：
  - 为展开态 `.agy-floating-composer-expanded` 补齐外包收起态 `0fr` 状态架豁免与 `21px` 同心圆角锁定，根治顶部直角白边刺出与多余分割线；豁免语音录制条 `.text-red-500` 原色，恢复悬浮层立体阴影并将底部基准微抬至 `36px` 避让副栏底栏。
- **修复更新客户端后 60 秒内二次重启撞上 M2 冷却锁导致新进程被永久豁免的缺陷（`core/daemon.mjs` / `install.mjs`，同步上游 `v6.1.7`）**：
  - 在 `ag-cdp-relaunch-guard.json`（沿用 `0600` `writePrivateFileSync` 原子写盘）引入按通道隔离的 `byChannel` 状态与 `cdpConfirmedAtMs` 结案标记：`promoteToHost()` 确认非 iframe 主窗 CDP 连通后，该通道防抖冷却由 `60s` 收敛至 `8s`（确认后至少稳定 `3s`），未确认接力仍严格保持 `60s`，并新增「单通道 5 分钟最多自动接力 3 次」滑动窗口熔断；
  - 新增 `evaluateCdpRelaunchGuard()` 窗内暂缓（`defer`）动作：当剩余冷却小于当前冷启动窗口时仅暂缓本拍而不提前拉黑 PID，待下一拍冷却结束即自动接力。

### Security & Ignored（严格守卫安全红线：整块排除 Amark 对话流自动发送桥接 & 忽略非 macOS 项）
- **整块排除上游 Amark 聊天流注入与自动发送桥接（安全红线零妥协）**：上游 `v6.1.4` ~ `v6.1.7` 引入了监测 `_create_chat_request.json` 与子 iframe `postMessage`（`amark:create-conversation` / `amark:activated-conversation`）、自动向主输入框注入提示词并自动点击发送按钮（`createConversationFromAmark` / `injectTextIntoEditable` / `clickSendOrPressEnter` / `autoSubmit`）的桥接功能。该机制直接触碰本仓库核心开发红线（**「坚决不加入任何自动发送消息/操控对话流」**），因此已在 `core/daemon.mjs` 与 `src/runtime/08-context-menu.js`（及编译产物 `core/runtime.js`）中**完整移除全部 Amark 监听、能力信标、右键菜单与全局钩子**。
- **持续保留运行时安全基线并忽略 Windows / Linux / `custom.js` 专属项**：继续保持 `core/manifest.json` 启动与热重载 Fail-Closed SHA-256 强校验（`version: "6.2.1"`, `platform: "darwin"`, `bundledPlugins`）、热升级源本仓 GitHub Releases 隔离（拒绝上游 Releases 与第三方静态镜像）、零 `user/custom.js` / `new Function` / `window.__AG_PATCH_CTX__` 暴露（新增的 `scripts/verify-step2-runtime.mjs` 亦显式断言安全边界）、零外部 Python 脚本、无 Shell `execFile` 外部桥接、`0700`/`0600` 属主独占权限收敛与 `--no-service` 无常驻模式保留；直接忽略上游 `v6.1.4` ~ `v6.2.1` 中全部 Windows / Linux 专属代码（`win32` / `zeroInkBleedWin32` / `customWindowControls` / `syncWinTitleBarOverlay` / `DETECTED_OS` / `IS_WIN` / `IS_MAC` / `data-ag-os` / `windowsHide` / Windows NTFS 锁注记及 `AppData/Local/Temp` 分支）。

---

## [v6.1.3-macos-hardened] - 2026-11-30

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity `2.36.0+` / `2.35.x` / `2.34.0+`，向下完全兼容 `2.33.x` / `2.32.x` / `2.31.x` / `2.30.0`）  
> **变更定位**：同步上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) **`v6.0.7` ~ `v6.1.3`**（`b318277` ~ `89f2f7c`，28 个提交）全部 macOS 适用与跨平台更新（完整保留 macOS-only 精简架构与运行时安全加固；热升级源严格锁定本仓库 GitHub Releases 并强校验 `platform: "darwin"`；直接忽略 Windows / Linux / WSL2 及 `user/custom.js` 专属代码）

### Added, Fixed & Optimized（`2.36.0` 全链路适配 + 草墨石砚/幽林深色七段式皮肤 + Blink 哈希分桶与六样式表冷热分片 + 本仓隔离事务性热升级 + Settings × Token 统计状态机根治）
- **新增「🌱 草墨石砚 (`meadow`)」与「🌲 幽林深色 (`forest-night`)」现代扁平草木皮肤，外观切换栏升级为七段式自由日夜配对（`core/theme.css` / `core/runtime.js` / `core/daemon.mjs` / `install.mjs`，同步上游 `v6.1.0`）**：
  - **🌱 草墨石砚 (`meadow`)**：主画布 `#FAFBF9` 铺设 `256×256` 无损不透明无缝细磨石灰石微肌理 WebP 位图（`0ms` 滤镜开销、100% Opaque 合成层），搭配 `#E9EDE9` 石砚青灰侧栏、`#386B4B` 森草绿主色、`#80C776` 亮草绿功能点缀与 `1px` 单层扁平输入框；对话正文切至 `Google Sans Flex`（`wdth: 100` / `slnt: -10`）+ 更纱黑体现代无衬线与 macOS 细腻活字润墨（粗体 `575` 光学补偿），代码与文件胶囊保持 `Anthropic Mono` 等宽；
  - **🌲 幽林深色 (`forest-night`)**：暖松针炭黑画布 `#181B18` × 深苔侧栏 `#131614` × 实色浮层 `#202420` × 翠草绿主色 `#469155` / `#74CF7B`，强制 `backdrop-filter: none` 实色浮层，支持在「跟随系统」开启时与任意浅色预设自由日夜配对；同步写入 `localStorage['theme-preset-dark']` `'Default Dark'` 原生枚举掩码（防止卸载后宿主回退失灵），并为实时指标胶囊详情卡 `#ag-live-metrics-tooltip` 定制全绿色系视觉（`>= 90%` 极限阈值保持红色预警）；
  - 外观切换栏扩展为 **`[ A | ✳️ | MO | 🌱 | 🌲 | 📖 | 🌙 ]`**，支持 `--preset meadow` / `--dark-preset forest-night` 安装参数与 `Swarm` 子帧及 Token 统计面板同步，新增 `assets/preview-meadow-workbench.png` 与 `assets/preview-forest-night-workbench.png` 实机预览。
- **渲染管线减税重构：Blink 哈希分桶等价解包、六样式表冷热分片与 `modules.perfShield` 轻量护盾（`core/daemon.mjs` / `core/theme.css` / `core/runtime.js` / `install.mjs`，同步上游 `v6.1.2`）**：
  - 守护进程新增 `optimizeCssForBlinkBuckets()` 构建期优化器（`:where()` 特异性借位 + 特异性恒等硬断言），将末尾无外层锚点的 `:is(...)` 安全展开至 Blink `tag_rules_` / `class_rules_` / `attr_rules_` 哈希桶并消除通配 `:is(*, ...)` 写法，大幅削减长会话样式重算开销；同步修复 `forest-night` macOS 润墨变量嵌套选择器缺陷并移除 `[data-markdown-root] *` 全子树通配规则；
  - 将注入样式拆分为 6 张冷热隔离样式表：`#ag-font-faces`、`#ag-custom-fonts`（浅色核心，`native` 态首帧禁用）、`#ag-custom-fonts-dark`（浅色态 `disabled = true`，暗色态微任务同步唤醒）、`#ag-ui-widgets`（热路径胶囊）、`#ag-ui-widgets-settings`（外观与 Token 统计冷规则，仅设置弹窗开启时激活）与 `#ag-ui-widgets-ctxmenu`（仅右键浮窗开启时激活）；`rollback` 执行前自动调用旧守护 `daemon.mjs --cleanup-only` 清除全部托管样式表；
  - 指标胶囊 `syncMetricsResizeObserver` 统一为 border-box 口径缓存与胶囊文本宽度缓存（随语言/预设/`themeVars` 切换自动失效）消除同步强制回流，`scheduleRouteCheck` 同帧同步 `data-ag-page-type`，`focusin` 采用 `WeakRef` 去重；
  - 新增默认开启的 **`modules.perfShield: true`** 原版渲染轻量护盾（隔离 `status-loading-spinner` 布局、在 `document.hidden` 隐藏窗口暂停无限动画、将右侧分支副栏 `aux-pane-split` `500ms` 宽度重排收敛为 `200ms` 并在滑动期冻结胶囊搬移；实验性 `contain` 独立为默认关闭的 `modules.perfShieldContain: false`）。
- **全面适配 Antigravity `2.36.0` 与 `2,371` 条零冲突词典（`core/i18n.json` / `core/theme.css` / `core/runtime.js` / `core/daemon.mjs`，同步上游 `v6.0.7` / #53）**：
  - 词典零冲突扩充至 **`2,371` 条（`+143` 条）**：补齐内置 `/` 斜杠命令描述、`2.36.0` 模型配额面板、悬浮输入框、设置搜索、`Credentials` 凭据管理、`File/Zoom` 菜单（带菜单作用域守卫 `MENU_SCOPED_SHORT_WORDS`）、Git Worktree 分叉、侧栏 Agent 显隐、Feeds / 讨论串词条与 5 组零回溯动态模板；
  - 修复 `2.36.0` 最大化副栏悬浮胶囊 `.agy-floating-composer-pill` 圆角裁切、展开框配色与分屏 `resolveBoxCascadeId` 会话 UUID 反查；针对 Tailwind v4 `@layer utilities` 的 `!bg-background/70` 优先级反转，在 `@layer base` 统一补齐消息气泡内联代码与 `.md-code-surface` 四套主题底色并开放 `--ag-bubble-*` 变量；将凭据作用域/域名、`@mention`、发言人及社区插件标准隔离属性（`[data-ag-plugin-ui]` / `[data-ag-no-i18n]` / `[data-ag-sb-ui]` / `[data-ag-quota-ui]`）纳入 `DEFAULT_EXCLUDE_I18N`（含旧配置自动迁移）与观察器快速旁路。
- **新增本仓隔离的低频更新检测、外观面板一键热升级、`node install.mjs upgrade` 两阶段事务自举与确定性构建（`install.mjs` / `core/daemon.mjs` / `core/runtime.js` / `core/theme.css`，同步上游 `v6.0.7` / `v6.1.1` / #54 / #55）**：
  - `install.mjs pack` 新增产出确定性（UTC `2026-01-01` 归一化时间戳 + `zip -q -X` + per-file SHA-256 验证）的轻量 `core-update-v<version>.zip` 与 `dist/latest.json`（含落盘自检与 `CHANGELOG.md` 亮点提取）；支持 SemVer 2.0 预发布版本号（`-rc.N`）精确排序及外观面板琥珀色 `RC 测试版` 徽标；
  - 守护进程每 24 小时最多执行一次低频只读检测（支持 `modules.updateCheck: false` 关闭），在「系统设置 → 外观界面」底部新增版本提示行、「立即热升级」、「更新内容」抽屉与「忽略此版本」，并在侧栏 `Appearance / General` 显示红点提醒；
  - `node install.mjs upgrade` 实现「阶段 A `--skip-service-restart` 仅替换 `core/` 并单次重注 → 阶段 B 强校验所有打开窗口精确版本正则 `-v<ver>-(stable|insiders)-<hash>[-disabled]` → 阶段 C 验活通过后落盘并按原部署模式刷新服务」事务闭环，校验失败时自动回滚（先写 `.cache/last-upgrade-result.json` 再恢复守护，确保首帧呈现红字失败原因，且绝不强杀重启 Antigravity），同时修复上游 `rollback` 中误调 `compareSemver` 应为 `compareFullSemver` 的缺陷并为 LaunchAgent 补齐 `AbandonProcessGroup: true`。
- **根治系统设置「对话管理 → 展开明细」偶发误跳至「Token 统计」与 `2.36.0` Base UI 弹窗驻留缺陷（`core/runtime.js` / `core/theme.css`，同步上游 `v6.1.3`）**：
  - 确立 DOM 单一事实源（`modal[data-ag-token-tab-active="1"]`），移除 `syncSettingsModal()` 用闭包变量 `tabActive` 反向覆写 DOM 的路径；将 `[data-ag-native-settings-scroll="1"]` 加入 `MODAL_FAST_SKIP_SEL` 跳过设置正文内部树展开重入；
  - 对齐 Antigravity `2.36.0` Base UI 弹窗关闭态断言（排除 `[data-closed]` / `[data-ending-style]` / `[inert]` / `[hidden]`），同步监听关闭属性及时回收 `#ag-ui-widgets-settings` 冷样式表，并补齐 `document.hidden` 后台 `16ms` 定时器降级同步；
  - 解耦全屏侧滑抽屉（`modalFullScreen`）与 `< 640px` 窄屏（`mobileLayout`）挂载生命周期，支持点击设置顶部搜索下拉 `<li role="option">` 或按 `Enter` 自动退出 Token 统计页（排除点击 `×` 清空按钮误退页），动态查询活动侧栏/弹窗并将无入口盲等超时从 `3500ms` 收紧至 `1200ms`。

### Security & Ignored（本仓隔离安全加固与非 macOS / `custom.js` 项忽略）
- **热升级源严格本仓隔离与平台强校验**：更新检查与 `node install.mjs upgrade` 仅允许从本仓库 GitHub Releases（`https://github.com/henrychou0312/chuanban-antigravity-theme/releases`，以及本地回环测试源）拉取 `latest.json` 与更新包，**明确拒绝上游 `Anarcadia/chuanban-antigravity-theme-patch/releases` 与第三方静态镜像 `img.chuanban.cc/themes/`**（避免误把上游未加固或非本仓包覆盖本安全加固版）；远端与暂存包均强制校验 `manifest.name === "chuanban-antigravity-theme-patch"`、`platform === "darwin"`、包级与 `core/*` 四件套双重 SHA-256、Zip-Slip 路径穿越与符号链接拦截；热升级全链路使用 `0700`/`0600` 属主独占权限，并完整保留用户的 `--no-service` 无常驻安装模式（绝不会在升级时擅自重新注册 LaunchAgent）。
- **持续保留运行时安全基线并忽略 Windows / Linux / `custom.js` 专属项**：继续保持 `core/manifest.json` 启动与热重载 Fail-Closed SHA-256 强校验（`version: "6.1.3"`, `platform: "darwin"`）、零 `user/custom.js` / `new Function` / `window.__AG_PATCH_CTX__` 暴露（`pack` 白名单同样排除 `user/custom.js`）、零外部 Python 脚本与无 Shell `execFile` 外部桥接；直接忽略上游 `v6.0.7 ~ v6.1.3` 中全部 Windows / Linux / WSL2 专属代码（`data-ag-os`、`DETECTED_OS`、`IS_WIN`、`IS_MAC`、Windows DirectWrite/ClearType 零晕墨分支、`syncWinTitleBarOverlay`、`--custom-window-controls`、PowerShell / `schtasks` / `.NET ZipArchive` / `KillMode=process` / `systemctl` / Linux Insiders 路径探针及依赖 `user/custom.js` 的侧栏插件部署引导）。

---

## [v6.0.6-macos-hardened] - 2026-11-27

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity `2.35.2+` / `2.35.1` / `2.35.0` / `2.34.0+`，向下完全兼容 `2.33.x` / `2.32.x` / `2.31.x` / `2.30.0`）  
> **变更定位**：同步上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) **`v6.0.5` ~ `v6.0.6`**（`73dc3e9` ~ `b318277`）全部 macOS 适用与跨平台更新（完整保留 macOS-only 精简架构与运行时安全加固；直接忽略 Windows + WSL2 专属 UNC 退避/暂存 LRU 与后台渐进预热代码）

### Added, Fixed & Optimized（Diff 视图代码行防误翻 + 原版配色状态机闭环 + `Leaving Soon` 模型下线提示汉化 + Token 统计面板全界面双语化 + 原生右键菜单钩子 `REV=3`）
- **修复 `Review / Working Directory / Agent Edits` Diff 视图中代码标识符被汉化词典误替换的问题（`core/runtime.js` / `core/daemon.mjs`，同步上游 #50、#51）**：
  - 将 Antigravity 自定义虚拟化代码行容器（`.code-line .line-content`、`.code-line .token`）及 `.view-lines` 同步纳入 `DEFAULT_EXCLUDE_I18N`、`CONTAINER_IMMUTABLE_EXCLUDE_SELECTOR`、三处 `[data-markdown-root]` 内嵌属性守卫与 `daemon.mjs` 旧版 `selectors.excludeI18n` 自动迁移兜底，彻底阻断语法高亮拆分 `<span class="token">` 后英文标识符（如 `Allow`、`Copy`、`Default` 等）被误翻为中文，同时保留外层 `Review` 栏与文件头控件的正常汉化；
  - 升级重注入时对当前已打开 Diff 视图中的代码节点执行 `!isUiEnglish()` 门控与父级 `closest(...)` 祖先去重的 `restoreAllTranslations` 原位免重启热恢复；并将 `.code-line` / `.view-lines`（含 `.monaco-diff-editor`）补入 `APPEARANCE_SKIP_SELECTOR`、`METRICS_DOM_SKIP_SEL` 与 `MODAL_FAST_SKIP_SEL` 三处全局 `MutationObserver` 的 O(1) 快速短路列表，消除大文件 Diff 滚动时的无关扫描。
- **修复深色模式下直接点击「A 原版配色」残留原生深色及关闭「跟随系统」状态机缺口（`core/runtime.js`，同步上游 #48）**：
  - 未开启「跟随系统」时点击第 1 格 `A 原版配色` 自动通过内部标志补触发原生 `light` 按钮切回干净的原版浅色；开启「跟随系统」时严格维持系统日夜跟随不误退；同时补齐在深色原版态关闭「跟随系统」开关时的浅/深色预设回落闭环。
- **补齐 `2.35.2` 模型选择器 `Leaving Soon` 徽标、下线日期动态提示与 5 项用户内容免翻排除（`core/i18n.json` / `core/runtime.js`，`2,228` 条词典，同步上游 #47）**：
  - 新增 `Leaving Soon`（`即将下线`）与 `Use Hydrogen for better quality with lower quota usage.` 词条，并将 `Your Plan:` 精校为 `当前套餐：`；扩展 `formatEnglishDateZh()` 兼容无年份月日（如 `Nov 30` → `11 月 30 日`），支持任意模型说明拼接 `. Leaving on <Date>.` 自动拆解翻译；
  - 补齐 `<1% left` 与 `less than a minute` / 短时间单位（`d`/`h`/`m`/`s`）配额文案解析、`SKIP_ARIA_LABEL_VALUES` 扩展配置支持，以及 `2.35.2` 新增的 5 项动态用户内容 `data-testid` 免翻排除（`coordinator-card-title`、`coordinator-card-latest-line`、`context-provider-hover-card-title`、`ask-question-header-text`、`ask-question-option-text`）。
- **Token 统计面板全界面 `[ EN | 中文 ]` 双语化、`Claude & GPT` 池标注与查询并发抢占修复（`core/runtime.js` / `core/daemon.mjs`）**：
  - 补齐「Token 消耗分析」整套面板（骨架、KPI、贡献热力图/月日/浮层、14 日趋势、模型/场景/会话/项目列表与空态、筛选胶囊与报错提示）的原生英文文案，切换 `[ EN | 中文 ]` 时通过 `__ag_rerender_token_analytics_lang` 立即原地刷新已打开面板；
  - 配额池升级标注为 `Claude & GPT` / `Claude/GPT`，并在 `parseGenMetadataRow()` 将 `gpt-`（含 `apiProvider === 31 / 32`）纳入未单独上报思考 Token 识别；
  - 同步 `runTokenAnalyticsQuery()` 跨平台自等待死锁修复（快照 `prevFgPromise` + `tokenAnalyticsFgAbortSeq` 前台强制刷新抢占中止，并在中止分支跳过缓存裁剪避免误清已缓存条目）、按 `conversation_summaries.db` 最新修改时间倒序扫描、统一 `dbCount` 分母口径与 `refreshLineageIndex()` 已建档无元数据节点免 `statSync` 跳过。
- **原生右键菜单 IPC 钩子升级至 `REV=3`、Swarm `<select>` 选中值保护与跨仓切回自愈（`core/daemon.mjs` / `core/runtime.js` / `install.mjs`）**：
  - 原生右键菜单钩子升级至 `REV=3`：请求引入唯一递增 `reqId` nonce 校验防止并发串包，端点熔断由会话永久封禁升级为 `2` 次 0 命中触发 `10` 分钟 TTL 自动恢复，补充 `Standalone`（`独立对话`）及 `group-outside*` / `project-outside*` 固定子菜单项，并通过 `window.__ag_lookup_user_override` 打通 `user/i18n.override.json` 到自绘右键浮窗的最高优先级覆盖；
  - 修复 Swarm 子帧护盾在翻译原生 `<select>` `<option>` 时重置选中值的问题；`install.mjs` 安装期无条件自愈 `installedLocale = 'zh-CN'` 并清理遗留 `fontMode` 键（兼容从上游 Global 纯英文轻仓切回），macOS 可选启动器 plist 版本同步升级至 `6.0.6`（`CFBundleVersion: 606`）。

### Security & Ignored（安全加固保持与 Windows + WSL2 UNC 专属项忽略）
- **保留全部运行时安全加固**：继续保持 `core/manifest.json` 启动与热重载 Fail-Closed SHA-256 强校验、零 `user/custom.js` / `new Function` / `window.__AG_PATCH_CTX__` 暴露、零外部 Python 执行、`0700`/`0600` 属主独占权限收敛、无 Shell `execFile` 安全外部桥接与 `--no-service` 无常驻模式。
- **忽略 Windows + WSL2 UNC 专属代码**：依据本仓库 macOS-only 定位，已直接忽略上游 #49 / `v6.0.5` 中的全部 Windows + WSL2 9P UNC 专属逻辑（`isUncPath`、`wslUncBackoffUntil`、`markUncSlowIfExceeded`、`wslSqliteStagingCache` 6 槽位 LRU、`bypassStagingLru`、`removeWslStagingEntry`、`cleanupWslSqliteStagingCache`、`ensureWin32WslProbesWarmAsync`、`wslConfiguredButOffline`、UNC 触发的后台渐进微批 `_bgWarmup` 及 Windows 指标胶囊 WSL 诊断命令复制按钮分支）。

---

## [v6.0.4-macos-hardened] - 2026-11-25

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity `2.35.2+` / `2.35.1` / `2.35.0` / `2.34.0+`，向下完全兼容 `2.33.x` / `2.32.x` / `2.31.x` / `2.30.0`）  
> **变更定位**：同步上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) **`v6.0.4`** 及后续镜像/文档更新（`f18293d` ~ `73dc3e9`）全部 macOS 适用与跨平台更新（完整保留 macOS-only 精简架构与运行时安全加固；直接忽略 Windows / Linux 专属代码）

### Added & Fixed（Antigravity `2.35.2` 适配 + 原生右键菜单跨隔离世界零 GC 汉化 + 仿 Claude 紧凑右键浮窗与安全浏览器/外部 IDE 桥接 + R2/GitHub Release/飞书多源字体镜像）
- **适配 Antigravity `2.35.2` 运行期模型选择器解锁与词典扩充（`core/i18n.json` / `core/runtime.js`，`2,226` 条词典）**：
  - 补齐 `2.35.2` 解锁任务执行期模型下拉框后新增的悬停提示词条（`Applies to messages sent after this turn`、`Applies to /btw and messages sent after this turn`）、右键菜单基础操作词条及 `Customizations views` 等 **16 条**新词条，零冲突基准词典扩充至 **`2,226` 条**；
  - 升级 `RE_ARIA_MODEL` 动态解析逻辑，兼容句号/逗号拼接的运行态尾巴提示，保持模型名与思考档位精准翻译；并在 `DEFAULT_EXCLUDE_I18N` 中补充 `[data-testid^="conversation-group-"]` 与 `[data-testid^="conversation-project-"]` 防止用户自定义分组/项目名称被误翻。
- **新增 Electron 原生右键菜单（`window:show-context-menu`）跨隔离世界三级零 GC 汉化（`core/daemon.mjs` / `core/runtime.js` / `core/i18n.json`，同步上游 #44）**：
  - 针对左侧会话栏、Monaco 编辑器等走 `window.electronNative.showContextMenu` 原生系统菜单的场景，在 `Electron Isolated Context` 通过 `0.3ms` 符号缓存（`Symbol.for('ag.ipcR')`）→ `~5.9ms` 免 GC `DOMDebugger.getEventListeners` `[[Scopes]]` 闭包定位 → 带指数退避与端点熔断的 `Runtime.queryObjects` 兜底包裹 `IpcRenderer.prototype.invoke`；
  - 采用零 DOM 变更的双同步 `CustomEvent`（`__ag_cm_req` / `__ag_cm_res`）握手 + `mergeLabelsOnly` 结构防篡改校验（严格校验 `id`/`type` 一致、仅合并 `label`）+ `CM_SCOPED_DICT` 菜单专属词表（保留 `user/i18n.override.json` 最高优先级并豁免用户分组/项目名），切换至 `EN` 或关闭汉化时通过 `Symbol.for('ag.unhookCm')` 干净卸载还原。
- **新增仿 Claude 紧凑右键浮窗卡片、全场景汉化与 macOS 安全浏览器/外部 IDE 桥接（`core/runtime.js` / `core/theme.css` / `core/daemon.mjs`，同步上游 #46）**：
  - 接管对话正文、代码块、网页外链、对话内图片（复制图片/另存图片）、本地文件胶囊与右侧文件栏、底部输入框的右键菜单（快捷键展示 macOS `⌘`，访达文案固定 `在访达中显示` / `Reveal in Finder`），完整适配 5 浅 + 3 深配色预设与中英双语实时切换；按住 **`Shift + 右键`** 可随时透传官方原生菜单，在 `user/config.json` 设置 `"modules": { "contextMenu": false }` 可完整剥离右键菜单 CSS/JS 载荷；
  - 守护进程新增 macOS 实盘外部 IDE 探测（扫描 `/Applications/*.app` 与 `~/Applications/*.app` 中的 `VS Code`、`VS Code Insiders`、`Cursor`、`Windsurf`、`Zed`、`JetBrains` 全系及 `Sublime Text`，带 `5` 分钟 TTL 与 `.cache/external-editors.json` `0600` 属主独占原子缓存）；
  - 新增无 Shell `execFile` 本地安全桥接（`__agOpenInBrowser` 严格白名单 `.html/.htm/.pdf/.svg` 并调用 `/usr/bin/open`；`__agOpenInEditor` 仅接受实盘校验通过的硬编码编辑器 ID 并清除 `ELECTRON_RUN_AS_NODE`；全链路校验 `file://` + `realpathSync` + 普通文件 + `500ms` 节流防抖）。
- **升级字体自动下载为多镜像自动回退 + SHA-256 强校验，并补充飞书国内免代理兜底通道（`install.mjs` / `README.md` / `SKILL.md`）**：
  - `FONT_DOWNLOAD_CATALOG` 为全部 5 项字体资源补齐 **SHA-256 摘要强校验**（`sha256FileChunked` 分块校验）与多源镜像顺序：**Cloudflare R2 (`https://img.chuanban.cc/fonts/chuanban-suite/`) → 上游 GitHub Release 镜像 (`fonts-sarasa-v1.0.43`) → Google Drive**；
  - 新增 `shouldCircuitBreakMirror` 熔断器：遇到 Google Drive 配额超限 HTML 页、SHA-256 校验失败或 HTTP `401/403/404/410/429/451` 时立即熔断切换下一个镜像源；`download-fonts` 与 `install-fonts --auto-download` 新增 `--mirror <id>` 与 `--mirror-order <csv>` 参数；
  - 在 `buildFontReport()`、下载失败回退提示及 `README.md` / `SKILL.md` 首屏内置中国大陆免代理免登录的 **[飞书配套字体国内高速下载页](https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc)** 与 **[飞书主题图文整体落地页](https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd)** 处置 SOP，并同步注明上游平行发布的 Global 纯英文轻量仓库 [`Anarcadia/chuanban-antigravity-theme`](https://github.com/Anarcadia/chuanban-antigravity-theme)；macOS 可选启动器 plist 同步升级 `CFBundleShortVersionString: 6.0.4` / `CFBundleVersion: 604`。

### Security & Ignored（安全加固保持与 Windows / Linux 专属项忽略）
- **保留并扩展运行时安全加固**：继续保持 `core/manifest.json` 启动与热重载 Fail-Closed SHA-256 强校验、零 `user/custom.js` / `new Function` / `window.__AG_PATCH_CTX__` 暴露、零外部 `antigravity-zh-title-patch.py` 执行、`0700`/`0600` 属主独占权限收敛及 `--no-service` 无常驻模式；新增的 `.cache/external-editors.json` 缓存使用 `0700` 目录与 `writePrivateFileSync` (`0600`) 原子写盘，外部浏览器预览与 IDE 唤起强制使用 `/usr/bin/open` / 实盘二进制绝对路径的 `execFile`（零 Shell 注入风险），下载字体升级为二进制魔数 + SHA-256 双校验。
- **忽略 Windows / Linux 专属代码**：已直接忽略上游 `v6.0.4` 中的全部 Windows / Linux 专属逻辑（`EXTERNAL_EDITOR_SPECS` 的 `winExeNames`/`winRelPaths`/`winCmdNames`/`winRegCheck`/`linuxBins`、`extractExeFromWinCmdWrapper`、`probeWin32ProtocolExeSync`/`Async` 注册表 `HKCR` 探测、`resolveWslCandidatePathsForPosixPath` 与 `wsl.localhost`/`wsl$` UNC/NTFS ADS 检查、`rundll32.exe` / `xdg-open` 分支、`runtime.js` 中的 `DETECTED_OS` / `IS_WIN` 快捷键与资源管理器文案分支、PowerShell `.NET HttpClient` 与 `detectWindowsSystemProxy`、以及 `user/custom.js` 的 `window.__AG_PATCH_CTX__.installedEditors` 挂载）。

---

## [v6.0.3-macos-hardened] - 2026-11-24

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity `2.35.1+` / `2.35.0` / `2.34.0+`，向下完全兼容 `2.33.x` / `2.32.x` / `2.31.x` / `2.30.0`）  
> **变更定位**：同步上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) **`v6.0.2` ~ `v6.0.3`**（`7f71800` ~ `c345f54`）全部 macOS 适用与跨平台更新（完整保留 macOS-only 精简架构与运行时安全加固；直接忽略 Windows / Linux 专属代码与依赖 `user/custom.js` 的插件指引）

### Added, Fixed & Perf（Antigravity `2.35.1` 全链路适配 + 外观「跟随系统」开关 + Token 统计与指标胶囊升级 + 一键自动下载字体/ZIP 解压 + macOS 启动参数与代理保留 + `2,210` 条零冲突词典）
- **新增外观界面独立「跟随系统 / Follow System」开关，保留浅色/深色预设配对（`core/runtime.js` / `core/theme.css`，同步上游 #41）**：
  - 在「系统设置 → 外观界面」新增零配置膨胀的独立「跟随系统」拨动开关（直接复用客户端 `localStorage['antigravity-theme'] = 'system'`，不污染 `user/config.json`）：开启后随 macOS 昼夜自动切换当前选定的浅色 `preset`（如 `MO 莫兰迪色` / `✳️ Absolutely！`）与深色 `darkPreset`（如 `📖 暖纸深色` / `🌙 深色`），`A 原版配色` 与跟随系统解耦为纯手动原版直通档；
  - 开启跟随期间点击同极性预设原地更新配对，点击相反极性预设立即切换预览并自动退出跟随；补齐 `DEFAULT_EXCLUDE_I18N` 双语免翻守卫、`APPEARANCE_SKIP_SELECTOR` 跳过 `sidebar-agent-row-` 与 `Swarm` 子帧 `native` 原版档跟随系统双向极性同步（`window.__ag_swarm_wrote_native_dark_vars` + `--ag-swarm-theme-rev` 播报器刷新）。
- **「Token 统计」响应式布局升级、模型/Swarm 归因增强与底栏胶囊 `260ms` 悬浮意图及 Remote SSH 静默门禁（`core/runtime.js` / `core/theme.css` / `core/daemon.mjs`，同步上游 #38、#40）**：
  - **Remote SSH 无本地库胶囊自动隐身（修复上游 #38）**：`parseConversationMetrics()` 显式输出 `dbFound: true/false` 并纳入 `renderedSig`，前端 `shouldShowPendingForBox()` 通过 `hasLocalMetricsDb()` 区分「本地库已落盘首轮采样中」与「Remote SSH 会话库在远端主机」，彻底解决 Remote SSH 会话底部无限常驻 `采样中…` 的问题；
  - **底栏指标胶囊 `260ms` 悬浮意图与多胶囊零竞争**：为 `.ag-live-metrics-pill` 引入 `260ms` 悬停意图检测（`METRICS_HOVER_INTENT_MS`）与 `120ms` / `160ms` 隐藏宽限期，彻底消除光标从消息流滑向输入框时意外闪出详情浮层的打断感，并修复分屏多胶囊快速切换状态竞争；
  - **`@container` 响应式 `4:3` 布局与 `subgrid` 对齐**：将弹窗宽度适配升级为纯 CSS `container-type: inline-size` + `@container (max-width: 720px)`、固定 `162px` `.ag-ta-daily-stage` 日记录舞台、常驻联动筛选栏、CSS `subgrid` 行列对齐与 `ResizeObserver` 渐隐溢出同步（关闭设置弹窗或热重载时自动 `disconnect()`）；配额池徽标精简为 `Claude` 并附 `Claude 与 GPT-OSS 共享配额池` 提示；
  - **`2.35.0 / 2.35.1` SQLite 模型、Swarm 协作者与上下文口径对齐（`TA_CACHE_SCHEMA_REV = 5`）**：扩充 `TA_SLUG_LABELS` 至 **55 个模型标识**（覆盖 `Gemini 4 Hydrogen / Argon / Carbon / Neon`、`Claude Opus/Sonnet 5.5`、思考合并变体与 `GPT-OSS`）；支持 `Swarm` 协作者优先展示真实 `agentName`、零 Token 行跳过与 Claude 合并思考展示；修复后台任务唤醒场景多条 `[Message]` 步骤漏合并问题（精准排除 `/task-` 斜杠命令与 `sender=system` 系统回执），并在 `parseGenMetadataRow()` 解析 `estCtx` / `apiProvider` / `slug` / `thinkUnreported`。
- **内置 macOS 字体一键自动下载器、`.zip` 自动解压与 `doctor` 源码同步检查（`install.mjs`，同步上游 `v6.0.2` 与 `v6.0.3`）**：
  - 新增 `node install.mjs download-fonts` 与 `node install.mjs install-fonts --auto-download` 子命令：内置 3 枚 Anthropic 字体与 `170 MB` 精简拆分版 `Windows-Sarasa-Split-SC-TTF-v1.0.43.zip`（14 个 SC 字重 `.ttf`，macOS 通用；可选 `--super-ttc` 下载 `791 MB` `Sarasa-SuperTTC.ttc`）的 Google Drive 直链清单，采用 macOS `curl` → Node `22+` `fetch` 两级回退与二进制魔数校验（`PK\x03\x04` / TTF / `OTTO` / `true` / `ttcf`），拦截 HTML 拦截页与配额页；
  - `install-fonts --from` 原生支持 `.zip` 压缩包与目录内自动发现字体 `.zip`（使用 macOS 原生 `unzip` / `ditto` 解压至 `0700` 暂存目录，跳过 `__MACOSX` 与压缩包内符号链接），找到 `0` 个字体或下载失败时明确返回 `ok: false` 与非零退出码；抽离 `buildFontReport()` 统一注入 `doctor` / `install` / `verify`；
  - `doctor` 新增 `coreIntegrity.sourceSync` 字段，在仓库源码目录运行 `doctor` 时自动比对仓库 `core/*` 与已安装目录 SHA-256；修复 `probeRunningHostProcesses` / `readHostVersionAndProcesses` 的 macOS `.app` 路径正则以兼容父目录含空格。
- **macOS `relaunch` 与 `M2` 冷启动接力参数/代理保留及日志脱敏（`install.mjs` / `core/daemon.mjs`，同步上游 #39 macOS 部分）**：
  - `relaunch` 与守护进程 `M2` 冷启动接力自动提取并保留原进程命令行 `--flag`（过滤 `--updated` / `--remote-debugging-port` / `-psn_` 等一次性参数与无引号位置路径碎片）与代理参数/环境变量（按需补全 `HTTP_PROXY` / `HTTPS_PROXY` 并强制合并 `NO_PROXY` 环回列表 `localhost,127.0.0.1,::1`），输出日志自动对代理凭据与 iframe URL `token=` / `access_token=` 脱敏，并对高频 routine iframe 注入/附加日志按 `10` 分钟限频合并。
- **Antigravity `2.35.1` 全面汉化（`2,210` 条零冲突词典）与 `Swarm` `1.5s` 轮询零闪烁护盾（`core/i18n.json` / `core/runtime.js`）**：
  - 将零冲突基准词典从 `1,965` 条扩充至 **`2,210` 条**（同步适配 `2.35.1` Sentence Case 改写，保留 `DICT_CI` 向下兼容 `2.34.0`），新增 `step-plan-chip`、`items running/blocked`、`background tasks`、`waiting on you`、`Today/Yesterday`、`Allow plugin to ...?`、`Dismiss/Revoke/Resolved`、`plugin-theme-apply` 及面包屑用户实体名称免翻保护，并补充 `2.35.1` 用户内容容器到不可变排除域；
  - 针对 `Swarm` 插件子帧每 `1.5s` 全量重绘导致的英文闪回，新增 `installSwarmDomShields()` 实例级 `innerHTML` / `textContent` / `title` 同步预翻译护盾与 `scheduleFlush` 微任务突发加速（切 `EN` 或关闭汉化自动卸载还原），扩充 `SWARM_FRAME_ONLY_DICT` 与 Hive 图谱/消息/芯片动态翻译规则；冷启动自愈同步兼容 `hasAppMountAnchor`。

### Security & Ignored（安全加固保持与非 macOS / `custom.js` 项忽略）
- **保留并扩展运行时安全加固**：继续保持 `core/manifest.json` 启动与热重载 Fail-Closed SHA-256 强校验、零 `user/custom.js` / `new Function` / `window.__AG_PATCH_CTX__` 暴露、零外部 `antigravity-zh-title-patch.py` 执行与告警卡、`0700`/`0600` 属主独占权限收敛及 `--no-service` 无常驻模式；新引入的字体缓存与 `.zip` 临时解压目录同步收紧为 `0700` 并在解压扫描阶段忽略符号链接。
- **忽略 Windows / Linux 专属变更与 `custom.js` 插件指引**：依据本仓库 macOS-only 与安全加固定位，已直接忽略上游 `v6.0.2 ~ v6.0.3` 中的 Windows / Linux 专属代码（`syncWinTitleBarOverlay` 标题栏同步、`--custom-window-controls` CSS、Windows `.lnk` 限深扫描、Windows 系统代理注册表读取 `readWindowsSystemProxyFresh`/`detectWindowsSystemProxy`、PowerShell `.NET HttpClient` / `ZipFile` / UTF-16 注册表字体写入、`retire-super-ttc`、`unregisteredWinFonts`、`restartAntigravityRequired`、Linux `/proc/<pid>/cmdline`、`python3 -m zipfile` 及 `fc-cache`），并在 README 中不索引依赖 `user/custom.js` 的社区扩展（如 `ghang/ghang-antigravity-local-ui`），仅保留与 `theme-patch/` 完全独立的 macOS 原生插件索引。

---

## [v6.0.1-macos-hardened] - 2026-11-23

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity `2.34.0+` / `2.33.x`，向下完全兼容 `2.32.x` / `2.31.x` / `2.30.0`）  
> **变更定位**：同步上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) `v6.0.1`（`1de4319` ~ `526500f`）全部 macOS 适用更新（完整保留 macOS-only 精简架构与运行时安全加固；`29df839` 暖纸深色配色修复已于上一版本合入）

### Fixed（新建会话/窗口底部实时指标胶囊自愈加固、单帧自动补挂与首轮采样状态）
- **订阅回执自愈闭环与守护进程单飞合并锁（`core/runtime.js` / `core/daemon.mjs`）**：
  - 浏览器端新增 `sendMetricsSubscription()`，仅在 `__agRequestMetrics` 绑定调用成功后更新 `window.__ag_watched_cascade_sig` 与 `lastMetricsReqAt`；对尚未收到守护进程回执（`!(cid in metricsById)`）的活跃会话在 `>= 1200ms` 后自动重试订阅；
  - 守护进程端为 `syncMetricsForSession` 引入单飞合并锁（`metricsSyncInFlight` + `queuedMetricsSync`，并发合并 `force` 与 `skipDomEval` 标志），彻底消除早期注入或跨窗切换导致的「必须切去其他会话再切回才出指标」锁死问题。
- **输入框重建单帧（`<40ms`）自动补挂（`core/runtime.js`）**：
  - 新增零流式开销的输入框结构观察器 `ensureMetricsDomObserver()`（通过 `METRICS_DOM_SKIP_SEL` 自动跳过 `[data-markdown-root]`、代码块、Monaco、终端与侧栏列表等高频文本流），当呼出 `Swarm` / Artifact 侧栏或权限卡切换触发 React 重建输入框时通过 `scheduleMetricsDomSync()` 单帧自动补挂胶囊，消除最长 `3s` 的轮询空窗期；清理函数与 `modules.metrics: false` 关闭路径同步重置观察器状态。
- **新会话首轮「采样中…」低干扰占位、停笔即时拉取与 `conversation-view` 优先匹配（`core/runtime.js`）**：
  - 新开会话首轮生成期间（检测到 `[data-testid="input-cancel-button"]` 或其移除后 `2.5s` 过渡窗内）尚无历史 `gen_metadata` 时展示圆环 + `采样中…` / `Measuring…`（支持 `[ EN | 中文 ]` 切换时通过 `refreshSelfOwnedUiLang()` 即刻刷新文案）；
  - 检测到 `input-cancel-button` 移除（模型停笔瞬间）时在 `100ms` 与 `450ms` 主动触发 SQLite 指标拉取，无需等待 `2.5s` 后台轮询；
  - 收窄 `resolveBoxCascadeId()` 优先匹配 `[data-testid="conversation-view"][data-cascade-id]`，防止内层非 UUID 属性遮蔽；`__ag_render_metrics` 优先重解析当前输入框 `cascadeId` 避免旧属性残留。
- **版本元数据同步（`install.mjs` / `core/manifest.json` / `README.md` / `SKILL.md`）**：
  - 对齐 `BASE_VERSION` / `PATCH_VERSION` 为 `20261123-v6.0.1`、可选启动器 `CFBundleShortVersionString` 为 `6.0.1`（`CFBundleVersion: 601`），并重建 `core/manifest.json`（`version: "6.0.1"`、`platform: "darwin"`）四件套 SHA-256 校验清单。

---

## [v6.0.0-macos-hardened] - 2026-11-23

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity `2.34.0+` / `2.33.x`，向下完全兼容 `2.32.x` / `2.31.x` / `2.30.0`）  
> **变更定位**：同步上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) `v6.0.0`（`7c35a64`）及后续修复至 `29df839` 全部 macOS 适用与跨平台更新（直接忽略 Windows 专属变更，完整保留 macOS-only 精简架构与运行时安全加固）

### Added & Changed（全新默认「莫兰迪古典矿物」配色、五段式主题胶囊、`[ EN | 中文 ]` 零重刷语言双切、单层合并输入框与 `1,965` 条词典）
- **全新默认「莫兰迪古典矿物（`morandi`）」全 UI 配色与单层合并 `2px` 对话框（`core/theme.css` / `user/config.json` / `install.mjs`）**：
  - 全域采用「暖宣纸灰画布 `#F4F1EA` + 亚麻石膏侧栏 `#E8E3D9` + 烟岚石青/青瓷/藤赭古典矿物语义色」冷暖互补体系；安装器新增 `--preset` / `--dark-preset` 参数合法性校验，旧版默认 `"high-contrast"` 升级时自动平滑迁移至 `"morandi"`；
  - 重构主对话、新建对话首页与子 Agent 侧栏输入框：移除内外双层套框，合并为单层 `2px` 同心内曲率粗线（`MO` 与 `🌙` 采用雾霭青灰 → 烟岚石青矿石色框与按钮；`Absolutely！` 与 `📖 暖纸深色` 完整保留经典 Claude 暖陶橙色系 `#DFAC98 / #6E4436 → #A64229 / #D97757` 与 `#D97757` 主按钮，并同步上游 `29df839` 恢复原汁原味 Claude 暖纸深夜 `#242320` / `#1B1A18` / `#F3F0E4` 暗色盘；保留语音光环 `voice-glow-ring` 与 `voice-live-pill` 动效隔离）；
  - 升级底部实时指标胶囊为中英双语上下文圆环进度（`.ag-ctx-ring`）与精简 4 行矿石色悬停详情卡（支持在 `user/config.json` 中显式配置 `"metricsMode": "full"` 切回旧版全量行内展示）。
- **外观界面五段式主题胶囊 `[ A | ✳️ | MO | 📖 | 🌙 ]` 与 `<1ms` 原版旁路（`core/runtime.js` / `core/daemon.mjs` / `core/theme.css`）**：
  - 在「系统设置 → 外观界面」集成 `A 原版配色`、`✳️ Absolutely！`、`MO 莫兰迪色`、`📖 暖纸深色`、`🌙 深色` 五段唯一高亮胶囊，内置指针停留原生英文气泡防逃逸压制与 `120ms` 防抖落盘；
  - 通过 `/* __AG_THEME_RULES_START__ */` 与 `/* __AG_WIDGETS_CSS_START__ */` 将样式表三路拆分为 `#ag-font-faces`（常驻隔离防缺字）、`#ag-custom-fonts` 与 `#ag-ui-widgets`，切入 `A 原版配色` 时硬件级旁路主题与自定义字体（耗时 `<1ms`），并自动清理 `Swarm` 插件子帧残留内联变量恢复官方原貌。
- **外观界面独立 `[ EN | 中文 ]` 零重刷二元语言切换与 `1,965` 条零冲突汉化（`core/runtime.js` / `core/daemon.mjs` / `core/i18n.json`）**：
  - 在外观 `.agy-card` 新增「界面语言 / Language」`[ EN | 中文 ]` 切换行（预留 `installedLocale` 扩展槽位）：切至 `EN` 即刻断开 `MutationObserver` 实现零监听开销、无损还原全页文本与属性，并同步双语指标胶囊、Token 统计侧栏与 `Swarm` 子帧；切回 `中文` 毫秒级全量重扫恢复，且将 `modules.i18n` 从 bundle 哈希剥离避免触发整页重注；
  - 扩充 23 条子 Agent 全视图、蜂群协作者（`Swarm Worker`）与最大化面板文案至 **`1,965` 条**（零大小写与弯直引号碰撞），新增 7 组子 Agent 动态翻译规则并修复复数 `'s'` 剥离对 `(12s)` 耗时的误伤，严格保护用户自定义子 Agent 名称不被误翻。
- **渲染性能优化、热重载广播顺序与安全落盘加固（`core/theme.css` / `core/daemon.mjs` / `core/runtime.js` / `assets/`）**：
  - 全面清除 `body:has()`、`:has(> body.dark)` 与全局 `:nth-child():has()` 桶并为 `[data-testid="conversation-list-sidebar"]` 虚拟滚动容器补齐不透明实色底，收敛 `--nux-focus-ring` 伪焦点橙框并优化 rAF 合批；
  - 新增 `persistLightPresetToUserConfig` / `persistUiLangToUserConfig` / `broadcastPresetToTargets` / `broadcastUiLangToTargets` 与 `targetLightPresets` 跨窗口及 Swarm 子帧同步，沿用 `writePrivateUserConfigAtomicSync`（`0700`/`0600` 属主独占权限 + POSIX 原子重命名），并将外部配置变更广播移至 `cachedInjectScript` 与 `cachedBundleSig` 重建完成之后以消除竞态；
  - 同步更新 `assets/` 下 v6.0.0 四张实机预览截图，并对齐 `core/manifest.json`（`version: "6.0.0"`、`platform: "darwin"`）与 `README.md` / `SKILL.md`。

### Security & Ignored（安全加固保持与 Windows 专属忽略）
- **保留运行时安全加固**：继续保持 `core/manifest.json` 启动与热重载 Fail-Closed SHA-256 校验、零 `user/custom.js` / `new Function` / `window.__AG_PATCH_CTX__`、零外部 `antigravity-zh-title-patch.py` 执行与告警卡、全目录 `0700`/`0600` 权限收敛及 `--no-service` 模式。
- **忽略 Windows 专属变更**：依据本仓库 macOS-only 定位，已直接忽略上游 `v6.0.0` 中的 Windows 专属代码与文档（`syncWinTitleBarOverlay` 顶栏同步、Windows NTFS Defender `EPERM`/`EBUSY` 5 次退避写盘回退 `atomicWriteTextFileSync`、`html[data-ag-os="win32"]` CSS 选择器，以及 Windows 拆分字体包 / `SuperTTC` / WSL2 文档指引）。

---

## [v5.5.5-macos-hardened] - 2026-11-22

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity `2.34.0+` / `2.33.x`，向下完全兼容 `2.32.x` / `2.31.x` / `2.30.0`）  
> **变更定位**：同步上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) `v5.5.1 ~ v5.5.5` 全部 macOS 适用与跨平台更新（直接忽略 Windows 专属变更，完整保留 macOS-only 精简架构与运行时安全加固）

### Added（系统设置「Token 统计」多维增量分析面板、Browser 级 CDP 事件发现与 MIT 开源协议）
- **新增「系统设置 → 本地扩展 → Token 统计」多维增量分析面板与 `.cache/` 私有持久化索引（同步上游 `v5.5.3` / `v5.5.4`，含 #25、#28）**：
  - 基于 Node.js `>= 22.13` 原生 `node:sqlite` 只读增量聚合本地 `conversations/*.db` 与 `conversation_summaries.db`，提供 4 口径 KPI、7/30/90/全部天时间窗、26 周贡献热力图、近 14 日堆叠趋势、具体模型/配额池（含 `2.34.0` `Carbon`/`Neon`/`Argon`/`Sonnet 5.5`）与 6 类工作场景（含新版 Orchestrator `step_type = 101` 规划态归因与收窄后的 `memory` 路径匹配）、父会话展开子 Agent 与低缓存命中率预警；
  - 引入带 `TA_CACHE_SALT` 算法指纹校验的磁盘持久化索引 `.cache/token-analytics-index.json`（延续本仓库权限加固规范：`.cache/` `0700`、索引文件 `0600` 原子替换；空闲 10 分钟自动回收内存，`Shift` + 点击「刷新」强制全量重算，`uninstall` 自动清理 `.cache/`）；SQL 层通过 `CASE` 跳过占库体积 ~92% 的 `step_type = 132` 溢出页并对近 24h 活跃库采用 `WHERE idx >= ?` + 冻结前缀 `hex` 锚点增量追加；
  - `user/config.json` 新增 `modules.tokenAnalytics: true` 开关，关闭时及 `plugin://swarm--` 子 `iframe` 动态剥离 ~100 KB CSS/JS 载荷。
- **新增 Browser 级 CDP 事件驱动目标发现与冷启动重载防误拉黑（同步上游 `v5.5.2` / `v5.5.3`，含 #21、#22）**：
  - 订阅 `Target.setDiscoverTargets` 将新开窗口、唤醒窗口与 Swarm 子帧发现注入压至毫秒级；在线态非心跳拍跳过 5/6 的 `/json/list` HTTP 轮询（降频 83%）；校验 `/json/version` 防止 `fallbackPort` 误连外部 Chrome/Edge；将 `about:` / `chrome-error:` / `data:` 识别为 `'pending'` 并统一接入有限退避复检，解决冷启动切端口重载误拉黑为 `non_host` 的问题。
- **补充 MIT `LICENSE` 开源许可协议（同步上游 `v5.5.5`）**：
  - 同步上游根目录 `LICENSE` 文件并纳入 `install.mjs pack` 发行打包清单。

### Changed & Perf（Antigravity `2.34.0` 适配、`1,942` 条词典、macOS 稳定 Node 路径与双端渲染/守护降耗）
- **适配 Antigravity `2.34.0` 双端界面漂移并将汉化词典扩充至 `1,942` 条（同步上游 `v5.5.3` / `v5.5.5`，含 #27）**：
  - 修复 `.inline-pill[data-uri]` 行内文件胶囊误落衬线字体并纳入 `DEFAULT_EXCLUDE_I18N` 不可变排除域；还原非文件类 `.inline-pill` 的 `Google Sans Flex` UI 字体栈；将 `Quote` / `Comment` 收归交互控件上下文门禁防误译；
  - 支持 `2.34.0` 无括号模型努力度档位（如 `Gemini 4 Neon Extra High` → `Gemini 4 Neon · 超高`）与 `…`/`...` 省略号双向回退匹配；新增 82 条词条（含 2 条编排器文案与 Swarm 状态词条）；补齐内置浏览器三层打孔选择器（`:not([data-has-three-layer-browser-hole="true"])`）与 `O(1)` `:not([data-has-browser-hole="true"])`；
  - 宿主 `#agy-new-themes-fonts` 或原生 Google Fonts 链接就绪后自动移除重复保底 `#ag-google-sans-flex-fonts`（支持 `modules.googleFonts: false`）。
- **macOS Homebrew / `fnm` 稳定 Node 软链解析（同步上游 `v5.5.2`，修复 #20）**：
  - `install.mjs` 新增 `resolveStableNodeExecPath()`，经 `fs.realpathSync` 同实体校验后将 Homebrew 版本化 `Cellar` 路径与 `fnm` 默认别名还原为稳定软链写入 LaunchAgent `.plist`（并在 `doctor` 输出 `node.serviceExecPath`），彻底避免 `brew upgrade node && brew cleanup` 后守护进程失效；`detectEnvironment` 字体匹配同步兼容繁体 `更紗`。
- **守护进程空闲零子进程短路、异常落盘与渲染器热路径减负（同步上游 `v5.5.2 ~ v5.5.5`，含 #30、#32）**：
  - macOS 空闲期改用 `SingletonLock` 软链 PID 存活预检替代每 `2.5s` 派生 `ps` 子进程；`hasActiveConversationWalWrite` 增加 `procBirthMs` 过滤防止上一轮残留 `.db-wal` 误拦截 M2 冷启动接力；`refreshLineageIndex` 自动将 5 分钟以上历史空库移出高频轮询队列；
  - 新增 `uncaughtExceptionMonitor`、非零退出码旁路日志与守护启动状态记录（写入 `0600` 私有日志），支持 `--keep-alive` 健康检查短路（仅在确认接管时执行 fail-closed SHA-256 校验与 bundle 构建）；
  - 清零 `core/theme.css` 末尾 `*` 通配符并以 `:where(...)` / 层叠特异度替代 8 重 `:not(*)` 与蜡封 `:not(:has(...))` 反向重算；`core/runtime.js` 新增 `syncChuanbanPreset()` 签名短路、`__ag_appearance_toggle_observer` 对话正文子树跳过、`__ag_i18n_observer` 自写入 `O(1)` 短路、指标胶囊 `requestAnimationFrame` 合批复测与热力图 Tooltip 悬停动态挂/卸监听器。

### Ignored（Windows 专属变更）
- 依据本仓库 macOS-only 定位，已直接忽略上游 `v5.5.2 ~ v5.5.5` 中的 Windows 专属代码（`SuperTTC` 拆分字体退订与注册表清理、WSL2 异步探测与 P9 UNC 暂存、Windows 计划任务 `TimeTrigger` / `keepAliveTask` / `.lnk` 快捷方式修复与 `detached spawn` CWD 补丁），以及本仓库精简后已不存在对应变量的 `v5.5.1` `lastBestEffortPayloadCache` TDZ 补丁。

---

## [v5.5.0-macos-hardened] - 2026-11-19

> **适用平台**：仅限 **macOS（`darwin`）**（Antigravity `2.33.0+`，向下完全兼容 `2.32.x` / `2.31.x` / `2.30.0`）  
> **变更定位**：基于上游 `v5.5.0` 基线精简为 **macOS 专属版本**，落地 **运行时安全加固（Risk 2）**，并全面对齐当前仓库配置、清单元数据与安装说明

### Removed & Changed（macOS 专属精简）
- **移除全部非 macOS 平台分支与冗余逻辑（`install.mjs` / `core/daemon.mjs` / `core/runtime.js` / `core/theme.css`）**：
  - 删除 Windows（`.lnk` 快捷方式修补、PowerShell / `tasklist` / `wmic`、WSL2 SQLite 双轨、DirectWrite 字体轴补丁、计划任务自启）与 Linux（`.desktop`、`systemd`、`fc-list` 等）代码路径；
  - 在 `install.mjs` 与 `core/daemon.mjs` 入口显式增加 `process.platform !== 'darwin'` 守卫，非 macOS 平台直接报错退出；
  - 精简字体检测与服务注册路径，仅保留 macOS `~/Library/Fonts`、LaunchAgent（`launchctl`）与单图标 `M2` 冷启动接力架构。

### Security（运行时完整性校验、移除任意代码注入与最小权限收敛）
- **移除动态代码注入与外部脚本自动拉起（`core/daemon.mjs` / `core/runtime.js` / `core/theme.css` / `install.mjs` / `user/`）**：
  - 删除 `user/custom.js`、`modules.customJs`、浏览器端 `new Function(...)` 执行通道与 `window.__AG_PATCH_CTX__` 暴露面；`user/` 层收窄为纯声明式配置（`config.json`）、纯 CSS（`custom.css`）与词典覆盖（`i18n.override.json`）；
  - 移除守护进程对外部 `~/.gemini/antigravity/scripts/antigravity-zh-title-patch.py` 的自动检测与 `python3` 执行调用，以及对应悬浮告警卡（`.ag-tt-warn` / `.ag-tt-copy-btn`）UI 与样式逻辑。
- **守护进程运行时 `core/manifest.json` SHA-256 强校验（Fail-Closed）（`core/daemon.mjs`）**：
  - 启动阶段与每次核心文件热重载前，基于单次读取的 Buffer 同步校验 `core/manifest.json` 中 4 个核心文件（`daemon.mjs`、`runtime.js`、`theme.css`、`i18n.json`）的 SHA-256 与字节长度，消除 TOCTOU 窗口；缺失或校验失败时启动即非零退出、运行期拒绝注入。
- **权限收敛与无常驻安装模式（`install.mjs` / `core/daemon.mjs`）**：
  - 将安装目录 `~/.gemini/antigravity/theme-patch/`、核心脚本、配置文件、LaunchAgent `.plist`、包装脚本及锁文件统一收紧为属主独占权限（目录与可执行脚本 `0700`，数据/配置/日志 `0600`）；
  - 将 LaunchAgent 标准输出/错误日志从公共 `/tmp` 迁移至私有目录 `~/.gemini/antigravity/theme-patch/logs/daemon.{log,err}`（保留原位体积自截断保护）；
  - 新增 `node install.mjs install --no-service` 无常驻后台安装选项（跳过 LaunchAgent 注册并清理已有后台常驻服务，支持按需手动运行 `daemon.mjs` 或 `daemon.mjs --once`）。

### Docs & Config（仓库配置与安装说明对齐）
- 更新 `install.mjs` 与 `core/manifest.json` 的仓库元数据：`distribution.githubRepo` 对齐为 `https://github.com/henrychou0312/chuanban-antigravity-theme`，新增 `platform: "darwin"` 与 `distribution.upstreamRepo` 追溯上游来源；
- 对齐 `README.md` 与 `SKILL.md` 中的徽章、仓库链接、AI Agent 一键安装/升级克隆地址、`doctor` / `install` / `verify` 输出字段说明，并在 `README.md` 补充 macOS 手动终端安装步骤；
- 在 `.gitignore` 补充忽略本地运行与备份产物（`logs/`、`backups/`、`core.prev/`、`.DS_Store`）。

---

> **上游历史基线说明**：以下 `v5.5.0` 及更早版本记录保留自上游 [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) 作为功能演进参考（其中涉及的 Windows / Linux 适配、`user/custom.js` 与 `antigravity-zh-title-patch.py` 等能力已于上方 `v5.5.0-macos-hardened` 精简或移除）。

## [v5.5.0] - 2026-11-19

> **适用版本**：Antigravity `2.33.0+`（macOS `CL=1023160026` / Windows `CL=1028566590`，向下完全兼容 `2.32.x` / `2.31.x` / `2.30.0`）  
> **核验基线**：macOS `2.33.0` × Windows 11 `2.33.0`（`2.4x HiDPI DirectWrite` `W550-Check 1 ~ 5` 真机 CDP 全绿联合定版）  
> **核心定位**：`2.33.0` `cdpPipe` 迁移后的**单图标纯净模式 + `M1 + M2` 零侵入双保险 CDP Opt-in 启动架构** + **UI 西文原生切换 `Google Sans Flex` 可变字体引擎 × 中文更纱黑体精密字重桥接（含防脱靶保底）** + **macOS 浅色全域活字润墨与 UI 视觉字重微平衡** + **Windows `DirectWrite` 正文字重轴与多进程零开销短路加固** + **`1,860` 条零冲突词典**

### Changed & Added（`2.33.0+` 单图标 `M1 + M2` 启动接力、UI `Google Sans Flex` 迁移与防脱靶保底、macOS 全域润墨平衡与 `1,860` 条词典）
- **落地单图标纯净模式 + `M1 + M2` 双保险零侵入 CDP Opt-in 启动接力机制，根治 `2.33.0` 默认移除 `DevToolsActivePort` 导致的注入断联（`install.mjs` / `core/daemon.mjs` / `user/config.json`）**：
  - **根因背景**：Antigravity `2.33.0` 将内置浏览器操控通道切换至匿名管道 `cdpPipe.js`，主进程移除无条件 `appendSwitch('remote-debugging-port', '0')` 并在未传参启动时调用 `removeStaleActivePortFile()` 清理 `DevToolsActivePort`（显式传入 `--remote-debugging-port=0` 时则原生保留 `0o600` 端口文件）；同时 Windows `electron-updater` `quitAndInstall()` 更新重启会以 `--updated --force-run` 吞掉快捷方式参数；
  - **M1（单图标原地打标与一键平滑接力 `relaunch`）**：Windows 端自动幂等扫描并原地修补桌面、公共桌面、开始菜单与任务栏 5 处 `Antigravity.lnk` 快捷方式参数（支持 UTF-8 中文用户名/桌面目录与 `CloseMainWindow() + WaitForExit(1800)` 优雅刷盘退出），Linux 端写入 `~/.local/share/applications/antigravity.desktop`；macOS 端默认采用**单图标纯净模式**（不生成第二个应用图标，仅在显式传 `--with-launcher` 时才按需生成带 `LSUIElement` 的启动器，默认安装时自动注销并回收历史 `(Theme).app`）；新增 `node install.mjs relaunch [--channel ...] [--force]` 子命令（默认内置 15s `.db-wal` 活跃对话防误杀门禁、SingletonLock 释放等待与重注验收）；
  - **M2（后台守护进程早期冷启动无感自动接力 `cdpAutoRelaunch` + Windows 双层零开销短路 + `sidecar_sdk` 伴生进程过滤）**：当 `daemon.mjs` 处于 0 活跃 CDP 目标时（Windows 端内置 `exemptedHostPidByChannel` 内存级 `0.02ms` 短路 + `knownNonHostPids` 同名渲染子进程缓存，实现空闲态 **0 次 `tasklist`、0 次 PowerShell**，并在全平台精准过滤 `--import=|sidecar_sdk|--ms-enable-electron-run-as-node` 插件伴生进程防误判），若探测到无 `--remote-debugging-port` 启动的客户端处于严苛冷启动窗口内（常规启动 `<= 12s`、更新重启 `--updated <= 25s`）、近 15s 无活跃会话 `.db-wal` 写入且未触发 60s 冷却防死锁，自动优雅终止并补挂 `--remote-debugging-port=0` 接力拉起；对运行已超窗口期的存量会话严格豁免（每 PID 仅输出单行提醒，绝不刷屏、绝不误杀）。
- **UI 西文排版全面切换至官方原生 `Google Sans Flex` 可变字体引擎，内置防脱靶加固并保留更纱黑体与对话正文 `Anthropic Serif`（`core/theme.css` / `core/runtime.js` / `install.mjs`）**：
  - 移除 `Anthropic Sans` `@font-face` 与 UI 负字距覆盖，完整放行官方 `Google Sans Flex` 的可变字重阶梯（`350 / 450 / 550 / 650`）、`wdth: 92`、`ROND: 0/20` 与 `slnt: -10` 光学斜体轴（同时保留用户切换官方 `Inter` 偏好的分支）；
  - **防脱靶保底设施（`#ag-google-sans-flex-fonts`）**：无论宿主因历史 `System UI` 旧存档、VS Code `settings.json` 自定义 `font.family`、`hasEditor` 编辑器标签页还是 `Swarm` 独立子帧而漏挂 `#agy-new-themes-fonts` 或拔掉 `data-agy-font`，运行时均自动补挂 `Google Sans Flex` 字体表并保底驱动 `body:not([data-agy-font="inter"])` 字宽/字重轴（同时严格隔离 Monaco、Xterm、KaTeX 与图标字体）；
  - 新增内部桥接族 `AgSarasaUI` `@font-face`（`100..299 -> Light`、`300..499 -> Regular`、`500..639 -> SemiBold`、`640..900 -> Bold` 及其斜体），紧随 `'Google Sans Flex', 'Google Sans'` 之后、排在 `system-ui / Segoe UI` 之前，彻底解决官方 `350` 字重导致 `Sarasa-SuperTTC` 向下误落 `Light (300)` 发虚及 Windows `FontLink` 微软雅黑截胡两大隐患；
  - 对话正文与 Markdown/Artifact（`[data-markdown-root]` 等）100% 保持 `Anthropic Serif` + `Sarasa Mono Slab SC` 经典书卷衬线，局部隔离外层 `wdth: 92` 窄轴污染，并在 Windows `DirectWrite`（`html[data-ag-os="win32"]`）下为 `<p> / <li> / <blockquote> / <td>` 全量补齐 `'wght' 400/500/600, 'opsz' 16` 轴驱动，防止子节点回落 `300 Display Light`。
- **macOS 浅色模式全域活字润墨与 UI 视觉字重微平衡（严格限定 `html[data-ag-os="darwin"]`，Windows 保持零改动）（`core/theme.css`）**：
  - 采用自适配文字本身颜色的 `color-mix(in srgb, currentColor ..., transparent)` 微光晕，为 macOS `CoreText` 暖纸浅色模式下的 UI 全局、对话正文与 Markdown 标题/加粗赋予温润活字纸面压印感（代码块、Monaco 编辑器、终端与微字号指标胶囊保持零阴影锐利边缘）；
  - 针对润墨带来的笔画光学扩张，精细微调 macOS 浅色 UI 初始字重（UI 标准字重极轻微下调 `350 -> 340` / 侧栏行 `400 -> 388`，UI 中黑与加粗字重适度收细 `450 -> 430` / 控件 `500 -> 455` / 选中项 `520 -> 488` / UI 粗体 `650 -> 545~560`），兼顾纸墨温度与笔画呼吸感。
- **修复 `2.33.0` 移除 `data-newux-theme="onyx"` 后的选择器失配与 `doctor` 假绿盲区（`core/theme.css` / `install.mjs`）**：
  - 为浅色/深色/暖炭深色侧栏选中项 `.agy-sidebar-row[data-selected="true"]` 与 `.surface-composer-card` 补齐无 `data-newux-theme` 的 `body[data-agy-theme]` 并列选择器，防止 `2.33.0` 新增原生内阴影微框穿透暖纸侧栏；
  - `node install.mjs doctor` 按通道精确核对运行中主进程参数与 `cdpStatus`（`ready` / `missing_opt_in_flag` / `app_not_running`），未带端口运行时明确返回 `ok: false` 与 `remediation` 引导，消除静默假绿。
- **扩充静态汉化词典 70 条至 `1,860` 条（`core/i18n.json`）**：
  - 覆盖 `2.33.0` 新增插件组合包（`Bundles`）、内置浏览器数据与按站点管理 Cookie、快捷键方案（`Keybinding Scheme`）、外观字体 `System UI` / `Appears larger on mobile`、支线提问插入主对话、语音听写麦克风状态、虚拟机初始化流程（`Setup Script`）与蜂群回放对比文案，严格保持 0 大小写与弯直引号碰撞。

---

## [v5.4.3] - 2026-11-18

> **适用版本**：Antigravity `2.32.2+` / `2.32.1`（`CL=1022991777`，向下完全兼容 `2.32.0` / `2.31.x` / `2.30.0`）  
> **核验基线**：macOS `2.32.2` × Windows 11 `2.32.2`（Electron `44.9.1` `wcv` 三层堆栈、多路平铺分屏、`/btw` 支线提问与子 Agent 侧栏实时指标胶囊、`Gemini 4 Carbon` 512k 动态上下文及全链路 CDP 断言验收）  
> **社区致谢**：特别感谢 [@CaramelizedCUDA](https://github.com/CaramelizedCUDA)（[Issue #16](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/16) · [PR #17](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/17)）对多路分屏、`/btw` 支线提问侧栏独立指标胶囊与窄栏动态折行阈值的完整根因分析与高质量实现！

### Fixed（多路分屏/`/btw`/子 Agent 侧栏独立指标胶囊、Swarm 深色预设瞬时中继、冷启动自锁修复、历史标题隔离与标题补丁交互复制闭环）
- **支持双/三/四分屏对话、`/btw`（支线提问）与子 Agent 侧栏对话标签页独立实时指标胶囊及窄分屏动态折行（`core/daemon.mjs` / `core/runtime.js` / `core/theme.css` / `install.mjs`，合入 [#17](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/17) 修复 [#16](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/16)）**：
  - 将单输入框单例挂载升级为全输入框遍历（`getAllInputBoxes()` + `.ag-live-metrics-pill`，仅当前聚焦面板保留唯一 `#ag-live-metrics-pill` 向后兼容），通过 `conversation-view[data-cascade-id]`、`side-question-tab-conversation[data-cascade-id]`、`subagent-tab-conversation[data-cascade-id]`（含 `[data-media-drop-scope="subpane"]`）及 `[data-active-tab-id^="side_question__"]` / `[data-active-tab-id^="subagent_convo__"]` 精准绑定各分屏、`/btw` 与子 Agent 标签页独立会话（未发送空白草稿与混合新建首页零串染，无模型选择器面板自动隐藏胶囊左分割竖线），并基于 `WeakMap` 隔离各面板 `ResizeObserver` 与悬浮详情卡（无缝兼容标题外挂 `160ms` 复制按钮悬停桥接，流式刷新期间自动保持 `✓ 已复制` 状态不冲刷）；
  - `daemon.mjs` 将每个 CDP 目标的标量订阅升级为 `watchedCascadeIds[]` 与 `perCascadeState` 映射表，单拍批量推送多路会话指标；`runtime.js` 依据胶囊自然 `scrollWidth` 动态上调 `middle -> bottom` 折行阈值（保留 `+16px` 滞回与极窄单行省略兜底），根治窄分屏下 `+N sub` 被过早截断的问题。
- **加固 `plugin://swarm--` 子帧 `darkPreset`（📖 ↔ 🌙）`<1ms` 瞬时同步与重载/损坏配置防回退保护（`core/daemon.mjs` / `core/runtime.js`）**：
  - 新增 `targetDarkPresets` 宿主预设状态表、`resolveParentDarkPreset()`、`syncDarkPresetToChildIframes()` 与 `window.__ag_set_host_dark_preset` / `window.__ag_host_dark_preset` 预置契约，同步写入子帧 `NewDocument` 注入签名，彻底消除切换「Claude 暖纸深夜」时的 ~200ms 异色闪烁以及 `--safe-mode` 或 `user/config.json` 损坏保护态下新开/重载子帧回退冷碳黑的分裂缺陷。
- **修复 `coldBootHealer` 二次复检（`attempt === 2`）被自身 `HEAD /main.js` 探测条目污染导致自锁 `no-perf-entry` 的缺陷（`core/runtime.js`）**：
  - 根治第 1 轮 `fetch('/main.js', { method: 'HEAD' })` 向 `PerformanceResourceTiming` 写入 `initiatorType: "fetch"`（`decodedBodySize: 0`）后，第 2 轮复检 `entries[entries.length - 1]` 误取 0 字节 `HEAD` 条目而提前退出（`skippedReason: "no-perf-entry"`）的隐藏缺陷；
  - 新增 `resolveInitialMainBundleSize()` 优先筛选 `initiatorType === 'script'` 非零条目并在模块初始化时持久化快照 `window.__ag_coldboot_initial_main_size`，同时免疫长会话 250 条 `ResourceTiming` 环形缓冲淘汰。
- **升级中文标题外挂状态提示与悬浮详情卡「一键复制修复命令」闭环（`core/daemon.mjs` / `core/runtime.js` / `core/theme.css`）**：
  - 修正 `daemon.mjs` 对 `antigravity-zh-title-patch.py` v2.1 输出 `中文标题补丁写入磁盘成功` 的自动修补日志识别；
  - 针对客户端自动升级（如 `2.32.2`）后的 `tcc_blocked`（macOS「App 管理」权限拦截）与 `stale_inode`（磁盘已修补但后台 `language_server` 仍驻留旧镜像）两类状态，重构 `#ag-live-metrics-tooltip .ag-tt-warn` 告警卡片：支持完整自动换行防截断、清晰说明拦截/重载原因、展示完整可执行终端命令，并新增 `160ms` 悬停桥接与 `.ag-tt-copy-btn` **「复制命令」一键交互按钮**（无告警时继续保持 `pointer-events: none` 零遮挡）。
- **补齐历史对话列表 `[data-testid="conversation-row-history"]` 汉化隔离保护与排版对称（`core/runtime.js` / `core/daemon.mjs` / `core/theme.css`）**：
  - 同步排除 `[data-testid="conversation-row-history"]` 下的会话链接 `aria-label` 与 `.truncate` 标题节点，防止用户在历史对话列表中的英文会话标题（如 `Settings` / `Overview` / `Tasks`）被词典误翻。
- **新增 macOS / Linux `LaunchAgent` 后台日志体积原位自截断保护（`core/daemon.mjs`）**：
  - 针对 `2.32.2` 切换会话重建 `plugin://swarm--*` OOPIF 子帧产生的挂载日志，每 ~60s 巡检 `/tmp/antigravity-font-daemon.log`（及 `.err`），超过 `256 KB` 时保留最新 `64 KB` 完整行原位覆写（保持相同 `inode`，兼容 `O_APPEND` 句柄），杜绝长周期常驻日志无限膨胀。

### Added（Antigravity `2.32.2` 与 `Gemini 4 Carbon` 模型矩阵汉化扩充至 `1,790` 条）
- **新增 50 条 `2.32.2` 静态 UI 词条至 `1,790` 条（`core/i18n.json`）与 5 组精准动态规则（`core/runtime.js`）**：
  - 补齐账号与订阅页后端动态下发文案（`Your Plan`、`Your Plan: <Tier>` → `当前套餐：<Tier>`、`You are subscribed to the best Google AI plan.`、`Available AI Credits: <N>`、`Invite a Friend`、`Authenticated via / Managed by Enterprise Gateway`）、模型低配额告警（`Your quota for this model is running low.`）、Best-of-N 退出反馈问卷全套 8 条、MCP 参数重启说明、Google Drive `@drive:` 指引、远程会话手机扫码接续及校验超时提示，保持 100% 原始 JSON 零重复键、零大小写与弯直引号碰撞；
  - 新增 `RE_MODEL_EFFORT_LABEL` 并扩展 `RE_EFFORT_SUFFIX` / `EFFORT_MAP`（在 `Best of N` 多选、模型选择器 `aria-label`、单档位模型行与配额弹窗中自动将 `Gemini 4 Carbon (Minimal)` / `Gemini 4 Carbon (Medium)` / `GPT-OSS 120B (Medium)` / `Gemini 4 Hydrogen (XHigh)` 译为 `(最低)` / `(中)` / `(超高)`）及 `RE_SUMMARY_EXITED_CODE` / `RE_EXITED_CODE_ONLY`（将聊天流失败命令状态尾巴 `· Exited with code <N>` 实时译为 `· 退出码 <N>`）。

---

## [v5.4.2] - 2026-11-17

> **适用版本**：Antigravity `2.32.1+` / `2.32.0`（向下完全兼容 `2.31.x` / `2.30.0`）  
> **核验基线**：macOS `2.32.1` × Windows 11 `2.32.1`（`W542-Check 1 ~ 4` 真机验收 + `Claude Sonnet 5.5 High` 对抗性代码审查闭环）双端联合发版  
> **社区致谢**：特别感谢 [@honlam996](https://github.com/honlam996)（[Issue #14](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/14) · [PR #15](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/15)）对 `plugin://swarm--` 跨进程子帧双向主题失步的精准根因定位与高质量实况中继实现！

### Fixed（`plugin://swarm--` 跨进程子帧实时主题中继、判据重排、浅色内联变量兜底与配置防覆写加固）
- **宿主主窗口 → `plugin://swarm--*` OOPIF 子帧实时主题同步与零闪白预置（`core/daemon.mjs` / `core/runtime.js`，合入 [#15](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/15) 修复 [#14](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/14)）**：
  - `daemon.mjs` 将 `sync()` 与 `__agSetDarkPreset` 热重注编排为「先同步父级 `page`、后同步子级 `iframe`」，按 `parentId` 链路与所属通道（`stable` / `insiders` 严格隔离，支持同通道多窗口精确归属与断链同通道自愈）将主窗口真实解析主题通过新增 CDP 绑定 `__agSyncHostThemeMode` 即时中继至下属 Swarm 子帧（`<300ms`），同步串行预置子帧 `NewDocument` 脚本消除 `THEME_MODE_INHERIT` 下新开/重载子帧闪白，并在 `~15s` 心跳对账中补齐 `NewDocument` 脚本超时自愈；
  - `runtime.js` 修正 `IS_SWARM_PLUGIN_FRAME` 判据优先级（守护进程实况中继 `__ag_host_theme_mode` > `config.json` 显式 `dark/light` > 内联 `--background` 亮度 > `data-theme="dark"` > `systemPrefersDark`），剔除对 Swarm 前端初始默认 `<html data-theme="light">` 的误信，同步维护子帧 `colorScheme` 与原始 `data-theme` 快照并在 `enabled: false` 无损卸载时完整清理还原。
- **Swarm 插件子帧白天模式次级表面变量兜底（`core/theme.css`）**：
  - 在 `html[data-ag-page-type="plugin"]:not([data-ag-theme-mode="dark"])`（及 `vintage-deep` 复古暖棕变体）下补齐 `--primary-foreground`、`--secondary`、`--muted`、`--placeholder`、`--error` 覆盖，零侵入主窗口样式，彻底消除深切浅后残留深色半透明内联变量透出问题。
- **`user/config.json` UTF-8 BOM 兼容与异常 JSON 防覆写保护（`core/daemon.mjs` / `install.mjs`）**：
  - `readJsonSafe`、`persistDarkPresetToUserConfig` 与 `install.mjs` 自动剥离 Windows 记事本写入的 UTF-8 BOM（`\uFEFF`）；当用户正在手动编辑 `user/config.json` 导致临时语法不完整或文件被锁定时，外观面板点击 📖 / 🌙 按钮自动跳过落盘并清理 `.tmp-*` 临时文件，100% 保护已有 `themeVars` / `modules` 自定义配置零丢失。

---

## [v5.4.1] - 2026-11-17

> **适用版本**：Antigravity `2.32.1+` / `2.32.0`（向下完全兼容 `2.31.x` / `2.30.0`）  
> **致谢跟进**：围绕 [@CaramelizedCUDA](https://github.com/CaramelizedCUDA)（[Issue #13](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/13)）共创的 `claude-warm` 暖纸深夜预设补充客户端原生 UI 一键切换闭环！

### Added（「系统设置 → 外观界面」原生四段式胶囊 📖 书卷一键切换钮与自动持久化记忆）
- **新增客户端原生外观面板「暖纸深色 (📖)」可视化切换按钮（`core/daemon.mjs` / `core/runtime.js` / `core/theme.css`）**：
  - 在「系统设置 → 外观界面 → 主题模式」右侧的 `[data-slot="toggle-group"]` 胶囊中，采用末尾物理追加 + CSS Flexbox `order` 排序（100% 保护 React Fiber 前序兄弟节点指针），在 **☀️ 浅色** 与 **🌙 深色** 正中间无损嵌入同规格官方 `MenuBookIcon` **📖 书卷按钮**，形成四段式胶囊 **`[ 🖥️ | ☀️ | 📖 | 🌙 ]`**（悬停浮现不受 `.agy-card` 裁切的「暖纸深色」气泡）；
  - **0ms 瞬切与自动落盘永久记忆**：点击 **📖 书卷** 即刻切换至 `"darkPreset": "claude-warm"`（若当前在浅色或跟随系统模式，自动联动客户端切入底层真 `Dark` 模式，圆底高亮单独亮在 **📖** 上），并通过新增 CDP 绑定 `__agSetDarkPreset` 原子写回 `user/config.json` 并广播同步所有窗口与 `plugin://swarm--` 子帧；点击 **🌙 月亮** 即刻切回原版冷碳黑 `"onyx"` 并落盘；当 `enabled: false` 时完整清理还原原生三键胶囊。

---

## [v5.4.0] - 2026-11-17

> **适用版本**：Antigravity `2.32.1+` / `2.32.0`（向下完全兼容 `2.31.x` / `2.30.0`）  
> **核验基线**：macOS `2.32.1` × Windows 11 `2.32.1`（`winsqlite3.dll` 四斜杠 VFS 实证、内置浏览器 `127.0.0.1` 零误注、`claude-warm` 原生标题栏联动与真·中完整性 `S-1-16-8192` 全链路验收）双端联合发版  
> **社区致谢**：特别感谢 [@CaramelizedCUDA](https://github.com/CaramelizedCUDA)（[Issue #11](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/11) · [PR #12](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/12) · [Issue #13](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/13)）、[@lkw0831](https://github.com/lkw0831)（[Issue #10](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/10)）、[@suiahae](https://github.com/suiahae)（[Issue #8](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/8)）、[@peterhon168](https://github.com/peterhon168)（[Issue #9](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/9)）及 [@Misaka1ooo6](https://github.com/Misaka1ooo6) 的详尽复现、源码级根因定位与高质量代码贡献！

### Added（可选同族深色预设 `darkPreset: "claude-warm"` 与 `darkThemeVars` 定制）
- **新增可选深色模式预设 `darkPreset`（默认保持 `"onyx"` 零变化，新增 `"claude-warm"` 暖纸深夜，合入 [#13](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/13)）**：
  - 在 `user/config.json`（及 `install.mjs install --dark-preset <onyx|claude-warm>`）新增可选字段 `"darkPreset"`：缺省或设为 `"onyx"` 时 100% 保持原版冷碳黑 + `#2F71E3` 品牌蓝；设为 `"claude-warm"` 时启用与白天暖纸预设同族的 **「Claude 暖纸深夜」**（`#242320` 暖炭棕画布 + `#1B1A18` 侧栏外框 + `#2B2A26` 抬升卡片 + `#F3F0E4` 柔和象牙白文字 + `#D97757` 陶土暖橙按钮/蜡封聚焦框 `--ag-dark-wax-seal-hover`/暖陶 `+N sub` 徽标），2.5 秒热重载即时联动 Windows 原生标题栏、`curtainView` 幕布底色与 `plugin://swarm--` 蜂群子帧；
  - `user/config.json` 同步支持可选 `"darkThemeVars"` 对象（注入深色作用域 `#ag-user-theme-vars`），无需手写数百行 `custom.css` 即可按需微调任意深色核心表面变量。

### Fixed（宿主独占指纹门禁、WSL2 默认发行版与双轨 WAL 读取、Windows 跨完整性 `.pid` 围栏与 `ME` SDDL 自启）
- **守护进程宿主独占指纹先探后注与 `NewDocument` 0ms 防闪白空指针修复（`core/daemon.mjs` / `core/runtime.js` / `install.mjs`，合入 [#12](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/12) 修复 [#11](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/11)）**：
  - `daemon.mjs` 对 `127.0.0.1` / `localhost` 目标先执行无副作用三态探针 `HOST_PROBE_EXPRESSION`（校验 `window.__APP_CONFIG__.productName === 'antigravity'`、跨平台 `electronNative` Preload 桥接及 `/jetbox.css` / `data-agy-theme` 独占特征，显式放行 `plugin://swarm--*` 与 `vscode-file://`），确认非宿主的内置浏览器本地网页零注入、零绑定并按 `(targetId, origin)` 缓存跳过；
  - `runtime.js` 修复 `Page.addScriptToEvaluateOnNewDocument` 极早期 `document.documentElement === null` 导致的 `line 502` 空指针异常，并在 Preload 宿主命中时通过 `MutationObserver` 微秒级瞬时挂载样式消除冷启动/强刷闪白；`install.mjs` `inspectLiveWindow()` 同步跳过内置浏览器标签页。
- **Windows WSL2 默认发行版 `Lxss` 注册表兜底与 SQLite WAL 双轨只读读取（`core/daemon.mjs`，修复 [#10](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/10)）**：
  - 修复默认 WSL 发行版下 `%APPDATA%\Antigravity\wsl_state.json` 写入 `{"distro":""}` 导致跳过探测的问题：自动从 `HKCU\Software\Microsoft\Windows\CurrentVersion\Lxss` 精确读取 `DefaultDistribution`（命中后立即终止探测，0 休眠非默认 VM 误唤醒，无 `wsl_state.json` 的纯本地用户 0 调用）；
  - 新增 `withReadOnlyDb()` 与 `canUseSqliteFileUri()` 惰性探测根治 Windows `node:sqlite` 直连 `\\wsl.localhost` 9P 文件系统必报 `database is locked (5)` 的缺陷：对无非空 `-wal` 的历史/完结子库在 `Node >= 22.15 / 24` 下走四斜杠 `file:////...?immutable=1` 零锁零拷贝按需读页（`Node 22.13 ~ 22.14` 零异常平滑走本地快照），对存在活跃 `-wal` 的实时会话库自动快照 `.db` + `-wal` 至本地 NTFS `os.tmpdir()` 读取并即时清理。
- **Windows 登录自启跨周期 `.pid` 协作围栏与非提权 `schtasks /XML` `ME` SDDL 原生创建（`core/daemon.mjs` / `install.mjs`，修复 [#8](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/8)）**：
  - 根治 Windows 重启或快速启动（`HiberbootEnabled=1`）后遗留 `.pid` 撞上系统/跨完整性进程抛 `EPERM -> 'uncertain'` 导致守护进程静默 `exit(0)` 及 `install.mjs` 重装跳过删锁的死锁：穿透 `EPERM` 执行 `tasklist` 与 Win32 `Get-Process.StartTime` 出生时间戳比对，引入 `${pid}\nSTOP` 协作式所有权围栏（`45ms` 优雅让位、`80ms` 误删自愈、启动绝不自杀）与 `128KB` 滚动诊断日志 `%TEMP%\ag-theme-daemon.log`；
  - 将 Windows 计划任务升级为携带当前用户 `<UserId>` 与中完整性 `S:(ML;;NW;;;ME)` SDDL 的单次 UTF-16LE `schtasks /Create /XML`（非提权终端 `35ms` 零报错创建并支持跨完整性双向覆盖，彻底告别降级 `HKCU\Run`）。

---

## [v5.3.0] - 2026-11-15

> **适用版本**：Antigravity `2.32.1+` / `2.32.0`（`CL=1021296516`，向下完全兼容 `2.31.x` / `2.30.0`）  
> **核验基线**：macOS `2.32.1`（`846` 真实会话库 / `320` 子 Agent 大树压测） × Windows 11 `2.32.1`（`850` 库 NTFS + `\\wsl.localhost` 慢路径压测 & `DirectWrite` CDP 真机验收）双端联合发版  
> **社区致谢**：特别感谢 [@honlam996](https://github.com/honlam996)（[Issue #3](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/3) · [Issue #4](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/4) · [Issue #5](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/5) · [PR #6](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/6) · [PR #7](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/7)）的深入定位与高质量代码贡献！

### Added（子 Agent / 本地 `/swarm` 血缘遥测聚合、动态上下文上限与 `1,740` 条 `2.32.1` 词典）
- **子 Agent 与本地 `/swarm` 派生会话血缘索引及消耗汇总（`core/daemon.mjs` / `core/theme.css`，合入 [#7](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/7) 并追加规模化加固）**：
  - 读取会话 `.db` 中 `trajectory_metadata_blob` 的 Protobuf `field 5 (parentId)` 与 `field 6 (rootId)` 构建全树血缘图，支持根会话及任意中间节点向下递归汇总全部后代子 Agent 的调用次数、输入/缓存/思考/回复 Token；
  - 底部指标胶囊新增昼夜双色 `<span class="ag-sub-badge">+N sub</span>` 徽标，悬浮详情卡新增「子 Agent (`N`)」明细行并将「累计输出量」升级为 `总计 X (主 Y + 子 Z)`；
  - **846~850 库 / 320 子 Agent 规模化加固**：将 `childMetricsCache` LRU 容量由 `256` 扩充至 `4,096`（内存 `< 600 KB`，根除 `> 256` 子 Agent 按序遍历 100% 循环驱逐，单拍热态耗时由 `105.9ms` 降至 `2.26ms`）；为冷启动目录扫描与单会话未命中缓存读取增加每拍双重预算（`<= 45 DB / 60ms`）与损坏子库负缓存，渐进排空期展示 `· 同步中` 直至精确收敛。
- **模型真实动态上下文窗口读取与缓冲型调用速率守卫（`core/daemon.mjs`，合入 [#6](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/6)）**：
  - 从 `gen_metadata` `chat(9) -> chatStart(10) -> ctxWin(4)` 动态解析模型真实上下文上限（如 `256k` / `840k` / `1M`），新增 `user/config.json` `contextLimitOverride`（三级优先级：`contextLimitOverride > maxCtx > contextLimit`），支持 2.5 秒热重载即时生效；
  - 引入 `streamRatio` 物理判别拦截工具批量刷出导致的虚高流式 `tok/s`，非流式调用在胶囊内联展示等宽 `Hold X.Xs`，并在悬浮卡区分「端到端（含等待）」与「等待 | 刷出 | 总计」。
- **Antigravity `2.32.1` 双平台全量汉化覆盖，词典扩充至 `1,740` 条（`core/i18n.json` / `core/runtime.js`）**：
  - 新增 **110 条** `2.32.1` 静态词条（`1,630 -> 1,740` 条，保持 0 原始重复键、0 大小写与弯直引号碰撞），全覆盖 Swarm 2.0 蜂群概览/时间线/纪要员视图、MCP 交互卡片、图片附件与评论草稿恢复、WSL 远程连接面板、SSH 机器切换器、Windows 终端沙盒可用性警告及设置作用域标签；
  - 新增 **28 条**精准动态正则与 **26 条** `SWARM_FRAME_ONLY_DICT` 子帧隔离短词典（保护主窗口零误伤），以及严格限定 `[data-testid="ssh-machine-switcher-status"]` 的 `Connected to <host>` 动态规则；
  - **Markdown 渲染区内嵌 UI 控件属性白名单穿透（`core/runtime.js`）**：在保持 `[data-markdown-root]` 正文/代码块文本节点与用户 `<a title>` 零遍历（流式输出 `O(1)` 零开销）的前提下，定向汉化表格操作菜单（`Table options` / `Scrollable table`）、外部链接提示（`Opens external link: ...`）及内嵌对话/插件跳转按钮无障碍提示。

### Fixed（WSL2 UNC `0-I/O` 熔断闭环、`2.32.1` `.pdf-sdk-root` / 连字修复与 macOS 标题补丁健康提示）
- **Windows WSL2 UNC 慢路径 `45s` 熔断器全链路 `0-I/O` 闭环（`core/daemon.mjs`）**：
  - 闭合 `resolveConversationDbPath`、`getDbState`、`refreshLineageIndex`（含 `!backoffSkipped` 半截扫描保护，防止误删未扫血缘节点）、`parseConversationMetrics` 与 `syncMetricsForSession` 在 `\\wsl.localhost` / `\\wsl$` 挂起时的穿透漏点，拆分 `'missing'` / `'unc_deferred'` 内部哨兵消除双平台缺失子库二次 `statSync`，冷却期内实现 `0` 次底层 UNC 文件系统阻塞调用。
- **`2.32.1` `.pdf-sdk-root` 局部字体变量穿透、全局连字恢复与 Swarm 标题字重轴保护（`core/theme.css`）**：
  - 接管 `2.32.1` `jetbox.css` `@scope (.pdf-sdk-root)` 新增的 `--sdk-font-family`、`--sdk-font-family-mono`、`--sdk-comment-font-family` 与 `--agy-gsf-fvs`；
  - 显式声明 `font-variant-ligatures: normal !important`，中和 `2.32.1` `compiled_tailwind.css` 与 `swarm_styles.css` 新增 `no-contextual` 对全局连字的继承误关，并重置 Swarm 插件子帧标题的 Google Sans Flex 专有可变轴（保护 `Anthropic Sans` 粗体渲染）。
- **macOS 本地中文标题外挂脚本非侵入健康状态感知（`core/daemon.mjs` / `core/theme.css`）**：
  - 在 `darwin` 平台且本机存在可选外挂脚本状态时，自动识别后台热更新导致的 `language_server` 内存旧 `inode` 驻留或 macOS TCC 权限拦截，在指标胶囊渲染轻量橙点并在悬浮卡底部给出单行恢复指引（Windows 与未装外挂环境零开销、零显示）。

---

## [v5.2.0] - 2026-11-14

> **适用版本**：Antigravity `2.32.0+` / `2.31.2`（向下完全兼容 `2.31.1` / `2.31.0` / `2.30.0`）  
> **核验基线**：macOS Antigravity `2.32.0` 二进制与实机 CDP 全栈零漂移核验 + `1,630` 条全词库系统性去机翻精校验收

### Changed（全词库系统性去机翻精校与五大高频术语统一）
- **环境选择器机翻修正与非 Git 目录说明补全（`core/i18n.json` / `core/runtime.js`）**：
  - 将输入框底部运行环境选择器的生硬直译 `"Local Checkout"`（原译 `本地检出`）修正为简洁准确的 **`本地`**，配套将 `"Keeps your checkout untouched"` 润色为 **`不影响当前本地目录`**，动态副标题 `Work locally on <target>` 润色为 `在本地 <target> 中工作`；
  - 补齐非 Git 普通文件夹点开环境选择器时的禁用说明与分支标签等 9 条漏翻项（`Worktrees are available for Git repositories`、`Worktrees are not available for this project`、`Worktrees are a git feature. This folder is shared as is.`、`Search past worktrees...`、`Search past workspaces...`、`Unknown Worktree`、`Base branch for new worktree`、`Worktree branch`、`Remote branch`）。
- **全界面核心术语一致性统一（`core/i18n.json` / `core/runtime.js`）**：
  - **`Artifact` 约定俗成原文保留**：废除工业机翻感较重的“交付工件 / 工件”，全界面（右侧栏标签、对话过程流式状态、设置与评论提示）统一保留 **`Artifact`**（如 `已编辑文件与 Artifact`、`正在编辑 Artifact`、`Artifact 审阅策略`），并在 `runtime.js` 新增 `joinZhVerbNoun()` 自动保持中英文间标准空格；
  - **`支线提问`（`/btw`）统一**：废除电路术语“旁路提问”，全量 15 处相关文案统一为 **`支线提问`**（如 `支线提问 (/btw)`、`新建支线提问`）；
  - **`Worktree` 统一**：消除同一菜单内“工作树”与“Worktree”半中半英混用，全量统一保留 **`Worktree`**（如 `新建 Worktree`、`在新建 Worktree 中运行`）；
  - **`Agent / 子 Agent` 统一**：全库 104 处混用的“智能体 / 代理 / 子代理 / 子智能体”及无障碍轮次角色统一为 **`Agent` / `子 Agent`**；
  - **按钮去冗余英文括号尾巴与细节硬伤修正**：清理 23 处日常按钮与预设选项后的冗余英文括号尾巴（如 `极速模式`、`自动判断`、`自动判断（预览）`、`始终直接执行`、`请求审阅`、`蜂群协作`、`协调器`、`错误反馈`，仅保留 `Best of N`、`Hooks` 等必要专名）；修正 `"Execute URLs"`（`执行网址` → `可操控网址`）、顶栏 `"Review"`（`代码审查` → `审阅`）、`"Review plans and walkthroughs"`（`演练报告` → `完成总结`）、首页问候 `"what should we build today?"`（`构建些什么` → `今天想做点什么？`），并统一 `Conversation → 对话`、`沙箱 → 沙盒`、Swarm `Narrator → 纪要员`。

### Added（Antigravity `2.32.0` 新增 UI 静态词条与动态模板全覆盖）
- **新增 34 条 `2.32.0` 客户端原生 UI 词条至 `1,630` 条（`core/i18n.json`）**：
  - 覆盖 `2.32.0` 新增的提示词跳转与备用发送快捷键（`Jump to Previous/Next Prompt`、`Submit Prompt (Alternate to Enter)`、`Code Search`）、SSH 连接与切回本机（`Connect to SSH Host…`、`Stop SSH Server…`、`Switch to This Computer`）、内置浏览器下载拦截状态（`Blocked: file type not allowed`、`Canceled`、`Interrupted`）、网页登录失败手动授权码兜底与企业账号登录向导（`Trouble signing in? Enter authorization code`、`Copy sign-in link`、`Use Business Account` 等 9 条）、终端沙盒与插件 MCP 服务启动状态徽章（`1 MCP server failed to start`、`Setup required` 等 6 条）以及 `Remote` 远程 GitHub 仓库克隆至本地向导（`Only GitHub repos are included in Remote`、`Clone to a local folder` 等 8 条），保持 100% 原始 JSON 零重复键、零大小写与弯直引号冲突。
- **新增 2 条 `2.32.0` 动态正则模板（`core/runtime.js`）**：
  - 新增 `RE_MCP_FAILED_START`（`<N> MCP servers failed to start` → `<N> 个 MCP 服务器启动失败`）与 `RE_USES_LOCAL_CLONE`（`Uses your local clone, <project>` → `使用本地克隆：<project>`）。

---

## [v5.1.9] - 2026-11-14

> **适用版本**：Antigravity `2.31.2+`（`CL=1019359392`，向下完全兼容 `2.31.1` / `2.31.0` / `2.30.0`）  
> **核验基线**：Windows 11 `2.31.2` 发版后全链路回归审计热修（Batch `#007`）+ macOS `2.31.2` 沙箱与真机 CDP 双重验收

### Fixed（Windows PowerShell 5.1 二维数组兼容、回滚安全校验与 `--target-dir` 沙箱隔离）
- **Windows PowerShell `5.1` `ConvertFrom-Json` 嵌套二维数组兼容修复（`install.mjs`）**：
  - 修复 `buildDistZip()`（`pack` 子命令）与 `runInstallFonts()`（`install-fonts` 子命令）在 Windows PowerShell `5.1` 下因 `@(Get-Content ... | ConvertFrom-Json)` 将 JSON 数组包装为单元素外层 `Object[][]` 导致的成员枚举扁平化异常（此前在 Windows PowerShell 5.1 下运行 `pack` 会必现抛出 `System.NotSupportedException`，运行 `install-fonts` 安装 `>=2` 个字体时会导致 Win32 `AddFontResourceW` 收到空格拼接路径而静默注册 `0` 个字体）；
  - `runInstallFonts()` 新增 `AddFontResourceW > 0` 真实会话注册计数（`fontRegisteredCount`）与 `SendNotifyMessage` 返回值联合校验，并补充 `--from` 指向已安装字体目录时的同路径自拷贝保护。
- **`rollback` 核心备份完整性校验与 `--sync-user` 备份目录隔离（`install.mjs`）**：
  - 修复启用 `--sync-user` 生成 `backups/<timestamp>-user/` 后，若在缺失 `core.prev` 的极端情况下执行 `rollback`，按字典序倒序枚举会误命中 `<timestamp>-user` 并将仅含用户配置的目录覆盖至 `core/` 的高危隐患；现强制排除 `-user` 后缀并通过 `isValidCoreBackup()` 校验 `daemon.mjs` 与 `runtime.js` 同时存在。
- **`--target-dir` 自定义沙箱测试目录全生命周期隔离与软链接路径等价识别（`install.mjs`）**：
  - 当显式传入非默认 `--target-dir`（且未带 `--register-service`）执行 `install`、`rollback` 或 `uninstall` 时，自动跳过全局 `~/.antigravity/argv.json` 修改、`~/.gemini/antigravity/scripts/antigravity-font-daemon.mjs` 包装脚本重写以及宿主系统 `LaunchAgent` / `systemd` / `schtasks` 常驻服务启停销毁，确保沙箱演练对正式运行环境零惊扰；
  - `isSameTargetPath()` 结合 `fs.realpathSync.native`（含父目录软链接回退）与大小写归一化，完整兼容 macOS `/tmp` ↔ `/private/tmp` 软链接及 Windows 大小写不敏感路径比对。
- **冷启动兜底包自愈器非文本 `<input>` 控件误判排除（`core/runtime.js`）**：
  - `isWindowUntouchedAndIdleForColdHeal()` 在原有 `hidden` / `checkbox` / `radio` 豁免基础上，进一步排除自带非空默认 `.value` 的 `range`（默认 `"50"`）、`color`（默认 `"#000000"`）、`button`、`submit`、`reset` 与 `file` 类型 `<input>`，避免首屏挂载滑块或取色控件时误阻断冷启动自愈。

### Added（1,587 条零冲突词典、动态人名首页问候与 Worktree / Swarm 细节汉化）
- **扩充 `2.31.2` 首页卡片与 Worktree 分支词条至 1,587 条（`core/i18n.json`）**：
  - 新增 `Local Checkout`、`New Fig Workspace`、`Unknown Environment`、`Worktree Branches`、`Configure Branches`、`Loading worktrees…`、`Announcements and tips`、`Previous card`、`Next card` 及无署名首页问候语等 12 条静态词条，保持 100% 原始 JSON 零重复键、零大小写与弯直引号冲突。
- **新增 7 条首页动态人名问候与 Worktree / Fig 工作区副标题动态汉化（`core/runtime.js`）**：
  - 支持带用户昵称的 `2.31.2` 首页问候（`Hey <name>, what should we build today?`、`Welcome back, <name>. Where should we pick up?`、`Good to see you, <name>. What's next?`）动态汉化；
  - 支持新建对话分支选择器动态副标题（`Work locally on <branch>`、`Work in <target>`、`Worktree from <branch>[, and reuse <env>]`、`Automatically create a new Fig/Piper/JJ workspace...`）及 Swarm 面板分段控件 `aria-label="File"`（`文件`）精准汉化。

---

## [v5.1.8] - 2026-11-14

> **适用版本**：Antigravity `2.31.2+`（`CL=1019359392`，向下完全兼容 `2.31.1` / `2.31.0` / `2.30.0`）  
> **核验基线**：社区 Issue `#1` / PR `#2` 实机源码核验与择优吸收 + macOS `2.31.2` CDP 全断言回归验证  
> **社区致谢**：特别感谢 [@webber181](https://github.com/webber181)（[Issue #1](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/1)）与 [@pumblus](https://github.com/pumblus)（Eric Zhou · [PR #2](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/2)）的详实排查与共建贡献！

### Fixed（冷启动内嵌兜底包无感自愈、无障碍正则修复与字体回退兜底）
- **冷启动 `embedded assets` 旧版兜底包零流量安全自愈（`core/daemon.mjs` / `core/runtime.js`）**：
  - 针对 Antigravity 冷启动期 `language_server` 先返回内置旧版兜底包（导致偶发缺失 `Remote` 远程项目入口）、约 1~5 秒后才切换至 Mendel/Fastpush 新版 `/main.js` 的官方竞态缺陷（由 [@webber181](https://github.com/webber181) 在 [#1](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/1) 定位反馈），新增受 `modules.coldBootHealer`（默认 `true`）控制的零流量安全自愈器；
  - 采用 `PerformanceResourceTiming` 已加载字节数与 `HEAD /main.js`（`ETag` 十六进制体积头 / `Content-Length`，**0 字节响应体下载开销**）比对，并在重载前强制校验六重安全门禁（仅限冷启动前 `25s` 窗口、未发生任何键盘输入/粘贴/输入法组合、所有 Lexical/输入框草稿为空、无打开弹窗或运行中任务、`sessionStorage` 单会话单次锁），通过 `daemon.mjs` `__agRequestHardReload` 绑定执行 `Page.reload({ ignoreCache: true })`（`60s` 冷却保护），彻底杜绝额外拉取 ~12MB 脚本或误清用户草稿的风险。
- **带括号权限预设名称（`Auto (Preview)`）的无障碍标签匹配修复（`core/runtime.js`）**：
  - 修复 `RE_ARIA_PERM_FIXED` 在匹配 `"Agent permissions preset: Auto (Preview), Automatically decide if commands run."` 时因模式名自身含括号被提前截断导致漏翻的正则缺陷，并补齐运行态会话行 `[data-testid="running-row-stop"]` 的 `"Stop <会话名>"` 动态无障碍标签翻译。
- **未安装更纱黑体时的输入框中文字形防点阵退化与桌面版 Anthropic 字体别名兼容（`core/theme.css`）**：
  - 在 `Anthropic Serif` / `Anthropic Sans` `@font-face` 中追加 `Anthropic Serif Text`、`Anthropic Sans Text` 及对应 `Bold` 桌面版 `local()` 别名兜底（由 [@pumblus](https://github.com/pumblus) 在 [#2](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/2) 建议，置于现有 Web 可变字体声明之后，对 Google Drive 官方字体包与 Windows `DirectWrite` 零干扰）；
  - 在输入框编辑区（Lexical / `contenteditable` / `textarea`）字体栈末尾 `monospace` 之前补充 `'PingFang SC'`、`'Hiragino Sans GB'`、`'Microsoft YaHei UI'`、`'Microsoft YaHei'`，确保未安装 `Sarasa-SuperTTC.ttc` 的 Windows 用户在输入框中文排版时优雅回退至微软雅黑，不再跌落至新宋体（`NSimSun`）。

### Added（1,575 条零冲突词典补全、`--sync-user` 安全同步开关与备用字体源指引）
- **补齐 21 条 `2.31.2` 原生漏翻 UI 词条至 1,575 条（`core/i18n.json`）**：
  - 基于 [@pumblus](https://github.com/pumblus) 在 [#2](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/2) 的提议核验并补齐跨平台对称词条：文件管理器定位（`Reveal in Finder` / `Show in File Explorer` / `Show in File Manager`）、会话已读状态与调试菜单（`Mark Read` / `Mark Unread` / `View Debug`）、项目与工作区排序筛选（`Sort Projects` / `Sort Workspaces` / `Filter` / `Display`）、思考与复制状态（`Thinking...` / `Thinking…` / `Thought Process` / `Copy code` / `Copy error messages` / `Copied` / `Stop`）及生命周期钩子事件名（`Pre/Post Tool Use`、`Pre/Post Invocation`），保持 100% 大小写与弯直引号不敏感唯一性。
- **`install.mjs install --sync-user` 可选非破坏性同步参数（`install.mjs`）**：
  - 默认继续严格保护已有 `user/` 改装层永不覆盖；当进阶用户或调试场景显式传入 `--sync-user` 时，自动先将原 `target/user/` 备份至 `backups/<timestamp>-user/`，再按 4 模板白名单同步最新 `user/` 模板（源自 [#2](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/2) 建议并加固自动备份）。
- **文档补充 `Sarasa-SuperTTC.ttc` 官方开源备用源与冷启动排障说明（`README.md` / `SKILL.md`）**：
  - 针对 `791 MB` `Sarasa-SuperTTC.ttc` 偶发触发 Google Drive 24 小时单文件下载配额限制的问题（[@webber181](https://github.com/webber181) 在 [#1](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/1) 反馈），补充 macOS（`brew install --cask font-sarasa-gothic`）与 Windows/Linux（[`be5invis/Sarasa-Gothic` GitHub Releases](https://github.com/be5invis/Sarasa-Gothic/releases)）备用获取方式及冷启动 `Cmd/Ctrl + Shift + R` 手动强刷提示。

### Contributors（本版社区贡献致谢）
- **[@webber181](https://github.com/webber181)**（[Issue #1](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/issues/1)）：定位反馈 Antigravity `language_server` 冷启动 `embedded assets` 与 Mendel/Fastpush 切换时序竞态根因及 `Sarasa-SuperTTC.ttc` Google Drive 下载配额备用源建议。
- **[@pumblus](https://github.com/pumblus)**（Eric Zhou · [PR #2](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/pull/2)）：贡献桌面版 Anthropic 字体别名映射、未装更纱时输入框中文回退、漏翻 UI 词条线索与 `install.mjs --sync-user` 参数。

---

## [v5.1.7] - 2026-11-14

> **适用版本**：Antigravity `2.31.2+`（`CL=1019359392`，向下完全兼容 `2.31.1` / `2.31.0` / `2.30.0`）  
> **核验基线**：Windows `2.31.2` 实机排障热修合流 + macOS `2.31.2` 实机 CDP 全断言回归 + `Claude Sonnet 5.5 (High)` 独立对抗审查闭环加固

### Fixed（Windows `2.31.2` 专有缺陷根治与双平台对称加固）
- **Windows `DirectWrite` 可变字体 `wght/opsz` 双轴全字重/斜体修复（`core/theme.css`）**：
  - 针对 `AnthropicSerif-*.ttf` 默认 `wght=300` 轴导致 Windows `DirectWrite` 将 `nameID 4/6` 暴露为 `'Anthropic Serif Web Text Light'` / `'AnthropicSerifWebWeb-TextLight'` 进而使 `600 900` 粗体回退至 `Sarasa Mono Slab SC` 的底层缺陷，补齐 `Anthropic Serif` 与 `Anthropic Sans` `@font-face` `local()` 全名声明；
  - 在 `html[data-ag-os="win32"]` 下显式注入 `:is(p, li, ...)` 正文（`'wght' 400, 'opsz' 16`）、`:is(i, em, .italic)` 斜体（`'wght' 400`）、`.font-medium` 中黑（`'wght' 500`）、`:is(strong, b, h1~h6, th, .font-semibold, .font-bold)` 粗体及粗斜体嵌套（`'wght' 600, 'opsz' 16`）与代码块内嵌 `normal` 还原规则，同时对 macOS `CoreText` 保持 0 干扰。
- **Windows 计划任务电池断电强杀与 72 小时时限修复（`install.mjs`）**：
  - `registerSystemService()` 在创建 `AntigravityThemeDaemon` 后通过 PowerShell `Set-ScheduledTask` 关闭 `DisallowStartIfOnBatteries`、`StopIfGoingOnBatteries`、清除 `ExecutionTimeLimit='PT0S'` 72 小时上限并设置 `MultipleInstances='Parallel'`，根治笔记本拔电休眠唤醒后守护进程失活；同步在 `install` 流程向安装目录拷入 `CHANGELOG.md`。
- **Windows/Linux `0ms` 长按连发缩放、异步 `resize` 水位追踪与欧式键盘保护（`core/runtime.js`）**：
  - 保留 macOS 主键盘 `60ms` `NSMenu` 原生菜单加速双倍跳变防抖窗口，将无原生 `NSMenu` 加速器的 Windows / Linux 及 macOS 数字小键盘与 `_` 改为 `0ms` 即时执行（彻底修复长按 `Ctrl + =/-` `e.repeat` `33ms` 周期被 `60ms` 定时器重置吞键的缺陷）；
  - 修复 `void ipcRenderer.invoke('window:zoom-*')` 异步缩放期间 `__ag_zoom_resize_fn` 水位吸收逻辑，补齐 `plugin://swarm--` 子帧小键盘 `Ctrl + Numpad0`、`_` 及中文输入法归一化转发，并收窄 `isCjkImeKey`（移除 `Dead` 重音死键）防止误伤德语 QWERTZ `Ctrl+ß` / `Ctrl+´`。
- **Windows 原生标题栏按钮 `setTitleBarOverlay` 昼夜反差同步与 `2.31.2` 主题优先级对齐（`core/runtime.js`）**：
  - 新增支持 `color-mix()` / `oklch()` 零 DOM 污染离屏解析的 `resolveCssColorToHex6()` 与仅在 `win32` 顶层窗口激活的 `syncWinTitleBarOverlay()`，实时同步标题栏最小化/最大化/关闭按钮反差，禁用/卸载（含 `<head>` 早注阶段）时精准还原宿主原生色值；
  - 修正跨版本升级场景下旧版 `localStorage['theme-mode']` 残留压过 `2.31.2` 实时 `colorScheme` 与 `hostThemeMode` 的优先级缺陷。
- **Windows WSL 会话库按需懒探测、休眠退避与双游标零重扫（`core/daemon.mjs`）**：
  - 新增基于 `%APPDATA%\Antigravity\wsl_state.json`（及 `ANTIGRAVITY_WSL_DISTRO` 环境变量）缓存、未命中短冷却负缓存与 `>400ms` 慢响应 `45s` 自动熔断退避的 WSL `\\wsl.localhost\<distro>` / `\\wsl$\<distro>` 按需懒解析（本地会话命中时 0 UNC 网络探测，避免休眠 WSL2 VM 被轮询唤醒或阻塞主线程），并合并 `getDbState` 消除单轮重复 `statSync`。
- **Windows 守护进程三态 PID 防误杀、字体占用容错与 `.NET ZipFile` 打包（`install.mjs` / `core/daemon.mjs`）**：
  - `checkDaemonPidState()` 引入 `'confirmed' | 'not_daemon' | 'uncertain'` 三态校验与 `12s` WMI 超时重试，既杜绝系统重启后 PID 复用误杀无关 `node.exe`，又防止登录高负载超时误删 `.pid` 制造孤儿双守护进程；
  - `install-fonts` 捕获客户端运行期 `EBUSY/EPERM/EACCES` 字体内存映射锁并归入 `skippedLocked`，通过 `25s` 超时的 `gdi32!AddFontResource` 与异步 `SendNotifyMessage(HWND_BROADCAST, WM_FONTCHANGE)` 即时广播刷新；
  - `buildDistZip()` 双端共享 `user/` 4 模板白名单，Windows 下采用 `.NET System.IO.Compression.ZipFile` 原生流式生成 POSIX `/` 路径规范压缩包，彻底告别 `Compress-Archive` 30 秒卡顿与反斜杠归档污染。

### Added（Swarm 隐藏预加载感知、弯引号归一与 1,554 条词典扩充）
- **`plugin://swarm--` OOPIF 顶层重注入与宿主 `config.json` 主题兜底（`core/daemon.mjs` / `core/runtime.js`）**：
  - 修复 `daemon.mjs` `Page.frameNavigated` 在 OOPIF 子帧上因携带 `frame.parentId` 漏触发重注入的问题；
  - `daemon.mjs` 新增 `~/.gemini/config/config.json` `userSettings.themeMode` `mtime` 缓存读取并注入 `bootPayload.hostThemeMode`（纳入热更新签名），解决 Swarm 面板隐藏预加载期 `hostLum === null` 时的初始深浅色对齐。
- **弯引号（`\u2018`/`\u2019`）双向归一化与 1,554 条零冲突词典（`core/i18n.json` / `core/runtime.js`）**：
  - `dictLookup()` 新增 `DICT_APOS` 双向弯单引号（`’`/`‘` ↔ `'`）归一化映射（同时兼容宿主弯引号 DOM 与用户 `i18n.override.json` 弯引号覆盖，且保持 `dictCount` 精确恒定）；
  - `core/i18n.json` 扩充 54 条新词条至 **1,554 条**（保持 100% 大小写不敏感与弯直引号不敏感唯一性），支持带多词后缀的 `Version X.Y.Z · <Channel>` 版本号文本与 4 组 Swarm 任务/讨论计数动态正则（`X of Y tasks done`、`Up next · N`、`N posts`、`N members`）。

---

## [v5.1.6] - 2026-11-13

> **适用版本**：Antigravity `2.31.2+`（`CL=1019359392`，向下完全兼容 `2.31.1` / `2.31.0` / `2.30.0`）  
> **核验基线**：实机 CDP 回归断言全绿 + `Claude Sonnet 5.5 (High)` 独立只读对抗审查闭环加固

### Added（新增特性与新模型/新模块全量汉化）
- **云端动态下发新模型家族与提示汉化（`core/runtime.js` / `core/i18n.json`）**：
  - 支持 `Orchestrator (<Model>)` 动态译为 `编排器 (<Model>)`（含列表项与底部选择器 `aria-label` 当前模型联动）；
  - 新增编排器分流气泡动态规则（`"<Model> that may offload routine steps to <Sub>. Same <Model>-level quality, fewer tokens used."` → `"可将常规步骤分流至 <Sub> 执行的 <Model> 编排模型。保持 <Model> 同等质量，消耗更少 Token。"`）；
  - 补齐 `Gemini 4 Hydrogen Extra` / `Extra High` / `XHigh` 超高思考档位（列表文案与无障碍标签均映射为 `超高`）、模型下线预告（`"<Model> will be removed from Antigravity on <Date>."`）与模型周期限额标题（`"<Model> Weekly/Daily/Monthly Limit"`）；
  - 智能区分操作按钮与模型/卡片徽标中的 `"New"`：独立操作按钮（含 `.rounded-full` 胶囊形 `+ New`）译为 `新建`，模型选择器及特性胶囊徽标译为 `新`，`Fast` / `Notice` 徽标分别译为 `极速` / `提示`。
- **1,500 条严格零大小写冲突词典（较 `v5.1.5` 净增 406 条）与 26 组新增动态正则**：
  - 全覆盖 `2.31.2` 新增的 **Swarm 蜂群协作面板**（`Swarm` / `Roster` / `Board` / `Coordinator` / `Spawn worker` 等）、**Automations 自动化任务**、**Coordinators 协调员**、**Environments 运行环境**、**Marketplace 插件市场**、**会话排序与归档筛选器**、**语音通话录音清理弹窗** 与 **消息排队发送快捷键提示**；
  - 保持 100% 大小写不敏感键唯一性（`len(keys) == len(lower_keys) == 1500`），原生兼容 Windows PowerShell 5.1 `ConvertFrom-Json`。
- **`plugin://swarm--` 蜂群协作 OOP 子帧全栈接管（`core/daemon.mjs` / `core/runtime.js` / `core/theme.css`）**：
  - `daemon.mjs` 支持挂载并热注入 `type === "iframe"` 且 Origin 匹配 `plugin://swarm--` 的官方内置协作面板（继续严格隔离 Artifact / HTML 预览子帧），并在 `user/config.json` 自定义 `allowedOrigins` 时与内置白名单取并集；
  - `theme.css` 补齐 `--font-family` 变量映射以接管 `2.31.2` `[data-agy-font]` 与 Swarm 面板字体栈；
  - 严格隔离保护 Swarm 面板中的 `.msg-body`、`#raw`、`[data-testid="swarm-raw"]` 与 `#swarm-title` 用户/Agent 正文零误伤，并跳过对子帧的无意义 SQLite 指标轮询。
- **`2.31.2` BaseWindow `curtainView` 原生幕布底色主动桥接（`core/runtime.js`）**：
  - 新增 `syncCurtainSurfaceColor()`（支持 `#RGB`、`#RRGGBB`、`rgb()/rgba()` 与 `color(srgb ...)` 解析），通过 `electronNative.wcvBrowser.setThemeColor` 将主题 `--background` 实时同步至 Electron 主进程 `curtainView` 与 `app_storage.json`，消除启动与切换会话时的原生背景色差闪白；禁用/卸载时自动还原原生底色与标题栏覆盖色。

### Fixed（功能漂移与对抗审阅缺陷修复）
- **根治 `2.31.2` 原生菜单缩放快捷键双倍跳变（`core/runtime.js`）**：
  - 针对 `2.31.2` `dist/menu.js` / `dist/hubZoom.js` 新增的原生 `View` 菜单加速器，引入轻量 `resize` 缩放水位跟踪（`__ag_settled_zoom` + `80ms` 前置外部缩放检测 + `60ms` 延迟差值复核），无论主进程菜单先于或后于渲染层 `keydown` 触发均确保单次按键只缩放一档，同时完整保留数字小键盘、欧式键盘与 Windows 无菜单栏兜底能力，并在调用 `preventDefault()` 前先行校验原生方法存在。
- **修复 Swarm 子帧深浅色反向锁死与描边选择器越界（`core/runtime.js` / `core/theme.css`）**：
  - Swarm 子帧直接读取 `preload.js` 注入 `document.documentElement.style` 的内联宿主 `--background` 计算亮度并双向同步 `data-theme` 与 `data-ag-theme-mode`，避免被样式表浅色 `!important` 反向锁死；
  - `theme.css` Part II 浅色模式通用描边规则补齐 `:not([data-ag-theme-mode="dark"])`，防止在无 `body.dark` 类名的深色子帧中误命中。
- **移除宿主 `data-agy-theme` 布尔空属性误判依赖（`core/runtime.js`）**：
  - `2.31.2` 在深浅色下均向 `body` 写入空值 `data-agy-theme=""`；移除旧版 `bodyAgyTheme === 'onyx'` 判定与冗余属性监听，消除潜在模式误判。
- **内置浏览器 `WebContentsView` 抽屉打孔与 `.agy-titlebar` 透明保护（`core/theme.css`）**：
  - 新增 `body[data-has-drawer-browser-hole="true"]`、`.surface-opaque`、`.browser-hole-ancestor` 透明保护及 `[data-browser-hole="true"]::after` 内嵌描边豁免；对 `.agy-sheet .agy-titlebar.bg-sidebar` 豁免实色背景覆盖。
- **无障碍属性翻译精准放行与动态正则性能门控（`core/runtime.js`）**：
  - 放开 Lexical `[contenteditable="true"]` 输入框与对话轮次导航点（`[data-testid="conversation-navigator-turn"]`）自身的 `aria-label` / `placeholder` / `title` 翻译，同时严密隔离其内部文本节点；
  - 收紧 `RE_MODEL_PERIOD_LIMIT` 至显式模型家族前缀并为跨首字母动态正则增加长度与特征子串前置短路，消除长文本回溯与常规英语短语误伤。
- **macOS `LaunchAgent` 启停竞态消除与 TCC 权限日志收敛（`install.mjs` / `core/daemon.mjs`）**：
  - `install.mjs` 在 `registerSystemService()` 中核验真实运行 `pid` 并轮询等待异步 `bootout` 完成；`runUninstall()` 先卸载 `LaunchAgent` 并确认退出后再清理残留进程，杜绝 `KeepAlive` 复活竞态；
  - `daemon.mjs` 在 macOS App Management TCC 拦截 `/Applications/Antigravity.app` 写入时降级打印单次说明，不再每轮重连重复刷屏。

---

## [v5.1.5] - 2026-11-12

- 融合 macOS 与 Windows PC 双端针对 Antigravity `2.31.1` 的实机漂移审计修复（Batch #003）。
- `core/runtime.js` 新增首字母大写不敏感兜底索引 `DICT_CI`（自动兼容 `Toggle Sidebar` / `Toggle sidebar` 等大小写漂移且零误伤小写代码标识符），补齐 `No more older messages, showing X of Y` 与 `Go to turn X of Y` 动态无障碍翻译。
- `core/i18n.json` 扩充至 **1,094 条严格零大小写冲突词条**（覆盖 Fork、Best of N、Scheduled Tasks、快捷键编辑器、沙箱与浏览器权限、命令面板标签并统一「置顶 / 取消置顶」用语）。
- `core/theme.css` 兼容 `2.31.1` 布尔空属性 `[data-active=""]`；`install.mjs` 屏蔽 Node 22 `node:sqlite` `ExperimentalWarning` 噪声。

---

## [v5.1.4] - 2026-11-11

- 修复 `2.31.0` `.surface-composer-card`（`flex-direction: column`）下折行实时指标胶囊 `flex-basis: 100%` 纵向撑高溢出输入框底边的缺陷。
- 回调常规窗口恒定同行阈值（`< 165px` 窄栏折行、`>= 180px` 滞回恢复），为 `ResizeObserver` 补齐左右按钮组宽度签名监听与会话路由切换强制重算。

---

## [v5.1.3] - 2026-11-11

- 合并 Windows `2.31.0` 前端适配、3 轮性能对抗审计与 macOS `v5.1.2` Opus 安全加固：适配 `[data-markdown-root]`、Lexical 等距 Slab 输入框、`input-cancel-button` 昼夜双态、Base UI `[role="listbox"]` 与 `electronNative.resetZoom`，词典扩充至 900 条。
- `core/daemon.mjs` SQLite 遥测升级为双游标独立坐标系 `O(1)` 增量读取；`core/runtime.js` 引入 `WeakMap` 不可变容器 `O(1)` 缓存短路与 `ctx.onCleanup(fn)` 生命周期钩子；`install.mjs` 升级为 JSONC 安全解析与 Windows 单一权威 `schtasks` 自启。

---

## [v5.1.2] - 2026-11-11

- 修复 `2.31.0` 内置浏览器 `data-has-browser-hole="true"` 透明打孔兼容、`html[style]` 昼夜切换竞争、`<input>` 占位符翻译、`applyThemeVars` 样式层叠顺序及 macOS `LaunchAgent` 孤立进程 `PATH` 注入。

---

## [v5.1.1] - 2026-11-10

- 修复 Windows `DirectWrite` 双轴可变字体 `STAT` 表家族解析（`'Anthropic Serif/Sans Web Display Light'`）、消除 `Georgia` 高低数字与微软雅黑截胡，接入 Windows `schtasks` 常驻与 `.gitattributes` `LF` 护栏。

---

## [v5.1.0] - 2026-11-10

- 实现昼夜双模式独立解耦：白天模式保留三套暖纸预设与古朴暗红蜡封，黑夜模式 `0ms` 还原官方 `onyx` Default Dark 碳黑配色（`#070708` / `#111114` / `#15151A` / `#2F71E3`），CSS 变量化精简 47% 体积。

---

## [v5.0.0 ~ v5.0.1] - 2026-11-04 ~ 2026-11-10

- 重构为「`core/` 只读黄金内核 + `user/` 2.5 秒可逆热重载改装层 + `install.mjs` 跨平台生命周期 CLI」模块化架构，完整适配 Antigravity `2.30.0`。
