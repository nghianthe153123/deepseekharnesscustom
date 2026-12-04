// Read the installed Electron manifest without starting the GUI or installing tooling.
const fs = require('node:fs')

function readExactly(fd, offset, size) {
  const bytes = Buffer.alloc(size)
  if (fs.readSync(fd, bytes, 0, size, offset) !== size) throw new Error('Incomplete ASAR file')
  return bytes
}

const fd = fs.openSync(process.argv[2], 'r')
try {
  const prefix = readExactly(fd, 0, 16)
  const headerSize = prefix.readUInt32LE(4)
  const jsonSize = prefix.readUInt32LE(12)
  if (prefix.readUInt32LE(0) !== 4 || jsonSize + 8 > headerSize || jsonSize > 64 * 1024 * 1024) {
    throw new Error('Invalid ASAR header')
  }
  const header = JSON.parse(readExactly(fd, 16, jsonSize))
  const entry = header.files['package.json']
  if (!entry || !/^\d+$/.test(entry.offset) || !Number.isInteger(entry.size) || entry.size < 1 || entry.size > 1024 * 1024) {
    throw new Error('Invalid application manifest entry')
  }
  const manifest = JSON.parse(readExactly(fd, 8 + headerSize + Number(entry.offset), entry.size))
  const { name, version, dshDesktopAppId, dshBuildCommit, dshBuildDirty } = manifest
  if (!manifest.dshDesktopLocalCustom || dshDesktopAppId !== 'io.github.nghianthe153123.deepseekharnesscustom') {
    throw new Error('Expected the Windows Desktop Custom distribution')
  }
  console.log(JSON.stringify({ name, version, dshDesktopAppId, dshBuildCommit, dshBuildDirty }, null, 2))
} finally {
  fs.closeSync(fd)
}
