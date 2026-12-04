---
name: dsh-custom-theme-icons
description: Styling, Ocean Cerulean theme palette, and unified custom whale brand icon conventions for the deepseekharnesscustom fork. Use when modifying colors, dark-mode theme tokens, welcome hero or sidebar UI styles, whale SVGs, desktop installer icons, or custom Desktop bundle appearance defaults.
---

# Custom Theme and Whale Icons

Modify theme colors and brand assets in the owning source packages rather than injecting runtime DOM or CSS workarounds so every Desktop, Web, and installer build stays consistent.

## Theme color tokens

1. Edit source design tokens in [design-platform.css](../../../packages/client/ui-theme/src/styles/design-platform.css), [gradient-shadow-text.css](../../../packages/client/ui-theme/src/styles/gradient-shadow-text.css), and [boot-theme.ts](../../../packages/client/ui-theme/src/boot-theme.ts) instead of patching styles at runtime from [desktop-custom client.js](../../../packages/bundle/desktop-custom/client.js).
2. Remove obsolete theme bundles or legacy `sendStyles` overrides when a source CSS change supersedes them; do not leave conflicting style layers active.
3. Update matching theme and illustration tests under `packages/client/ui-theme/tests/` when default palette tokens change.

## Whale and brand icon assets

1. Keep the inline brand icon and wordmark in [FishLogo.tsx](../../../packages/client/ui-primitives/src/FishLogo.tsx) and [BrandWordmark.tsx](../../../packages/client/ui-primitives/src/BrandWordmark.tsx) synchronized with the static SVG, ICO, and PNG icon assets across:
   - [Desktop app resources](../../../apps/desktop/resources/icon.svg)
   - [Desktop installer assets](../../../apps/desktop/installer/assets/brand.png)
   - [Desktop renderer welcome asset](../../../apps/desktop/renderer/assets/welcome-brand.svg)
   - [Web PWA icons](../../../apps/web/public/favicon.svg)
   - [Website favicon](../../../website/public/favicon.svg)
2. Ensure the whale's white/light belly and eye cutouts use explicit opaque fills (such as `#F6FAFB`) rather than `fill="none"` or transparent cutouts so they remain crisp on both dark and light surfaces.

## Before finishing

Run the owning theme/icon unit specs, then follow [dsh-custom-post-update](../dsh-custom-post-update/SKILL.md) to update installation docs, rebuild the custom Desktop app if needed, and push changes to git.
