import path from 'node:path'
import { describe, expect, onTestFinished, test } from 'vitest'
import { createFixture } from 'fs-fixture'
import { exec } from 'tinyexec'

const cliPath = path.resolve(import.meta.dirname, '../src/cli.js')

// Skip some tests on Windows because it struggles with the child process for some reason
const isWindows = process.platform === 'win32'

/**
 * @param {string} cwd
 * @param {string[]} command
 * @param {Record<string, string | undefined>} [env]
 */
async function runCliProcess(cwd, command = [], env = {}) {
  let { stdout, stderr, exitCode } = await exec('node', [cliPath, ...command], {
    nodeOptions: {
      cwd,
      env: {
        ...process.env,
        NO_COLOR: '1',
        PUBLINT_INTERNAL_SKIP_CLI_RUN: undefined,
        ...env,
      },
    },
  })
  stdout = stdout.replace(/v\d+\.\d+\.\d+/g, 'v0.0.0')
  return { stdout, stderr, exitCode }
}

describe.skipIf(isWindows)('publint run [path]', () => {
  test('basic', async () => {
    const fixture = await createFixture({
      'package.json': JSON.stringify({
        name: 'test',
        version: '0.0.1',
        private: true,
        type: 'module',
      }),
    })
    onTestFinished(() => fixture.rm())

    const { stdout, stderr, exitCode } = await runCliProcess(fixture.path)

    expect(exitCode).toBe(0)
    expect(stdout).toMatchInlineSnapshot(`
      "Running publint v0.0.0 for test...
      Packing files with \`npm pack\`...
      Linting...
      All good!
      "
    `)
    expect(stderr).toMatchInlineSnapshot(`""`)
  })

  test('--output human matches default output', async () => {
    const fixture = await createFixture({
      'package.json': JSON.stringify({
        name: 'test',
        version: '0.0.1',
        private: true,
        type: 'module',
      }),
    })
    onTestFinished(() => fixture.rm())

    const defaultRun = await runCliProcess(fixture.path)
    const humanRun = await runCliProcess(fixture.path, ['--output', 'human'])

    expect(humanRun.exitCode).toBe(0)
    expect(humanRun.stdout).toBe(defaultRun.stdout)
    expect(humanRun.stderr).toBe(defaultRun.stderr)
  })

  test('--output junit (passing)', async () => {
    const fixture = await createFixture({
      'package.json': JSON.stringify({
        name: 'test',
        version: '0.0.1',
        private: true,
        type: 'module',
      }),
    })
    onTestFinished(() => fixture.rm())

    const { stdout, stderr, exitCode } = await runCliProcess(fixture.path, ['--output', 'junit'])

    expect(exitCode).toBe(0)
    expect(stderr).toBe('')
    expect(stdout).toMatchInlineSnapshot(`
      "<?xml version="1.0" encoding="utf-8"?>
      <testsuites tests="1" failures="0" errors="0">
        <testsuite name="test" tests="1" failures="0" errors="0" time="0">
          <testcase name="publint" classname="test" time="0" />
        </testsuite>
      </testsuites>
      "
    `)
  })

  test('--output junit (error and escaping)', async () => {
    const fixture = await createFixture({
      'package.json': JSON.stringify({
        name: 'test & <pkg> "1" \'a\'',
        version: '0.0.1',
        private: true,
        type: 'module',
        main: './missing&<file>.js',
      }),
    })
    onTestFinished(() => fixture.rm())

    const { stdout, stderr, exitCode } = await runCliProcess(fixture.path, ['--output', 'junit'], {
      NO_COLOR: undefined,
      FORCE_COLOR: '1',
    })

    expect(exitCode).toBe(1)
    expect(stderr).toBe('')
    expect(stdout).not.toContain('\x1b[')
    expect(stdout).not.toContain('Running publint')
    expect(stdout).not.toContain('Packing files')
    expect(stdout).toMatchInlineSnapshot(`
      "<?xml version="1.0" encoding="utf-8"?>
      <testsuites tests="1" failures="1" errors="0">
        <testsuite name="test &amp; &lt;pkg&gt; &quot;1&quot; &apos;a&apos;" tests="1" failures="1" errors="0" time="0">
          <testcase name="FILE_DOES_NOT_EXIST (pkg.main)" classname="test &amp; &lt;pkg&gt; &quot;1&quot; &apos;a&apos;" time="0">
            <failure type="FILE_DOES_NOT_EXIST" message="pkg.main is ./missing&amp;&lt;file&gt;.js but the file does not exist.">pkg.main is ./missing&amp;&lt;file&gt;.js but the file does not exist.</failure>
          </testcase>
        </testsuite>
      </testsuites>
      "
    `)
  })

  test('--output junit (warning exits 0, --strict exits 1)', async () => {
    const fixture = await createFixture({
      'index.js': 'module.exports = {}\n',
      'package.json': JSON.stringify({
        name: 'warn-pkg',
        version: '0.0.1',
        private: true,
        type: 'module',
        main: './index.js',
      }),
    })
    onTestFinished(() => fixture.rm())

    const warnRun = await runCliProcess(fixture.path, ['--output', 'junit', '--level', 'warning'])
    expect(warnRun.exitCode).toBe(0)
    expect(warnRun.stderr).toBe('')
    expect(warnRun.stdout).toContain('failures="0"')
    expect(warnRun.stdout).toContain('<system-out>[warning]')

    const strictRun = await runCliProcess(fixture.path, [
      '--output',
      'junit',
      '--level',
      'warning',
      '--strict',
    ])
    expect(strictRun.exitCode).toBe(1)
    expect(strictRun.stderr).toBe('')
    expect(strictRun.stdout).toContain('tests="2" failures="2"')
    expect(strictRun.stdout).toContain('<failure type=')
  })

  test('--output invalid', async () => {
    const fixture = await createFixture({
      'package.json': JSON.stringify({
        name: 'test',
        version: '0.0.1',
        private: true,
        type: 'module',
      }),
    })
    onTestFinished(() => fixture.rm())

    const { stdout, stderr, exitCode } = await runCliProcess(fixture.path, ['--output', 'invalid'])

    expect(exitCode).toBe(1)
    expect(stdout).toBe('')
    expect(stderr).toContain("Unknown output format: invalid. Expected 'human' or 'junit'.")
  })
})

describe.skipIf(isWindows)('publint deps [dir]', () => {
  test('basic', async () => {
    const fixture = await createFixture({
      'package.json': JSON.stringify({
        name: 'test',
        version: '0.0.1',
        private: true,
        type: 'module',
      }),
    })
    onTestFinished(() => fixture.rm())

    const { stdout, stderr } = await runCliProcess(fixture.path, ['deps'])

    expect(stdout).toMatchInlineSnapshot(`
      "The \`publint deps\` command is deprecated. You can use a different tool to run \`publint\` in dependencies instead. e.g. \`npx renoma --filter-rules "publint"\`
      Running publint v0.0.0 for test deps...
      No dependencies found
      "
    `)
    expect(stderr).toMatchInlineSnapshot(`""`)
  })
})
