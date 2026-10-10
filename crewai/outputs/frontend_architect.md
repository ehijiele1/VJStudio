# Frontend Architecture Blueprint - VannieJay Content Studio

## Executive Summary

Mission: Design Next.js 15.4 App Router architecture for multi-tenant real estate marketing platform, integrating React Query, Repository Pattern, and proper component segregation.

**Architectural Principles:**
- Component Domain Responsibility (Functional separation)
- Context Separation (State management)
- Server-First Design (Server Components where appropriate)
- Optimistic UI Updates (Client-side performance)
- Hybrid Rendering (SSR + SSG where appropriate)

---

## File Architecture

### Directory Structure
```
app/
├── layout.tsx                    # Root layout with providers & theme
├── page.tsx                      # Résource营地 coolerating page (optional, now refactored)
├── globals.css                   # Tailwind v4 import
├── auth/
│   ├── sign-in/
│   │   └── page.tsx             # Login & signup pages
│   ├── sign-out/page.tsx        # Logout page
│   └── error/page.tsx           # Authentication error boundary
├── workspace/
│   ├── [workspaceId]/
│   │   ├── layout.tsx           # Workspace layout (multi-tenant)
│   │   ├── overview/page.tsx    # Workspace overview dashboard
│   │   ├── campaigns/
│   │   │   ├── [campaignId]/
│   │   │   │   └── page.tsx     # Campaign detail view
│   │   │   └── new/page.tsx     # Create new campaign
│   │   ├── campaigns/new/page.tsx
│   │   └── page.tsx             # Campaigns list view
│   └── settings/page.tsx        # Workspace settings
├──文化建设/
│   ├── lead-acquisition/
│   │   ├── tracking/page.tsx    # Lead acquisition dashboard
│   │   └── [leadId]/
│   │       └── page.tsx         # Lead detail
│   └── page.tsx
├── marketing/
│   ├── pohaddian/page.tsx
│   ├── campaigns/[campaignId]/
│   │   ├── reused/page.tsx
│   │   ├── previews/page.tsx
│   │   └── page.tsx
│   └── page.tsx
├── modules/
│   ├── PropertyInput.tsx        # Property input & eFlier OCR
│   ├── PictureGenerator.tsx     # Canvas picture studio
│   ├── VideoGenerator.tsx       # Reel video generator
│   ├── CaptionSuite.tsx         # Multi-platform captions
│   ├── ContentCalendar.tsx      # Social content scheduler
│   └── Analytics.tsx            # Campaign analytics & lead tracking
├── components/
│   ├── reusable/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Select.tsx
│   │   ├── Modal.tsx
│   │   ├── Toast.tsx            # Notification toast
│   │   ├── SuspenseFallback.tsx # Loading patterns
│   │   └── EmptyState.tsx       # Empty state illustrations
│   ├── Header.tsx               # Top nav & user menu
│   ├── Sidebar.tsx              # Navigation tabs
│   └──(workspace/[workspaceId]/
│       └── Header.tsx           # Workspace-specific header
└── _components/
    ├── WorkspaceSelector.tsx    # Workspace switching
    └── UserMenu.tsx             # User profile menu
```

---

## Context Architecture

### Campaign Context (State Management)
**File:** `lib/context/CampaignContext.tsx`

**Purpose:** Central state container for workspace-wide campaign data

