import { theme } from '../carnival';

const { colors } = theme;

/**
 * The midway map's midnight palette. Blood reds, bone and grave blacks come
 * from the carnival theme; the night sky, dead grass, paths and other scenery
 * shades only the map uses live here.
 */
export const palette = {
  sky: '#2a1530',
  skyHigh: '#07040c',
  cloud: '#3a2c3f',
  cloudShade: '#241a2a',
  haze: '#2b2433',
  moon: '#f1ead2',
  moonShade: '#cfc4a3',

  grass: '#3b3a26',
  grassDark: '#2e2d1d',
  grassEdge: '#24231a',
  grassLight: '#4a4630',
  path: '#5a4d45',
  pathShade: '#463b35',
  hedge: '#1f2a1c',
  hedgeDark: '#151d13',
  hedgeLight: '#2c3a27',
  shadow: 'rgba(0, 0, 0, 0.45)',

  red: colors.stripeA,
  redShade: '#4e0712',
  cream: colors.bone,
  creamShade: '#a99f88',
  gold: colors.accent,
  goldShade: '#8f1026',
  blue: '#3b2a52',
  blueShade: '#261a38',
  sky2: colors.water,
  pink: '#6b3a5a',
  pinkShade: '#4f2943',
  purple: '#5b2a86',
  wood: colors.wood,
  woodDark: '#241913',
  woodLight: '#54402f',
  board: '#4a372a',
  metal: '#7d7685',
  metalShade: '#57505f',
  ink: colors.background,
  opening: '#120a0c',
  closed: '#3d3545',
  closedShade: '#2c2533',
  white: colors.bone,
  blood: colors.blood,
  fur: '#5a4632',
  furDark: '#3a2c1f',
  fang: '#ffffff',
  eye: '#ffd23f',

  skins: ['#e8e4dc', '#d9d2c7', '#b7c4a5', '#cfc9d6', '#a8b39a'],
  hairs: ['#0b0709', '#1a1220', '#3a0a14', '#2c2c34', '#4a2a5a'],
  shirts: [colors.stripeB, colors.gore, '#2b1a3a', colors.blood, '#1d2a24', colors.surface],
  pants: ['#0b0709', '#1a1220', '#2a1e1a'],
  bunting: [colors.stripeA, colors.bone, colors.surface, colors.blood],
  balloons: [colors.blood, colors.stripeA, '#3b2a52', colors.bone, colors.gore],
} as const;
