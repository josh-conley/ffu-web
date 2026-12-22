// The Empire section's own test setup, run after ffu-web's (vite.config.ts): its Sleeper client
// keeps recent answers in memory, and each test stubs its own fetch, so none may inherit another's.
import { beforeEach } from 'vitest'
import { clearSleeperCache } from '@/empire/data/sleeperClient'

beforeEach(() => clearSleeperCache())
