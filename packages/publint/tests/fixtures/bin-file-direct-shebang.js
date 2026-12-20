export default {
  'package.json': JSON.stringify({
    name: 'publint-bin-file-direct-shebang',
    version: '0.0.1',
    private: true,
    type: 'commonjs',
    bin: 'cli.js',
  }),
  'cli.js': "#!/usr/bin/node\nconsole.log('foo')",
}
