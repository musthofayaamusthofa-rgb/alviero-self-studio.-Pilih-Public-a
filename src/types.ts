export type PackageCategory =
  | 'graduation'
  | 'graduation-indoor'
  | 'graduation-outdoor'
  | 'pass-foto'
  | 'group'
  | 'family'
  | 'maternity'
  | 'personal'
  | 'prewed'
  | 'couple'
  | 'sewa-studio'
  | 'undangan'
  | 'self-studio'
  | 'birthday';

export interface CategoryInfo {
  id: PackageCategory;
  name: string;
  subPackageCount: number;
  subPackageNote?: string;
  description: string;
  iconName: string;
}

export interface PackageItem {
  id: string;
  name: string;
  category: PackageCategory;
  subCategory?: string; // e.g. "Special", "Normal", "Color Spotlight" for Self Studio
  tag?: string;
  durationMinutes: number;
  selectionTimeMinutes: number;
  includedPeople: number;
  includedPrints: string;
  softFilesIncluded: boolean;
  price: number;
  hasFreePrint?: boolean;
  originalPrice?: number;
  description: string;
  highlights: string[];
  popular?: boolean;
  image: string;
  backdropCount?: number;
  hasOutdoorSession?: boolean;
  indoorPackageId?: string;
  serviceGroup?: 'graduation';
  specificAddOnIds?: string[];
}

export type StudioBranch = 'cabang-1' | 'cabang-2';

export interface BranchInfo {
  id: StudioBranch;
  name: string;
  shortName: string;
  tagline: string;
  address: string;
  badge: string;
  description: string;
  highlights: string[];
  icon: string;
  mapsUrl?: string;
  reviewUrl?: string;
  whatsappNumber: string;
  whatsappDisplay: string;
}

export interface BackgroundOption {
  id: string;
  name: string;
  category: 'spotlight-special' | 'spotlight-normal' | 'solid-color' | string;
  hex: string;
  colorClass?: string;
  secondaryHex?: string;
  description: string;
  previewImage: string;
  previewImages?: string[];
  applicableTo?: ('self-studio' | 'pro-studio')[];
  applicableBranches?: StudioBranch[];
  active?: boolean;
  incompatibleWith?: string[];
  dimensionP?: string;
  dimensionT?: string;
  dimensionL?: string;
  dimensionUnit?: string;
  dimensionLabel?: string;
}

export interface BackgroundConflictRule {
  id: string;
  branch?: StudioBranch | 'all';
  backgroundIdA: string;
  backgroundIdB: string;
  scope: 'both' | 'session' | 'slot';
  reason?: string;
  active?: boolean;
}

export type BackdropOption = BackgroundOption;

export interface FrameTemplate {
  id: string;
  name: string;
  gridType: '4-cut' | '6-cut' | 'polaroid' | 'wide-angle';
  description: string;
  aspectRatio: string;
  previewImage: string;
}

export interface AddOnOption {
  id: string;
  name: string;
  price: number;
  unit: string;
  description: string;
  category: 'selfstudio' | 'pass-foto' | 'person' | 'print' | 'frame' | 'file' | 'prop' | string;
  isSelfStudioOnly?: boolean;
  applicableCategories?: string[];
  applicableBranches?: string[];
  active?: boolean;
}

export interface PricelistSheet {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  imageUrl: string;
  galleryImages?: string[];
  aspectRatio: string;
  description: string;
  relatedPackageIds: string[];
}

export interface BookingFormData {
  packageId: string;
  backgroundId?: string;
  backdropId?: string;
  frameTemplateId: string;
  selectedAddOns: { [addOnId: string]: number }; // addOnId -> quantity
  date: string;
  timeSlot: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  notes?: string;
}

export interface ReviewItem {
  id: string;
  name: string;
  rating: number;
  date: string;
  comment: string;
  avatar: string;
  packageName: string;
}
