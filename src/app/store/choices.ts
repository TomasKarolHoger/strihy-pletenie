/* Choices offered on the input screen. */
import type { IconName } from '../ui/icons';

export type Choice = readonly [value: string, label: string];

export const GARMENTS: readonly { id: string; name: string; icon: IconName }[] = [
  {
    id: 'sveter',
    name: 'Sveter',
    icon: 'sweater',
  },
  {
    id: 'kardigan',
    name: 'Rozopínací sveter',
    icon: 'clothes-cardigan',
  },
  {
    id: 'vesta',
    name: 'Vesta',
    icon: 'vest',
  },
  {
    id: 'saty',
    name: 'Šaty a tunika',
    icon: 'full-dress-longuette',
  },
  {
    id: 'sukna',
    name: 'Sukňa',
    icon: 'short-skirt',
  },
  {
    id: 'nohavice',
    name: 'Nohavice',
    icon: 'clothes-pants',
  },
  {
    id: 'plavky',
    name: 'Plavky',
    icon: 'swimsuit',
  },
  {
    id: 'ciapka',
    name: 'Čiapka',
    icon: 'woolen-hat',
  },
  {
    id: 'klobuk',
    name: 'Klobúk',
    icon: 'straw-hat',
  },
  {
    id: 'siltovka',
    name: 'Šiltovka',
    icon: 'baseball-cap',
  },
  {
    id: 'sal',
    name: 'Šál',
    icon: 'scarf',
  },
  {
    id: 'satka',
    name: 'Šatka',
    icon: 'shawl',
  },
  {
    id: 'rukavice',
    name: 'Prstové rukavice',
    icon: 'clothes-gloves',
  },
  {
    id: 'palciaky',
    name: 'Palčiaky',
    icon: 'glove',
  },
  {
    id: 'bezprste',
    name: 'Rukavice bez prstov',
    icon: 'fingerless',
  },
  {
    id: 'ponozky',
    name: 'Ponožky',
    icon: 'socks',
  },
  {
    id: 'taska',
    name: 'Taška, kabelka',
    icon: 'handbag',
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
