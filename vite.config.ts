import { fileURLToPath } from "node:url";
import tailwind from "@tailwindcss/vite";
export default {
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [tailwind()],
};
