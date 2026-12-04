import { createContext, useContext, useMemo, useState, type ReactNode } from "react"
import { CATEGORIES, PROFESSIONALS, type SubCity } from "../data/catalog"
import type { AccountView, ProfessionalListing, Session } from "./types"
import {
  loginAccount,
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
  updateProfessional: (listing: ProfessionalListing) => Promise<string | null>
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession)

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
          const matchingPro = PROFESSIONALS.find(
            (pro) => `${pro.name.split(" ")[0].toLowerCase()}@hamrfix.et` === account.email.toLowerCase(),
          )
          persist({
            authToken: account.token,
            name: account.fullName,
            email: account.email,
            phone: matchingPro?.phone ?? "",
            area: (matchingPro?.areas[0]?.name as SubCity | undefined) ?? "Bole",
            photo: matchingPro?.photo ?? "",
            activeView: matchingPro ? "professional" : "resident",
            professional: matchingPro ? {
              profession: matchingPro.profession,
              categoryId: matchingPro.categoryId,
              bio: matchingPro.bio,
              phone: matchingPro.phone,
              telegram: matchingPro.telegram,
              photo: matchingPro.photo,
              areas: matchingPro.areas.map((area) => area.name as SubCity),
              services: matchingPro.services,
            } : null,
          })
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
        } catch (error) {
          return error instanceof Error ? error.message : "Registration failed. Please try again."
        }
        persist({
          authToken: account.token,
          name: account.fullName,
          email: account.email,
          phone: "",
          area: "Bole",
          photo: "",
          activeView: listTrade ? "professional" : "resident",
          professional: listTrade ? emptyListing() : null,
        })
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
          persist({ ...session, ...input })
          return null
        } catch (error) {
          return error instanceof Error ? error.message : "Could not update your account."
        }
      },
      async updateProfessional(listing) {
        if (!session) return "Sign in to update your professional profile."
        try {
          await updateProfessionalAccount(session.authToken, {
            profession: listing.profession,
            category: CATEGORIES.find((category) => category.id === listing.categoryId)?.name ?? "",
            bio: listing.bio,
            phone: listing.phone,
            telegram: listing.telegram,
            services: listing.services.map(({ name, description }) => ({ name, description })),
          })
          persist({ ...session, professional: listing, phone: listing.phone || session.phone })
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
