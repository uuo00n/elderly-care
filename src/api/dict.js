import request from './request'

const cache = new Map()

export async function fetchDict(name) {
  if (cache.has(name)) return cache.get(name)
  const data = await request.get(`/api/dict/${name}`)
  cache.set(name, data || [])
  return data || []
}

export async function fetchDicts(names = []) {
  const list = await Promise.all(names.map((n) => fetchDict(n)))
  return Object.fromEntries(names.map((n, i) => [n, list[i]]))
}

export function clearDictCache(name) {
  if (name) cache.delete(name)
  else cache.clear()
}
