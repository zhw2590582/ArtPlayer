import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
// eslint-disable-next-line test/no-import-node-test -- Use the built-in runner without adding a test framework.
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('../packages/artplayer/src/utils/subtitle.js', import.meta.url))],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const { assToVtt } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`,
)

function convert(...lines) {
  return assToVtt(['[Events]', ...lines].join('\r\n'))
}

test('assToVtt keeps the lines of every layer', () => {
  assert.equal(
    convert(
      'Dialogue: 0,0:00:01.00,0:00:02.50,Default,,0,0,0,,One, two',
      'Dialogue: 10,0:00:03.00,0:00:04.50,Default,,0,0,0,,Three',
      'Dialogue: 100,0:00:05.00,0:00:06.50,Default,,0,0,0,,Four',
      'Comment: 10,0:00:07.00,0:00:08.50,Default,,0,0,0,,Hidden',
    ),
    [
      'WEBVTT',
      '',
      '1\n00:00:01.000 --> 00:00:02.500\nOne, two',
      '',
      '2\n00:00:03.000 --> 00:00:04.500\nThree',
      '',
      '3\n00:00:05.000 --> 00:00:06.500\nFour',
    ].join('\n'),
  )
})

test('assToVtt reads the Marked field of SSA files', () => {
  assert.match(
    convert('Dialogue: Marked=0,0:00:01.00,0:00:02.50,Default,,0,0,0,,Hello'),
    /\n00:00:01\.000 --> 00:00:02\.500\nHello$/,
  )
})

test('assToVtt leaves out vector drawings', () => {
  const vtt = convert(
    'Dialogue: 0,0:00:01.00,0:00:02.00,Default,,0,0,0,,{\\an7\\p1}m 0 0 l 100 0 100 50{\\p0}',
    'Dialogue: 0,0:00:03.00,0:00:04.00,Default,,0,0,0,,{\\p1}m 0 0 l 9 9{\\p0}Shown{\\pos(1,2)} text',
  )
  assert.doesNotMatch(vtt, /m 0 0/)
  assert.match(vtt, /\nShown text$/)
})

test('assToVtt keeps the text after an empty line and a soft break', () => {
  assert.match(
    convert('Dialogue: 0,0:00:01.00,0:00:02.00,Default,,0,0,0,,First\\N\\NSecond\\nthird\\hfourth'),
    /\nFirst\nSecond third fourth$/,
  )
})
