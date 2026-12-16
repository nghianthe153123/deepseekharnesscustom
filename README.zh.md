# DeepSeek Harness Custom

[English](README.md) | 中文

DeepSeek Harness（`dsh`）是由 [DeepSeek AI](https://deepseek.com) 开发的开源 agent harness（智能体框架），基于**一切皆插件**架构并由 [Cordis](https://github.com/cordiverse/cordis) 驱动（[论文](https://arxiv.org/abs/2608.25512)）。

本自定义分支（`nghianthe153123/deepseekharnesscustom`）新增了重新设计的**新建会话**输入框布局（将智能体预设选择器移入输入栏中）、直接内置于源码 CSS 的 **Ocean Cerulean** 浅色/深色主题配色（`#1492CB` / `#28A8E0`，与全端统一替换的蓝色鲸鱼品牌图标保持一致，覆盖界面、侧边栏、首页、欢迎页、Web favicon 与安装器），并提供专用的 Windows 桌面端分发组合包（[`@deepseek-ai/dsh-desktop-custom`](packages/bundle/desktop-custom/README.zh.md)），内置 Icon V2、Codex（`gpt-6.2-sol`）默认配置和本地 Muse 连接器。

上游文档：[https://deepseek-harness.github.io/deepseek-harness/](https://deepseek-harness.github.io/deepseek-harness/)

## 开发者预览

DeepSeek Harness 处于 _开发者预览_ 阶段，正在快速迭代。**未来将出现破坏兼容性的变更。**

运行本项目前，请阅读[安全说明](SAFETY.zh.md)。

<a id="run"></a>

## 安装并启用自定义界面

要获得完整的自定义界面与配置（新建会话输入栏、内置 Ocean Cerulean 主题配色、自定义鲸鱼品牌/应用与托盘图标、Icon V2、Codex 默认配置及 Muse 连接器），请安装或构建 **Windows 桌面端自定义版**，而不是运行标准 `npm` CLI。

### 方式一：安装 Windows 桌面端应用（推荐）

在 Codex 中使用 [$dsh-install-desktop](.agents/skills/dsh-install-desktop/SKILL.md)，可复用匹配的构建、打开应用并创建桌面快捷方式。

1. 从本仓库构建获取 `deepseek-harness-custom-<version>-win-x64-unsigned.exe`（或按下方方式二自行构建）。由于本地安装包未签名，若 Windows SmartScreen 弹出提示，请选择**更多信息 → 仍要运行**。
2. 运行安装程序。**DeepSeek Harness Custom** 会与官方版 DeepSeek Harness 并行安装，使用独立的应用标识、数据目录（`%APPDATA%\deepseek-harness-custom-data`）和隔离的默认工作区，不会注册 `dsh://` 或覆盖现有 profile。
3. 首次启动进入欢迎页时，可登录 DeepSeek 账号或填写 API 密钥，也可点击 **API Key → Set up later** 直接进入工作区。
4. 打开**设置 → 通用 → 外观**，选择**深色**（或系统处于深色模式时选择**跟随系统**）。Ocean Cerulean 配色已内置于浅色与深色模式，且 Icon V2（`personal-icons-dark`）会在深色模式下自动生效，无需额外的主题插件。
5. 在**设置**中配置模型提供商：
   - **GPT（Codex）：**通过 Codex CLI（`codex login`）登录并在本地生成 `~/.codex/auth.json`——`openai-codex` 默认通过 `authFile: ~/.codex/auth.json` 直接读取并在刷新时写回（也可在**设置 → 模型**中登录）。新建会话默认使用 `openai-codex` / `gpt-6.2-sol`（`high`）。
   - **Gemini（Antigravity，可选）：**查看 [dsh-antigravity-auth](https://github.com/suntianc/dsh-antigravity-auth) 后，在**设置 → 插件**中安装 `dsh-antigravity-auth@0.1.13` 并单独登录，或在**设置 → 模型**中配置受支持的 Google 端点。
   - **Muse（可选本地网关）：**在 `http://127.0.0.1:18610` 启动可信 Muse 网关，并在**设置 → 凭据**（或启动环境变量）中设置 `MUSE2API_API_KEY`。
6. 如果你在公开仓库之外保留了个人本地 UI 插件（例如自定义首页壁纸或侧边栏头像插件），请在**设置 → 插件**中从本地目录或 `.tgz` 压缩包安装（将安装至 `%APPDATA%\deepseek-harness-custom-data\profiles\desktop`）。公开构建刻意不包含个人图片资源、密钥和会话历史，而 Ocean Cerulean 配色与首页磨砂输入栏样式已直接内置。

### 方式二：从源码构建 Windows 桌面端安装包

请将仓库克隆到**较短的 Windows 路径**（例如 `C:\dsh-custom`），避免打包后的 `conpty.dll` 运行时检查触发 Windows 路径长度限制，并确认已安装 Windows x64 构建依赖（[桌面端打包指南](apps/desktop/packaging/README.zh.md#unsigned-windows-test-installer)：Node.js `>=24.9`、`pnpm` `11.28.5`、Python 3.12+（若未加入 `PATH` 需设置 `$env:PYTHON`）、Git、Visual Studio C++ 生成工具及 Windows SDK）：

```powershell
git clone https://github.com/nghianthe153123/deepseekharnesscustom.git C:\dsh-custom
cd C:\dsh-custom
pnpm install --frozen-lockfile
pnpm run package:desktop:win:x64:custom --check
pnpm run package:desktop:win:x64:custom
```

未签名的安装程序输出至 `apps/desktop/.desktop-build/targets/win-x64/unsigned-artifacts/deepseek-harness-custom-<version>-win-x64-unsigned.exe`。构建完成后按方式一第 2–6 步安装并设置。

<a id="run-from-source"></a>

### 方式三：从源码运行 Web UI

如需仅从此源码检出运行 Web 服务器：

```sh
git clone https://github.com/nghianthe153123/deepseekharnesscustom.git
cd deepseekharnesscustom
pnpm install
pnpm run build
pnpm dsh web
```

`pnpm run build` 会准备仓库产物，`pnpm dsh web` 会在 `http://127.0.0.1:3080` 启动带有内置 Ocean Cerulean 配色、自定义鲸鱼品牌图标及自定义**新建会话**输入栏界面的 Web UI。注意 `pnpm dsh web` 使用标准 `web` profile，**不会**加载 `@deepseek-ai/dsh-desktop-custom`（Icon V2、Codex 目录和 Muse 默认配置）；如需完整自定义桌面体验，请使用方式一或方式二。`--no-open` 等服务器参数见 [Web UI 指南](docs/user/guide/index.zh.md)。

## 社区与支持

- 通过 [GitHub Discussions](https://github.com/deepseek-ai/deepseek-harness/discussions) 提交上游反馈或 bug 报告。
- 为你的插件仓库添加 [`dsh-plugin`](https://github.com/topics/dsh-plugin) 话题，便于被发现。
- 欢迎加入 <a href="https://discord.gg/4MrtZUhpxg">DeepSeek Harness Discord 社区</a>。

## 参与贡献

参见 [CONTRIBUTING.md](CONTRIBUTING.zh.md)。

## 开发

请先阅读[开发指南](docs/development.zh.md)与[架构文档](docs/architecture.zh.md)。

`pnpm run dev:web` 会在一个终端里完成构建、启动，并在源码修改时重建 client bundle；`make help` 列出 Web 与 Desktop 对应的 Make target。完整表格见开发指南的「应用命令」一节。

面向 agent：请遵循 [AGENTS.md](AGENTS.md)，包括本分支自定义的[更新后文档与 Git 推送流程](.agents/skills/dsh-custom-post-update/SKILL.md)以及[自定义主题与鲸鱼图标指南](.agents/skills/dsh-custom-theme-icons/SKILL.md)。

## 引用

```bibtex
@misc{deepseek-harness2026,
  title={DeepSeek Harness: Everything is a Plugin},
  author={DeepSeek-AI},
  year={2026},
  publisher={GitHub},
  howpublished={\url{https://github.com/deepseek-ai/deepseek-harness}},
}
```

## 许可证

[MIT](LICENSE)

第三方依赖及其许可证见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
