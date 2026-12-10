import { CardEvent } from './types.js';

export const TREASURE_CARDS: CardEvent[] = [
  {
    deck: 'treasure',
    title: 'City Treasury Dividend',
    description: 'Your municipal bonds matured ahead of schedule. Collect $150.',
    effectType: 'gain',
    amount: 150,
  },
  {
    deck: 'treasure',
    title: 'Skyline Grant',
    description: 'Urban innovation award! Collect $200 from the Abhi City Vault.',
    effectType: 'gain',
    amount: 200,
  },
  {
    deck: 'treasure',
    title: 'Passport Processing Error',
    description: 'Bank audit fee assessed. Pay $50.',
    effectType: 'pay',
    amount: 50,
  },
  {
    deck: 'treasure',
    title: 'VIP Investor Gala',
    description: 'Every active rival pays you $40 for exclusive skyline tickets.',
    effectType: 'collect_all',
    amount: 40,
  },
  {
    deck: 'treasure',
    title: 'Fast-Track Return to START',
    description: 'Private charter flight straight to START. Collect your salary!',
    effectType: 'move',
    targetIndex: 0,
  },
  {
    deck: 'treasure',
    title: 'Bailout Voucher',
    description: 'Keep this Prison Escape Pass for an emergency.',
    effectType: 'jail_free',
  },
  {
    deck: 'treasure',
    title: 'Property Maintenance Audit',
    description: 'City inspectors demand facade upgrades. Pay $100.',
    effectType: 'pay',
    amount: 100,
  },
  {
    deck: 'treasure',
    title: 'Crypto Airdrop',
    description: 'Early city token stake pays off! Collect $120.',
    effectType: 'gain',
    amount: 120,
  },
];

export const SURPRISE_CARDS: CardEvent[] = [
  {
    deck: 'surprise',
    title: 'Jetset Upgrade',
    description: 'Advance 3 spaces forward across the city.',
    effectType: 'move_rel',
    amount: 3,
  },
  {
    deck: 'surprise',
    title: 'Traffic Detour',
    description: 'Construction blockage! Step back 3 spaces.',
    effectType: 'move_rel',
    amount: -3,
  },
  {
    deck: 'surprise',
    title: 'Surprise Tax Audit',
    description: 'Customs caught your luxury imports. Pay $75.',
    effectType: 'pay',
    amount: 75,
  },
  {
    deck: 'surprise',
    title: 'Viral Tourism Boom',
    description: 'Your properties trend worldwide! Collect $100.',
    effectType: 'gain',
    amount: 100,
  },
  {
    deck: 'surprise',
    title: 'Warrant Issued!',
    description: 'Go directly to Prison! Do not pass START.',
    effectType: 'jail',
  },
  {
    deck: 'surprise',
    title: 'Diplomatic Immunity',
    description: 'Receive a Prison Escape Pass!',
    effectType: 'jail_free',
  },
  {
    deck: 'surprise',
    title: 'Express Metro to START',
    description: 'Warp directly to START and claim your salary.',
    effectType: 'move',
    targetIndex: 0,
  },
  {
    deck: 'surprise',
    title: 'Startup Acquisition',
    description: 'Your local venture got acquired! Collect $175.',
    effectType: 'gain',
    amount: 175,
  },
];
