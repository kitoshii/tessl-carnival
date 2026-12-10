/**
 * The carnival's colours, fonts and sizes. Games draw with these rather than
 * their own values, so every booth on the midway looks like it belongs.
 */
export const theme = {
  colors: {
    background: '#0b0709',
    surface: '#1e1218',
    text: '#e9dfd6',
    muted: '#8f7f8c',
    accent: '#d41c3a',
    danger: '#ff2a3d',
    stripeA: '#7a0c1e',
    stripeB: '#1a1220',
    water: '#6e0b14',
    wood: '#3b2a22',
    blood: '#8a0303',
    gore: '#4a0008',
    bone: '#d8cfb8',
    poison: '#6fbf3a',
  },
  font: {
    family: '"Luminari", "Papyrus", "Palatino Linotype", "Book Antiqua", Georgia, serif',
    small: 14,
    body: 18,
    title: 32,
  },
  radius: 12,
  canvas: {
    width: 800,
    height: 500,
  },
} as const;

/** Canvas font string, e.g. canvasFont('title') → 'bold 32px "Luminari", …'. */
export function canvasFont(size: 'small' | 'body' | 'title', weight: 'normal' | 'bold' = 'normal') {
  return `${weight} ${theme.font[size]}px ${theme.font.family}`;
}

/** Exposes the theme to CSS as custom properties, e.g. --color-accent. */
export function applyTheme(root: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(theme.colors)) {
    root.style.setProperty(`--color-${name}`, value);
  }
  root.style.setProperty('--font-family', theme.font.family);
  root.style.setProperty('--radius', `${theme.radius}px`);
}