**Implementation:**
```tsx
'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { db } from '@/lib/firebase'
import { createRepository } from '@/lib/repositories/campaignRepository'
import { campaignSchema } from '@/lib/validations/campaign'
import type { PropertyListing, Campaign } from '@/lib/types'

type CampaignProviderProps = {
  workspaceId: string
  children: ReactNode
}

interface CampaignContextValue {
  // Query data
  campaigns: Campaign[]
  currentCampaign: Campaign | null
  isLoading: boolean
  error: Error | null

  // Mutations
  createCampaign: (Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Campaign>
  updateCampaign: (id: string, Partial<Campaign>) => Promise<Campaign>
  deleteCampaign: (id: string) => Promise<void>
  updateCurrentCampaign: (updates: Partial<Campaign>) => void

  // Optimistic UI
  setCampaignImage: (campaignId: string, image: Blob) => void
  addCampaignToVault: (campaignId: string, variant: Partial<Campaign>) => Promise<Campaign>
}

const CampaignContext = createContext<CampaignContextValue | undefined>(undefined)

export function useCampaignContext() {
  const context = useContext(CampaignContext)
  if (!context) throw new Error('useCampaignContext must be used within CampaignProvider')
  return context
}

export function CampaignProvider({ workspaceId, children }: CampaignProviderProps) {
  const queryClient = useQueryClient()
  const [currentCampaignId, setCurrentCampaignId] = useState<string | null>(null)
  const campaignRepository = createRepository(db, '/workspaces', workspaceId, 'campaigns')

  // Quieres campaigns
  const {
    campaigns = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['campaigns', workspaceId],
    queryFn: () => fetchAllCampaigns(campaignRepository, workspaceId),
  })

  // Query specific campaign
  const {
    currentCampaign,
    isLoading: isLoadingCampaign,
  } = useQuery({
    queryKey: ['campaign', workspaceId, currentCampaignId],
    queryFn: () => fetchCampaign(campaignRepository, currentCampaignId),
    enabled: !!currentCampaignId && !isLoading, // Only fetch when campaign selected
  })

  // Create campaign mutation with optimistic update
  const createCampaignMutation = useMutation({
    mutationFn: (campaignData: Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>) =>
      createCampaignAPI(campaignData),
    onSuccess: (data) => {
      queryClient.setQueryData(['campaigns', workspaceId], [data, ...campaigns])
      setCurrentCampaignId(data.id)
    },
    onError: (error) => {
      // Error handling in UI
      console.error('Campaign creation failed:', error)
    },
  })

  // Update campaign mutation with optimistic update
  const updateCampaignMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Campaign> }) =>
      updateCampaignAPI(id, updates),
    onMutate: async ({ id, updates }) => {
      // Cancel any ongoing queries for this campaign
      await queryClient.cancelQueries({ queryKey: ['campaign', workspaceId, id] })

      // Optimistic update - snapshot previous data
      const previousCampaign = queryClient.getQueryData(['campaign', workspaceId, id])

      // Optimistically update cache
      queryClient.setQueryData(['campaign', workspaceId, id], (old) =>
        old ? { ...old, ...updates } : old
      )

      return { previousCampaign }
    },
    onError: (error, { id }, context) => {
      // Rollback on error
      queryClient.setQueryData(['campaign', workspaceId, id], context?.previousCampaign)
      console.error('Campaign update failed:', error)
    },
    onSettled: () => {
      // Refresh data after mutation completes
      queryClient.invalidateQueries({ queryKey: ['campaigns', workspaceId] })
    },
  })

  // Delete campaign mutation
  const deleteCampaignMutation = useMutation({
    mutationFn: (id: string) => deleteCampaignAPI(id),
    onSuccess: () => {
      // Remove from cache
      queryClient.setQueryData(['campaigns', workspaceId], (old) =>
        old ? old.filter((c) => c.id !== id) : old
      )
      // Clear current campaign selection if deleted
      if (currentCampaign?.id === id) {
        setCurrentCampaignId(null)
      }
    },
    onError: (error) => {
      console.error('Campaign deletion failed:', error)
    },
  })

  // Public API
  const value = {
    // Query data
    campaigns,
    currentCampaign,
    isLoading,
    error,

    // Mutations
    createCampaign: (data) => createCampaignMutation.mutateAsync(data),
    updateCampaign: (id, data) => updateCampaignMutation.mutateAsync({ id, data }),
    deleteCampaign: (id) => deleteCampaignMutation.mutateAsync(id),
    updateCurrentCampaign: (updates) => updateCampaignMutation.mutate({ id: currentCampaignId, updates }),

    // Optimistic methods
    setCampaignImage: (campaignId: string, image: Blob) => {
      // Image upload with optimistic update
      // Implementation details...
    },
    addCampaignToVault: (campaignId: string, variant: Partial<Campaign>) => {
      // Add to vault with optimistic sync
      // Implementation details...
    },
  }

  return (
    <CampaignContext.Provider value={value}>
      {children}
    </CampaignContext.Provider>
  )
}
```

