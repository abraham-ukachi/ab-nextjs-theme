/* 
|* @license MIT
|* ~~~~~~~~~~~~
|* ab-nextjs-theme
|* ~~~~~~~~~~~~ 
|* Copyright (c) 2026 Abraham Ukachi. The abElements Project.
|*
|* Permission is hereby granted, free of charge, to any person obtaining a copy
|* of this software and associated documentation files (the 'Software'), to deal
|* in the Software without restriction, including without limitation the rights
|* to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
|* copies of the Software, and to permit persons to whom the Software is
|* furnished to do so, subject to the following conditions: 
|*  
|* The above copyright notice and this permission notice shall be included in all 
|* copies or substantial portions of the Software. 
|*
|* THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
|* IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
|* FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
|* AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER 
|* LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, 
|* OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
|* SOFTWARE.
|*
|* @project: ab-nextjs-theme
|* @name: Theme 0.3.11 (icons 0.3 peer + dev)
|* @file: __tests__/theme-0.3.11.test.ts
|* @type: TypeScript (Vitest)
|* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*/

/*
|* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
|* MOTTO: We'll always do more 😜!!!
|* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/

// 🧪 vitest
import { describe, expect, it } from 'vitest'
// 📄 fs + path + module resolution (from the package root, like a consumer)
import { createRequire } from 'node:module'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

// 📁 package root + helpers
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string) => readFileSync(join(root, rel), 'utf8') // 📄
const requireFromRoot = createRequire(join(root, 'package.json')) // 🔎 resolve as the package would

/** 🔗 the one icons specifier typography.css actually @imports */
const ICONS_CSS = 'ab-nextjs-icons/css/material-icons.css'

/**
 * 🔍 Collect every `ab-nextjs-icons…` package specifier from source, CSS, tests,
 * docs and scripts (`import` / `from` / `@import` / `url()`). Mentions in
 * package.json, the lockfile and the changelog are not imports.
 */
function collectIconSpecs(): Map<string, string[]> {
  const IMPORT_RE = /(?:from\s+|import\s*\(?\s*|@import\s+(?:url\()?)['"](ab-nextjs-icons[^'"]+)['"]/g // 📦
  const URL_RE = /url\(\s*(['"]?)(ab-nextjs-icons[^)'"]+)\1\s*\)/g // 🎨
  const skip = new Set(['node_modules', '.git', 'dist', 'coverage']) // 🚫
  const files: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (skip.has(name)) continue // ⏭️
      const abs = join(dir, name)
      if (statSync(abs).isDirectory()) walk(abs)
      else if (/\.(tsx?|mts|mjs|cjs|js|css|md|json)$/.test(name)) files.push(abs) // 📄
    }
  }
  walk(root)
  const specs = new Map<string, string[]>()
  for (const file of files) {
    const rel = relative(root, file)
    if (rel === 'package.json' || rel === 'pnpm-lock.yaml' || rel === 'CHANGELOG.md') continue // 🧾 not imports
    const text = readFileSync(file, 'utf8')
    for (const re of [IMPORT_RE, URL_RE]) {
      re.lastIndex = 0
      for (const m of text.matchAll(re)) {
        const spec = (m[2] && m[2].startsWith('ab-nextjs-icons') ? m[2] : m[1]) as string // 🎯
        if (!spec?.startsWith('ab-nextjs-icons')) continue
        const list = specs.get(spec) ?? []
        list.push(rel)
        specs.set(spec, list)
      }
    }
  }
  return specs
}

describe('0.3.11: ab-nextjs-icons 0.3 peer + dev 🔣', () => {
  const pkg = JSON.parse(read('package.json')) // 📦

  it('widens the required peer to ^0.2.4 || ^0.3.0 and dev to ^0.3.1', () => {
    expect(pkg.peerDependencies['ab-nextjs-icons']).toBe('^0.2.4 || ^0.3.0') // 🤝 non-breaking union
    expect(pkg.devDependencies['ab-nextjs-icons']).toBe('^0.3.1') // 🧪 current icons
    expect(pkg.dependencies?.['ab-nextjs-icons']).toBeUndefined() // 🚫 still not a runtime dep
    expect(pkg.peerDependenciesMeta?.['ab-nextjs-icons']).toBeUndefined() // ❗ still required (CSS @import)
  })

  it('the lockfile resolves exactly one icons copy, 0.3.1, with no D33 pin', () => {
    const versions = [...read('pnpm-lock.yaml').matchAll(/^ {2}ab-nextjs-icons@([\d.]+):/gm)].map((m) => m[1]) // 🔒
    expect(versions).toEqual(['0.3.1']) // 🎯
    // ⏳ 0.3.1's release-age window cleared at 2026-12-04 01:07:44 Paris (00:07:44Z)
    const block = /^minimumReleaseAgeExclude:[^\n]*\n((?:[ \t]+[^\n]*\n?|[ \t]*#[^\n]*\n?|[ \t]*\n)*)/m.exec(read('pnpm-workspace.yaml'))?.[1] ?? '' // 📋
    const excludes = [...block.matchAll(/^[ \t]+-[ \t]+['"]?([^'"\s#]+)['"]?/gm)].map((m) => m[1]) // 🔍
    expect(excludes).not.toContain('ab-nextjs-icons@0.3.1') // 🚫 no pin needed
    expect(excludes.filter((e) => e.startsWith('ab-nextjs-icons@'))).toEqual([]) // 🧹 no stale icons pins
  })

  it('every theme import of icons resolves under the installed 0.3.1 exports map', () => {
    const specs = collectIconSpecs() // 📋
    // 🎯 typography.css is the only source import; tests re-state the same specifier
    expect([...specs.keys()]).toEqual([ICONS_CSS])
    expect(specs.get(ICONS_CSS)).toContain('css/typography.css') // 🎨 the real @import
    const resolved = requireFromRoot.resolve(ICONS_CSS) // 🔎 Node package resolution
    expect(existsSync(resolved), resolved).toBe(true) // ✅
    expect(readFileSync(resolved, 'utf8').length).toBeGreaterThan(0) // 📄 non-empty stylesheet
    const iconsPkg = JSON.parse(readFileSync(requireFromRoot.resolve('ab-nextjs-icons/package.json'), 'utf8')) // 📦
    expect(iconsPkg.version).toBe('0.3.1') // 🎯
    expect(iconsPkg.exports['./css/*']).toBe('./css/*') // 🗺️ 0.3.x exports map covers this path
  })
})
