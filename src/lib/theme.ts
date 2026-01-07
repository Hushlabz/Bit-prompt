import type { ThemeSettings } from './store';

// Predefined accent colors
export const ACCENT_COLORS = [
  { name: 'Mint', value: '#00d4aa' },
  { name: 'Electric Blue', value: '#0088ff' },
  { name: 'Purple', value: '#8b5cf6' },
  { name: 'Coral', value: '#ff6b6b' },
  { name: 'Gold', value: '#fbbf24' },
  { name: 'Pink', value: '#ec4899' },
];

// Predefined background colors
export const BACKGROUND_COLORS = [
  { name: 'Deep Space', value: '#0a0a0f' },
  { name: 'Midnight', value: '#0f0f1a' },
  { name: 'Charcoal', value: '#1a1a24' },
  { name: 'Dark Slate', value: '#1e1e2e' },
  { name: 'Obsidian', value: '#121218' },
];

// Text size mappings
export const TEXT_SIZES = {
  small: {
    body: 14,
    title: 18,
    heading: 24,
    subtext: 12,
  },
  medium: {
    body: 16,
    title: 20,
    heading: 28,
    subtext: 14,
  },
  large: {
    body: 18,
    title: 24,
    heading: 32,
    subtext: 16,
  },
};

// Line spacing mappings
export const LINE_SPACING = {
  compact: 1.3,
  comfortable: 1.6,
  relaxed: 1.9,
};

// Get computed styles from theme settings
export function getThemeStyles(settings: ThemeSettings) {
  const sizes = TEXT_SIZES[settings.textSize];
  const lineHeight = LINE_SPACING[settings.lineSpacing];

  return {
    backgroundColor: settings.backgroundColor,
    accentColor: settings.accentColor,
    textSizes: sizes,
    lineHeight,
    // Computed colors
    surfaceColor: lightenColor(settings.backgroundColor, 8),
    borderColor: lightenColor(settings.backgroundColor, 15),
    textPrimary: '#ffffff',
    textSecondary: '#a0a0a0',
    textMuted: '#666666',
  };
}

// Utility to lighten a hex color
function lightenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = ((num >> 8) & 0x00ff) + amt;
  const B = (num & 0x0000ff) + amt;
  return (
    '#' +
    (
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    )
      .toString(16)
      .slice(1)
  );
}

// Format relative time
export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Format number with abbreviation
export function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}
