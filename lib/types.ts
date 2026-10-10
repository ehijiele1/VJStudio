export type PropertyType =
  | "Duplex"
  | "Bungalow"
  | "Terrace"
  | "Land"
  | "Commercial"
  | "Apartment";

export type MessageTone =
  | "Premium & Aspirational"
  | "Urgent Flash Sale"
  | "Investor Focused"
  | "Family Sanctuary";

export type AspectRatio = "1:1" | "4:5" | "9:16" | "16:9";

export type LogoPosition =
  | "Top Left"
  | "Top Center"
  | "Top Right"
  | "Center Left"
  | "Center"
  | "Center Right"
  | "Bottom Left"
  | "Bottom Center"
  | "Bottom Right";

export type LeadStatus = "Inquiry" | "Viewing" | "Negotiation" | "Closed" | "Lost";
export type CampaignStatus = "draft" | "published" | "archived";

export interface PropertyListing {
  id: string;
  headline: string;
  price: string | null;
  location: string | null;
  propertyType: PropertyType;
  bedrooms: string | null;
  itemCode: string | null;
  developerCredit: string;
  description: string;
  photos: string[];
  showPrice: boolean;
  tone: MessageTone;
  targetPlatform: string;
}

export interface PlatformCaptions {
  linkedin: string;
  instagram: string;
  facebook: string;
  whatsappStatus: string;
}

export interface CampaignMarketing {
  captions: PlatformCaptions | null;
  hashtags: string[];
  storyboardScenes: StoryboardScene[];
}

export type PanDirection = "zoom-in" | "zoom-out" | "pan-left" | "pan-right";

export interface StoryboardScene {
  sceneNumber: number;
  imageIndex: number;
  durationSeconds: number;
  panDirection: PanDirection;
  overlayText: string;
  voiceoverNote: string;
}

export interface Campaign extends PropertyListing {
  workspaceId: string;
  status: CampaignStatus;
  extractionSource?: "manual" | "eflier" | "api";
  extractionNote?: string;
  createdById: string;
  updatedById: string;
  createdAt: number;
  updatedAt: number;
  publishedAt?: number;
}

export interface Lead {
  id: string;
  workspaceId: string;
  campaignId?: string;
  listingTitle: string;
  itemCode?: string | null;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  sourcePlatform: string;
  status: LeadStatus;
  estimatedValue?: string;
  notes?: string;
  createdById: string;
  createdAt: number;
  updatedAt: number;
}

export interface VaultSnapshot {
  listing: PropertyListing;
  marketing: CampaignMarketing;
}

export interface VaultVersion {
  version: number;
  snapshot: VaultSnapshot;
  savedBy: string;
  savedAt: number;
}

export interface VaultItem {
  id: string;
  workspaceId: string;
  sourceCampaignId: string | null;
  itemCode: string | null;
  headline: string;
  version: number;
  snapshot: VaultSnapshot;
  versions: VaultVersion[];
  processedAt: number;
  createdById: string;
}

export interface BrandAsset {
  id: string;
  workspaceId: string;
  name: string;
  type: "logo" | "watermark" | "template";
  logoUrl?: string;
  primaryColor?: string;
  accentColor?: string;
  textColor?: string;
  businessName: string;
  createdById: string;
  updatedAt: number;
}

export interface ShareLink {
  id: string;
  workspaceId: string;
  sourceVaultId: string | null;
  itemCode: string | null;
  headline: string;
  token: string;
  createdById: string;
  createdAt: number;
  expiresAt: number;
  status: "active" | "revoked";
}

export interface ShareFeedback {
  id: string;
  workspaceId: string;
  shareLinkId: string;
  decision: "approved" | "request-changes";
  comment: string;
  submittedAt: number;
}

export interface ScheduledPost {
  id: string;
  workspaceId: string;
  date: string;
  platform: string;
  caption: string;
  createdById: string;
  createdAt: number;
}

export interface Workspace {
  id: string;
  name: string;
  ownerId: string;
  businessName: string;
  members: WorkspaceMember[];
  createdAt: number;
  updatedAt: number;
  isActive: boolean;
}

export interface WorkspaceMember {
  userId: string;
  type: UserRole;
  joinedAt: number;
}

export type UserRole = "owner" | "admin" | "contributor" | "viewer";

export interface AppUser {
  id: string;
  email: string;
  name: string | null;
  roles: UserRole[];
}
