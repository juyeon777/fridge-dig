import { defineConfig } from 'vitest/config'

// Security Rules 테스트는 Firestore 에뮬레이터가 필요해 단위 테스트와 분리합니다.
export default defineConfig({
  test: { environment: 'node', include: ['tests/**/*.rules.test.ts'] },
})
