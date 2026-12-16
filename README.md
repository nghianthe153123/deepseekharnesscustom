# DeepSeek Harness Custom

English | [中文](README.zh.md)

DeepSeek Harness (`dsh`) is an open-source agent harness developed by [DeepSeek AI](https://deepseek.com), built on an **everything-is-a-plugin** architecture powered by [Cordis](https://github.com/cordiverse/cordis) ([paper](https://arxiv.org/abs/2608.25512)).

This custom fork (`nghianthe153123/deepseekharnesscustom`) adds a redesigned **New Session** composer layout (compact agent-preset selector inside the composer bar), a built-in **Ocean Cerulean** Light/Dark theme palette (`#1492CB` / `#28A8E0` matching the custom cerulean whale icon across the UI, sidebar, hero, welcome screen, web favicons, and installer), and a dedicated Windows Desktop distribution bundle ([`@deepseek-ai/dsh-desktop-custom`](packages/bundle/desktop-custom/README.md)) with Icon V2, Codex (`gpt-6.2-sol`) defaults, and a local Muse connector.

Upstream documentation: [https://deepseek-harness.github.io/deepseek-harness/](https://deepseek-harness.github.io/deepseek-harness/)

## Developer preview

DeepSeek Harness is in _developer preview_ and iterating rapidly. **THERE WILL BE COMPATIBILITY-BREAKING CHANGES.**

Review the [safety notice](SAFETY.md) before running the project.

<a id="run"></a>

## Install and get the custom UI

To get the full custom appearance (the New Session composer bar, built-in Ocean Cerulean theme palette, custom whale brand/app/tray icons, Icon V2, Codex defaults, and Muse connector), install or build the **Windows Desktop Custom** app rather than running the stock `npm` CLI.

### Option 1: Install the Windows Desktop app (recommended)

In Codex, use [$dsh-install-desktop](.agents/skills/dsh-install-desktop/SKILL.md) to reuse a matching build, open the app, and create its Desktop shortcut.

1. Obtain `deepseek-harness-custom-<version>-win-x64-unsigned.exe` from a build of this repository (or build it with Option 2 below). Because the local installer is unsigned, choose **More info → Run anyway** if Windows SmartScreen prompts.
2. Run the installer. **DeepSeek Harness Custom** installs side-by-side with any existing official DeepSeek Harness installation using a separate app identity, data folder (`%APPDATA%\deepseek-harness-custom-data`), and isolated default workspace, without registering `dsh://` or overwriting existing profiles.
3. On the first-launch Welcome screen, sign in with a DeepSeek account/API key or click **API Key → Set up later** to go straight to the workspace.
4. Open **Settings → General → Appearance** and select **Dark** (or **System** while Windows uses dark mode). The Ocean Cerulean palette is built into both Light and Dark modes, and Icon V2 (`personal-icons-dark`) activates automatically in dark mode without any external theme plugin.
5. Configure your model providers in **Settings**:
   - **GPT (Codex):** Log in with Codex CLI (`codex login`) so `~/.codex/auth.json` exists locally—`openai-codex` reads and refreshes it directly via `authFile: ~/.codex/auth.json` (or sign in via **Settings → Models**). New sessions default to `openai-codex` / `gpt-6.2-sol` (`high`).
   - **Gemini (Antigravity, optional):** Review [dsh-antigravity-auth](https://github.com/suntianc/dsh-antigravity-auth), install `dsh-antigravity-auth@0.1.13` in **Settings → Plugins**, and sign in separately, or configure an official Google endpoint in **Settings → Models**.
   - **Muse (optional local gateway):** Start your trusted Muse gateway at `http://127.0.0.1:18610` and set `MUSE2API_API_KEY` in **Settings → Credentials** (or the launch environment).
6. If you maintain private/local UI plugins outside this public repository (for example, custom Home wallpapers or sidebar profile avatars), install those plugin folders or `.tgz` archives from **Settings → Plugins** (they install into `%APPDATA%\deepseek-harness-custom-data\profiles\desktop`). Public builds intentionally omit personal artwork, keys, and session data, while the Ocean Cerulean color palette and frosted Home composer styling are already built in.

### Option 2: Build the Windows Desktop installer from source

Clone into a **short Windows path** (for example `C:\dsh-custom`) so the packaged `conpty.dll` runtime check stays within Windows path-length limits, and ensure Windows x64 build prerequisites are installed ([Desktop packaging guide](apps/desktop/packaging/README.md#unsigned-windows-test-installer): Node.js `>=24.9`, `pnpm` `11.28.5`, Python 3.12+ with `$env:PYTHON` set if absent from `PATH`, Git, Visual Studio C++ Build Tools, and Windows SDK):

```powershell
git clone https://github.com/nghianthe153123/deepseekharnesscustom.git C:\dsh-custom
cd C:\dsh-custom
pnpm install --frozen-lockfile
pnpm run package:desktop:win:x64:custom --check
pnpm run package:desktop:win:x64:custom
```

The unsigned installer is written to `apps/desktop/.desktop-build/targets/win-x64/unsigned-artifacts/deepseek-harness-custom-<version>-win-x64-unsigned.exe`. Follow Option 1 steps 2–6 after building.

<a id="run-from-source"></a>

### Option 3: Run the Web UI from source

To run only the Web server from this repository checkout:

```sh
git clone https://github.com/nghianthe153123/deepseekharnesscustom.git
cd deepseekharnesscustom
pnpm install
pnpm run build
pnpm dsh web
```

`pnpm run build` prepares the repository artifacts, and `pnpm dsh web` starts the Web UI at `http://127.0.0.1:3080` with the built-in Ocean Cerulean palette, custom whale brand icon, and customized **New Session** composer UI. Note that `pnpm dsh web` uses the standard `web` profile and does **not** load `@deepseek-ai/dsh-desktop-custom` (Icon V2, Codex catalog, and Muse defaults); use Option 1 or Option 2 for the complete custom Desktop setup. See [Web UI guide](docs/user/guide/index.md) for server options such as `--no-open`.

## Community and support

- Submit upstream feedback or bug reports through [GitHub Discussions](https://github.com/deepseek-ai/deepseek-harness/discussions).
- Add the [`dsh-plugin`](https://github.com/topics/dsh-plugin) topic to your plugin repository for discoverability.
- Join <a href="https://discord.gg/4MrtZUhpxg">DeepSeek Harness Discord community</a>.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Development

Start with the [development guide](docs/development.md) and [architecture documentation](docs/architecture.md).

`pnpm run dev:web` builds, serves, and rebuilds client bundles on source edits in one terminal, and `make help` lists the matching Make targets for Web and Desktop; the guide's application commands section owns the full table.

For agents, follow [AGENTS.md](AGENTS.md), including the custom-fork [post-update docs and git push workflow](.agents/skills/dsh-custom-post-update/SKILL.md) and [custom theme and whale icon guide](.agents/skills/dsh-custom-theme-icons/SKILL.md).

## Citation

```bibtex
@misc{deepseek-harness2026,
  title={DeepSeek Harness: Everything is a Plugin},
  author={DeepSeek-AI},
  year={2026},
  publisher={GitHub},
  howpublished={\url{https://github.com/deepseek-ai/deepseek-harness}},
}
```

## License

[MIT](LICENSE)

Third-party dependencies and their licenses are disclosed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
