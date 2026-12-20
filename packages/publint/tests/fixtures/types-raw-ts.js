export default {
  'package.json': JSON.stringify({
    name: 'publint-types-raw-ts',
    version: '0.0.1',
    private: true,
    type: 'commonjs',
    engines: { node: '>=18' },
    exports: {
      '.': {
        import: './index.mts',
        require: './index.cts',
        types: './index.d.ts',
        default: './index.js',
      },
    },
  }),
  'index.mts': '',
  'index.cts': '',
  'index.d.ts': '',
  'index.js': '',
}
