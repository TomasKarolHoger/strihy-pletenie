/* Choices of the cut: option name, label, the values and when the choice is offered. */
import { KIND, TUBES } from '../pattern';
import type { Options, Project } from '../pattern';
import type { compute } from '../pattern';
import type { Choice } from '../store/choices';

export interface CutContext {
  st: Project;
  res: ReturnType<typeof compute>;
  kind: (typeof KIND)[string];
  men: boolean;
  /** The garment has sleeves. */
  arms: boolean;
  twoPieces: boolean;
}

export type CutControl = [keyof Options, string, Choice[], (c: CutContext) => boolean];

export const CUT_CONTROLS: CutControl[] = [
  [
    'dl',
    'Dĺžka',
    [
      ['t', 'Tunika'],
      ['n', 'Nad kolená'],
      ['k', 'Po kolená'],
      ['m', 'Po lýtka'],
      ['x', 'Po členky'],
    ],
    (c) => c.st.g === 'saty',
  ],
  [
    'body',
    'Trup',
    [
      ['s', 'Rovný'],
      ['w', 'Tvarovaný v páse'],
    ],
    (c) => c.kind === 'top',
  ],
  [
    'skirt',
    'Spodná časť',
    [
      ['a', 'Rozšírená do A'],
      ['r', 'Rovná'],
    ],
    (c) => c.st.g === 'saty',
  ],
  [
    'con',
    'Typ rukáva',
    [
      ['set', 'Vsadený'],
      ['drop', 'Spadnuté rameno'],
      ['raglan', 'Raglán'],
      ['none', 'Bez rukávov'],
    ],
    (c) => c.kind === 'top' && c.st.g !== 'vesta',
  ],
  [
    'sls',
    'Tvar rukáva',
    [
      ['t', 'Zúžený'],
      ['b', 'Zvonový'],
    ],
    (c) => c.arms,
  ],
  [
    'sll',
    'Dĺžka rukáva',
    [
      ['d', 'Dlhý'],
      ['q', 'Trojštvrťový'],
      ['e', 'Po lakeť'],
      ['k', 'Krátky'],
    ],
    (c) => c.arms,
  ],
  [
    'slm',
    'Dĺžku rukáva merať',
    [
      ['ua', 'Od podpazušia'],
      ['sh', 'Od pleca'],
    ],
    (c) => c.arms,
  ],
  [
    'neck',
    'Výstrih',
    [
      ['r', 'Okrúhly'],
      ['v', 'Do V'],
      ['t', 'Rolák'],
      ['h', 'Kapucňa'],
    ],
    (c) => c.kind === 'top',
  ],
  [
    'skirt',
    'Tvar',
    [
      ['a', 'Do A'],
      ['r', 'Rovná'],
    ],
    (c) => c.st.g === 'sukna',
  ],
  [
    'panels',
    'Počet dielov',
    [
      ['2', '2'],
      ['3', '3'],
      ['4', '4'],
      ['6', '6'],
    ],
    (c) => c.st.g === 'sukna',
  ],
  [
    'leg',
    'Dĺžka',
    [
      ['d', 'Dlhé'],
      ['q', 'Trojštvrťové'],
      ['k', 'Krátke'],
    ],
    (c) => c.st.g === 'nohavice',
  ],
  [
    'lsh',
    'Tvar nohavíc',
    [
      ['u', 'Zúžené'],
      ['r', 'Rovné'],
      ['z', 'Zvonové'],
    ],
    (c) => c.st.g === 'nohavice',
  ],
  [
    'lp',
    'Nohavica',
    [
      ['1', 'Z jedného kusa'],
      ['2', 'Predný a zadný diel'],
    ],
    (c) => c.st.g === 'nohavice',
  ],
  [
    'swim',
    'Druh plaviek',
    [
      ['1', 'Jednodielne'],
      ['2', 'Dvojdielne'],
    ],
    (c) => c.kind === 'swim' && !c.men,
  ],
  [
    'stop',
    'Vrchný diel',
    [
      ['t', 'Trojuholníky'],
      ['b', 'Top s ramienkami'],
    ],
    (c) => c.twoPieces,
  ],
  [
    'layer',
    'Vrstvy',
    [
      ['1', 'Jedna'],
      ['2', 'Dvojitý šál'],
    ],
    (c) => c.st.g === 'sal',
  ],
  [
    'shw',
    'Tvar',
    [
      ['t', 'Trojuholník'],
      ['s', 'Štvorec'],
    ],
    (c) => c.st.g === 'satka',
  ],
  [
    'crown',
    'Vrch čiapky',
    [
      ['z', 'Zužovaný'],
      ['g', 'Stiahnutý'],
    ],
    (c) => c.st.g === 'ciapka',
  ],
  [
    'cap',
    'Tvar',
    [
      ['h', 'Priliehavá'],
      ['b', 'Nazberkaná'],
    ],
    (c) => c.st.g === 'siltovka',
  ],
  [
    'gus',
    'Boky',
    [
      ['y', 'S bočnicami'],
      ['n', 'Bez bočníc'],
    ],
    (c) => c.st.g === 'taska',
  ],
  [
    'flap',
    'Klopa',
    [
      ['n', 'Bez klopy'],
      ['y', 'S klopou'],
    ],
    (c) => c.st.g === 'taska',
  ],
  [
    'hnd',
    'Ucho',
    [
      ['2', 'Dve krátke uši'],
      ['1', 'Dlhý popruh'],
    ],
    (c) => c.st.g === 'taska',
  ],
  [
    'way',
    'Ako pliesť',
    [
      ['tube', 'Do kruhu na dvoch lôžkach'],
      ['flat', 'Naplocho a zošiť'],
    ],
    (c) =>
      c.res.two &&
      !c.res.flatOnly &&
      TUBES.includes(c.kind) &&
      (c.st.g !== 'sal' || c.st.opt.layer === '2'),
  ],
  [
    'fit',
    'Voľnosť',
    [
      ['s', 'Priliehavý'],
      ['n', 'Bežný'],
      ['l', 'Voľný'],
      ['o', 'Veľmi voľný'],
    ],
    (c) => c.kind === 'top' || c.st.g === 'nohavice',
  ],
  [
    'sh',
    'Plecia a výstrih',
    [
      ['bo', 'Uzatvárať po stupňoch'],
      ['hold', 'Skrátené riadky'],
    ],
    (c) =>
      c.kind === 'top' ||
      (c.kind === 'swim' && !c.men && (c.st.opt.swim !== '2' || c.st.opt.stop === 'b')),
  ],
  [
    'dec',
    'Ubúdanie a pridávanie',
    [
      ['ff', 'Pár očiek od kraja'],
      ['edge', 'Na samom kraji'],
    ],
    (c) => !['sal', 'ciapka', 'klobuk', 'ponozky', 'taska'].includes(c.st.g),
  ],
];

export function cutContext(st: Project, res: CutContext['res']): CutContext {
  const kind = KIND[st.g];
  const men = (st.grp === 'v' ? st.vb : st.grp) === 'p';
  return {
    st,
    res,
    kind,
    men,
    arms: kind === 'top' && st.g !== 'vesta' && !(st.g === 'saty' && st.opt.con === 'none'),
    twoPieces: kind === 'swim' && !men && st.opt.swim === '2',
  };
}
