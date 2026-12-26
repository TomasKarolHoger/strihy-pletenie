import { Component, computed, inject } from '@angular/core';
import {
  KIND,
  fmt,
  hemFix,
  hemInfo,
  hemList,
  hemOf,
  hemOk,
  pat,
  patList,
  twoBeds,
  zonesOf,
} from '../pattern';
import type { PartDef, Project, ZoneSetting } from '../pattern';
import type { Choice } from '../store/choices';
import { inputValue, parseNumber } from '../store/text';
import { Workspace } from '../store/workspace';
import { AppValue } from '../ui/app-value';
import { Segment } from '../ui/segment';
import { HOW_TO_COUNT } from './gauge-section';
import { PatternSelect, Stripes, isOwnStripes } from './pattern-select';
import { openOnStart } from './section-open';

const zonesRaw = (st: Project, part: string) => st.zo[part] || [{ p: '' } as ZoneSetting];

/* the band of a part always needs a hem that works on the machine */
function bandOf(st: Project, part: string) {
  const two = twoBeds(st);
  const own = st.hm[part];
  if (own && hemOk(own, two)) return own;
  const all = hemFix(st.opt.hem, two);
  return all === 'roll' ? 'dbl' : all;
}

/* short description of a part: hem, pattern and where it changes */
export function partText(st: Project, part: PartDef) {
  const text: string[] = [];
  if (part.zones) {
    text.push(
      zonesOf(st, part.id)
        .map((z, i) => (i ? `od ${fmt(z.y)} cm ` : '') + pat(z.p).n)
        .join(', '),
    );
  }
  if (part.hem) {
    const name = hemInfo(part.band ? bandOf(st, part.id) : hemOf(st, part.id)).n;
    text.push((part.zones && !/lem/.test(name) ? 'lem ' : '') + name);
  }
  return text.join('; ');
}

@Component({
  selector: 'details[appPatternSection]',
  imports: [AppValue, PatternSelect, Segment, Stripes],
  host: { class: 's', '[attr.open]': 'open' },
  templateUrl: './pattern-section.html',
})
export class PatternSection {
  readonly store = inject(Workspace);
  readonly open = openOnStart(false);
  readonly value = inputValue;
  readonly own = isOwnStripes;
  readonly keepChoices: Choice[] = [
    ['n', 'Prepočítať podľa mier'],
    ['y', 'Nechať rovnaký'],
  ];

  readonly view = computed(() => {
    const st = this.store.project();
    const res = this.store.result();
    const kind = KIND[st.g];
    const parts = res.parts.map((p) => ({
      ...p,
      title: p.l,
      summary: partText(st, p),
      ownHem: st.hm[p.id] || '',
      zoneList: zonesRaw(st, p.id),
    }));
    const others = [...res.used]
      .filter(([id]) => id !== res.main)
      .map(([id, big]) => {
        const typed = st.pg[id] || {};
        const estimate = res.gp(id);
        return {
          id,
          big,
          label: pat(id).l,
          count: big ? HOW_TO_COUNT[pat(id).kind] : '',
          s10: inputValue(typed.s10),
          r10: inputValue(typed.r10),
          sHint: 'odhad ' + fmt(estimate.s * 10),
          rHint: 'odhad ' + fmt(estimate.r * 10),
        };
      });
    return {
      st,
      two: res.two,
      main: res.main,
      mainName: pat(res.main).n,
      patterns: patList(res.two),
      hems: hemList(res.two),
      hem: hemFix(st.opt.hem, res.two),
      hasHems: res.parts.some((p) => p.hem),
      parts,
      others,
      multi: res.parts.some((p) => p.zones && zonesOf(st, p.id).length > 1),
      round: res.tube && kind !== 'hand' && kind !== 'foot',
      hasBack: res.parts.some((p) => p.id === 'zad'),
    };
  });

  setHem(id: string) {
    this.store.change((st) => (st.opt.hem = id));
  }

  setPartHem(part: string, id: string) {
    this.store.change((st) => {
      if (id) st.hm[part] = id;
      else delete st.hm[part];
    });
  }

  private zones(part: string) {
    return zonesRaw(this.store.project(), part).map((z) => ({ ...z }));
  }

  setZonePattern(part: string, index: number, id: string) {
    const zones = this.zones(part);
    zones[index].p = id;
    this.store.setZones(part, zones);
  }

  setZoneHeight(part: string, index: number, text: string) {
    const zones = this.zones(part);
    zones[index].y = parseNumber(text) as number;
    this.store.setZones(part, zones, `y-${part}-${index}`);
  }

  addZone(part: string) {
    const res = this.store.result();
    const zones = this.zones(part);
    const top = Math.max(0, ...zones.map((z) => z.y || 0));
    const piece = res.pieces.find(
      (x) =>
        x.id === part ||
        x.id.startsWith(part) ||
        part === 'telo' ||
        (part === 'spod' && x.id === 'nohavicky') ||
        (part === 'kos' && x.id === 'kosik'),
    );
    const h = piece ? piece.h : 40;
    const last = zones[zones.length - 1].p;
    zones.push({
      y: Math.round(top ? Math.min(top + h * 0.2, h * 0.9) : h * 0.35),
      p: last && last !== 'st' ? 'st' : res.two ? 'rib22' : 'lat2x2',
    });
    this.store.setZones(part, zones);
  }

  removeZone(part: string, index: number) {
    const zones = this.zones(part).filter((_, i) => i !== index);
    this.store.setZones(part, zones.length === 1 && !zones[0].p ? null : zones);
  }

  copyToBack() {
    this.store.change((st) => {
      st.zo['zad'] = structuredClone(zonesRaw(st, 'pred'));
      if (st.hm['pred']) st.hm['zad'] = st.hm['pred'];
      else delete st.hm['zad'];
    });
    this.store.notify('Zadný diel má rovnaké vzory aj lem ako predný.');
  }

  setSwatch(id: string, key: 's10' | 'r10', text: string) {
    this.store.change((st) => {
      const x = parseNumber(text);
      st.pg[id] = { ...st.pg[id] };
      if (x !== null && x > 0) st.pg[id][key] = x;
      else delete st.pg[id][key];
    }, `pg-${id}-${key}`);
  }
}
