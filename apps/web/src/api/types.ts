export type AppRole = "user" | "admin" | "superadmin"

export type Me = {
  id: string
  email: string
  full_name: string
  app_role: AppRole
}

export type UserRow = {
  id: string
  email: string
  full_name: string
  app_role: AppRole
  is_active: boolean
  created_at: string
  project_count: number
}

export type UserUpdate = {
  is_active?: boolean
  app_role?: AppRole
}

export type Role = {
  id: string
  key: string
  name: string
  description: string
  permissions: string[]
  is_system: boolean
}

export type RoleInput = {
  key: string
  name: string
  description: string
  permissions: string[]
}

export type RoleUpdate = Partial<Omit<RoleInput, "key">>

export type ProjectRow = {
  id: string
  name: string
  slug: string
  owner_id: string
  owner_email: string
  storage_quota_mb: number | null
  member_count: number
  created_at: string
  archived_at: string | null
}

export type ProjectStats = {
  total: number
  active: number
  archived: number
  memberships: number
  avg_members_per_project: number
}

export type UserProject = {
  project_id: string
  project_name: string
  role_template_id: string
  role_key: string
  role_name: string
  joined_at: string
}

export type StorageConfig = {
  driver: string
  allowed_mime: string[]
  max_file_mb: number
  default_quota_mb: number
  s3: Record<string, unknown>
}

export type EmailTemplate = {
  key: string
  subject: string
  body_html: string
  updated_at: string
}

export type EmailTemplateUpdate = {
  subject: string
  body_html: string
}

export type EmailProvider = {
  driver: string
  host: string
  port: number
  username: string
  from_email: string
  use_tls: boolean
  enabled: boolean
  has_secret: boolean
}

export type EmailProviderUpdate = Omit<EmailProvider, "has_secret"> & {
  secret: string | null
}

export type LoginResponse = {
  access_token: string
  token_type: string
}

export type AuditRow = {
  id: string
  actor_id: string | null
  actor_email: string | null
  action: string
  entity_type: string
  entity_id: string
  meta: Record<string, unknown>
  ip: string
  created_at: string
}
