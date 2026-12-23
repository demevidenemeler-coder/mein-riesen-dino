import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { target: 'es2020', outDir: 'spiel', assetsInlineLimit: 1e9, chunkSizeWarningLimit: 9000 },
  server: { port: 5199, host: true },
});
