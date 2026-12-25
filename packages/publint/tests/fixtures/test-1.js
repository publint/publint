export default {
  'package.json': JSON.stringify({
    name: 'publint-test-1',
    version: '0.0.1',
    private: true,
    type: 'commonjs',
    exports: './main.js',
    dependencies: {
      '@test/file-reference': 'file:../test-2',
      '@test/link-reference': 'file:../test-2',
      '@test/workspace-reference': 'workspace:*',
      '@test/catalog-reference': 'catalog:',
      '@test/jsr-reference': 'jsr:@test/jsr-reference@^1.0.0',
    },
  }),
  tests: {
    'test.js': '// suggest pkg.files if this file is published',
  },
  'index.d.ts': 'export const foo: string',
  'main.js': "export const foo = 'This file is ESM, but extension says CJS'",
}
