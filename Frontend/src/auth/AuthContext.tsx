import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { CATEGORIES, type SubCity } from "../data/catalog"
import type { AccountView, ProfessionalListing, Session } from "./types"
import {
  loginAccount,
  getCurrentAccount,
  logoutAccount,
  registerAccount,
  updateProfessionalAccount,
  updateResidentAccount,
} from "../data/api"

type AuthContextValue = {
  session: Session | null
  login: (email: string, password: string) => Promise<string | null>
  register: (input: { name: string; email: string; password: string; listTrade?: boolean }) => Promise<string | null>
  logout: () => void
  updateHousehold: (input: {
    name: string
    phone: string
    area: Session["area"]
    photo: string
  }) => Promise<string | null>
  updateProfessional: (listing: ProfessionalListing, status: "draft" | "published") => Promise<string | null>
  enableProfessional: () => void
  setActiveView: (view: AccountView) => void
}

const STORAGE_KEY = "hamrfix.session.v3"

const AuthContext = createContext<AuthContextValue | null>(null)

function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Session
    if (!parsed?.email) return null
    return {
      ...parsed,
      authToken: parsed.authToken ?? "",
      photo: parsed.photo ?? "",
      activeView: parsed.activeView ?? "resident",
      professional: parsed.professional
        ? { ...parsed.professional, photo: parsed.professional.photo ?? "" }
        : null,
    }
  } catch {
    return null
  }
}

function emptyListing(photo = ""): ProfessionalListing {
  return {
    profession: "",
    categoryId: "plumbing",
    bio: "",
    phone: "",
    telegram: "",
    photo,
    areas: [],
    services: [],
  }
}

function listingFromAccount(account: Awaited<ReturnType<typeof getCurrentAccount>>): ProfessionalListing | null {
  const profile = account.professional
  if (!profile) return null
  const category = CATEGORIES.find((item) => item.name.toLowerCase() === profile.category?.toLowerCase())
  return {
    status: profile.status,
    profession: profile.profession,
    categoryId: category?.id ?? "plumbing",
    bio: profile.overview ?? "",
    phone: profile.contactPhone,
    telegram: profile.telegram ?? "",
    photo: profile.photo ?? "",
    areas: profile.areas.map((area) => area.name as SubCity),
    services: profile.services.map((service) => ({
      id: service.id,
      name: service.name,
      description: service.description ?? "",
    })),
  }
}

function sessionFromAccount(
  account: Awaited<ReturnType<typeof getCurrentAccount>>,
  authToken: string,
  activeView: AccountView = account.professional ? "professional" : "resident",
): Session {
  return {
    authToken,
    name: account.fullName,
    email: account.email,
    phone: account.phone ?? "",
    area: (account.area ?? "") as SubCity | "",
    photo: account.photo ?? "",
    activeView,
    professional: listingFromAccount(account),
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession)
  const authToken = session?.authToken

  useEffect(() => {
    if (!authToken) return
    let active = true

    getCurrentAccount(authToken)
      .then((account) => {
        if (!active) return
        setSession((current) => {
          if (!current || current.authToken !== authToken) return current
          const refreshed = sessionFromAccount(account, authToken, current.activeView)
          if (!account.photo) refreshed.photo = current.photo
          if (!account.professional?.photo && current.professional && refreshed.professional) {
            refreshed.professional.photo = current.professional.photo
          }
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(refreshed))
          } catch {
            // Keep the in-memory account usable if browser storage is unavailable.
          }
          return refreshed
        })
      })
      .catch(() => {
        // Keep the cached session visible during temporary network failures.
      })

    return () => {
      active = false
    }
  }, [authToken])

  function persist(next: Session | null) {
    setSession(next)
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    else localStorage.removeItem(STORAGE_KEY)
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      async login(email, password) {
        if (!email.trim() || password.length < 8) {
          return "Enter a valid email and a password of at least 8 characters."
        }
        try {
          const account = await loginAccount({ email, password })
          const profile = await getCurrentAccount(account.token)
          persist(sessionFromAccount(profile, account.token))
          return null
        } catch (error) {
          return error instanceof Error ? error.message : "Login failed. Please try again."
        }
      },
      async register({ name, email, password, listTrade }) {
        if (!name.trim()) return "Enter your full name."
        if (!email.includes("@")) return "Enter a valid email address."
        if (password.length < 8) return "Password must be at least 8 characters."
        let account
        try {
          account = await registerAccount({ fullName: name, email, password })
          const profile = await getCurrentAccount(account.token)
          const newSession = sessionFromAccount(profile, account.token, listTrade ? "professional" : "resident")
          if (listTrade && !newSession.professional) newSession.professional = emptyListing()
          persist(newSession)
        } catch (error) {
          return error instanceof Error ? error.message : "Registration failed. Please try again."
        }
        return null
      },
      logout() {
        if (session?.authToken) void logoutAccount(session.authToken)
        persist(null)
      },
      async updateHousehold(input) {
        if (!session) return "Sign in to update your account."
        try {
          await updateResidentAccount(session.authToken, {
            name: input.name,
            phone: input.phone,
            area: input.area,
          })
          const account = await getCurrentAccount(session.authToken)
          persist({
            ...sessionFromAccount(account, session.authToken, session.activeView),
            photo: account.photo ?? input.photo,
          })
          return null
        } catch (error) {
          return error instanceof Error ? error.message : "Could not update your account."
        }
      },
      async updateProfessional(listing, status) {
        if (!session) return "Sign in to update your professional profile."
        try {
          await updateProfessionalAccount(session.authToken, {
            profession: listing.profession,
            category: CATEGORIES.find((category) => category.id === listing.categoryId)?.name ?? "",
            bio: listing.bio,
            phone: listing.phone,
            telegram: listing.telegram,
            services: listing.services.map(({ name, description }) => ({ name, description })),
            areas: listing.areas.map((name, index) => ({ name, isPrimary: index === 0 })),
            status,
          })
          const account = await getCurrentAccount(session.authToken)
          const savedListing = listingFromAccount(account)
          persist({
            ...sessionFromAccount(account, session.authToken, session.activeView),
            professional: savedListing
              ? { ...savedListing, photo: account.professional?.photo ?? listing.photo }
              : listing,
          })
          return null
        } catch (error) {
          return error instanceof Error ? error.message : "Could not update your professional profile."
        }
      },
      enableProfessional() {
        if (!session) return
        if (session.professional) return
        persist({
          ...session,
          professional: emptyListing(session.photo),
          activeView: "professional",
        })
      },
      setActiveView(view) {
        if (!session) return
        persist({ ...session, activeView: view })
      },
    }),
    [session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider")
  return ctx
}
