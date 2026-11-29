export type LocalUser = {
  name: string
  email: string
}

type StoredAccount = LocalUser & {
  salt: string
  passwordHash: string
}

const accountsKey = 'edge-fusion-local-accounts'
const sessionKey = 'edge-fusion-local-session'
const passwordIterations = 210_000

function readAccounts(): StoredAccount[] {
  const stored = window.localStorage.getItem(accountsKey)
  if (!stored) return []

  let value: unknown
  try {
    value = JSON.parse(stored)
  } catch {
    throw new Error("Saved local accounts could not be read. Clear this site's local storage and try again.")
  }

  if (
    !Array.isArray(value)
    || !value.every((account) =>
      account
      && typeof account.name === 'string'
      && typeof account.email === 'string'
      && typeof account.salt === 'string'
      && typeof account.passwordHash === 'string',
    )
  ) {
    throw new Error('Saved local accounts have an invalid format. Clear this site’s local storage and try again.')
  }

  return value
}

function encodeBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
}

async function hashPassword(password: string, salt: Uint8Array): Promise<string> {
  if (!window.crypto?.subtle) {
    throw new Error('Secure password hashing is unavailable. Open this site on localhost or over HTTPS.')
  }

  const key = await window.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const saltBuffer = new ArrayBuffer(salt.byteLength)
  new Uint8Array(saltBuffer).set(salt)
  const bits = await window.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBuffer, iterations: passwordIterations, hash: 'SHA-256' },
    key,
    256,
  )
  return encodeBase64(new Uint8Array(bits))
}

function toUser(account: StoredAccount): LocalUser {
  return { name: account.name, email: account.email }
}

export async function createLocalAccount(name: string, email: string, password: string): Promise<LocalUser> {
  if (!window.crypto?.getRandomValues || !window.crypto?.subtle) {
    throw new Error('Secure password hashing is unavailable. Open this site on localhost or over HTTPS.')
  }

  const accounts = readAccounts()
  const normalizedEmail = email.trim().toLowerCase()
  if (accounts.some((account) => account.email === normalizedEmail)) {
    throw new Error('An account with this email already exists on this browser.')
  }
  if (name.trim().length < 2) throw new Error('Enter a name with at least 2 characters.')

  const salt = window.crypto.getRandomValues(new Uint8Array(16))
  const account: StoredAccount = {
    name: name.trim(),
    email: normalizedEmail,
    salt: encodeBase64(salt),
    passwordHash: await hashPassword(password, salt),
  }
  window.localStorage.setItem(accountsKey, JSON.stringify([...accounts, account]))
  window.localStorage.setItem(sessionKey, normalizedEmail)
  return toUser(account)
}

export async function signInLocalAccount(email: string, password: string): Promise<LocalUser> {
  const normalizedEmail = email.trim().toLowerCase()
  const account = readAccounts().find((candidate) => candidate.email === normalizedEmail)
  if (!account) throw new Error('Email or password is incorrect.')

  const salt = Uint8Array.from(atob(account.salt), (character) => character.charCodeAt(0))
  const passwordHash = await hashPassword(password, salt)
  if (passwordHash !== account.passwordHash) throw new Error('Email or password is incorrect.')

  window.localStorage.setItem(sessionKey, normalizedEmail)
  return toUser(account)
}

export function getSignedInLocalUser(): LocalUser | null {
  const email = window.localStorage.getItem(sessionKey)
  if (!email) return null

  const account = readAccounts().find((candidate) => candidate.email === email)
  if (!account) throw new Error('The saved local session has no matching account. Sign in again.')
  return toUser(account)
}

export function signOutLocalUser(): void {
  window.localStorage.removeItem(sessionKey)
}
