/** MCP resource ownership in the shipped Desktop composition. */

import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { composeEntries, loadOverlayPatches, loadProfileDirectory } from '@deepseek-ai/dsh-app-boot'
import { createPluginProfile } from '../src/project-manager.ts'

function customInstallation(home: string): string {
  const scope = join(home, 'runtime', 'node_modules', '@deepseek-ai')
  mkdirSync(scope, { recursive: true })
  for (const [name, directory] of [
    ['dsh-base', 'base'], ['dsh-web-app', 'web-app'], ['dsh-desktop-custom', 'desktop-custom'],
  ] as const) {
    const target = fileURLToPath(new URL(`../../../packages/bundle/${directory}`, import.meta.url))
    symlinkSync(target, join(scope, name), process.platform === 'win32' ? 'junction' : 'dir')
  }
  return join(home, 'runtime', 'package.json')
}

it('loads the bundled Icon V2 component in the custom Desktop profile', () => {
  const home = mkdtempSync(join(tmpdir(), 'dsh-desktop-custom-profile-'))
  try {
    const profileDir = join(home, 'profiles', 'desktop')
    createPluginProfile(profileDir, true)
    const installAnchor = customInstallation(home)
    const profile = loadProfileDirectory('dsh desktop', profileDir, installAnchor)
    expect(profile.skippedBundles).toEqual([])
    expect(composeEntries(profile.layers.map(layer => layer.patches))).toContainEqual({
      id: 'dsh-desktop-custom-appearance', name: '@deepseek-ai/dsh-desktop-custom',
    })
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

it('configures GPT and both Muse surfaces without embedding credentials', () => {
  const home = mkdtempSync(join(tmpdir(), 'dsh-desktop-models-'))
  try {
    const profileDir = join(home, 'profiles', 'desktop')
    createPluginProfile(profileDir, true)
    const installAnchor = customInstallation(home)
    const profile = loadProfileDirectory('dsh desktop', profileDir, installAnchor)
    const rows = composeEntries(profile.layers.map(layer => layer.patches))
    expect(rows.find(row => row.id === 'agent-default-model')?.config).toEqual({
      provider: 'openai-codex', model: 'gpt-6.2-sol', reasoningEffort: 'high',
    })
    const configured = rows.find(row => row.id === 'llm-pi-ai')?.config
    expect(configured).toMatchObject({
      providers: {
        'openai-codex': {
          authFile: '~/.codex/auth.json',
          models: expect.arrayContaining([expect.objectContaining({ id: 'gpt-6.2-sol' })]),
        },
        muse2api: { api: 'openai-completions', apiKeyEnv: 'MUSE2API_API_KEY' },
      },
    })
    expect(rows.find(row => row.id === 'muse-mcp')).toMatchObject({
      name: '@deepseek-ai/dsh-mcp-client',
      inject: ['credentials'],
      config: {
        transport: 'stdio', serverName: 'muse', expandTemplates: true, failOnStartupError: false,
        env: { MUSE2API_API_KEY: '${credential:MUSE2API_API_KEY}' },
      },
    })
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

it('retains one shared resource consumer in the Desktop Web profile', () => {
  const home = mkdtempSync(join(tmpdir(), 'dsh-desktop-profile-mcp-'))
  try {
    const profileDir = join(home, 'profiles', 'desktop')
    createPluginProfile(profileDir)
    const installAnchor = fileURLToPath(new URL('../../cli/package.json', import.meta.url))
    const profile = loadProfileDirectory('dsh desktop', profileDir, installAnchor)
    const warnings: string[] = []
    const rows = composeEntries([
      ...profile.layers.map(layer => layer.patches),
      profile.patches,
    ], message => warnings.push(message))

    expect(rows.filter(row => row.name === '@deepseek-ai/dsh-mcp-resources')).toEqual([
      { id: 'mcp-resources', name: '@deepseek-ai/dsh-mcp-resources' },
    ])
    expect(rows.filter(row => row.name === '@deepseek-ai/dsh-mcp-client')).toEqual([])
    expect(rows.find(row => row.id === 'webserver')).toMatchObject({ name: '@deepseek-ai/dsh-host-webserver' })
    expect(rows.find(row => row.id === 'webserver')?.disabled).not.toBe(true)
    expect(warnings).toEqual([])

    // Recovery leaves these stock bundles in the custom app's profile.
    const overlay = fileURLToPath(new URL('../../desktop-host/workspace-custom.patch.yml', import.meta.url))
    const recovered = composeEntries([
      ...profile.layers.map(layer => layer.patches),
      profile.patches,
      loadOverlayPatches('dsh desktop', overlay),
    ])
    expect(recovered.find(row => row.id === 'workspace-controller')?.config).toHaveProperty('documentsDirectory')
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})
