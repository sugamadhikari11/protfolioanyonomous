import { google } from 'googleapis'
import { promises as fs } from 'fs'
import path from 'path'
import { Readable } from 'stream'

const ROOT_FOLDER_NAME = 'saroj_image'
const TOKEN_PATH = path.join(process.cwd(), 'data', 'google-oauth.json')
const SCOPES = ['https://www.googleapis.com/auth/drive']

type StoredTokens = {
  access_token?: string
  refresh_token?: string
  scope?: string
  token_type?: string
  expiry_date?: number
}

function oauthEnv() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) {
    throw new Error(
      'Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local (OAuth client — not a service account key).',
    )
  }
  return { clientId, clientSecret }
}

export function getOAuthRedirectUri(reqOrigin?: string) {
  if (process.env.GOOGLE_OAUTH_REDIRECT_URI?.trim()) {
    return process.env.GOOGLE_OAUTH_REDIRECT_URI.trim()
  }
  const origin =
    reqOrigin ||
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
    'http://localhost:3000'
  return `${origin}/api/admin/drive/callback`
}

export function createOAuthClient(redirectUri?: string) {
  const { clientId, clientSecret } = oauthEnv()
  return new google.auth.OAuth2(
    clientId,
    clientSecret,
    redirectUri || getOAuthRedirectUri(),
  )
}

export function isOAuthClientConfigured() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim(),
  )
}

async function readStoredTokens(): Promise<StoredTokens | null> {
  try {
    const raw = await fs.readFile(TOKEN_PATH, 'utf8')
    return JSON.parse(raw) as StoredTokens
  } catch {
    return null
  }
}

export async function saveOAuthTokens(tokens: StoredTokens) {
  await fs.mkdir(path.dirname(TOKEN_PATH), { recursive: true })
  const existing = (await readStoredTokens()) || {}
  const merged = {
    ...existing,
    ...tokens,
    // Keep old refresh_token if Google omits it on reconnect
    refresh_token: tokens.refresh_token || existing.refresh_token,
  }
  await fs.writeFile(TOKEN_PATH, JSON.stringify(merged, null, 2) + '\n', 'utf8')
}

export async function clearOAuthTokens() {
  await fs.unlink(TOKEN_PATH).catch(() => undefined)
}

export async function isDriveConnected() {
  if (!isOAuthClientConfigured()) return false
  const tokens = await readStoredTokens()
  if (tokens?.refresh_token) return true
  // Also allow refresh token from env (optional)
  return Boolean(process.env.GOOGLE_REFRESH_TOKEN?.trim())
}

async function getAuthedClient() {
  const oauth2 = createOAuthClient()
  const stored = await readStoredTokens()
  const refresh =
    stored?.refresh_token || process.env.GOOGLE_REFRESH_TOKEN?.trim()

  if (!refresh) {
    throw new Error(
      'Google Drive is not connected. Open Admin → Connect Google Drive.',
    )
  }

  oauth2.setCredentials({
    refresh_token: refresh,
    access_token: stored?.access_token,
    expiry_date: stored?.expiry_date,
  })

  oauth2.on('tokens', (tokens) => {
    void saveOAuthTokens(tokens as StoredTokens)
  })

  return oauth2
}

async function driveClient() {
  const auth = await getAuthedClient()
  return google.drive({ version: 'v3', auth })
}

export function drivePublicUrl(fileId: string) {
  return `https://lh3.googleusercontent.com/d/${fileId}`
}

export function getAuthUrl(state: string, redirectUri: string) {
  const oauth2 = createOAuthClient(redirectUri)
  return oauth2.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: SCOPES,
    state,
  })
}

export async function exchangeCode(code: string, redirectUri: string) {
  const oauth2 = createOAuthClient(redirectUri)
  const { tokens } = await oauth2.getToken(code)
  await saveOAuthTokens(tokens as StoredTokens)
  return tokens
}

async function findChildFolder(
  drive: Awaited<ReturnType<typeof driveClient>>,
  name: string,
  parentId: string | null,
) {
  const q = [
    `name = '${name.replace(/'/g, "\\'")}'`,
    `mimeType = 'application/vnd.google-apps.folder'`,
    'trashed = false',
    parentId ? `'${parentId}' in parents` : `'root' in parents`,
  ].join(' and ')

  const res = await drive.files.list({
    q,
    fields: 'files(id, name)',
    spaces: 'drive',
    pageSize: 5,
  })
  return res.data.files?.[0]?.id ?? null
}

async function createFolder(
  drive: Awaited<ReturnType<typeof driveClient>>,
  name: string,
  parentId: string | null,
) {
  const res = await drive.files.create({
    requestBody: {
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: parentId ? [parentId] : undefined,
    },
    fields: 'id',
  })
  const id = res.data.id
  if (!id) throw new Error(`Failed to create Drive folder: ${name}`)
  return id
}

/** Ensures Drive root `saroj_image` (optionally under GOOGLE_DRIVE_PARENT_ID). */
export async function ensureRootFolder() {
  const drive = await driveClient()
  const parent = process.env.GOOGLE_DRIVE_PARENT_ID?.trim() || null
  const existing = await findChildFolder(drive, ROOT_FOLDER_NAME, parent)
  if (existing) return existing
  return createFolder(drive, ROOT_FOLDER_NAME, parent)
}

/** Ensures a category folder under `saroj_image`. */
export async function ensureCategoryFolder(slug: string, title?: string) {
  const drive = await driveClient()
  const rootId = await ensureRootFolder()
  const folderName = slug
  const existing = await findChildFolder(drive, folderName, rootId)
  if (existing) return { folderId: existing, rootId }
  const folderId = await createFolder(drive, folderName || title || slug, rootId)
  return { folderId, rootId }
}

async function makePublic(
  drive: Awaited<ReturnType<typeof driveClient>>,
  fileId: string,
) {
  await drive.permissions.create({
    fileId,
    requestBody: { role: 'reader', type: 'anyone' },
  })
}

export async function uploadDriveImage(opts: {
  categorySlug: string
  fileName: string
  mimeType: string
  buffer: Buffer
}) {
  const drive = await driveClient()
  const { folderId } = await ensureCategoryFolder(opts.categorySlug)
  const res = await drive.files.create({
    requestBody: {
      name: opts.fileName,
      parents: [folderId],
    },
    media: {
      mimeType: opts.mimeType,
      body: Readable.from(opts.buffer),
    },
    fields: 'id, name, webViewLink',
  })
  const fileId = res.data.id
  if (!fileId) throw new Error('Drive upload returned no file id')
  await makePublic(drive, fileId)
  return {
    fileId,
    folderId,
    url: drivePublicUrl(fileId),
    name: res.data.name || opts.fileName,
  }
}

export async function deleteDriveFile(fileId: string) {
  if (!fileId) return
  const drive = await driveClient()
  await drive.files.delete({ fileId })
}
