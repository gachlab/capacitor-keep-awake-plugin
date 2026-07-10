// Bundles the plugin from the tsc-emitted ESM (dist/esm) into the two
// distributables the Capacitor tooling expects:
//   - dist/plugin.js    IIFE, loaded into the WebView global scope
//   - dist/plugin.cjs   CommonJS, for bundler/Node consumers
//
// Replaces the previous Vite (rollup) build. tsc emits dist/esm + .d.ts;
// vite-plugin-dts is dropped because it can't run against the native TS7
// compiler (no JS API). We bundle from dist/esm/index.js so esbuild and tsc
// can't diverge on transpile.
import esbuild from 'esbuild';

const GLOBAL_NAME = 'capacitorKeepAwake';

// In the IIFE build there is no module system: `@capacitor/core` must resolve
// to the `capacitorExports` object Capacitor injects into the global scope.
const capacitorCoreGlobal = {
  name: 'capacitor-core-global',
  setup(build) {
    build.onResolve({ filter: /^@capacitor\/core$/ }, () => ({
      path: '@capacitor/core',
      namespace: 'capacitor-core-global',
    }));
    build.onLoad({ filter: /.*/, namespace: 'capacitor-core-global' }, () => ({
      contents: 'module.exports = globalThis.capacitorExports;',
      loader: 'js',
    }));
  },
};

const base = {
  entryPoints: ['dist/esm/index.js'],
  bundle: true,
  sourcemap: true,
};

await esbuild.build({
  ...base,
  format: 'iife',
  globalName: GLOBAL_NAME,
  outfile: 'dist/plugin.js',
  plugins: [capacitorCoreGlobal],
});

await esbuild.build({
  ...base,
  format: 'cjs',
  outfile: 'dist/plugin.cjs',
  external: ['@capacitor/core'],
});
