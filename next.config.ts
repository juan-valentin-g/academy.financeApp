import type { NextConfig } from "next";
import { buildOfflineWorker } from "./scripts/build-offline-worker.cjs";

const config: NextConfig = {
  devIndicators: false,
  compiler: { runAfterProductionCompile: buildOfflineWorker },
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
};

export default config;
