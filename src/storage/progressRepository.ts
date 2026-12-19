import type { Attempt, CompletedAttempt } from '../domain/types'

const STORAGE_KEY = 'migdal-progress-v1'

type StoredProgress = {
  version: 1
  activeAttempt: Attempt | null
  completedAttempts: CompletedAttempt[]
}

function isStoredProgress(value: unknown): value is StoredProgress {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Partial<StoredProgress>
  return candidate.version === 1 && Array.isArray(candidate.completedAttempts)
}

function loadProgress(): StoredProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return { version: 1, activeAttempt: null, completedAttempts: [] }
    }

    const parsed: unknown = JSON.parse(raw)
    if (isStoredProgress(parsed)) {
      return parsed
    }
  } catch {
    // Corrupt or unavailable storage falls back to an in-memory-friendly empty state.
  }

  return { version: 1, activeAttempt: null, completedAttempts: [] }
}

function saveProgress(progress: StoredProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // The app can continue for this session even if browser storage is unavailable.
  }
}

export function getActiveAttempt(): Attempt | null {
  return loadProgress().activeAttempt
}

export function saveActiveAttempt(activeAttempt: Attempt | null): void {
  const progress = loadProgress()
  saveProgress({ ...progress, activeAttempt })
}

export function getCompletedAttempts(): CompletedAttempt[] {
  return loadProgress().completedAttempts
}

export function saveCompletedAttempt(attempt: CompletedAttempt): void {
  const progress = loadProgress()
  saveProgress({
    ...progress,
    activeAttempt: null,
    completedAttempts: [attempt, ...progress.completedAttempts].slice(0, 50),
  })
}

export function clearProgress(): void {
  saveProgress({ version: 1, activeAttempt: null, completedAttempts: [] })
}
