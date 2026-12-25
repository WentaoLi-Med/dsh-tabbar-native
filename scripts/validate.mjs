#!/usr/bin/env node
// Manifest consistency check for release preparation. No dependencies.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const errors = []
const fail = (message) => errors.push(message)
const readJson = (rel) => {
  try {
    return JSON.parse(readFileSync(join(root, rel), 'utf8'))
  } catch (error) {
    fail(`${rel}: ${error.message}`)
    return null
  }
}

const pkg = readJson('package.json')
if (pkg) {
  if (pkg.name !== 'dsh-tabbar-native') fail(`package.json name is ${JSON.stringify(pkg.name)}`)
  if (pkg.dsh?.bundle?.patch !== './cordis.patch.yml') fail('package.json dsh.bundle.patch must be ./cordis.patch.yml')
  if (pkg.dsh?.client?.platform !== 'web') fail('package.json dsh.client.platform must be web')
  if (!Array.isArray(pkg.files) || !pkg.files.includes('client.js') || !pkg.files.includes('index.js')) {
    fail('package.json files must include index.js and client.js')
  }
  for (const rel of pkg.files || []) {
    if (!existsSync(join(root, rel))) fail(`package.json files entry does not exist: ${rel}`)
  }
  for (const doc of ['README.md', 'README.zh-CN.md', 'CHANGELOG.md', 'TESTING.md', 'LICENSE', 'cordis.patch.yml']) {
    if (!existsSync(join(root, doc))) fail(`${doc} is missing`)
  }
  if (pkg.files && !pkg.files.includes('CHANGELOG.md')) fail('CHANGELOG.md must be listed in package.json files')

  if (existsSync(join(root, 'client.js'))) {
    const client = readFileSync(join(root, 'client.js'), 'utf8')
    if (!client.includes(`const VERSION = '${pkg.version}'`)) {
      fail(`client.js VERSION does not match package.json version ${pkg.version}`)
    }
  }

  const index = readJson('index.json')
  if (index) {
    if (index.format !== 1) fail('index.json format must be 1')
    const entry = (index.plugins || []).find((plugin) => plugin.name === pkg.name)
    if (!entry) {
      fail(`index.json has no entry named ${pkg.name}`)
    } else {
      if (entry.icon && !existsSync(join(root, entry.icon))) fail(`index.json icon does not exist: ${entry.icon}`)
      const versions = entry.versions || []
      const latest = versions[versions.length - 1]
      if (!latest) fail('index.json entry has no versions')
      else if (latest.version !== pkg.version) {
        fail(`index.json latest version ${latest.version} does not match package.json ${pkg.version}`)
      } else if (latest.engines?.dsh !== pkg.engines?.dsh) {
        fail('index.json latest engines.dsh does not match package.json')
      }
      for (const item of versions) {
        if (!item.version || !item.source || item.source.type !== 'npm') {
          fail(`index.json version entry is malformed: ${JSON.stringify(item)}`)
        }
      }
    }
  }
}

if (errors.length) {
  console.error('validate failed:\n - ' + errors.join('\n - '))
  process.exit(1)
}
console.log(`validate ok: ${pkg.name}@${pkg.version}`)
