import { copyFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const modelFiles = [
  "5106481623181177642.vrm",
  "staff_of_homa_-_genshin_impact.glb",
];

function copyRepositoryModels(): Plugin {
  let root = process.cwd();
  let outDir = resolve(root, "dist");
  return {
    name: "copy-repository-model-assets",
    apply: "build",
    configResolved(config) {
      root = config.root;
      outDir = resolve(root, config.build.outDir);
    },
    closeBundle() {
      mkdirSync(outDir, { recursive: true });
      for (const file of modelFiles) {
        copyFileSync(resolve(root, file), resolve(outDir, file));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), copyRepositoryModels()],
  server: { host: "0.0.0.0", allowedHosts: true },
  preview: { host: "0.0.0.0", allowedHosts: true },
  build: {
    chunkSizeWarningLimit: 750,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "three-engine",
              test: /node_modules[\\/]three[\\/]/,
              priority: 20,
            },
            {
              name: "vrm-runtime",
              test: /node_modules[\\/]@pixiv[\\/]three-vrm[\\/]/,
              priority: 15,
            },
            {
              name: "r3f-runtime",
              test: /node_modules[\\/]@react-three[\\/]/,
              priority: 10,
            },
            {
              name: "animation",
              test: /node_modules[\\/]gsap[\\/]/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
});