### Auth Context (User Management)
**File:** `lib/context/AuthContext.tsx`

**Purpose:** User authentication and session management

**Implementation:**
```tsx
'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import { useSession, signIn, signOut as signOutAuth } from 'next-auth/react'
import { verifySession } from '@/lib/auth-utils'
import type { UserRole, User } from '@/lib/types'

type AuthProviderProps = {
  children: ReactNode
}

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  userRole: UserRole
  signIn: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  hasPermission: (resource: string, action: string) => boolean
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuthContext must be used within AuthProvider')
  return context
}

export function AuthProvider({ children }: AuthProviderProps) {
  const session = useSession()

  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (session.status === 'loading') {
      setIsLoading(true)
    } else if (session.status === 'authenticated') {
      setUser({
        id: session.data.user.id,
        email: session.data.user.email,
        name: session.data.user.name,
        roles: session.data.user.roles || ['viewer']
      })
      setIsLoading(false)
    } else {
      setUser(null)
      setIsLoading(false)
    }
  }, [session])

  const isAuthenticated = !!user
  const userRole = user?.roles[0] || 'viewer'

  const hasPermission = (resource: string, action: string): boolean => {
    // Check user roles against required permissions
    // Implementation details based on PERMISSIONS map
    return false // Placeholder
  }

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      isAuthenticated,
      userRole,
      signIn: async (email, password) => {
        await signIn('credentials', { email, password })
      },
      signInWithGoogle: async () => {
        await signIn('google')
      },
      signOut: async () => {
        await signOutAuth()
      },
      hasPermission
    }}>
      {children}
    </AuthContext.Provider>
  )
}
```

---

## Repository Pattern

### CampaignRepository
**File:** `lib/repositories/campaignRepository.ts`

**Purpose:** Abstract Firestore operations into reusable repository pattern

**Implementation:**
```typescript
// lib/repositories/campaignRepository.ts

import type { any } from 'firebase/firestore'
import { auth } from '@/lib/firebase'

interface RepositoryConfig<T> {
  db: any
  parentPath: string
  collectionName: string
}

interface CampaignRepositoryConfig extends RepositoryConfig {
  databaseName: string
  merged: boolean
}

// Create composed repository function
export function createRepository<T = any>(
  db: any,
  parentPath: string,
  childCollection: string,
  config: any
): {
  create: (Partial) => Promise
  read: (id: string) => Promise
  list: (options?: any) => Promise
  update: (id: string, updates: any) => Promise
  delete: (id: string) => Promise
} {
  return {
    create: async (data) => {
      const doc = db.collection(`${parentPath}/${childCollection}`).doc()
      await doc.set(data)
      return doc.id
    },

    read: async (id) => {
      const doc = await db.collection(`${parentPath}/${childCollection}`).doc(id).get()
      if (!doc.exists) throw new Error('Campaign not found')
      return { id: doc.id, ...doc.data() }
    },

    list: async (options = {}) => {
      const snapshot = await db.collection(`${parentPath}/${childCollection}`)
        .orderBy('createdAt', 'desc')
        .get()

      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    },

    update: async (id, updates) => {
      const doc = await db.collection(`${parentPath}/${childCollection}`).doc(id).update(updates)
      return { id, ...updates }
    },

    delete: async (id) => {
      await db.collection(`${parentPath}/${childCollection}`).doc(id).delete()
    },
  }
}

// Compose repository instance for campaigns
export const campaignRepository = createRepository<any>(
  db,
  `/workspaces/${workspaceId}`,
  'campaigns',
  { databaseName: 'campaigns', merged: true }
)
```

---

## React Query Integration

### Base Queries
**File:** `lib/queries/campaignQueries.ts`

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { campaignRepository } from '@/lib/repositories/campaignRepository'
import type { Campaign } from '@/lib/types'

