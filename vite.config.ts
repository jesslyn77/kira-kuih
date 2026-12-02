import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The app is hosted at https://jesslyn77.github.io/kira-kuih/
  // so all files (fonts, icons, scripts) must load from the /kira-kuih/ folder.
  base: '/kira-kuih/',
})
