import { readdirSync } from "node:fs";
export default {
  base: "./",
  build: {
    rollupOptions: {
      input: readdirSync(".").filter(file => file.endsWith(".html"))
    }
  }
};