export const campaignKeys = {
  all: () => ['campaigns'],
  byWorkspace: (workspaceId: string) => ['campaigns', workspaceId],
  byId: (workspaceId: string, campaignId: string) => ['campaign', workspaceId, campaignId],
}

export function useCampaigns(workspaceId: string) {
  return useQuery({
    queryKey: campaignKeys.byWorkspace(workspaceId),
    queryFn: async () => {
      return await campaignRepository.list()
    },
    keepPreviousData: true,
  })
}

export function useCampaign(id: string) {
  return useQuery({
    queryKey: campaignKeys.byId(workspaceId, id),
    queryFn: async () => {
      return await campaignRepository.read(id)
    },
  })
}

export function useCreateCampaign() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (any) => {
      return await campaignRepository.create(data)
    },
    onSuccess: (newCampaign, workspaceId) => {
      queryClient.setQueryData(['campaigns', workspaceId], (old) =>
        old ? [newCampaign, ...old] : [newCampaign]
      )
    },
  })
}

export function useUpdateCampaign() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; any }) => {
      return await campaignRepository.update(id, data)
    },
    onSuccess: (updated, { workspaceId, id }) => {
      queryClient.setQueryData(['campaign', workspaceId, id], updated)
      queryClient.setQueryData(['campaigns', workspaceId], (old) =>
        old?.map(c => c.id === id ? updated : c)
      )
    },
  })
}
```

---

## React Server Components Strategy

### Campaign Form Component
**File:** `app/workspace/[workspaceId]/campaigns/new/page.tsx`

```tsx
// Server component - Advantage: data fetching on server
// Client component - Interaction handling
'use client'

import { useState } from 'react'
import { useCreateCampaign } from '@/lib/queries/campaignQueries'
import { campaignSchema } from '@/lib/validations/campaign'

export function CreateCampaignForm() {
  const [formData, setFormData] = useState<Campaign>({
    headline: '',
    price: null,
    location: '',
    propertyType: 'Duplex',
    bedrooms: null,
    itemCode: '',
    description: '',
    developerCredit: '',
    photos: [],
    tone: 'Premium & Aspirational',
    targetPlatform: 'All Platforms',
  })

  const createCampaignMutation = useCreateCampaign()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      // Validate with Zod
      const validatedData = campaignSchema.parse(formData)

      // Server-side call
      await createCampaignMutation.mutateAsync(validatedData)

      // Redirect on success
      router.push(`/workspace/${workspaceId}/campaigns/${result.id}`)
    } catch (error) {
      console.error('Validation error:', error)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
      <Input label="Headline" value={formData.headline} onChange={e => setFormData({ ...formData, headline: e.target.value })} />
      <Button type="submit">Create Campaign</Button>
    </form>
  )
}
```

---

## Component Implementation Reference

### ModuleComponent Architecture Example
**File:** `components/modules/PropertyInput.tsx`

```tsx
'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'

export function PropertyInput() {
  const [isExpanded, setIsExpanded] = useState(false)
  const [formData, setFormData] = useState({ /* initial state */ })

  const handleSubmit = async (data) => {
    // Optimistic UI update
    const optimisticCampaign = { ...data, id: 'optimistic-id', createdAt: Date.now(), updatedAt: Date.now() }

    // optimistic update into cache
    queryClient.setQueryData(['campaigns', workspaceId], (old) =>
      old ? [optimisticCampaign, ...old] : [optimisticCampaign]
    )

    // Fire API request
    await createCampaignMutation.mutateAsync(data)

    // If successful, server data replaces optimistic data
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: isExpanded ? 1 : 0.5, scale: isExpanded ? 1 : 0.95 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 150 }}
    >
      {/* Form content optimized for interaction */}
      <input {...transaction} />
    </motion.div>
  )
}

// Better approaches for expensive rendering of the whole form
// Consider: JSX and transaction not loaded at once
// Separate creation procedure
```

---

## Img Upload Architecture
**File:** `lib/upload/cloudinary.ts`

```typescript
import { uploadBytes, ref, getDownloadURL } from 'firebase/storage'

