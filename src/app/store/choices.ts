/* Choices offered on the input screen. */

export type Choice = readonly [value: string, label: string];

export const GARMENTS = [
  {
    id: 'sveter',
    name: 'Sveter',
    icon: 'M14 7 5 12 2 30l5 1 3-13v16h20V18l3 13 5-1-3-18-9-5c-2 4-10 4-12 0Z',
  },
  {
    id: 'kardigan',
    name: 'Rozopínací sveter',
    icon: 'M14 7 5 12 2 30l5 1 3-13v16h9V17L14 7Zm12 0 9 5 3 18-5 1-3-13v16h-9V17l5-10Z',
  },
  {
    id: 'vesta',
    name: 'Vesta',
    icon: 'M14 6 9 9c2 5 1 8-1 10v15h24V19c-2-2-3-5-1-10l-5-3c-1 7-4 10-6 12-2-2-5-5-6-12Z',
  },
  {
    id: 'saty',
    name: 'Šaty a tunika',
    icon: 'M13 4h3c0 4 8 4 8 0h3l4 8-4 2c-1 3-1 5 0 7l6 15H7l6-15c1-2 1-4 0-7l-4-2Z',
  },
  {
    id: 'sukna',
    name: 'Sukňa',
    icon: 'M13 7h14v4H13ZM12.5 12.5h15L35 34H5Z',
  },
  {
    id: 'nohavice',
    name: 'Nohavice',
    icon: 'M11 4h18l3 32h-8l-4-20-4 20H8Z',
  },
  {
    id: 'plavky',
    name: 'Plavky',
    icon: 'M11 4h3c0 8 12 8 12 0h3c-1 6 0 9 1 12-2 5-1 8 1 12-5 1-8 4-9 9h-4c-1-5-4-8-9-9 2-4 3-7 1-12 1-3 2-6 1-12Z',
  },
  {
    id: 'ciapka',
    name: 'Čiapka',
    icon: 'M7 24C7 13 13 9 20 9s13 4 13 15ZM5 25.5h30V33H5ZM20 2.5a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4Z',
  },
  {
    id: 'klobuk',
    name: 'Klobúk',
    icon: 'M12 23c0-10 2-15 8-15s8 5 8 15c5 .5 9 2 10 4-6 6-30 6-36 0 1-2 5-3.5 10-4Z',
  },
  {
    id: 'siltovka',
    name: 'Šiltovka',
    icon: 'M5 25C5 14 11 9 19 9c9 0 13 6 13 14 4 1 6 3 6 6-6-2-12-3-18-2.5-5 .5-10 .5-15-1.5Z',
  },
  {
    id: 'sal',
    name: 'Šál',
    icon: 'M11 5c5 5 13 5 18 0l3 5c-2 3-5 4.5-7 5l3 20h-8l-2-19c-5 0-9-3-11-6Z',
  },
  {
    id: 'satka',
    name: 'Šatka',
    icon: 'M2 9c12 5 24 5 36 0L22.5 32c-1.3 2-3.7 2-5 0Z',
  },
  {
    id: 'rukavice',
    name: 'Prstové rukavice',
    icon: 'M11 19v-9a2 2 0 0 1 4 0v8h1V7a2 2 0 0 1 4 0v11h1V8a2 2 0 0 1 4 0v10h1v-7a2 2 0 0 1 4 0v14c0 3-2 5-3 6v4H14v-4c-2-2-3-3-5-7l-3-5c-1-2 2-4 4-2Z',
  },
  {
    id: 'palciaky',
    name: 'Palčiaky',
    icon: 'M11 19v-6c0-9 19-9 19 1v11c0 3-2 5-3 6v4H14v-4c-2-2-3-3-5-7l-3-5c-1-2 2-4 4-2Z',
  },
  {
    id: 'bezprste',
    name: 'Rukavice bez prstov',
    icon: 'M11 19v-8h19v14c0 3-2 5-3 6v4H14v-4c-2-2-3-3-5-7l-2.5-4.5L10 16Z',
  },
  {
    id: 'ponozky',
    name: 'Ponožky',
    icon: 'M13 4h12v16l7 5c5 4 1 10-4 9l-12-5c-3-2-3-5-3-8Z',
  },
  {
    id: 'taska',
    name: 'Taška, kabelka',
    icon: 'M12 15v-3a8 8 0 0 1 16 0v3h-3v-3a5 5 0 0 0-10 0v3ZM6 16.5h28L36 36H4Z',
  },
];

export const GROUPS: Choice[] = [
  ['d', 'Dámske'],
  ['p', 'Pánske'],
  ['k', 'Detské'],
  ['v', 'Vlastné miery'],
];
export const COLORS: Choice[] = [
  ['#b3194a', 'malinová'],
  ['#d9879f', 'ružová'],
  ['#ece4d4', 'smotanová'],
  ['#c7952f', 'horčicová'],
  ['#6f8f4e', 'machová'],
  ['#1f7a86', 'petrolejová'],
  ['#2f4a86', 'modrá'],
  ['#8d939a', 'sivá'],
  ['#2b2d31', 'čierna'],
];
