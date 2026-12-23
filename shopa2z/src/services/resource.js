import { call } from './apiClient'
import { db, newId } from './mockDb'

const matches = (row, params) => Object.entries(params ?? {}).every(([k, v]) => v === undefined || row[k] === v)

/** Standard REST resource: list, get, create, update, remove. */
export const createResource = (name, prefix) => ({
  list: (params) => call(() => db.all(name).filter((r) => matches(r, params)), `/${name}`, { params }),
  get: (id) => call(() => {
    const row = db.find(name, id)
    if (!row) throw new Error('We could not find what you were looking for')
    return row
  }, `/${name}/${id}`),
  create: (body) => call(() => db.insert(name, { id: newId(prefix), ...body }), `/${name}`, { method: 'POST', body }),
  update: (id, body) => call(() => db.update(name, id, body), `/${name}/${id}`, { method: 'PATCH', body }),
  remove: (id) => call(() => db.remove(name, id), `/${name}/${id}`, { method: 'DELETE' }),
})
