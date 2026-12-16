/* 
* @license MIT
* ~~~~~~~~~~~~
* ab-nextjs-theme
* ~~~~~~~~~~~~ 
* Copyright (c) 2026 Abraham Ukachi. The abElements Project.
*
* Permission is hereby granted, free of charge, to any person obtaining a copy
* of this software and associated documentation files (the 'Software'), to deal
* in the Software without restriction, including without limitation the rights
* to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
* copies of the Software, and to permit persons to whom the Software is
* furnished to do so, subject to the following conditions: 
*  
* The above copyright notice and this permission notice shall be included in all 
* copies or substantial portions of the Software. 
*
* THE SOFTWARE IS PROVIDED 'AS IS', WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
* IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
* FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
* AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER 
* LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, 
* OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
* SOFTWARE.
*
* @project: ab-nextjs-theme
* @name: Theme 0.3.12 hover media - Tests
* @file: __tests__/hover-media-0.3.12.test.ts
* @type: Vitest
* @authors: Abraham Ukachi <abrahamukachi@gmail.com>
*/

/*
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
* MOTTO: We'll always do more 😜!!!
* !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
*/


// 🧪 vitest
import { describe, expect, it } from 'vitest'
// 📄 fs + paths
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// 📁 package root
const root = join(__dirname, '..')
const read = (rel: string) => readFileSync(join(root, rel), 'utf8')

// 📄 every shipped stylesheet
const cssFiles = [
  ...readdirSync(join(root, 'css')).filter((n) => n.endsWith('.css')).map((n) => `css/${n}`),
  'styles.css',
  'index.css',
]

/**
 * 🌳 Walk the stylesheet and return every style rule whose selector contains `:hover`,
 * plus whether an ancestor `@media` asks for `(hover: hover)`.
 * Comments are blanked first so a commented-out selector is ignored.
 */
type HoverRule = { file: string; selector: string; gated: boolean }

function hoverRules(file: string): HoverRule[] {
  const css = read(file).replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')) // 🧹
  const stack: string[] = [] // 🥞 open blocks (at-rules + selectors)
  let buf = '' // 📝 text since the last brace / semicolon
  const found: HoverRule[] = []
  for (const ch of css) {
    if (ch === '{') {
      const head = buf.trim().replace(/\s+/g, ' ') // 🏷️
      // 🖱️ a style rule (not an at-rule) that targets :hover
      if (head.includes(':hover') && !head.startsWith('@')) {
        const gated = stack.some((h) => /^@media\b/.test(h) && /\(\s*hover\s*:\s*hover\s*\)/.test(h)) // 🛡️
        found.push({ file, selector: head, gated })
      }
      stack.push(head)
      buf = ''
    } else if (ch === '}') {
      stack.pop()
      buf = ''
    } else if (ch === ';') {
      buf = ''
    } else {
      buf += ch
    }
  }
  return found
}

/**
 * 🎨 The WebKit autofill override lists `:hover` only so the browser's own autofill
 * colours cannot leak in while the field is hovered. It paints the same colours as the
 * base / focus / active autofill states, so it is NOT a hover style and stays ungated.
 */
const AUTOFILL = 'input:-webkit-autofill, input:-webkit-autofill:hover, input:-webkit-autofill:focus, input:-webkit-autofill:active'

describe('0.3.12: hover styles only on hover-capable pointers 🖱️', () => {
  const all = cssFiles.flatMap(hoverRules) // 📋

  it('finds the theme hover rules', () => {
    expect(all.length).toBeGreaterThanOrEqual(24) // 🔢 guard against a vacuous pass
  })

  it('every :hover rule is inside @media (hover: hover), except the autofill colour lock', () => {
    const loose = all.filter((r) => !r.gated && r.selector !== AUTOFILL) // 🚫 sticky tap-hover on touch
    expect(loose.map((r) => `${r.file}: ${r.selector}`)).toEqual([])
  })

  it('the autofill override keeps its :hover so autofilled fields keep their colours on touch', () => {
    const autofill = all.filter((r) => r.selector === AUTOFILL) // 🎨
    expect(autofill).toHaveLength(1)
    expect(autofill[0].gated).toBe(false)
  })

  it.each([
    // ⌨️ focus styles that used to share a selector with :hover now stand alone, outside the query
    'button[data-type="outlined"][data-expands="true"]:focus-visible, a[role="button"][data-type="outlined"][data-expands="true"]:focus-visible, button.icon-button[data-expands="true"]:focus-visible',
    'button[data-type="contained"][data-expands="true"]:focus-visible, a[role="button"][data-type="contained"][data-expands="true"]:focus-visible, button.icon-button[data-expands="true"]:focus-visible',
    'button[data-type="text"][data-expands="true"]:focus-visible, a[role="button"][data-type="text"][data-expands="true"]:focus-visible, button.icon-button[data-expands="true"]:focus-visible',
    'a.nav-link:focus',
    // ✅ the selected option keeps its bold / full-opacity look on touch
    'ul.select-list li[data-selected="true"]',
  ])('%s stays outside @media (hover: hover)', (selector) => {
    const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '') // 🧹
    const flat = css.replace(/\s+/g, ' ') // ↔️
    expect(flat).toContain(`${selector} {`) // ✅ still present
    // 🚫 and no rule mixes :hover with :focus / [data-selected] any more
    expect(flat).not.toMatch(/:hover[^{]*:focus/)
    expect(flat).not.toMatch(/:hover\s*,\s*ul\.select-list li\[data-selected/)
  })

  it('keyboard focus and pressed styles are never gated', () => {
    for (const file of cssFiles) {
      const css = read(file)
      // 🔎 every @media (hover: hover) block must not contain :focus or :active
      const re = /@media \(hover: hover\) \{/g
      for (const m of css.matchAll(re)) {
        let depth = 0
        let i = m.index! + m[0].length - 1
        const start = i
        for (; i < css.length; i++) {
          if (css[i] === '{') depth++
          if (css[i] === '}') { depth--; if (depth === 0) break }
        }
        const block = css.slice(start, i)
        expect(block, file).not.toMatch(/:focus|:active/) // ⌨️👆
      }
    }
  })
})
