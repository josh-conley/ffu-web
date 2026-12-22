// Tiny runtime shape checks for data arriving from outside the app (the synced JSON files). Each
// guard throws with the path to the first thing that's wrong, e.g. "teams[3].record.wins: expected
// a number", so a malformed file fails loudly at the boundary instead of deep inside a selector.

export type Guard<T> = (value: unknown, path: string) => T

function fail(path: string, expected: string): never {
  throw new Error(`${path || 'value'}: expected ${expected}`)
}

export const num: Guard<number> = (v, path) => (typeof v === 'number' && Number.isFinite(v) ? v : fail(path, 'a number'))

export const str: Guard<string> = (v, path) => (typeof v === 'string' ? v : fail(path, 'a string'))

export const bool: Guard<boolean> = (v, path) => (typeof v === 'boolean' ? v : fail(path, 'a boolean'))

export function oneOf<const T extends string | number>(...allowed: readonly T[]): Guard<T> {
  return (v, path) => (allowed.includes(v as T) ? (v as T) : fail(path, `one of ${allowed.join(', ')}`))
}

export function nullable<T>(guard: Guard<T>): Guard<T | null> {
  return (v, path) => (v === null ? null : guard(v, path))
}

export function arrayOf<T>(guard: Guard<T>): Guard<T[]> {
  return (v, path) => (Array.isArray(v) ? v.map((item, i) => guard(item, `${path}[${i}]`)) : fail(path, 'an array'))
}

export function tuple<A, B>(a: Guard<A>, b: Guard<B>): Guard<[A, B]> {
  return (v, path) => (Array.isArray(v) && v.length === 2 ? [a(v[0], `${path}[0]`), b(v[1], `${path}[1]`)] : fail(path, 'a pair'))
}

export function recordOf<T>(guard: Guard<T>): Guard<Record<string, T>> {
  return (v, path) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) return fail(path, 'an object')
    return Object.fromEntries(Object.entries(v).map(([k, item]) => [k, guard(item, `${path}.${k}`)]))
  }
}

type Shape<T> = { [K in keyof T]: Guard<T[K]> }

/** An object with exactly these checked fields (extra fields are dropped, not trusted). */
export function shape<T>(fields: Shape<T>): Guard<T> {
  return (v, path) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) return fail(path, 'an object')
    const source = v as Record<string, unknown>
    const out = {} as T
    for (const key of Object.keys(fields) as (keyof T & string)[]) {
      out[key] = fields[key](source[key], path ? `${path}.${key}` : key)
    }
    return out
  }
}
