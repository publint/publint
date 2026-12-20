import c from 'picocolors'
import { formatMessage } from '../shared/message.js'
import { formatMessagePath } from '../shared/utils.js'

/**
 * @typedef {object} ReporterContext
 * @property {string} version
 * @property {string} pkgName
 */

/**
 * @typedef {object} Reporter
 * @property {boolean} logProgress
 * @property {(ctx: ReporterContext) => string[]} [start]
 * @property {(messages: import('../index.d.ts').Message[], pkgJson: Record<string, any>, ctx: ReporterContext) => string[]} report
 */

/** @type {Reporter} */
export const humanReporter = {
  logProgress: true,
  start(ctx) {
    return [`Running ${c.bold(`publint v${ctx.version}`)} for ${c.bold(ctx.pkgName)}...`]
  },
  report(messages, pkgJson) {
    if (messages.length === 0) {
      return [c.bold(c.green('All good!'))]
    }
    return formatHumanMessages(messages, pkgJson)
  },
}

/** @type {Reporter} */
export const junitReporter = {
  logProgress: false,
  report(messages, pkgJson, ctx) {
    return [formatJunitReport(messages, pkgJson, ctx)]
  },
}

/** @type {Record<string, Reporter>} */
export const reporters = {
  human: humanReporter,
  junit: junitReporter,
}

/**
 * @param {string} name
 * @returns {Reporter | undefined}
 */
export function getReporter(name) {
  return typeof name === 'string' && Object.hasOwn(reporters, name) ? reporters[name] : undefined
}

/**
 * @param {import('../index.d.ts').Message[]} messages
 * @param {any} pkgJson
 * @returns {string[]}
 */
export function formatHumanMessages(messages, pkgJson) {
  /** @type {string[]} */
  const logs = []

  const errors = messages.filter((v) => v.type === 'error')
  if (errors.length) {
    logs.push(c.bold(c.red('Errors:')))
    errors.forEach((m, i) => logs.push(c.dim(`${i + 1}. `) + formatMessage(m, pkgJson)))
  }

  const warnings = messages.filter((v) => v.type === 'warning')
  if (warnings.length) {
    logs.push(c.bold(c.yellow('Warnings:')))
    warnings.forEach((m, i) => logs.push(c.dim(`${i + 1}. `) + formatMessage(m, pkgJson)))
  }

  const suggestions = messages.filter((v) => v.type === 'suggestion')
  if (suggestions.length) {
    logs.push(c.bold(c.blue('Suggestions:')))
    suggestions.forEach((m, i) => logs.push(c.dim(`${i + 1}. `) + formatMessage(m, pkgJson)))
  }

  return logs
}

/**
 * @param {import('../index.d.ts').Message[]} messages
 * @param {any} pkgJson
 * @param {ReporterContext} ctx
 * @returns {string}
 */
export function formatJunitReport(messages, pkgJson, ctx) {
  const pkgName = escapeXml(ctx.pkgName)
  const lines = ['<?xml version="1.0" encoding="utf-8"?>']

  if (messages.length === 0) {
    lines.push('<testsuites tests="1" failures="0" errors="0">')
    lines.push(`  <testsuite name="${pkgName}" tests="1" failures="0" errors="0" time="0">`)
    lines.push(`    <testcase name="publint" classname="${pkgName}" time="0" />`)
    lines.push('  </testsuite>')
    lines.push('</testsuites>')
    return lines.join('\n')
  }

  const failures = messages.filter((m) => m.type === 'error').length
  lines.push(`<testsuites tests="${messages.length}" failures="${failures}" errors="0">`)
  lines.push(
    `  <testsuite name="${pkgName}" tests="${messages.length}" failures="${failures}" errors="0" time="0">`,
  )

  for (const m of messages) {
    const label = m.path.length ? `${m.code} (${formatMessagePath(m.path)})` : m.code
    const text = formatMessage(m, pkgJson, { color: false }) ?? m.code
    const escapedText = escapeXml(text)

    lines.push(`    <testcase name="${escapeXml(label)}" classname="${pkgName}" time="0">`)
    if (m.type === 'error') {
      lines.push(
        `      <failure type="${escapeXml(m.code)}" message="${escapedText}">${escapedText}</failure>`,
      )
    } else {
      lines.push(`      <system-out>${escapeXml(`[${m.type}] ${text}`)}</system-out>`)
    }
    lines.push('    </testcase>')
  }

  lines.push('  </testsuite>')
  lines.push('</testsuites>')
  return lines.join('\n')
}

/**
 * @param {string} value
 * @returns {string}
 */
export function escapeXml(value) {
  return String(value)
    .replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '\ufffd')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}
