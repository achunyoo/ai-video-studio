export const FPS = 30;

export const tokens = {
  bg: '#F1EDE2',
  panel: '#FAF7EF',
  ink: '#14181F',
  muted: '#6B7280',
  accent: '#2F6F9F',
  warn: '#D99B3C',
  danger: '#C0392B',
  green: '#3E7C59',
  rule: '#D8D1C2',
  font: 'Microsoft YaHei, sans-serif',
  spring: {
    damping: 16,
    mass: 0.7,
    stiffness: 180,
  },
};

export type CastMember = {
  id: string;
  name: string;
  role?: string;
  coat: string;
  hair: string;
};

const fallbackCast: CastMember = {
  id: 'lead',
  name: '',
  coat: '#3A414B',
  hair: 'short',
};

export const cast: CastMember[] = [fallbackCast];

export const byId = (id: string): CastMember => cast.find((member) => member.id === id) ?? {...fallbackCast, id};

export const actAccent: Record<number, string> = {
  1: tokens.accent,
  2: tokens.warn,
  3: '#4E5A66',
  4: tokens.danger,
  5: tokens.accent,
};

export const s = (seconds: number) => Math.round(seconds * FPS);
