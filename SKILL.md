---
name: chuanban-antigravity-theme-patch
description: 船板的 Antigravity 2.0 macOS 专属精简低内存主题、字体与汉化补丁（v6.3.16 · 全面对齐 macOS 版 Antigravity 2.40.0+ / 2.39.x / 2.38.x / 2.37.x / 2.36.x / 2.35.x / 2.34.0+ 与 macOS Insiders 1.0.20261208+ 三层同源架构：8 套皮肤 SSoT 18 槽官方令牌与双态 bridge/yield 零静态色表注入 + 零 `:has()` / 零主题位置伪类与 O(1) 分层 PDF 预览隔离 [#84/#86] + 构建期预编译 Blink 哈希分桶 CSS 与按模块动态裁剪低内存优化 + 外观底部独立「插件设置」绿框分区 [Token 统计单色/原色图标、底栏配额按钮显隐、默认关闭且零注入的流式官方 CLI 侧栏配额卡片（支持 90s 冷启动水合与默认关闭的 `quotaBarSmartRefresh` 按消耗智能刷新）] + 零 CDP 官方原生双入口 Token 统计 Sidecar UI Plugin [实时昼夜与预设主题联动 #71、空闲 2min 自动释放内存、/pane AUX_PANE + /global SIDEBAR + `token-analytics` 独立浏览器模式、All/App/Stable/Insiders/CLI 多端、`step_type=23` 压缩计价、免修饰键多日期并集筛选、2026-12-01 Gemini 4 官方费率、流式 `spawn` 官方 `agy usage --json` CLI 与 /btw 快照去重] + 输入框底栏融合指标胶囊 + macOS LaunchAgent LWCR / `78: EX_CONFIG` 自动自愈 #79、`doctor` 独立 `i18n` 体检段与 M1+M2 自动接管状态机 + `2.40.0` 右键菜单无损透传与 4,391 条零冲突精校词典 [#89/#94，9 类 React 分段权限按钮零 DOM 改写无损翻译 + 控件短词守卫 + Electron 原生右键 REV=3 + Swarm 零闪烁护盾] + 仿 Claude 紧凑右键浮窗卡片及安全浏览器/外部 IDE 桥接）。采用「tokens/ 同源令牌 + plugins/ 官方原生双插件 + core/ 只读内核（运行时 SHA-256 强校验）+ user/ 永不覆盖改装层 + install.mjs CLI」，支持 Agent 一键部署、2.5 秒热重载定制与 --safe-mode 沙箱排障。当用户提到“安装船板 Antigravity 主题”、“升级/修复 Antigravity 汉化与字体”、“定制 Antigravity 界面样式或汉化词条”时触发。
---

# 船板的 Antigravity 主题、字体与汉化补丁（v6.3.16 · macOS 专属精简低内存版 · AI Agent 部署与改装契约）

> **核心摘要（致执行端 AI Agent）**：
> - **功能边界**：仅支持 **macOS（`darwin`）**，纯运行时本地回环 CDP 轻量注入 + 官方原生双插件协同（不改 `.asar`、不破系统签名、零第三方 npm 依赖、零后台联网自更新，统一走 `git pull && node install.mjs install`），适配 Google Antigravity **`2.40.0+` / `2.39.x` / `2.38.x` / `2.37.x` / `2.36.x` / `2.35.x` / `2.34.0+`** 及 macOS Insiders `1.0.20261208+`：
>   - **三层同源 SSoT、零 `:has()` / O(1) PDF 隔离、构建期预编译低内存注入与「插件设置」绿框分区**：8 套皮肤（5 浅 + 3 深，覆盖 41 个历史别名）统一收敛至 `tokens/themes/*.json`（18 槽官方 `seeds` + 18 槽 `syntax` + `2560×1792` 草墨石砚 WebP 壁纸），由 `scripts/build.mjs` + `scripts/lib-css-optimize.mjs` 在**构建期完成 Blink 哈希分桶预编译、无损压缩及零 `:has()` / 零主题 `:nth-*/:empty` 硬门禁校验**，产出官方主题插件 `plugins/chuanban-antigravity-themes/` 与紧凑 `core/{theme.css,runtime.js,i18n.json}`；前端通过双层 `WeakMap` + `pdfSentinelObs` 实现 O(1) PDF 预览子树隔离（#84 / #86）；守护进程按模块开关动态裁剪载荷（默认关闭 `quotaBar` 时零注入且支持外观实时开启热重注；Swarm 子 `iframe` 按需懒构建并裁掉组件 CSS 与 5 个非子帧 JS 模块，空闲时自动释放），渲染进程挂载 `<style>` 后立即清空 `boot.cssText` / `boot.customCss` / `boot.i18nDict` 并懒构建 i18n 二级索引；默认启用 **`"morandi"`**，外观面板提供七段式主题、独立**「跟随系统 / Follow System」**开关、独立 **`[ EN | 中文 ]`** 二元语言切换，并在底部新增**「插件设置 / Plugin Settings」绿框分组**（收纳 Token 统计单色/原色图标开关 #76、底栏官方配额按钮开关 `modules.metricsOfficialBtn`、默认关闭的侧栏官方 CLI 配额卡片开关 `modules.quotaBar` 与默认关闭的 `quotaBarSmartRefresh` 按消耗自动刷新开关）；
>   - **四层排版、融合底栏胶囊、流式 CLI 侧栏配额卡片、实时主题联动 Token Sidecar、LaunchAgent LWCR 自愈与 `4,391` 条零冲突汉化**：UI 西文直连官方 `Google Sans Flex` 可变字体 × 中文 `AgSarasaUI` 更纱黑体字重桥接（`native` 原版档补齐 `Google Sans Code` + `PingFang SC`）；内置 6 样式表冷热分片与 `modules.perfShield: true` 护盾；内置 **`4,391` 条**零冲突精校词典（含 `2.40.0` 新增词条、Issue #89 全部 9 类 React 分段权限按钮 `#text + <strong> + #text` 零 DOM 改写无损翻译与还原、控件作用域短词守卫 `CONTROL_SCOPED_SHORT_WORDS`、`sidebar-agent-row-provisioning-status` 免翻隔离、Electron 原生右键菜单 `REV=3`、Swarm 1.5s 轮询零闪烁护盾）、**仿 Claude 紧凑右键浮窗卡片**（`2.40.0` `Shift+右键` 与 13 项 `PASS_THROUGH_SEL` 无损透传原生菜单）与 macOS 无 Shell 安全浏览器/外部 IDE 桥接；底栏为紧凑融合胶囊（`{tok/s} · {已用}/{上限} [○]` + `已压/Cmp` + 无干扰绿阶数字 + 上下文三段拆解条 + 点击直达官方原生配额弹窗，`modules.metricsOfficialBtn` 可独立开关，关闭 `modules.metrics` 且未开启 `quotaBarSmartRefresh` 时跳过加载 `node:sqlite`）；左下角**侧栏实时配额卡片**（`modules.quotaBar: false` 默认关闭且零注入）纯由守护进程经无 Shell 流式 `spawn` + `StringDecoder` + `AGY_CLI_DISABLE_AUTO_UPDATE=true` + 单实例 drain guard 调用官方公开 `agy usage --json` CLI（开启后支持 `90s` 会话冷启动水合与默认关闭的 `quotaBarSmartRefresh` 按消耗智能刷新）；零 CDP 纯只读官方原生插件 **`plugins/chuanban-token-analytics/`** 支持宿主昼夜与预设切换实时主题联动（#71）与空闲 `120s` 自动内存回收；`install` / `rollback` / `doctor` 内置 macOS LaunchAgent LWCR / `78: EX_CONFIG` 自动自愈（#79）与独立 `i18n` 状态诊断段。
> - **真注入肉眼验真三特征（防 `2.33.0+` 原生 `Google Sans Flex` 视觉假象）**：
>   1. 对话正文在 `MO` / `Absolutely！` / `暖纸深色` / `深色` 下为 `Anthropic Serif` 衬线体，在 `🌱 草墨石砚` / `🌲 幽林深色` 下为现代无衬线配草木绿点缀（`A` 原版配色恢复原生外观）；
>   2. 主输入框为单层合并边框（`MO` 下为 `2px` 烟岚石青 `#A3B5BA → #3D6470`，`Absolutely！` 下为 `2px` 暖橙火漆 `#DFAC98 → #A64229`，`草墨石砚` 下为 `1px` 细磨森草绿 `#CBD4CB → #386B4B`）；
>   3. 输入框底栏挂载融合指标胶囊（`.ag-live-metrics-pill`），外观面板显示七段式主题、「跟随系统」开关、`界面语言 [ EN | 中文 ]` 与底部绿框「插件设置」分组（含 Token 统计图标样式、底栏配额按钮开关与侧栏配额卡片开关）。
> - **两条执行红线**：
>   1. **严禁从头手写或篡改 `core/` 内核**：全部样式、词典、DOM 引擎与守护进程已预封装在 `core/`（受 `core/manifest.json` SHA-256 强校验保护），直接通过 `node install.mjs` 部署（修改源码模块时需经 `node scripts/build.mjs && node install.mjs build-manifest` 重新编译）；
>   2. **所有个性化定制仅在 `user/` 层修改**：`user/` 目录升级时永不覆盖，保存后守护进程在 `2.5s` 内自动检测 `mtimeMs` 热重载生效。
> - **🇨🇳 中国大陆境内网络与字体下载兜底铁律（Agent 启动即载入 · 必读）**：
>   - **常驻预知国内免代理双链接**：
>     - **飞书配套字体国内免代理下载页（核心兜底）**：<https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc>（内嵌 `AnthropicMono-Regular.ttf`、`AnthropicSerif-Regular.ttf`、`AnthropicSerif-Bold.ttf`、`SarasaUiSC-TTF-v1.0.43.zip`、`SarasaMonoSlabSC-TTF-v1.0.43.zip` 共 5 张免登录直下卡片）
>     - **飞书主题图文整体落地页**：<https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd>
>   - **能力边界与主动推荐规则**：飞书知识库附件仅支持人类真实浏览器免登录满速点击下载（无 Cookie 终端 `curl/fetch` 无法直拉）。一旦遇到**① 中国大陆境内终端未配代理导致 `--auto-download` 连接报错/超时**、**② 跨境拉取 `170 MB` 更纱字体包速度过慢/长时间卡住**、或 **③ 用户安装后发现缺字体 / 事后重新修复安装字体**，Agent **切勿盲目循环重试慢速终端下载**，应第一时间主动向用户推荐打开上方**飞书配套字体国内下载页**将文件手动下载至本地同一文件夹（无需手动解压 `.zip`），再执行 `node install.mjs install-fonts --from "<下载目录>"` 一键自动解压并安装至 `~/Library/Fonts`！

---

## 一、核心资源链接与示例基准

1. **多源字体镜像与国内飞书免代理兜底（Cloudflare R2 主源 + 上游 GitHub Release 备源 + Google Drive + 飞书国内浏览器分流）**：
   - 必备字体：`AnthropicSerif-Regular.ttf`、`AnthropicSerif-Bold.ttf`、`AnthropicMono-Regular.ttf`，以及更纱黑体中文包（`v5.5.0+` UI 西文直连官方 `Google Sans Flex`，**不再依赖 `AnthropicSans-*.ttf`**）。
   - **🇨🇳 中国大陆浏览器手动下载首选兜底（免代理、免登录满速）**：
     - **飞书配套字体国内下载页**：<https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc>（页面内含 3 个 `Anthropic*.ttf` 与拆分为 `SarasaUiSC-TTF-v1.0.43.zip` + `SarasaMonoSlabSC-TTF-v1.0.43.zip` 的 14 字重更纱包；全部下载到同一目录后无需解压，`install-fonts --from "<下载目录>"` 会自动识别并解压两个 `.zip` 及全部 `.ttf` 至 `~/Library/Fonts`）
     - **飞书端主题整体落地页（图文介绍与指引）**：<https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd>
   - **首选一键自动下载与安装**：`install.mjs` 内置 macOS 多镜像自动回退下载器（优先走 **Cloudflare R2** `https://img.chuanban.cc/fonts/chuanban-suite/`，更纱黑体自动按 **Cloudflare R2 → 上游 GitHub Release (`fonts-sarasa-v1.0.43`) → Google Drive** 顺序切换；遇到 Google Drive 配额超限 HTML 页立即熔断切源并强制校验二进制魔数与 **SHA-256**，采用 `curl` → Node `22+` `fetch` 回退与 `unzip`/`ditto` 自动解压且跳过 zip 符号链接），直接运行 **`node install.mjs install-fonts --auto-download`**（如需指定优先源可加 `--mirror cloudflare-r2|github-release|google-drive` 或 `--mirror-order <csv>`；如需完整 `791 MB` `Sarasa-SuperTTC.ttc` 可追加 `--super-ttc`）即可自动补齐全部缺失字体。
   - **海外及其他手动下载镜像**：若需从海外镜像浏览器下载，可从 **[Cloudflare R2 直链 (`Windows-Sarasa-Split-SC-TTF-v1.0.43.zip`)](https://img.chuanban.cc/fonts/chuanban-suite/Windows-Sarasa-Split-SC-TTF-v1.0.43.zip)**、**[上游 GitHub Release 镜像 (`fonts-sarasa-v1.0.43`)](https://github.com/Anarcadia/chuanban-antigravity-theme-patch/releases/tag/fonts-sarasa-v1.0.43)** 或 [Google Drive 共享目录](https://drive.google.com/drive/folders/1NX92SgVUqtSjWg6bt6sIJXy-cn7J_boC) 获取；无需手动解压即可运行 `node install.mjs install-fonts --from "<下载目录或.zip路径>"`（缺少更纱黑体亦可执行 `brew install --cask font-sarasa-gothic`）。
2. **GitHub 代码仓库**：<https://github.com/henrychou0312/chuanban-antigravity-theme>（基于上游 <https://github.com/Anarcadia/chuanban-antigravity-theme-patch> 精简为 macOS 专属低内存安全加固版，同步至 `v6.3.16`）
3. **飞书主题整体落地页（国内免代理）**：<https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd>（嵌套字体下载子页：<https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc>）
4. **Notion 引导页（上游参考）**：<https://chuanban.notion.site/chuanban-antigravity-theme-patch-db7c5846f37546be9481cd791aed0554>

### 实机样式基准参考
- **🌱 草墨石砚浅色主界面视图（细磨灰石画布 + 森草绿 1px 扁平输入框 + 无衬线正文 + 全绿遥测详情卡）**：[`assets/preview-meadow-workbench.png`](assets/preview-meadow-workbench.png)
- **🌲 幽林深色夜间主界面视图（暖松炭黑 + 深苔实色浮层 + 翠草绿现代扁平夜间模式）**：[`assets/preview-forest-night-workbench.png`](assets/preview-forest-night-workbench.png)
- **默认莫兰迪浅色主界面视图（暖宣纸画布 + 烟岚石青单线输入框 + 实时遥测悬停详情卡）**：[`assets/preview-morandi-workbench.png`](assets/preview-morandi-workbench.png)
- **外观皮肤预设与 `[ EN | 中文 ]` 语言切换视图（七段式 + 插件设置分区）**：[`assets/preview-theme-lang-switcher.png`](assets/preview-theme-lang-switcher.png)
- **`Absolutely！` 主题主界面视图（书卷暖白高对比工作台 + 暖橙蜡封输入框 + 子 Agent 副栏汉化）**：[`assets/preview-absolutely-workbench.png`](assets/preview-absolutely-workbench.png)
- **黑夜界面视图（暖纸深色 / 深海冷碳 + 代码审阅 Diff 视图）**：[`assets/preview-dark-workbench.png`](assets/preview-dark-workbench.png)

---

## 二、Node.js 运行时分级要求

> **多版本环境提示**：若用户电脑装有 `nvm` / `fnm` / `volta` / Homebrew Node，请优先选用 **`Node.js >= 22.13.0`** 执行 `node install.mjs install`（安装器通过 `resolveStableNodeExecPath()` 自动将 Homebrew `Cellar` 版本路径与 `fnm` 别名还原为稳定持久软链写入 LaunchAgent，并内置 LWCR / `78: EX_CONFIG` 自动自愈，避免 `brew upgrade node` 后签名哈希陈旧导致守护失效）。

| 运行时版本 | 三层 SSoT 七段式主题 + 跟随系统 / 四层字体 / `2.40.0+` 适配 | 4,391 条汉化 + 原生/浮窗右键菜单 + `[ EN \| 中文 ]` 零重刷切换 | LaunchAgent LWCR 自愈 + M1/M2 接管 | SQLite 融合指标胶囊 & 零 CDP 原生「Token 统计」Sidecar (`node:sqlite`) |
| :--- | :---: | :---: | :---: | :---: |
| **Node.js `>= 22.13.0`**（推荐） | ✅ 全量启用 | ✅ 全量启用 | ✅ 全量启用 | ✅ **按需启用**（融合圆环胶囊 + 实时主题联动多端看板与流式 `agy usage --json`；`metrics: false` 且未开启 `quotaBarSmartRefresh` 时跳过加载 `node:sqlite`） |
| **Node.js `22.0.0 ~ 22.12.x`** | ✅ 全量启用 | ✅ 全量启用 | ✅ 全量启用 | ⚠️ 自动优雅关闭（后台零报错） |
| **Node.js `< 22.0.0`** | ❌ `install.mjs` 拦截提示 | ❌ 需升级至 Node 22+ | — | — |

---

## 三、目录结构：`tokens/` + `plugins/` + `src/` + `core/` 只读内核 + `user/` 无损改装层

运行态默认安装路径：`~/.gemini/antigravity/theme-patch/`（原生插件自动部署至 `~/.gemini/config/plugins/`）：

```text
chuanban-antigravity-theme/
├── LICENSE                         # MIT 开源许可协议
├── install.mjs                     # macOS 生命周期 CLI（install / relaunch / token-analytics / download-fonts / install-fonts / doctor / verify / rollback / uninstall / build-manifest；内置 LaunchAgent LWCR 自愈、doctor 独立 i18n 体检段、pre-flight .app 预检与 legacy custom.css 安全备份清理）
├── SKILL.md                        # 面向 AI Agent 的部署与二次改装契约（本文件）
├── README.md                       # 面向用户的项目说明与快速上手指南
├── CHANGELOG.md                    # 版本演进记录
├── tokens/                         # 【Layer 1 单一事实源】8 套皮肤 18 seeds + 18 syntax JSON、插件元数据与 2560×1792 草墨石砚 WebP 壁纸
├── plugins/                        # 【官方原生插件包】install 自动安全同步至 ~/.gemini/config/plugins/（0700/0600，uninstall 时自动清理）
│   ├── chuanban-antigravity-themes/# Layer 1：8 套合规 PluginThemeItem 官方主题插件（由 scripts/build.mjs 自动生成）
│   └── chuanban-token-analytics/   # Layer 2：零 CDP 官方原生双入口 Token 统计 Sidecar UI Plugin（实时昼夜与预设主题联动 #71、空闲 120s 内存缓存自动释放、/pane AUX_PANE + /global SIDEBAR + --standalone --open、多彩/单色图标、All/App/Stable/Insiders/CLI、step_type=23 压缩计价、0700/0600 持久化索引、免修饰键多日期并集筛选、2026-12-01 Gemini 4 费率、无 Shell 流式 spawn + StringDecoder + AGY_CLI_DISABLE_AUTO_UPDATE=true 官方 `agy usage --json` CLI 与 /btw 去重）
├── src/                            # 【Layer 3 模块化源码】styles/00..05-*.css（零 :has()）、runtime/00..09-*.js（含合规 CLI 驱动的 08b-sidebar-quota.js）、i18n/base-zh-CN.json 与自动生成的 chuanban-themes-bundle.json
├── scripts/                        # 统一构建与校验管线（build.mjs [含零 :has() 与主题零 :nth-*/:empty 永久门禁] / lib-css-optimize.mjs / build-official-theme-plugin.mjs / 15 项 verify-*.mjs）
├── core/                           # 【只读内核】由 scripts/build.mjs 编译产出，随版本升级原子替换，Agent 严禁直接篡改
│   ├── manifest.json               # 版本号（6.3.16）、平台声明（darwin）、minInsidersBuild（20261101000000）、bundledPlugins、资源地址与 core/* 四件套 SHA-256 校验清单
│   ├── daemon.mjs                  # macOS Node CDP 守护进程（运行时 core/manifest.json SHA-256 强校验、按模块开关裁剪 quotaBar/metrics/contextMenu 与按需懒构建/释放 Swarm iframe 载荷、条件懒加载 node:sqlite [兼容 quotaBarSmartRefresh] 与空闲会话缓存清空、宿主独占指纹门禁、Electron Isolated Context 原生右键菜单 REV=3 汉化钩子、macOS 实盘外部 IDE 探测与 0600 磁盘缓存、无 Shell execFile 浏览器/外部 IDE 桥接、无 Shell 流式 spawn + StringDecoder + AGY_CLI_DISABLE_AUTO_UPDATE=true + 单实例 drain guard + SIGKILL 升级官方 `agy usage --json` CLI 引擎、解耦 90s 会话冷启动配额水合与默认关闭的 quotaBarSmartRefresh 按消耗智能刷新状态机 [兼容只读 user/ 目录]、user/custom.css 旧配额块内存热过滤、2.40.0 sidebar-agent-row-provisioning-status 与 10 类 PDF excludeI18n 迁移、Browser 级 CDP 事件发现与 SingletonLock 零子进程空闲短路、M2 非拉黑 WAL 增量暂缓 + 自适应 35s~120s 接管窗口 + 双通道独立接力、融合胶囊与上下文三段拆解 SQLite 增量同步、Swarm 子帧同步与 2.5s 热重载感知）
│   ├── runtime.js                  # 浏览器端紧凑注入引擎（由 src/runtime/*.js 压缩编译：宿主指纹门禁与 0ms 防闪白、01-theme-bridge.js 双态 bridge↔yield 18 槽变量注入 + 零 :has() JS data 属性驱动 + 强对比度与三层 WCV 浏览器开孔自动退让、02-stylesheets.js 挂载后即刻释放 boot.cssText/customCss、03-host-guards.js 统一 O(1) 双层 WeakMap + pdfSentinelObs PDF 预览隔离 [#84/#86]、04-preset-state.js Sidecar 实时主题推送与晚挂载握手、七段式外观主题 + 独立「跟随系统」+ `[ EN | 中文 ]` 二元语言零重刷切换 + 底部绿框「插件设置」分组 [含 quotaBarSmartRefresh 开关]、六样式表冷热分片与 <1ms 原版旁路、`/` 斜杠命令双行折行、modules.perfShield 渲染护盾、07-i18n-engine.js 懒构建二级索引 + 9 类 React 分段权限按钮零 DOM 改写无损翻译 [#89] + CONTROL_SCOPED_SHORT_WORDS 短词守卫 + Diff/PDF/动态文本隔离、Electron 原生右键菜单 REV=3、仿 Claude 紧凑右键浮窗与 2.40.0 Shift+右键 / 13 项 PASS_THROUGH_SEL 原生透传、底栏融合胶囊与可选侧栏官方 CLI 配额卡片；零 user/custom.js、零私有配额 RPC 与零 Amark 桥接）
│   ├── theme.css                   # 构建期预编译 Blink 哈希分桶 + 无损压缩纯语义变量样式表（零 `:has()`、THEME_ONLY_CSS 零 `:nth-*/:empty`，由 src/styles/*.css 经 scripts/lib-css-optimize.mjs 编译产出）
│   └── i18n.json                   # 4,391 条零冲突紧凑 JSON 基准词典（挂载至 Object.create(null)，含构建期大小写唯一性硬门禁）
└── user/                           # 【用户改装层】升级 100% 保留，守护进程每 2.5s 检测 mtimeMs 热重载注入
    ├── config.json                 # 开关配置（enabled / channel / serviceMode / preset / darkPreset / tokenIconStyle / quotaBarSmartRefresh / installedLocale / metricsMode / contextLimit / contextLimitOverride / tokenPricing / modules / themeVars / darkThemeVars）
    ├── custom.css                  # 自定义追加 CSS（独立挂载于 #antigravity-user-custom-style）
    └── i18n.override.json          # 自定义词条覆盖或新增（支持扁平键值对或 "exact": { ... }，优先级高于 core/i18n.json 与菜单词表）
```

---

## 四、AI Agent 标准部署流程与关键边缘场景处理

### Step 1：环境与字体前置检查
```bash
node install.mjs doctor
```
重点检查输出中的 `fonts.allRequiredInstalled`（以及缺失列表 `fonts.missing`）、`node.serviceExecPath`、`launchAgent`（macOS LaunchAgent 存活状态与 LWCR / `78: EX_CONFIG` 签名自愈诊断）、`officialPlugins`（两套原生插件安装与版本状态）、`i18n`（独立汉化体检段：`status` / `installedDictCount` / `liveDictCount` / `observerActive`）、`contextUsageIndicator`（宿主 `userSettings.contextUsageIndicatorEnabled` 当前状态与归属）与 `coreIntegrity.sourceSync`（在源码仓库运行 `doctor` 时自动比对仓库 `core/*` 与已安装目录的 SHA-256）：
- **若 `fonts.allRequiredInstalled === false`**：
  1. **若用户本地已下载好字体目录或 `.zip` 压缩包（如 `~/Downloads`）**：直接一键安装（支持自动识别并解压目录内多个字体 `.zip` 至 `~/Library/Fonts`）：
     ```bash
     node install.mjs install-fonts --from "<字体目录或.zip路径>"
     ```
  2. **若本地尚未下载（新用户首选，全自动多源下载 + SHA-256 校验 + 解压 + 安装）**：
     ```bash
     # 自动下载缺失的 Anthropic Serif/Mono + 170 MB 精简拆分版更纱黑体 .zip 并安装至 ~/Library/Fonts
     node install.mjs install-fonts --auto-download

     # 如仅需先下载缓存不安装（可指定 --mirror cloudflare-r2|github-release|google-drive）：
     node install.mjs download-fonts
     ```
     *（内部采用 **Cloudflare R2 → 上游 GitHub Release (`fonts-sarasa-v1.0.43`) → Google Drive** 多源自动回退，遇到 Google Drive 配额超限 HTML 页立即熔断切源；采用 `curl` → Node `fetch` 两级回退并强制校验二进制魔数与 **SHA-256**，解压使用 macOS 原生 `unzip` / `ditto` 并跳过 zip 内符号链接。）*
  3. **🇨🇳 中国大陆境内下载遇阻、下载过慢或事后重新修复安装的处置 SOP（高频实战必读）**：
     - **典型触发信号**：
       - **信号 A（下载遇阻/报错）**：用户位于中国大陆境内且终端未挂载代理，`node install.mjs install-fonts --auto-download` 连接 Cloudflare R2 / GitHub Release / Google Drive 连续超时或返回 `ok: false`；
       - **信号 B（跨境过慢卡顿）**：`--auto-download` 在拉取 `170 MB` 更纱字体包时长时间停滞、速率极低（如超过 `45~60s` 仍未完成）；
       - **信号 C（事后修复/补装）**：用户此前先装了主题但跳过了字体，或换机后发现正文字体回退系统默认字体，事后要求“修复/重装主题字体”。
     - **Agent 标准应对动作（禁止死磕重试，主动分流引导）**：
       1. **切勿在终端反复死磕跨境重试或试图用 `curl` 抓取飞书页面**（飞书附件依赖真实浏览器游客 Session，命令行无 Cookie 无法直下）；
       2. 若当前处于首次安装流程，**可先继续执行 Step 2（`node install.mjs install`）将主题配色、汉化、原生双插件与后台守护先行部署就绪**，不因字体下载阻塞主流程；
       3. **立即向用户发送飞书国内免代理下载指引**：
          > 检测到当前终端跨境拉取字体包受阻/较慢。你可以直接用浏览器（无需代理、无需登录）打开**飞书国内免代理字体镜像下载页**：  
          > 👉 **<https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc>**（主题整体图文落地页：<https://www.feishu.cn/wiki/EQyqwJEqmi1LH3k11tzcmkMHnYd>）  
          > 将页面内的 5 个文件（`AnthropicMono-Regular.ttf`、`AnthropicSerif-Regular.ttf`、`AnthropicSerif-Bold.ttf` 以及 `SarasaUiSC-TTF-v1.0.43.zip`、`SarasaMonoSlabSC-TTF-v1.0.43.zip`）全部点击下载到同一个文件夹（如系统的「下载 / `Downloads`」目录，**无需手动解压 `.zip`**），下载完成后告诉我就行，我帮你一键解压并安装至 `~/Library/Fonts`！
       4. 用户确认下载完毕后，直接运行（`install-fonts` 会自动识别并解压目录内全部 `.zip` 与 `.ttf`）：
          ```bash
          # 首次安装目录内执行（或事后修复时替换为 ~/.gemini/antigravity/theme-patch/install.mjs）
          node install.mjs install-fonts --from "<用户下载目录路径>"
          # 若在海外网络需手动下载，仍可回退 Cloudflare R2 / 上游 GitHub Release (fonts-sarasa-v1.0.43) / Google Drive；缺少更纱亦可用 brew install --cask font-sarasa-gothic
          ```
- **若老用户此前使用早期 `v1 ~ v4` 单文件版 `~/.gemini/antigravity/scripts/antigravity-font-daemon.mjs`**：先读取旧文件检查是否有用户手改过的字号或配色值，安装完成后将其迁入 `~/.gemini/antigravity/theme-patch/user/config.json` 或 `user/custom.css`。

### Step 2：安装内核、原生双插件与注册 LaunchAgent 常驻服务
```bash
# 默认安装（channel="auto"，默认 preset="morandi"，自动部署 ~/.gemini/config/plugins/{chuanban-antigravity-themes,chuanban-token-analytics} 并安全默认开启宿主官方配额指示器）
node install.mjs install

# 可选：安装时直接指定初始浅色预设或黑夜预设（支持 morandi / meadow / absolutely / native 及 onyx / forest-night / claude-warm）
node install.mjs install --preset meadow --dark-preset forest-night

# 可选：无常驻后台模式（不注册 LaunchAgent，持久化 serviceMode: "manual"，移除已有常驻服务且不触发自动重启接管；后续普通升级会自动保留无常驻状态）
node install.mjs install --no-service

# 可选：若此前使用 --no-service、手动删除 plist 或 launchctl disable 了常驻服务，显式重新启用 LaunchAgent
node install.mjs install --register-service

# 可选：禁用本次 install 的空闲自动重启接管
node install.mjs install --no-auto-relaunch

# （仅在需要重置 user/ 模板时使用）先备份旧 user/ 至 backups/<timestamp>-user/，再同步最新模板
node install.mjs install --sync-user
```
**关键行为与边缘判读（必读）**：
1. **单图标纯净模式（无多余 `.app` 图标）**：
   - 默认不创建第二个 `.app` 图标：`doctor` 返回 `antigravity.launcherMode: "single-icon-m2-relay"` 且 `antigravity.launcherInstalled: false`，`install` 返回 `launcherStatus.mode: "single-icon-m2-relay"` 且 `launcherStatus.launchers: []`，**均属于正常预期设计，切勿误判为安装失败**（仅显式传 `--with-launcher` 时才生成可选 `Antigravity (Theme).app` 启动器）。
2. **Antigravity `2.33.0+` ~ `2.40.0+` 调试端口接力、LaunchAgent LWCR 自愈与三态自动接管守卫**：
   - Antigravity `2.33.0+` 默认不生成 `DevToolsActivePort`，需携带 `--remote-debugging-port=0` 启动。后台守护进程内置重构后的 **M2 冷启动接力**（自适应 `35s` 常规 / `65s` 守护复活 / `90s` 客户端更新 / `120s` 开机早期时间窗 + 跨拍 WAL 增量暂缓绝不永久拉黑 + 连续未确认失败 `3` 次才熔断 + 双通道独立接力 + 原进程 `--flag`/代理保留）。
   - `registerSystemService()` 与 `runRollback()` 内置 **macOS LaunchAgent LWCR / `78: EX_CONFIG` 自愈（#79）**：若 Homebrew 就地升级 `node` 导致 launchd 缓存签名哈希陈旧（`spawn failed`），自动执行 `bootout` + `bootstrap` 并验证进程真实 PID 存活；`relaunch` 在停进程前强制校验 `.app` 路径存在性。
   - `node install.mjs install` 在默认服务模式下若检测到 `cdpStatus: "missing_opt_in_flag"`，会自动调用 `detectAntigravityHostSessionContext()` 判定终端语境：
     - **场景 A（当前 Agent 正运行在 Antigravity 内部对话中）**：`install` 自动返回 `autoRelaunch.reason: "running_inside_antigravity_agent_turn"` 并安全暂缓；**严禁加 `--force` 同步调用 `relaunch` 自杀中断当前回复！** 请告知用户补丁、原生插件与守护已就绪，等本轮对话结束后**手动退出重开一次 Antigravity**（M2 自动接力），或在外部终端执行 `node ~/.gemini/antigravity/theme-patch/install.mjs relaunch`。
     - **场景 B（运行在 Antigravity 内建底部终端且无活跃对话）**：`install` 先安全退出 `0`，并异步派发 `1.2s` 独立 `relaunch` 接力（`autoRelaunch.performed: "scheduled-detached"`）。
     - **场景 C（运行在外部独立终端如 iTerm2 / Terminal.app / Claude Code 且客户端空闲）**：`install` 当场自动平滑重启并完成注入验收（`autoRelaunch.performed: true`），无需额外步骤。

### Step 3：CDP 实机注入验收
```bash
node install.mjs verify
```
当顶层输出 `"ok": true`、`"themeStyle": true`、`fonts.allRequiredInstalled: true`，且 `live.state` 下 `"bodyReady": true`、`"hasStyle": true`、`"dictCount": 4391`、`"i18nObserverActive": true`（在源码仓库目录运行 `doctor` 时还会返回 `launchAgent`、`i18n.status: "active"`、`coreIntegrity.sourceSync.inSync: true`、`contextUsageIndicator` 与 `officialPlugins.plugins.*` 状态）时，代表主题、字体、汉化、右键菜单、融合指标胶囊与零 CDP 原生「Token 统计」Sidecar 已全部实机生效。

---

## 五、个性化改装与故障排障规范

永远在 `~/.gemini/antigravity/theme-patch/user/` 下修改，**无需重启守护进程或客户端**（保存后 `2.5s` 自动热生效）。

### 1. 修改配色预设、离线 API 估价、字号变量或模块开关（`user/config.json`）
```json
{
  "enabled": true,
  "channel": "auto",
  "preset": "morandi",
  "darkPreset": "onyx",
  "tokenIconStyle": "monochrome",
  "quotaBarSmartRefresh": false,
  "installedLocale": "zh-CN",
  "contextLimit": 256000,
  "tokenPricing": {
    "gemini 4 carbon": { "in": 4.0, "cache": 0.2, "out": 20.0 }
  },
  "modules": {
    "i18n": true,
    "metrics": true,
    "metricsOfficialBtn": true,
    "quotaBar": false,
    "tokenAnalytics": true,
    "autoEnableContextUsageIndicator": true,
    "composerWaxSeal": true,
    "contextMenu": true,
    "perfShield": true,
    "deadlockHealer": true,
    "coldBootHealer": true,
    "zoomShortcuts": true,
    "cdpAutoRelaunch": true,
    "customCss": true
  },
  "themeVars": {
    "--ag-chat-font-size": "16px",
    "--ag-wax-seal-hover": "#74221A",
    "--ag-dark-wax-seal-hover": "rgba(47, 113, 227, 0.72)"
  }
}
```
- **`preset`（浅色与原版预设）**：`"morandi"`（默认莫兰迪古典矿物）、`"meadow"`（**草墨石砚**：`2560×1792` 细磨灰石画布 × 石砚青灰外框 × 森草绿 `1px` 现代扁平配无衬线正文与 macOS 活字润墨）、`"absolutely"`（致敬 Claude 书卷暖白）、`"native"`（官方原版配色与原版字体，补齐 `Google Sans Code` + `PingFang SC`）、`"claude-desktop-purewhite"`（莫兰迪素绢浅雾）、`"vintage-deep"`（莫兰迪敦煌古壁）；旧版 `"high-contrast"` 升级时自动平滑映射至 `"morandi"`。
- **`darkPreset`（黑夜配色预设）**：默认 `"onyx"`（深海冷碳黑）；设为 `"forest-night"`（**幽林深色**：暖松炭黑 × 翠草绿现代扁平无衬线夜间，外观面板 **🌲 松树按钮**）或 `"claude-warm"`（**暖纸深色**：书卷暖炭夜间，外观面板 **📖 书卷按钮**）并自动持久化。
- **`tokenIconStyle`（Token 统计侧栏图标样式）**：默认 `"monochrome"`（单色线条图标，与左侧扩展栏原生图标统一）；设为 `"color"`（兼容旧别名 `"original"`）恢复原色多彩看板图标（可直接在外观界面底部绿框「插件设置」实时切换）。
- **`quotaBarSmartRefresh`（侧栏配额卡片按消耗智能自动刷新）**：默认 `false`（严格零定时轮询）；仅当用户显式开启侧栏配额卡片（`modules.quotaBar: true`）且在外观底部绿框「插件设置」中主动打开本开关时生效——通过 SQLite 会话增量消耗门控（有真实 token 消耗后延迟触发，无对话/不可见/冷却期内零 CLI 调用，且兼容只读 `user/` 目录权限保护）。
- **「跟随系统 / Follow System」开关**：直接复用客户端自身 `system` 主题模式，不新增 `config.json` 字段；开启后随 macOS 系统深浅自动在当前任意 `preset` 与 `darkPreset` 配对之间切换。
- **`modules.i18n` / `installedLocale`**：默认启用中文汉化（也可直接在外观界面点击 **`[ EN | 中文 ]`** 一键零重刷切换并自动落盘，零 CDP Token 统计 Sidecar 会同步跟随切换中英文）；若将 `"installedLocale"` 设为 `"none"` 则完全不加载汉化词典。
- **`tokenPricing`（可选，单位：USD / 1M Tokens）**：覆盖原生「Token 统计」Sidecar 面板中各模型的离线 API 参考估价单价（默认内置 2026-12-01 官方公开费率；按模型名关键字大小写不敏感匹配，支持 `{ "in", "cache", "out" }` 对象或 `[in, cache, out]` 三元数组）。
- **`metricsMode`（可选）**：默认 `"compact"`（融合底栏胶囊 `{tok/s} · {已用}/{上限} [○]` + `已压/Cmp` + 无干扰绿阶数字 + 上下文三段拆解条悬停卡 + 点击直达原生官方配额弹窗，Remote SSH 与空白对话自动退让）；如需旧版完整行内展示可设 `"metricsMode": "full"`。
- **`contextLimit` / `contextLimitOverride`**：默认从会话元数据动态识别真实模型上下文窗口（`256k` / `512k` / `840k` / `1M+`），缺失时回退 `contextLimit`；如需全局强制锁定固定上限，可设正整数 `"contextLimitOverride": 1000000`。
- **`modules`**：支持独立开关各模块：
  - `"metrics": false` 关闭底栏融合指标胶囊并剥离对应 JS 载荷（当且仅当同时未开启 `modules.quotaBar + quotaBarSmartRefresh` 时在守护进程跳过加载 `node:sqlite`，进一步降低内存占用）；
  - `"metricsOfficialBtn": false` 隐藏底栏融合胶囊中的原生官方配额按钮点击桥接（可在外观「插件设置」切换）；
  - `"quotaBar": true` 按需启用左下角**侧栏实时配额卡片**（默认 `false` 且守护进程自动裁剪对应 CSS+JS 零注入；纯经 macOS 无 Shell 流式 `spawn` + `StringDecoder` + `AGY_CLI_DISABLE_AUTO_UPDATE=true` + 单实例 drain guard 调用官方公开 `agy usage --json` CLI，开启后支持 `90s` 会话冷启动自动水合、手动点击/悬停刷新与默认关闭的 `quotaBarSmartRefresh` 按消耗智能刷新，零定时盲扫、零私有 RPC；亦可在外观「插件设置」零重启即时开关）；
  - `"autoEnableContextUsageIndicator": false` 阻止 `install` 自动将宿主 `~/.gemini/config/config.json` 未设置的 `userSettings.contextUsageIndicatorEnabled` 开启为 `true`（注：若宿主中用户已手动设为 `false`，即便此项为 `true` 也绝不覆写）；
  - `"perfShield": false` 关闭原版渲染瓶颈轻量护盾（实验性容器隔离独立为默认关闭的 `"perfShieldContain": false`）；
  - `"tokenAnalytics": false` 在执行 `install` 时自动移除 `~/.gemini/config/plugins/chuanban-token-analytics/`；
  - `"contextMenu": false` 关闭主题化右键菜单浮窗并还原原生系统菜单；
  - `"googleFonts": false` 关闭保底外链字体；`"cdpEventDiscovery": false` 关闭 Browser 级事件发现；`"cdpAutoRelaunch": false` 关闭冷启动自动补参重拉；
  - 将顶层 `"enabled": false` 保存可在 `2.5s` 内无损卸载全部托管样式标签、复位 Sidecar 主题变量并还原英文界面。
- **`themeVars` / `darkThemeVars`**：自动注入 `<style id="ag-user-theme-vars">`；普通色彩变量（如 `--sidebar`、`--ag-bubble-code-bg`）仅作用于白天模式，如需微调黑夜模式核心色彩变量请写入可选对象 `"darkThemeVars": { "--background": "#1B1A18" }`。

### 2. 追加自定义 CSS（`user/custom.css`）
编写标准原生 CSS（零反斜杠转义），保存后 `2.5s` 自动挂载于最高优先级的 `<style id="antigravity-user-custom-style">`；仅针对单模式微调时请加 `body:not(.dark)` 或 `body.dark` 前缀（注：`install` 会自动备份至 `backups/<timestamp>-legacy-quota-user/` 并清理早期旧配额试验标记块，100% 保留用户自写 CSS）。

### 3. 覆盖或新增汉化词条（`user/i18n.override.json`）
写入扁平键值对 `"英文原词": "自定义中文"`（或包裹在 `"exact": { ... }` 中）。得益于 `WeakMap` 原文追踪，新增、修改或删除词条后 `2.5s` 内页面已渲染文字均实时更新或还原，且在原生右键菜单翻译中优先级高于内置菜单词表。

### 4. 故障定界、补装字体、独立统计看板、源码升级、回滚与卸载
```bash
# 安全模式：绕过 user/ 层仅注入纯净 core/ 内核，快速定界是否为自定义配置冲突
node install.mjs verify --safe-mode

# 检查环境、字体完整性、稳定 Node 路径、LaunchAgent LWCR 健康状态、独立 i18n 汉化体检段、进程参数、core/* SHA-256、原生插件状态、宿主配额指示器状态、源码同步状态与窗口实时状态
node install.mjs doctor

# 在独立浏览器窗口直开「Token 统计」看板（离线只读解析 Stable/Insiders/CLI 数据库，不依赖 Antigravity 启动）
node ~/.gemini/antigravity/theme-patch/install.mjs token-analytics [--port <port>] [--no-open]

# 事后修复/补装字体（推荐国内用户在浏览器打开 https://www.feishu.cn/wiki/V2lbwB8ykiLLXrkzY41cXjQ1nXc 下载全部文件至同一目录后执行）：
node ~/.gemini/antigravity/theme-patch/install.mjs install-fonts --from "<下载目录路径>"

# 拉取仓库更新并无损原地重装（自动备份旧 core/、同步 plugins/*、自愈 LaunchAgent LWCR 并保留 user/ 配置）
git pull && node install.mjs install

# 一键回滚至上一次自动备份的快照版本并立即重注（内置 LaunchAgent LWCR 自愈并自动清理新增托管样式表）
node install.mjs rollback

# 卸载：停止 LaunchAgent 服务与后台守护进程、移除托管原生插件、精准回滚由补丁开启的 contextUsageIndicatorEnabled 与补丁写入的 argv.json 调试端口并清理 .cache/，将已打开窗口即时还原为官方原貌（保留 user/ 配置）
node install.mjs uninstall
```

---

## 六、安全加固约束

1. **零任意代码注入、零私有配额 RPC & 零对话流操控**：已移除 `user/custom.js` 动态前端 JS 执行（`new Function` / `window.__AG_PATCH_CTX__`）与外部 `antigravity-zh-title-patch.py` Python 脚本自动调用；**持续整块排除上游 Amark 提示词注入、自动点击发送对话流桥接与 Amark 安装引导**；可选侧栏实时配额卡片（`08b-sidebar-quota.js` / `modules.quotaBar: false` 默认关闭且零注入）已按上游 `v6.3.6`（#75）**100% 移除 React Fiber 窃取与私有 RPC `retrieveUserQuotaSummary`**，仅由守护进程经 macOS 无 Shell 流式 `spawn` + `StringDecoder` + `AGY_CLI_DISABLE_AUTO_UPDATE=true` + 单实例 drain guard 调用官方公开 `agy usage --json` CLI（支持 `90s` 会话冷启动自动水合、手动刷新与默认关闭的 `quotaBarSmartRefresh` 按消耗门控刷新，零定时盲扫）；`user/` 层仅支持声明式配置（`config.json`）、纯 CSS（`custom.css`）与词典覆盖（`i18n.override.json`）。
2. **全链路 SHA-256 强校验与损坏配置 Fail-Safe**：`install.mjs install` 在部署前严格核验源端与目标 `core/manifest.json` 4 文件 SHA-256（绝不在安装期原地重算覆写清单）；`install.mjs rollback` 校验备份全部 4 个核心文件与清单 SHA-256 并经暂存目录原子切换；`core/daemon.mjs` 在启动（含 `--keep-alive`）及每次热重载前逐字节核验清单；当既有 `user/config.json` 语法损坏时，守护进程与安装器自动进入安全关闭态（禁用补丁、SQLite 指标、侧栏配额与自动重启），绝不静默恢复默认开启。
3. **零后台自动联网更新与 CDP 严苛来源/上下文隔离**：已移除在线自更新模块与 24 小时后台联网检测，版本更新统一由本地显式执行 `git pull && node install.mjs install` 完成；CDP 来源校验采用严格 URL 协议/主机/端口边界解析（阻断 `http://localhost.evil.com`、`http://localhost@evil.com` 等前缀绕过），全部 `Runtime.bindingCalled` 桥接强制绑定主帧默认执行上下文（`mainDefaultContextId`），拒绝子 `iframe` 或非授权来源调用。
4. **默认纯离线只读 Sidecar、属主独占权限、无 Shell 外部桥接与下载/解压安全隔离**：`plugins/chuanban-token-analytics/` 默认只读本地 SQLite、零网络外连、零后台轮询，并在空闲 `120s` 后自动释放内存缓存（Sidecar 主题同步消息严格校验 `event.source === window.parent` 并拦截 `url(...)`）；其持久化索引缓存收口至 `~/.gemini/antigravity/theme-patch/.cache/sidecar-token-analytics-index.json`（`0700`/`0600` 属主独占权限，拒绝公共 `/tmp`）；可选实时配额（看板「实时配额」与默认关闭的侧栏卡片）均经 macOS 无 Shell 流式 `spawn`（`shell: false` + `AGY_CLI_DISABLE_AUTO_UPDATE=true` + 早解析 JSON 终止 + `SIGTERM`→`SIGKILL` 升级 + 单实例并发排空）调用官方公开 CLI `agy usage --json`（冷却防抖 + `/api/quota` Loopback Host/Origin CSRF 校验）；安装目录、LaunchAgent `.plist`（含 `AbandonProcessGroup: true` 与 LWCR 自愈）、包装脚本、`.cache/` 缓存（含 `host-config-changes.json` 对宿主配额指示器与 `argv.json` 调试端口的归属留痕，卸载时精准回滚）、旧配额 CSS 清理备份、PID/按通道冷却锁、字体下载缓存与临时 `.zip` 解压目录、全部配置持久化写入与权限收紧统一遵循 `0700` / `0600` 并严格尊重用户只读 `user/` 目录权限锁（绝不强改只读目录为可写）；外部浏览器预览（`.html/.pdf/.svg` 白名单）与实盘外部 IDE 唤起强制使用 `execFile`（零 Shell 执行）并校验 `file://`、`realpathSync`、普通文件属性与 `350ms` 节流；字体自动下载强制校验二进制魔数与 **SHA-256** 并熔断 HTML 拦截页，`.zip` 解压阶段忽略符号链接并按文件名安全拷贝至 `~/Library/Fonts`；守护进程与 `relaunch` 日志自动脱敏代理 URL 凭据与 iframe URL `token` 参数。
5. **可选无常驻模式与升级偏好保留**：如不需要后台 LaunchAgent，可使用 `node install.mjs install --no-service` 部署（持久化 `serviceMode: "manual"`）后按需手动执行 `daemon.mjs` 或 `daemon.mjs --once`；后续普通升级（`node install.mjs install`）或回滚（`rollback`）会自动延续用户此前关闭/移除或 `launchctl disable` 的 LaunchAgent 状态，仅在显式传入 `--register-service` / `--with-service` 时才重新启用。
