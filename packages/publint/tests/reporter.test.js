import { describe, expect, test } from 'vitest'
import {
  escapeXml,
  formatJunitReport,
  getReporter,
  humanReporter,
  junitReporter,
} from '../src/node/reporter.js'

describe('reporter', () => {
  test('getReporter resolves known reporters and rejects invalid names', () => {
    expect(getReporter('human')).toBe(humanReporter)
    expect(getReporter('junit')).toBe(junitReporter)
    expect(getReporter('unknown')).toBeUndefined()
    expect(getReporter('toString')).toBeUndefined()
  })

  test('escapeXml escapes all XML special characters', () => {
    expect(escapeXml(`a & b < c > d "e" 'f'`)).toBe(
      'a &amp; b &lt; c &gt; d &quot;e&quot; &apos;f&apos;',
    )
  })

  test('escapeXml replaces characters XML 1.0 cannot represent', () => {
    expect(escapeXml('a\u0000\u001bb\ufffe😀\n\t')).toBe('a\ufffd\ufffdb\ufffd😀\n\t')
  })

  test('formatJunitReport includes escaped warnings and errors', () => {
    const xml = formatJunitReport(
      [
        { code: 'FILE_DOES_NOT_EXIST', args: {}, path: ['main'], type: 'error' },
        { code: 'HAS_MODULE_BUT_NO_EXPORTS', args: {}, path: ['module'], type: 'warning' },
      ],
      { name: 'pkg&<1>', main: './a<b>.js', module: './m.js' },
      { version: '0.0.0', pkgName: 'pkg&<1>' },
    )

    expect(xml).toContain('<testsuites tests="2" failures="1" errors="0">')
    expect(xml).toContain(
      '<testsuite name="pkg&amp;&lt;1&gt;" tests="2" failures="1" errors="0" time="0">',
    )
    expect(xml).toContain(
      '<failure type="FILE_DOES_NOT_EXIST" message="pkg.main is ./a&lt;b&gt;.js but the file does not exist.">pkg.main is ./a&lt;b&gt;.js but the file does not exist.</failure>',
    )
    expect(xml).toContain('<system-out>[warning] pkg.module is used to output ESM')
  })
})
