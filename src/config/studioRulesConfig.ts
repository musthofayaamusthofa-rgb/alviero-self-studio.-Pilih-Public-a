import { StudioBranch } from '../types';

export interface RulePackageMatcher {
  id: string;
  name: string;
  aliases: string[];
}

export interface RuleBackgroundMatcher {
  id: string;
  name: string;
  canonicalKey: string;
  keywords: string[];
}

export interface SharedFloorBlockingRule {
  id: string;
  studioId: StudioBranch;
  studioLabel: string;
  /**
   * Master switch untuk fitur Pembatasan Background & Room-Blocking Dinamis Studio 2 (Dinoyo).
   * Ubah ke `false` (atau matikan lewat 1-klik toggle di Dashboard /adminsalto)
   * jika Studio 2 sudah pindah ke lokasi yang lebih luas agar seluruh aturan kembali normal.
   */
  enableSharedFloorBlocking: boolean;
  restrictedPackages: RulePackageMatcher[];
  allowedBackgrounds: RuleBackgroundMatcher[];
  blockedBackgrounds: RuleBackgroundMatcher[];
  blockedCategories: string[];
  excludedBackgrounds: RuleBackgroundMatcher[];
  restrictionReason: string;
  direction1Reason: string;
  direction2Reason: string;
}

/**
 * Konfigurasi terpusat aturan lantai bersama (Shared Floor Blocking) Studio 2 (Dinoyo).
 * Tidak di-hardcode di komponen UI agar mudah dimodifikasi atau dimatikan kapan saja.
 */
export const STUDIO_SHARED_FLOOR_RULE_DEFAULT: SharedFloorBlockingRule = {
  id: 'studio-2-group-3-4-shared-floor',
  studioId: 'cabang-2',
  studioLabel: 'Studio 2 (Dinoyo)',
  enableSharedFloorBlocking: true,
  restrictedPackages: [
    {
      id: 'group-royal-ensemble',
      name: 'Royal Ensemble',
      aliases: ['group 3', 'paket 3 group', 'foto group paket 3', 'royal ensemble']
    },
    {
      id: 'group-imperial-union',
      name: 'Imperial Union',
      aliases: ['group 4', 'paket 4 group', 'foto group paket 4', 'imperial union']
    }
  ],
  allowedBackgrounds: [
    {
      id: 'c2-putih',
      name: 'List White Panel',
      canonicalKey: 'putih',
      keywords: ['list white panel', 'c2-putih', 'putih', 'white panel']
    }
  ],
  blockedBackgrounds: [
    {
      id: 'c2-coklat-jendela',
      name: 'Classic Brown Window',
      canonicalKey: 'coklat',
      keywords: ['classic brown window', 'c2-coklat-jendela', 'coklat', 'cokelat', 'brown', 'window', 'jendela']
    },
    {
      id: 'c2-tematik-cream',
      name: 'Cozy Cream Corner',
      canonicalKey: 'cream',
      keywords: ['cozy cream corner', 'c2-tematik-cream', 'cream', 'krem', 'cozy']
    },
    {
      id: 'c2-abu',
      name: 'Misty Grey',
      canonicalKey: 'abu',
      keywords: ['misty grey', 'c2-abu', 'abu', 'grey', 'gray', 'misty']
    }
  ],
  blockedCategories: ['selfstudio', 'self-studio', 'self-photo'],
  excludedBackgrounds: [
    {
      id: 'c2-hitam',
      name: 'Black Noir',
      canonicalKey: 'hitam',
      keywords: ['black noir', 'blacknoir', 'c2-hitam', 'hitam', 'black']
    }
  ],
  restrictionReason: 'Khusus Foto Group Paket 3 & 4 di Studio 2 (Dinoyo) hanya menggunakan background List White Panel',
  direction1Reason: 'Area lantai Studio 2 sedang terpakai sesi Foto Group Paket 3/4 (hanya Black Noir non-Self yang tersedia)',
  direction2Reason: 'Area lantai Studio 2 sedang terpakai background lain / Self-Photo di jam ini'
};

/**
 * Mengambil aturan Shared Floor Blocking yang aktif untuk cabang tertentu.
 * Memprioritaskan override toggle dari Dashboard Admin (`studioConfig.sharedFloorBlocking`),
 * dan mengembalikan `null` jika dinonaktifkan atau bukan Studio 2 (sehingga Studio 1 & Outdoor tidak terpengaruh).
 */
export function resolveActiveSharedFloorRule(
  studioConfig: any,
  branch: StudioBranch | string
): SharedFloorBlockingRule | null {
  const base = STUDIO_SHARED_FLOOR_RULE_DEFAULT;
  if (String(branch || '').toLowerCase() !== base.studioId) {
    return null;
  }
  const cfgOverride = studioConfig?.sharedFloorBlocking;
  const isEnabled =
    cfgOverride && typeof cfgOverride.enableSharedFloorBlocking === 'boolean'
      ? cfgOverride.enableSharedFloorBlocking
      : base.enableSharedFloorBlocking;

  if (!isEnabled) {
    return null;
  }

  return {
    ...base,
    enableSharedFloorBlocking: true
  };
}

