export interface LevelTier {
  level: number;
  title: string;
  minXp: number;
  nextXp: number | null;
}

export const LEVEL_TIERS: LevelTier[] = [
  { level: 1, title: 'Newbie', minXp: 0, nextXp: 100 },
  { level: 2, title: 'Explorer', minXp: 100, nextXp: 300 },
  { level: 3, title: 'Coder', minXp: 300, nextXp: 600 },
  { level: 4, title: 'Developer', minXp: 600, nextXp: 1000 },
  { level: 5, title: 'Master', minXp: 1000, nextXp: 2000 },
  { level: 6, title: 'Legend', minXp: 2000, nextXp: null },
];

export function getLevelFromXp(xp: number): LevelTier {
  const safeXp = Math.max(0, Math.floor(xp));
  for (let i = LEVEL_TIERS.length - 1; i >= 0; i--) {
    if (safeXp >= LEVEL_TIERS[i].minXp) {
      return LEVEL_TIERS[i];
    }
  }
  return LEVEL_TIERS[0];
}

export function getLevelProgress(xp: number): {
  tier: LevelTier;
  progressPercent: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
} {
  const tier = getLevelFromXp(xp);
  if (tier.nextXp === null) {
    return {
      tier,
      progressPercent: 100,
      xpIntoLevel: xp - tier.minXp,
      xpForNextLevel: 0,
    };
  }
  const span = tier.nextXp - tier.minXp;
  const into = Math.max(0, xp - tier.minXp);
  const pct = Math.min(100, Math.round((into / span) * 100));
  return {
    tier,
    progressPercent: pct,
    xpIntoLevel: into,
    xpForNextLevel: tier.nextXp - xp,
  };
}

export function sanitizeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
