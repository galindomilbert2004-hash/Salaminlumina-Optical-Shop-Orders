
async function request(path, options = {}) {
  const res = await fetch(`/api/${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }

  return data
}

export const api = {
  get: (path) => request(path),

  post: (path, body) => request(path, {
    method: 'POST',
    body: JSON.stringify(body),
  }),

  put: (path, body) => request(path, {
    method: 'PUT',
    body: JSON.stringify(body),
  }),

  del: (path, body) => request(path, {
    method: 'DELETE',
    ...(body ? { body: JSON.stringify(body) } : {}),
  }),
}