/**
 * Mengecek apakah paket yang dipilih termasuk Foto Group Paket 3 atau Paket 4.
 * Foto Group Paket 1 (`Friendly Frame`) & Paket 2 (`Signature Squad`) tidak termasuk dan tetap bebas.
 */
export function isRestrictedSharedFloorPackage(
  rule: SharedFloorBlockingRule | null,
  pkg?: { id?: string; name?: string; subtitle?: string } | string | null
): boolean {
  if (!rule || !rule.enableSharedFloorBlocking || !pkg) return false;
  const rawId = typeof pkg === 'string' ? pkg : String(pkg.id || '');
  const rawName = typeof pkg === 'string' ? pkg : String(pkg.name || '');
  const rawSub = typeof pkg === 'string' ? '' : String(pkg.subtitle || '');

  const idLower = rawId.trim().toLowerCase();
  const nameLower = rawName.trim().toLowerCase();
  const subLower = rawSub.trim().toLowerCase();

  return rule.restrictedPackages.some((rp) => {
    if (idLower && idLower === rp.id.toLowerCase()) return true;
    if (nameLower && nameLower.includes(rp.name.toLowerCase())) return true;
    return rp.aliases.some((alias) => {
      const a = alias.toLowerCase();
      return nameLower.includes(a) || subLower === a || idLower.includes(a);
    });
  });
}

function matchesBackgroundMatcher(
  matcher: RuleBackgroundMatcher,
  candidate: { id?: string; name?: string; canonicalKey?: string } | string
): boolean {
  const idLower = typeof candidate === 'string' ? candidate.toLowerCase() : String(candidate?.id || '').toLowerCase();
  const nameLower = typeof candidate === 'string' ? candidate.toLowerCase() : String(candidate?.name || '').toLowerCase();
  const keyLower = typeof candidate === 'string' ? '' : String(candidate?.canonicalKey || '').toLowerCase();

  if (idLower && idLower === matcher.id.toLowerCase()) return true;
  if (keyLower && keyLower === matcher.canonicalKey.toLowerCase()) return true;
  if (nameLower && nameLower.includes(matcher.name.toLowerCase())) return true;
  return matcher.keywords.some((kw) => {
    const k = kw.toLowerCase();
    return nameLower.includes(k) || idLower.includes(k);
  });
}

export function isAllowedBackdropForRestrictedPackage(
  rule: SharedFloorBlockingRule | null,
  candidate: { id?: string; name?: string; canonicalKey?: string } | string
): boolean {
  if (!rule || !rule.enableSharedFloorBlocking) return true;
  return rule.allowedBackgrounds.some((m) => matchesBackgroundMatcher(m, candidate));
}

export function isExcludedBackdropFromSharedFloor(
  rule: SharedFloorBlockingRule | null,
  candidate: { id?: string; name?: string; canonicalKey?: string } | string
): boolean {
  if (!rule || !rule.enableSharedFloorBlocking) return false;
  return rule.excludedBackgrounds.some((m) => matchesBackgroundMatcher(m, candidate));
}

export function matchBlockedSharedFloorBackdropName(
  rule: SharedFloorBlockingRule | null,
  rawBackdropText: string
): string | null {
  if (!rule || !rule.enableSharedFloorBlocking) return null;
  const lower = String(rawBackdropText || '').toLowerCase().trim();
  if (!lower || lower === '-' || lower.includes('pass foto') || lower.includes('passfoto')) return null;

  // Cek apakah termasuk salah satu blockedBackgrounds (Classic Brown Window, Cozy Cream Corner, Misty Grey)
  for (const matcher of rule.blockedBackgrounds) {
    if (matchesBackgroundMatcher(matcher, lower)) {
      return matcher.name;
    }
  }
  // Cek apakah termasuk latar Self-Photo
  if (lower.includes('self') || lower.includes('biru') || lower.includes('blue')) {
    return 'Self-Photo';
  }
  return null;
}

export function isAllowedBackdropOccupiedInText(
  rule: SharedFloorBlockingRule | null,
  rawBackdropText: string
): boolean {
  if (!rule || !rule.enableSharedFloorBlocking) return false;
  const lower = String(rawBackdropText || '').toLowerCase().trim();
  if (!lower || lower === '-' || lower.includes('pass foto') || lower.includes('passfoto')) return false;
  return rule.allowedBackgrounds.some((m) => matchesBackgroundMatcher(m, lower));
}

