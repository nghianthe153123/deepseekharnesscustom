---
description: "自定义 Windows 桌面发行版的默认配置与构建说明。"
kind: "package-bundle"
---

# `@deepseek-ai/dsh-desktop-custom`

[English](README.md) | 中文

## 概述

此私有组合包为新的自定义 Windows 桌面 profile 添加 Icon V2、Codex 模型目录和 Muse 连接器。它在 base 和 Web App 组合包之后加载，后续 profile 覆盖仍然优先。标准 Web profile 不会加载它。

## 目录

- [构建 Windows 应用](#build-the-windows-app)
- [连接提供方](#connect-the-providers)
- [模型体验](#model-experience)
- [已知限制与待办事项](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

<a id="build-the-windows-app"></a>
## 构建 Windows 应用

在装有[桌面端构建工具](../../../apps/desktop/packaging/README.zh.md#unsigned-windows-test-installer)的 Windows x64 机器上，请将仓库克隆到较短的路径（例如 `C:\dsh-custom`，避免 `conpty.dll` 触发 Windows 路径长度限制），并从仓库根目录运行：

```powershell
pnpm install --frozen-lockfile
pnpm run package:desktop:win:x64:custom --check
pnpm run package:desktop:win:x64:custom
```

未签名的安装程序以 `deepseek-harness-custom-` 开头，生成在 `apps/desktop/.desktop-build/targets/win-x64/unsigned-artifacts/` 下。它使用独立的应用标识、profile 和初始工作区，不注册 `dsh://`，也不使用远程更新源。该命令不读取 `.env.windows` 或发布预设。请在可丢弃的虚拟机中测试安装和卸载。

首次启动时，若不使用 DeepSeek 密钥可点击 **API Key → Set up later**，然后打开**设置 → 通用 → 外观**选择**深色**（或在 Windows 深色模式下选择**跟随系统**）以启用 Icon V2（`personal-icons-dark`）。

<a id="connect-the-providers"></a>
## 连接提供方

- **GPT：**通过 Codex CLI（`codex login`）登录以在本地生成 `~/.codex/auth.json`，或在**设置 → 模型**中登录 Codex。组合包为 `openai-codex` 默认配置了 `authFile: ~/.codex/auth.json` 以直接读取并在刷新时更新本地凭据，新会话默认使用 `openai-codex` / `gpt-6.2-sol`，推理强度为 `high`。
- **Gemini：**若要使用非官方 Antigravity 路由，请先查看[连接器源代码和许可证](https://github.com/suntianc/dsh-antigravity-auth)，再从**插件**安装 `dsh-antigravity-auth@0.1.13`，并单独登录。该连接器调用 Google 私有 API，接口可能变化，也可能给账号带来风险。也可以在**设置 → 模型**中配置受支持的 Google 端点。
- **Muse：**在 `http://127.0.0.1:18610` 启动可信网关，将 `MUSE2API_API_KEY` 设为本地凭据或启动环境变量。配置密钥前，请确认哪个进程占用了端口，以及它会把提示词转发到哪里。连接器在初始化时不读取密钥文件，也不发起 HTTP 请求。

<a id="model-experience"></a>
## 模型体验

### Muse 工具

#### 模型看到什么

连接器可用时，agent（智能体）会看到 `gateway_status`、`chat`、`generate_image` 和 `generate_video` 工具的 schema。调用这些工具会把提供的提示词发送到已配置的本地网关；网关可能继续将其转发给上游服务。

#### Token 影响

Muse 工具会在提示词中增加各自的 schema。工具结果会将提供方返回的文本、图像或视频链接加入会话。

#### KV Cache 影响

只要 MCP 连接和工具列表保持不变，工具定义就保持稳定。

## 已知限制与待办事项

<a id="known-limitations-and-deferred-work"></a>

- 组合包不包含 Muse 网关、Antigravity 连接器、个人资源、私有界面主题或壁纸、会话历史或账号凭据。
- Icon V2 仅在**外观**为**深色**（或系统深色模式下的**跟随系统**）时生效；浅色模式保持默认图标，且 `personal-icons-dark` 启用时设置页的外观单选按钮可能不显示高亮选中状态。
- 不包含可接受任意文件路径的旧版 Muse 编辑工具。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护者工作上下文（点击展开）</summary>

桌面端打包命令会先将此私有组合包打包，再解析 Host 运行时的完整依赖集合。

</details>
