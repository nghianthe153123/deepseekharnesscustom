# Custom Desktop defaults

This private bundle is intended for the custom Windows Desktop distribution. It is not a default of the stock Web profile. A new custom Desktop profile loads it after the base and Web App bundles; later profile overrides still take precedence. Desktop recovery can disable it without deleting user files.

## Build the Windows app

On a Windows x64 build machine with the [Desktop build tools](../../../apps/desktop/packaging/README.md#unsigned-windows-test-installer), run from the repository root:

```powershell
pnpm install --frozen-lockfile
pnpm run package:desktop:win:x64:custom --check
pnpm run package:desktop:win:x64:custom
```

The unsigned NSIS installer is written to `apps/desktop/.desktop-build/targets/win-x64/unsigned-artifacts/`. Its name starts with `deepseek-harness-custom-`; it has its own app identity and profile, does not claim the official `dsh://` link, and has no remote update feed. This is a local build, not an official release. Test it with a new Windows profile or disposable VM before replacing any existing installation. Unlike the upstream Windows build, this command does not read `.env.windows` or a release preset.

## Models and Muse

- **GPT:** The default is `gpt-6.2-sol` through `openai-codex`, with `high` reasoning selected. Sign in through the Codex provider in **Settings → Models**. The bundle does not contain a signed-in account.
- **Gemini:** The existing setup uses the unofficial `google-antigravity` provider. The app does not embed the third-party OAuth connector. To reproduce that exact route, install `dsh-antigravity-auth@0.1.13` in **Plugins** after reviewing its [source and license](https://github.com/suntianc/dsh-antigravity-auth), then sign in separately. It uses private Google APIs and may stop working or put the account at risk. No Google credentials or OAuth session are included. If you prefer a supported Google endpoint, configure Gemini separately through **Settings → Models**.
- **Muse:** The `muse2api` model route and the `muse` MCP connector expect your own Muse gateway on `http://127.0.0.1:18610`. Start that service separately and provide `MUSE2API_API_KEY` as a local credential or inherited launch environment variable. The connector does not read a key file or contact the gateway during initialization. Chat, image and video generation send prompts to the gateway; the gateway can forward prompts to its own upstream services. Only configure a key once you have verified which service owns the port and where it sends data. The older arbitrary-file-path image edit tool is not included; it could read files outside the workspace.

The bundle does not include the Muse server, account credentials, session history, or personal profile settings.
