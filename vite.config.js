import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))
  const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1]
  const isUserSite = repositoryName?.endsWith('.github.io')
  const base = process.env.GITHUB_ACTIONS === 'true' && repositoryName && !isUserSite ? `/${repositoryName}/` : '/'
  return {
    base,
    plugins: [react()],
    server: {
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/server/data/**', '**/.aws/**', '**/.codex/**', '**/.agents/**'] },
    },
  }
})
