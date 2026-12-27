import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import { fileURLToPath, URL } from 'node:url'

type ChunkInfo = { name?: string; facadeModuleId?: string | null }
type AssetInfo = { name?: string }

// Build output names: stable English names, no content hash.
const CHUNK_NAMES: Record<string, string> = {
  index: 'app-main',
  main: 'app-main',
  api: 'api-client',
  request: 'api-client',
  user: 'store-user',
  auth: 'store-auth',
  app: 'store-app',
  reservation: 'store-reservation',
  format: 'utils-format',
  accounts: 'mock-accounts',
  data: 'mock-data',
  TabBar: 'component-tab-bar',
  NavBar: 'component-nav-bar',
  StatusTag: 'component-status-tag',
  EmptyState: 'component-empty-state',
  EquipmentCard: 'component-equipment-card',
  SectionHeader: 'component-section-header',
  useAuthGuard: 'composable-auth-guard',
  useTheme: 'composable-theme',
  'pages-index-index': 'page-home',
  'pages-equipment-list': 'page-equipment-list',
  'pages-equipment-detail': 'page-equipment-detail',
  'pages-reservation-create': 'page-reservation-create',
  'pages-reservation-list': 'page-reservation-list',
  'pages-profile-index': 'page-profile',
  'pages-auth-login': 'page-auth-login',
  'pages-auth-register': 'page-auth-register',
  'pages-auth-forgot': 'page-auth-forgot'
}

function normalizeName(value: string): string {
  return value
    .replace(/[^A-Za-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function nameFromSource(id?: string | null): string {
  if (!id) return ''
  const match = id.match(/src[\\/](.*?)\.(vue|ts|js)$/)
  if (!match) return ''
  return normalizeName(match[1].replace(/[\\/]/g, '-'))
}

function chunkFileName(chunk: ChunkInfo): string {
  const sourceName = nameFromSource(chunk.facadeModuleId)
  const raw = sourceName || normalizeName(chunk.name || 'chunk')
  const name = CHUNK_NAMES[raw] || CHUNK_NAMES[normalizeName(raw)] || raw
  return `assets/${name}.js`
}

function assetFileName(asset: AssetInfo): string {
  const original = asset.name || 'asset'
  const dot = original.lastIndexOf('.')
  const raw = normalizeName(dot > 0 ? original.slice(0, dot) : original)
  const ext = dot > 0 ? original.slice(dot) : ''
  const name = CHUNK_NAMES[raw] || (raw.startsWith('uni') ? 'uni-base' : raw)
  return `assets/${name}${ext}`
}

export default defineConfig({
  plugins: [uni()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5173
  },
  build: {
    minify: false,
    cssMinify: false,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/app-main.js',
        chunkFileNames: chunkFileName,
        assetFileNames: assetFileName,
        minifyInternalExports: false
      }
    }
  }
})
