import { defineConfig } from "vite";
import extraFile from "./scripts/extra-file.js";

// Builds the pdf library into a file of its own. The first step of npm run build: it starts with an empty folder.
const NAME = "rura-dash-pdf.js";
export default defineConfig({
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    lib: { entry: "src/pdf/viewer.js", formats: ["es"], fileName: () => NAME },
    chunkSizeWarningLimit: 4000,
  },
  worker: { format: "es" },
  plugins: [extraFile(NAME)],
});
