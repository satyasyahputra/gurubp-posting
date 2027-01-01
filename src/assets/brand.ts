import defaultLogoSrc from './default-logo.png';
import logoBeySrc from './logo-bey.png';
import logoBeyMeta from './logo-bey.json';

import laugh from './mascots/laugh.png';
import glasses from './mascots/glasses.png';
import think from './mascots/think.png';
import angry from './mascots/angry.png';
import dizzy from './mascots/dizzy.png';
import bstn from './mascots/bstn.png';
import face from './mascots/face.png';

import argonaut from './sponsors/argonaut.png';
import jbcustom from './sponsors/jbcustom.png';
import bikyu from './sponsors/bikyu.png';
import royalhobby from './sponsors/royalhobby.png';
import cxp from './sponsors/cxp.png';
import otobento from './sponsors/otobento.png';
import bopan from './sponsors/bopan.png';

export const DEFAULT_LOGO_SRC: string = defaultLogoSrc;

export const LOGO_BEY_META = {
  src: logoBeySrc as string,
  x: logoBeyMeta.x,
  y: logoBeyMeta.y,
  w: logoBeyMeta.w,
  h: logoBeyMeta.h,
} as const;

export const MASCOT_SRCS = {
  laugh,
  glasses,
  think,
  angry,
  dizzy,
  bstn,
  face,
} as const;

export const MASCOT_OPTIONS = [
  ['laugh', 'Tertawa'],
  ['glasses', 'Tenang'],
  ['think', 'Berpikir'],
  ['angry', 'Tegas'],
  ['dizzy', 'Pusing'],
  ['bstn', 'BSTN'],
] as const;

export type MascotId = (typeof MASCOT_OPTIONS)[number][0];

export const defaultMascot = (i: number): MascotId => MASCOT_OPTIONS[i % 4][0];

export const BUILTIN_SPONSOR_SRCS = {
  argonaut,
  jbcustom,
  bikyu,
  royalhobby,
  cxp,
  otobento,
  bopan,
} as const;

export type BuiltinSponsorId = keyof typeof BUILTIN_SPONSOR_SRCS;

export const BUILTIN_SPONSOR_IDS: readonly BuiltinSponsorId[] = [
  'argonaut',
  'jbcustom',
  'bikyu',
  'royalhobby',
  'cxp',
  'otobento',
  'bopan',
];

export const SPONSOR_NAMES: Record<BuiltinSponsorId, string> = {
  argonaut: '@argonaut.ya',
  jbcustom: '@jb.custom.figure',
  bikyu: '@bikyutoys',
  royalhobby: '@royal_hobby2020',
  cxp: '@cxpteam.id',
  otobento: '@OTO_BENTO',
  bopan: '@aryabopan',
};

export function isBuiltinSponsorId(id: string): id is BuiltinSponsorId {
  return Object.hasOwn(BUILTIN_SPONSOR_SRCS, id);
}

export function isMascotId(id: string): id is MascotId {
  return MASCOT_OPTIONS.some(([k]) => k === id);
}
