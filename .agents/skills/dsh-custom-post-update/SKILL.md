---
name: dsh-custom-post-update
description: Mandatory post-update release checklist for the deepseekharnesscustom fork. Use after finishing any feature, bug fix, UI or palette change, whale icon update, custom Desktop bundle edit, or workflow rule change to update installation and setup guides, run verification checks, rebuild desktop installers when UI or runtime files change, and commit plus push to git so every update is published and visible.
---

# Custom Fork Post-Update Docs and Git Push

Every completed update in `deepseekharnesscustom` must leave repository documentation synchronized with current behavior and published on the remote git repository so users see the latest installation guide and changes immediately.

## 1. Update installation and setup guides

1. Update [README.md](../../../README.md) and its Chinese pair [README.zh.md](../../../README.zh.md) whenever installation steps, prerequisites, shipped UI theme or icon behavior, custom bundle defaults, or agent workflows change. Keep headings, lists, and line alignment matched across both files.
2. Update [the custom Desktop bundle README](../../../packages/bundle/desktop-custom/README.md) and [its Chinese pair](../../../packages/bundle/desktop-custom/README.zh.md) when `desktop-custom` defaults, provider connections, or Windows packaging commands change.
3. Re-record translation pairing metadata after every paired edit:

```sh
pnpm run verify-translation-pairing --write README.md README.zh.md
pnpm run verify-translation-pairing --write packages/bundle/desktop-custom/README.md packages/bundle/desktop-custom/README.zh.md
```

## 2. Verify docs, types, lint, and custom build

Follow [dsh-pre-push-checks](../dsh-pre-push-checks/SKILL.md) and run the checks matching your diff:

```sh
pnpm run verify-doc-budgets
pnpm run verify-md-links
pnpm run verify-skill-invocation-metadata
pnpm run typecheck
```

- When UI styles, whale icons, client components, or `@deepseek-ai/dsh-desktop-custom` change on Windows, rebuild the custom Windows Desktop app (`pnpm run package:desktop:win:x64:custom`) and verify the built app launches cleanly.
- If a modified Markdown file enforces one-line paragraphs, check wrapping and formatting with `git diff --check`.

## 3. Commit and push to Git

1. Ensure Node `>=24.9.0` and `pnpm` are on `PATH` before committing or pushing so `lefthook` pre-commit and pre-push hooks succeed.
2. Stage all updated code, documentation, pairing manifests (`README.i18n.yaml`), rules, and skills.
3. Commit with a descriptive message and push to the active remote branch (`git push origin main`).
4. Confirm `git status` is clean and the pushed commit is visible on the remote branch before reporting completion.