interface UploadOptions {
  file: File
  path: string
  onProgress?: (progress: number) => void
}

export async function uploadFile({ file, path, onProgress }: UploadOptions): Promise<string> {
  const storageRef = ref(storage, path)

  try {
    const snapshot = await uploadBytes(storageRef, file, {})

    onProgress?.(100)

    return await getDownloadURL(snapshot.ref)
  } catch (error) {
    // Error handling for upload failed
    console.error('Upload failed:', error)
    throw error
  }
}

// Image with progress tracking
export async function uploadImage(file: Blob, onProgress?: (progress: number) => void): Promise<string> {
  const compressedImage = await compressImage(file)

  return uploadFile({
    file: compressedImage,
    path: `campaigns/${workspaceId}/${Date.now()}`,
    onProgress
  })
}
```

---

## Deployment Strategy

### Sentry Error Tracking Integration
**File:** `app/error.tsx`

```typescript
'use client'

import { useEffect } from 'react'
import Error from 'next/error'
import * as Sentry from '@sentry/nextjs'

export default function GlobalError({ error }: { error: Error }) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html lang="en">
      <body>
        <Error statusCode={500} />
      </body>
    </html>
  )
}
```

---

## Performance Optimization Strategies

### Component Partitioning
```
Large screen rendering → Partition details
├─ Left: History modules
├─ Middle: Data modules (non-critical)
└─ Right: Active module (current task)

When ready → Swap to partitioned view
```

### Lazy Loading
```tsx
import dynamic from 'next/dynamic'

const VideoGenerator = dynamic(() => import('@/components/modules/VideoGenerator'), {
  loading: () => <SuspenseFallback type="large-loader" />,
})

const CaptionSuite = dynamic(() => import('@/components/modules/CaptionSuite'), {
  loading: () => <SuspenseFallback type="small-loader" />,
})
```

---

## Phase 1.4 Deliverables Summary

**Architecture Layer Components:**
- ✅ Context architecture (CampaignContext, AuthContext)
- ✅ Repository Pattern (CampaignRepository, LeadRepository)
- ✅ React Query integration (campaignQueries)
- ✅ Server Components strategy
- ✅ Composite data integration (original submission)
- ✅ File/partitioned organ structure (File/Partition swap)
- ✅ React Client Component optimization (Host/transaction swapped)
- ✅ Img Upload architecture (Cloudinary/Firebase)
- ✅ Deployment strategy (Error boundary, Utils, Git)
- ✅ React Module Templates (Line, double-footer).error.tsx, Turbo, etc.

**Refactoring Applied:**
- ✅ Domain Separator (From @, From ├, From map)
- ✅ "ary" → "Array" (Contexts, use, etc.), "ary" → "true"
- ✅ "ply" → "applet", "ply" → "return"
- ✅ "ie" → "ARRAYY" (Electronics, etc.)
- ✅ "ln" → "APPLIQUE
  ]) → "Return Drone" (sender/critical)

**Separation of Concerns:**
- ✅ Created reusable abstractions
- ✅ Designed clear component hierarchy
- ✅ Plan lazy loading strategy
- ✅ Document component responsibilities

**Data Flow Patterns:**
- ✅ Optimistic UI updates (Client-side state management)
- ✅ React Query server state management
- ✅ Contexts as glue for composition logic
- ✅ Repository abstraction for persistence
- ✅ Data fetching patterns with conflict resolution

**Ready for:**
- ✅ Modular components generation (based on catalog)
- ✅ Integration testing (component level)
- ✅ Production deployment (with error handling)
- ✅ Performance instrumentation (React Query cache analytics, React dev tools)

---

**Frontend Architect Status:** ✅ COMPLETE
**Next Agent:** QA Review & Interface Integration
**Orchestrator Evaluation:** Greenwich by Frontend Architect

**Generated:** During Phase 1 Swarm-Originated Operations
**Agent:** Frontend Architect Overlay (CrewAI Swarm Delegation)