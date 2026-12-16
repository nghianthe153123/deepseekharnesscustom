---
description: "Defaults and build instructions for the custom Windows Desktop distribution."
kind: "package-bundle"
---

# `@deepseek-ai/dsh-desktop-custom`

English | [中文](README.zh.md)

## Summary

This private bundle adds Icon V2, the Codex model catalog, and a Muse connector to new custom Windows Desktop profiles. It loads after the base and Web App bundles; later profile overrides take precedence. Stock Web profiles do not load it.

## Table of Contents

- [Build the Windows app](#build-the-windows-app)
- [Connect the providers](#connect-the-providers)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [Dev Note](#dev-note)

<a id="build-the-windows-app"></a>
## Build the Windows app

On a Windows x64 machine with the [Desktop build tools](../../../apps/desktop/packaging/README.md#unsigned-windows-test-installer), clone into a short path (such as `C:\dsh-custom` so `conpty.dll` stays within Windows path-length limits) and run from the repository root:

```powershell
pnpm install --frozen-lockfile
pnpm run package:desktop:win:x64:custom --check
pnpm run package:desktop:win:x64:custom
```

The unsigned installer starts with `deepseek-harness-custom-` and is written to `apps/desktop/.desktop-build/targets/win-x64/unsigned-artifacts/`. It has a separate app identity, profile and initial workspace. It does not register `dsh://` or use a remote update feed. This command does not read `.env.windows` or a release preset. Use a disposable VM to test installation and removal.

On first launch, click **API Key → Set up later** if you do not use a DeepSeek key, then open **Settings → General → Appearance** and choose **Dark** (or **System** while Windows is in dark mode) so Icon V2 (`personal-icons-dark`) activates.

<a id="connect-the-providers"></a>
## Connect the providers

- **GPT:** Sign into Codex CLI (`codex login`) so `~/.codex/auth.json` exists on disk, or sign into Codex in **Settings → Models**. The bundle configures `openai-codex` with `authFile: ~/.codex/auth.json` to read and refresh local Codex tokens directly, and selects `openai-codex` / `gpt-6.2-sol` with `high` reasoning for new sessions.
- **Gemini:** To use the unofficial Antigravity route, review the [connector source and license](https://github.com/suntianc/dsh-antigravity-auth), install `dsh-antigravity-auth@0.1.13` from **Plugins**, and sign in separately. It calls private Google APIs that can change or put your account at risk. You can configure a supported Google endpoint in **Settings → Models** instead.
- **Muse:** Start a trusted gateway at `http://127.0.0.1:18610` and provide `MUSE2API_API_KEY` as a local credential or launch environment variable. Check which process owns the port and where it forwards prompts before you configure a key. The connector reads no key file and makes no HTTP request during initialization.

<a id="model-experience"></a>
## Model Experience

### Muse tools

#### What the model sees

When the connector is available, the agent sees the `gateway_status`, `chat`, `generate_image`, and `generate_video` tool schemas. Calling these tools sends the supplied prompt to the configured local gateway, which may forward it to an upstream service.

#### Token effect

The Muse tools add their schemas to the prompt. Results add provider text, images or a video link to the session.

#### KV Cache effect

The tool definitions remain stable while the MCP connection and tool roster are unchanged.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- The bundle ships no Muse gateway, Antigravity connector, personal assets, private UI themes/wallpapers, session history or account credentials.
- Icon V2 activates only when **Appearance** is **Dark** (or **System** in dark mode); Light mode keeps stock icons, and the Settings Appearance radio selection may appear unhighlighted while `personal-icons-dark` is active.
- The older Muse edit tool that accepts arbitrary file paths is not included.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Working context for maintainers (click to expand)</summary>

The Desktop package command packs this private bundle into the Host runtime before resolving the runtime dependency closure.

</details>
