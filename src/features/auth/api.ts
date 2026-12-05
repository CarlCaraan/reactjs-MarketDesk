export type Session = { display_name: string }

export class AuthError extends Error {
  readonly status: number
  readonly retryAfter: number

  constructor(status: number, retryAfter: number) {
    super('Authentication request failed')
    this.status = status
    this.retryAfter = retryAfter
  }
}

// Same-origin ang request: browser ang kusang nagdadala ng HttpOnly cookie.
async function request(path: string, options?: RequestInit) {
  const response = await fetch(`/api/v1/auth/${path}`, {
    ...options,
    credentials: 'same-origin',
    cache: 'no-store',
  })
  if (!response.ok) {
    const seconds = Number.parseInt(response.headers.get('Retry-After') ?? '', 10)
    throw new AuthError(response.status, Number.isFinite(seconds) ? Math.max(1, seconds) : 300)
  }
  return response
}

// I-check ang hugis ng JSON bago gamitin ang data sa React.
async function readSession(response: Response): Promise<Session> {
  const body: unknown = await response.json()
  if (typeof body !== 'object' || body === null || !('display_name' in body) || typeof body.display_name !== 'string') {
    throw new Error('Invalid session response')
  }
  return { display_name: body.display_name }
}

export async function getSession(signal: AbortSignal): Promise<Session | null> {
  try {
    return await readSession(await request('session', { signal }))
  } catch (error) {
    if (error instanceof AuthError && error.status === 401) return null
    throw error
  }
}

export async function unlock(pin: string): Promise<Session> {
  return readSession(await request('unlock', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }),
  }))
}

export async function changePin(currentPin: string, newPin: string) {
  await request('change-pin', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ current_pin: currentPin, new_pin: newPin }),
  })
}

export async function getOwnerName(signal: AbortSignal): Promise<string | null> {
  const body = await (await request('setup-status', { signal })).json()
  if (!body || (body.display_name !== null && typeof body.display_name !== 'string')) throw new Error('Invalid setup status')
  return body.display_name
}

export async function setupOwner(displayName: string, pin: string, confirmation: string): Promise<Session> {
  return readSession(await request('setup', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ display_name: displayName, pin, confirm_pin: confirmation }),
  }))
}

export async function renameOwner(displayName: string): Promise<Session> {
  return readSession(await request('profile', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ display_name: displayName }),
  }))
}

export async function logout() {
  await request('logout', { method: 'POST' })
}
