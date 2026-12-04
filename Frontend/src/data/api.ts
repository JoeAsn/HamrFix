import { CATEGORIES, type Professional } from "./catalog"

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ""

export type RegisteredAccount = {
  id: number | string
  fullName: string
  email: string
  token: string
  expiresAt: string
}
export type AuthenticatedAccount = RegisteredAccount

export type AccountProfile = {
  id: number | string
  fullName: string
  email: string
  phone: string | null
  photo: string | null
  area: string | null
  professional: null | {
    profession: string
    status: "draft" | "published"
    overview: string | null
    contactPhone: string
    telegram: string | null
    photo: string | null
    category: string | null
    services: Array<{ id: string; name: string; description: string | null }>
    areas: Array<{ name: string; isPrimary: boolean }>
  }
}

export async function getCurrentAccount(token: string): Promise<AccountProfile> {
  const response = await fetch(`${API_BASE_URL}/api/account/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const result = await response.json().catch(() => null) as
    | { success?: boolean; data?: AccountProfile; message?: string }
    | null
  if (!response.ok || !result?.success || !result.data) {
    throw new Error(result?.message ?? "Could not load your account from the server.")
  }
  return result.data
}

async function submitCredentials(
  path: string,
  input: { email: string; password: string },
  fallback: string,
  networkError: string,
) {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
  } catch {
    throw new Error(networkError)
  }

  const result = await response.json().catch(() => null) as
    | { success?: boolean; data?: AuthenticatedAccount; message?: string; details?: Array<{ message: string }> }
    | null

  if (!response.ok) {
    if (path === "/api/signup" && response.status === 409) {
      throw new Error("An account with this email already exists. Try logging in instead.")
    }
    const message = result?.message
      ?? result?.details?.map((detail) => detail.message).filter(Boolean).join("; ")
      ?? fallback
    throw new Error(message)
  }
  if (!result?.success || !result.data) throw new Error(fallback)
  return result.data
}

export async function registerAccount(input: { fullName: string; email: string; password: string }): Promise<RegisteredAccount> {
  return submitCredentials(
    "/api/signup",
    input,
    "The account could not be created because of a server error. Please try again later.",
    "Could not reach the server. Check your internet connection and try again.",
  )
}

export async function loginAccount(input: { email: string; password: string }): Promise<AuthenticatedAccount> {
  return submitCredentials(
    "/api/login",
    input,
    "Login failed because of a server error. Please try again later.",
    "Could not reach the server. Check your internet connection and try again.",
  )
}

export async function updateResidentAccount(
  token: string,
  input: { name: string; phone: string; area: string },
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/account/edit`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  })
  const result = await response.json().catch(() => null) as
    | { message?: string; details?: Array<{ message: string }> }
    | null
  if (!response.ok) {
    throw new Error(result?.message ?? result?.details?.map((detail) => detail.message).join("; ") ?? "Could not update account.")
  }
}

export async function updateProfessionalAccount(
  token: string,
  input: {
    profession: string
    category: string
    bio: string
    phone: string
    telegram: string
    services: Array<{ name: string; description?: string }>
    areas: Array<{ name: string; isPrimary: boolean }>
    status: "draft" | "published"
  },
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/professional/edit`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  })
  const result = await response.json().catch(() => null) as
    | { message?: string; details?: Array<{ message: string }> }
    | null
  if (!response.ok) {
    throw new Error(result?.message ?? result?.details?.map((detail) => detail.message).join("; ") ?? "Could not update professional profile.")
  }
}

export async function logoutAccount(token: string): Promise<void> {
  await fetch(`${API_BASE_URL}/api/logout`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  })
}

type ApiProfessional = Omit<Partial<Professional>, "areas" | "services"> & {
  id: number | string
  name: string
  profession?: string
  areas?: Array<{ name: string; is_primary: boolean; isPrimary?: boolean }>
  services?: Array<{ id: number | string; name: string; description?: string }>
}
type BrowseResponse = { professionals: ApiProfessional[]; nextCursor: string | null }
type BrowsePage = { professionals: Professional[]; nextCursor: string | null }
type ProfessionalDetailsResponse =
  | { success: false; message: string }
  | {
      name: string
      profession: string
      overview: string | null
      contact_phone: string
      telegram: string | null
      professional_photo: string | null
      services: Array<{ name: string; details: string | null }>
      areas: Array<{ name: string; is_primary: boolean }>
    }

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`)
  if (!response.ok) {
    const error = new Error(response.status === 404 ? "not-found" : "request-failed")
    throw error
  }
  return response.json() as Promise<T>
}

export async function browseProfessionals(params: URLSearchParams): Promise<BrowsePage> {
  const query = new URLSearchParams()
  const name = params.get("q")
  const mode = params.get("mode") ?? "services"
  if (name && mode === "professionals") query.set("name", name)
  if (name && mode === "services") query.set("service", name)
  const category = params.get("category")
  if (category) {
    const categoryRecord = CATEGORIES.find((item) => item.id === category)
    if (!categoryRecord) throw new Error("unknown-category")
    query.set("category", categoryRecord.name)
  }
  const location = params.get("area")
  if (location) query.set("location", location)
  const cursor = params.get("cursor")
  if (cursor) query.set("cursor", cursor)
  query.set("limit", "4")
  const { professionals, nextCursor } = await request<BrowseResponse>(`/api/professionals/browse?${query}`)
  return {
    professionals: professionals.map((professional) => ({
      ...professional,
      id: String(professional.id),
      profession: professional.profession ?? "Service professional",
      categoryId: professional.categoryId ?? "plumbing",
      bio: professional.bio ?? "",
      areas: (professional.areas ?? []).map((area) => ({ name: area.name, isPrimary: area.isPrimary ?? area.is_primary })),
      services: (professional.services ?? []).map((service) => ({ ...service, id: String(service.id) })),
      phone: professional.phone ?? "",
      telegram: professional.telegram ?? "",
      photo: professional.photo ?? "",
    })),
    nextCursor,
  }
}

export async function getProfessionalDetails(id: string): Promise<Professional> {
  const professional = await request<ProfessionalDetailsResponse>(`/api/professional/${encodeURIComponent(id)}`)
  if ("message" in professional) {
    const message = professional.message.toLowerCase()
    const isNotFound = message.includes("does not exist") || message.startsWith("invalid")
    throw new Error(isNotFound ? "not-found" : "request-failed")
  }

  return {
    id,
    name: professional.name,
    profession: professional.profession,
    categoryId: "plumbing",
    bio: professional.overview ?? "",
    services: professional.services.map((service, index) => ({
      id: `${id}-service-${index}`,
      name: service.name,
      description: service.details ?? "",
    })),
    phone: professional.contact_phone,
    telegram: professional.telegram ?? "",
    photo: professional.professional_photo ?? "",
    areas: professional.areas.map((area) => ({ name: area.name, isPrimary: area.is_primary })),
  }
}
