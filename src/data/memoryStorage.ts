/** In-memory Storage, used when the browser blocks localStorage (e.g. some sandboxed frames). */
export class MemoryStorage implements Storage {
  private readonly map = new Map<string, string>()
  get length() { return this.map.size }
  clear() { this.map.clear() }
  getItem(key: string) { return this.map.has(key) ? this.map.get(key)! : null }
  key(index: number) { return [...this.map.keys()][index] ?? null }
  removeItem(key: string) { this.map.delete(key) }
  setItem(key: string, value: string) { this.map.set(key, String(value)) }
}

/** Device storage if the browser allows it, otherwise memory (progress then lasts only for this visit). */
export function pickStorage(): { storage: Storage; persistent: boolean } {
  try {
    const s = window.localStorage
    s.setItem('devquest:probe', '1')
    s.removeItem('devquest:probe')
    return { storage: s, persistent: true }
  } catch {
    return { storage: new MemoryStorage(), persistent: false }
  }
}
