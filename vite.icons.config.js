import { defineConfig } from "vite";
import iconData from "./scripts/icon-data.js";
import extraFile from "./scripts/extra-file.js";

// Builds the icons into a file of their own, after the pdf library and before the dashboard (npm run build).
const NAME = "rura-dash-icons.js";
export default defineConfig({
  build: {
    emptyOutDir: false, // the pdf file is already there
    lib: { entry: "src/icons/data.js", formats: ["es"], fileName: () => NAME },
    chunkSizeWarningLimit: 4000,
  },
  plugins: [iconData(), extraFile(NAME)],
});
