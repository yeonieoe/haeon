import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

// GitHub Pages 주소: https://yeonieoe.github.io/haeon/
export default defineConfig({
  base: "/haeon/",
  plugins: [react()],
})