/**
 * Evaluasi Arah 2 (Reverse Check):
 * Saat klien memilih Foto Group Paket 3 atau 4 di Studio 2, cek apakah ada slot yang sudah dipakai oleh:
 * - Classic Brown Window, Cozy Cream Corner, Misty Grey
 * - Semua kategori Self-Photo
 * - Atau List White Panel sendiri (karena area lantai tidak dapat dipakai bersama)
 * Pengecualian: Jika yang terisi HANYA Black Noir (paket non-self), maka TETAP TERSEDIA.
 */
export function evaluateGroup34ReverseSlotAvailability(params: {
  rule: SharedFloorBlockingRule | null;
  occupiedSlots: string[];
  slotBackdrops: Record<string, string[]>;
  slotSelfStudioBookings: Record<string, number>;
}): { isAvailable: boolean; reason?: string; conflictingLabels: string[] } {
  const { rule, occupiedSlots, slotBackdrops, slotSelfStudioBookings } = params;
  if (!rule || !rule.enableSharedFloorBlocking) {
    return { isAvailable: true, conflictingLabels: [] };
  }

  const foundConflicts = new Set<string>();
  let firstConflictSlot = '';

  for (const s of occupiedSlots) {
    if ((slotSelfStudioBookings[s] || 0) > 0) {
      foundConflicts.add('Self-Photo');
      if (!firstConflictSlot) firstConflictSlot = s;
    }
    const bds = slotBackdrops[s] || [];
    for (const rawBd of bds) {
      const blockedMatch = matchBlockedSharedFloorBackdropName(rule, rawBd);
      if (blockedMatch) {
        foundConflicts.add(blockedMatch);
        if (!firstConflictSlot) firstConflictSlot = s;
        continue;
      }
      if (isAllowedBackdropOccupiedInText(rule, rawBd)) {
        foundConflicts.add(rule.allowedBackgrounds[0]?.name || 'List White Panel');
        if (!firstConflictSlot) firstConflictSlot = s;
      }
    }
  }

  if (foundConflicts.size > 0) {
    const labels = Array.from(foundConflicts);
    return {
      isAvailable: false,
      conflictingLabels: labels,
      reason: `Foto Group Paket 3/4 tidak tersedia pada slot ${firstConflictSlot} (${labels.join(', ')} sedang terpakai)`
    };
  }

  return { isAvailable: true, conflictingLabels: [] };
}

/**
 * Evaluasi Arah 1 (Forward Check):
 * Jika di salah satu slot dalam `occupiedSlots` sudah ada booking Foto Group Paket 3 atau 4 di Studio 2:
 * - Self-Photo: TERBLOKIR
 * - Classic Brown Window, Cozy Cream Corner, Misty Grey, List White Panel: TERBLOKIR
 * - Black Noir (untuk paket non-Self): TETAP TERBUKA
 */
export function evaluateBlockedByGroup34AtSlots(params: {
  rule: SharedFloorBlockingRule | null;
  occupiedSlots: string[];
  slotSharedFloorGroupBookings: Record<string, number>;
  isSelfStudio: boolean;
  candidateBackdrop?: { id?: string; name?: string; canonicalKey?: string } | null;
}): { isAvailable: boolean; reason?: string } {
  const { rule, occupiedSlots, slotSharedFloorGroupBookings, isSelfStudio, candidateBackdrop } = params;
  if (!rule || !rule.enableSharedFloorBlocking) {
    return { isAvailable: true };
  }

  const conflictingSlot = occupiedSlots.find((s) => (slotSharedFloorGroupBookings[s] || 0) > 0);
  if (!conflictingSlot) {
    return { isAvailable: true };
  }

  // Semua kategori Self-Photo diblokir saat ada Group 3/4
  if (isSelfStudio) {
    return {
      isAvailable: false,
      reason: `Self-Photo tidak tersedia di slot ${conflictingSlot} karena area lantai sedang digunakan sesi Foto Group Paket 3/4`
    };
  }

  // Jika sedang mengecek backdrop spesifik:
  if (candidateBackdrop) {
    // Pengecualian: Black Noir tetap TERBUKA untuk paket non-Self
    if (isExcludedBackdropFromSharedFloor(rule, candidateBackdrop)) {
      return { isAvailable: true };
    }
    // Blocked backgrounds (Classic Brown Window, Cozy Cream Corner, Misty Grey) & List White Panel diblokir
    const isBlocked =
      rule.blockedBackgrounds.some((m) => matchesBackgroundMatcher(m, candidateBackdrop)) ||
      rule.allowedBackgrounds.some((m) => matchesBackgroundMatcher(m, candidateBackdrop));
    if (isBlocked) {
      return {
        isAvailable: false,
        reason: `Tidak tersedia di slot ${conflictingSlot} — ${rule.direction1Reason}`
      };
    }
  }

  return { isAvailable: true };
}
