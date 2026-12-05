import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// Builds worker/src/index.ts into ONE ES module, dist-worker/nuance-worker.js:
// every dependency and JSON file inlined, no dynamic-import chunks, minified.
// Run with: npm run build:worker
const root = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  root,
  publicDir: false,
  resolve: {
    conditions: ["workerd", "worker", "browser"],
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    outDir: "dist-worker",
    emptyOutDir: true,
    target: "es2022",
    // Vite keeps whitespace in ES-format library builds; ask for it explicitly.
    minify: false,
    sourcemap: false,
    copyPublicDir: false,
    lib: {
      entry: "worker/src/index.ts",
      formats: ["es"],
      fileName: () => "nuance-worker.js",
    },
    rollupOptions: {
      output: {
        codeSplitting: false,
        minify: { compress: true, mangle: true, codegen: { removeWhitespace: true } },
      },
    },
  },
});
