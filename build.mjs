// Assemble the same self-contained document for GitHub Pages and offline use.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('./', import.meta.url))
const read = (path) => readFile(new URL(path, import.meta.url), 'utf8')

function insert(text, marker, content) {
  assert.equal(text.split(marker).length, 2, 'Expected one ' + marker)
  return text.replace(marker, () => content)
}

// Also used by the optional browser test pages. Importing this module never
// writes to disk or starts a server.
export async function compose() {
  const [base, story, labStyles, storyStyles, researchStyles, license, bundle] = await Promise.all([
    read('src/explorer.html'),
    read('src/story.html'),
    read('src/explorer.css'),
    read('src/story.css'),
    read('src/research.css'),
    read('node_modules/three/LICENSE'),
    build({
      absWorkingDir: root,
      entryPoints: ['src/explorer.mjs'],
      bundle: true,
      format: 'iife',
      target: 'es2020',
      minify: true,
      write: false,
      legalComments: 'inline',
    }),
  ])
  const main = '<main id="lab">'
  const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  const notice = '/*! three\n' + license.replaceAll('*/', '* /') + ' */\n'
  let html = insert(base, main, story + '\n' + main)
  html = insert(html, '/*STYLE*/', labStyles + '\n' + storyStyles + '\n' + researchStyles)
  html = insert(html, '/*SCRIPT*/', notice + script)
  assert(html.includes(license.trim()), 'Missing Three.js notice')
  assert(
    !/<script\b[^>]*\bsrc=|<link\b[^>]*\brel="stylesheet"/i.test(html),
    'Expected an offline bundle',
  )
  const hash = createHash('sha256').update(html).digest('hex').slice(0, 14)
  return { html, hash }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2)
  if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) {
    throw new Error('Usage: node build.mjs [--check]')
  }
  const { html, hash } = await compose()
  if (args[0] === '--check') {
    // Compare bytes, including line endings and the embedded dependency notice.
    const file = await readFile(new URL('index.html', import.meta.url))
    if (!file.equals(Buffer.from(html)))
      throw new Error('index.html differs from the sources. Run npm run build.')
    console.log('Verified index.html', hash)
  } else {
    await writeFile(new URL('index.html', import.meta.url), html)
    console.log('Built index.html', hash)
  }
}
