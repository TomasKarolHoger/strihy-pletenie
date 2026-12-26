import type { Instruction, ShapeEvent, Section, Piece, Run } from './types';
import { HEMX, isRib, pat } from './stitches';
import { patAt, sim, widthAt } from './section';
import { KAZDE, KAZDU, cap1, ihl, jeOch, och, pl, rc3, ria, vsetky, zvysne } from './format';

/* ===== Texty návodu ===== */
export const twice = (s: Section, rc: number) =>
  s.tube || pat(patAt(s, rc)).pos === 2; /* očká sú na oboch lôžkach oproti sebe */
export const onAll = (s: Section, rc: number, n: number) => (twice(s, rc) ? 2 * n : n);
export const WHERE: Record<string, string> = {
  výstrih: 'na strane výstrihu',
  plece: 'na strane pleca',
  prieramok: 'na strane prieramku',
  raglán: 'na strane raglánu',
  bok: 'na bočnom kraji',
  palec: 'na strane palca',
  noha: 'na bočnom kraji',
  zátylok: 'na strane zátylku',
};
export function where(e: ShapeEvent, s: Section) {
  if (s.tube)
    return e.side === 'B' ? 'na oboch krajoch oboch lôžok' : 'na strane palca, na každom lôžku';
  const two = twice(s, e.r) ? ' oboch lôžok' : '';
  return e.side === 'B'
    ? 'na oboch krajoch' + two
    : (WHERE[e.z!] || (e.side === 'R' ? 'vpravo' : 'vľavo')) + (two ? ', na každom lôžku' : '');
}
/* jedna úprava pri konkrétnom stave počítadla */
export function act(e: ShapeEvent, s: Section): string {
  const split = s.mirror || s.half || s.title === 'Pravá polovica',
    two = twice(s, e.r) ? ', na každom lôžku' : '';
  const w =
    e.side === 'B' || s.tube || (WHERE[e.z!] && split)
      ? where(e, s)
      : (e.side === 'R' ? 'vpravo' : 'vľavo') + two;
  switch (e.how) {
    case 'dec':
      return 'uberte ' + och(e.n) + ' ' + w;
    case 'inc':
      return 'pridajte ' + och(e.n) + ' ' + w;
    case 'bo':
      return 'uzavrite ' + och(e.n) + ' ' + w;
    case 'co':
      return 'nahoďte ' + och(e.n) + ' ' + w;
    case 'hold':
      return 'vysuňte ' + ihl(e.n) + ' ' + w + ' do prídržnej polohy (D)';
    case 'ret':
      return 'vráťte ' + ihl(e.n) + ' ' + w + ' do práce';
    case 'wy':
      return (
        (s.tube
          ? 'z každého lôžka odložte ' + och(e.n) + ' na strane palca'
          : 'na každom kraji odložte ' + och(e.n)) +
        ' na pomocnú priadzu, ' +
        (e.n === 1 ? 'bude z neho' : 'budú z nich') +
        ' palec'
      );
    case 'mark':
      return (e.t as string) || 'označte oba kraje nitkou, tu začína prieramok';
    case 'red':
      return (
        'očká zložte na pomocnú priadzu a nahoďte späť tak, že každé ' +
        e.t +
        '. očko zavesíte na spoločnú ihlu so susedným. Na stroji zostane ' +
        och(s.tube ? 2 * e.to! : e.to!)
      );
    case 'add':
      return (
        'rovnomerne po celej šírke pridajte ' +
        och(s.tube ? 2 * e.n : e.n) +
        '. Na stroji bude ' +
        och(s.tube ? 2 * e.to! : e.to!)
      );
    case 'pat':
      return (
        'zmeňte vzor na ' +
        pat(e.p!).ac +
        (e.n1 !== e.n0 ? ', z ' + e.n0 + ' očiek bude ' + e.n1 : '')
      );
  }
  return '';
}
/* ako rozložiť ihly pre daný vzor; from je vzor, ktorý bol na stroji predtým */
export function setUp(id: string, from: string, moved?: boolean): string {
  const B = pat(id),
    A = pat(from),
    k = B.a + B.b;
  switch (B.kind) {
    case 'st':
      return A.beds === 2
        ? 'Očká z druhého lôžka prehoďte na hlavné' +
            (A.kind === 'all' ? ', na každej ihle budú dve' : '') +
            '.'
        : A.kind === 'mock'
          ? 'Prázdne ihly vráťte do práce.'
          : '';
    case 'rib':
      return 'Ihly striedajte takto: ' + B.a + ' na hlavnom, ' + B.b + ' na druhom lôžku.';
    case 'half':
    case 'full':
      return 'Očká rozdeľte striedavo po jednom na hlavné a druhé lôžko a na vozíkoch nastavte chytové očká.';
    case 'all':
      return (
        (moved || A.beds === 1
          ? 'Na druhom lôžku zaraďte oproti nim do práce všetky ihly'
          : 'Na oboch lôžkach zaraďte do práce aj prázdne ihly') +
        ', očká na nich vzniknú pri prvom prechode vozíka. Lôžka posuňte o pol rozostupu, aby sa ihly nezrazili.'
      );
    case 'mock':
      return (
        (B.b === 1 && KAZDE[k]
          ? moved
            ? 'Každú ' + KAZDU[k] + ' ihlu nechajte prázdnu mimo práce (A).'
            : 'Každé ' +
              KAZDE[k] +
              ' očko preveste na susednú ihlu a prázdnu ihlu nechajte mimo práce (A).'
          : 'Z každých ' +
            k +
            ' ihiel nechajte ' +
            B.b +
            ' mimo práce (A), ich očká preveste na susedné.') +
        ' Počty v návode ďalej rátajú aj prázdne ihly.'
      );
    case 'lat':
      return (
        'Pleťte hladko, obrátené rebrá (' +
        B.b +
        ' z každých ' +
        k +
        ' očiek) prehodíte jazýčkovou ihlou.'
      );
  }
}
export function swapText(e: ShapeEvent) {
  const A = pat(e.q!),
    d = e.n1! - e.n0!,
    k = d ? Math.round(e.n0! / Math.abs(d)) : 0,
    t = ['Tu sa mení vzor, ďalej pleťte ' + pat(e.p!).ac + '.'];
  if (A.kind === 'lat') t.push('Najprv dokončite obrátené rebrá doterajšieho vzoru.');
  if (d && A.pos === 2 && pat(e.p!).pos === 1)
    t.push(
      'Na stroji je ' +
        och(2 * e.n0!) +
        ', ' +
        e.n0 +
        ' na každom lôžku. Zložte ich na pomocnú priadzu a nahoďte späť na ' +
        ihl(e.n1!) +
        (e.n1! < 2 * e.n0!
          ? ', ' +
            (e.n1! < 1.4 * e.n0!
              ? 'na väčšinu ihiel pôjdu dve očká'
              : 'na časť ihiel pôjdu dve očká')
          : '') +
        '. Rozdeľte ich rovnomerne po celej šírke.',
    );
  else if (d)
    t.push(
      (A.beds === 2 ? 'Očká oboch lôžok' : 'Všetky očká') +
        ' zložte na pomocnú priadzu a nahoďte ich späť na ' +
        ihl(e.n1!) +
        (pat(e.p!).pos === 2 ? ' hlavného lôžka' : '') +
        ', bolo ich ' +
        e.n0 +
        '. ' +
        (d > 0
          ? 'Chýbajúcich ' + d + ' pridajte'
          : 'Prebytočných ' + -d + ' zaveste na susedné ihly') +
        ' rovnomerne po celej šírke' +
        (k > 1 && k < 30
          ? ', približne ' +
            (d > 0 ? 'za každým ' : 'každé ') +
            k +
            '. ' +
            (d > 0 ? 'očkom' : 'očko')
          : '') +
        '.',
    );
  const u = setUp(e.p!, e.q!, !!d);
  if (u && !(d && pat(e.p!).kind === 'st' && A.beds === 2)) t.push(u);
  return t.join(' ');
}
/* nahodenie v danom vzore */
export function castText(id: string, n: number): string {
  const P = pat(id),
    k = P.a + P.b;
  switch (P.kind) {
    case 'rib':
      return (
        'Nahoďte ' +
        och(n) +
        ' v patente ' +
        P.a +
        '×' +
        P.b +
        ': ' +
        (P.a === 1 && P.b === 1
          ? Math.ceil(n / 2) + ' na hlavnom a ' + Math.floor(n / 2) + ' na druhom lôžku.'
          : 'striedajte ' + ihl(P.a) + ' na hlavnom a ' + ihl(P.b) + ' na druhom lôžku.')
      );
    case 'half':
    case 'full':
      return (
        'Nahoďte ' +
        och(n) +
        ' v patente 1×1, striedavo na obe lôžka, a na vozíkoch nastavte chytové očká pre ' +
        P.n +
        '.'
      );
    case 'all':
      return (
        'Nahoďte ' +
        och(2 * n) +
        ' v plnom patente, ' +
        n +
        ' na každé lôžko. Pracujú všetky ihly, lôžka sú posunuté o pol rozostupu.'
      );
    case 'mock':
      return (
        'Nahoďte v šírke ' +
        ihl(n) +
        ', ' +
        (P.b === 1 && KAZDU[k]
          ? 'každú ' + KAZDU[k] + ' nechajte mimo práce (A)'
          : 'z každých ' + k + ' nechajte ' + P.b + ' mimo práce (A)') +
        '. Počty v návode rátajú aj vynechané ihly.'
      );
    case 'lat':
      return 'Nahoďte ' + och(n) + '. ' + setUp(id, 'st');
  }
  return 'Nahoďte ' + och(n) + '.';
}
export function endText(s: Section) {
  const e = s.end;
  if (!e) return '';
  const m = (q: number) => onAll(s, s.rc1, q);
  switch (e.how) {
    case 'ret':
      return (
        'Všetky ihly pleca vráťte do práce, upleťte 1 riadok a všetkých ' +
        och(m(e.n)) +
        ' pleca naraz uzavrite alebo zložte na pomocnú priadzu.'
      );
    case 'retall':
      return (
        'Všetky ihly vráťte do práce, upleťte 1 riadok a uzavrite ' +
        och(m(e.n)) +
        ': plece ' +
        m(e.sh!) +
        ', výstrih ' +
        m(e.nn!) +
        ', plece ' +
        m(e.sh!) +
        '.'
      );
    case 'gather':
      return (
        (e.half
          ? 'Každé druhé očko preveste na susednú ihlu, potom všetky očká'
          : 'Všetkých ' + och(e.n)) + ' navlečte na priadzu a pevne stiahnite.'
      );
    case 'graft':
      return s.cup
        ? 'Zvyšných ' + och(e.n) + ' špičky nechajte živých na zošitie.'
        : 'Zvyšných ' + och(e.n) + ' na každom lôžku zošite k sebe.';
    case 'wyall':
      return (
        'Všetkých ' +
        och(m(e.n) / (s.tube ? 2 : 1)) +
        ' zložte na pomocnú priadzu. Prsty sa pletú po jednom.'
      );
    case 'all':
      return 'Všetky ihly vráťte do práce.';
    case 'wedge':
      return (
        'Všetky ihly vráťte do práce, počítadlo vynulujte a klin zopakujte, spolu ' +
        s.rep +
        '×. Po poslednom kline uzavrite ' +
        och(m(e.n)) +
        '.'
      );
    case 'cord':
      return (
        'Z' +
        zvysne(m(e.n)) +
        ' neuzatvárajte, pleťte na nich dutinkovú šnúrku dlhú asi ' +
        e.cm +
        ' cm. Vozík nastavte tak, aby v jednom smere nepletol.'
      );
  }
  const n = s.tube ? e.n : m(e.n);
  if (e.all) return 'Uzavrite ' + vsetky(n) + '.';
  return e.sh != null
    ? 'Uzavrite ' +
        och(n) +
        ': plece ' +
        m(e.sh) +
        ', výstrih ' +
        m(e.nn!) +
        ', plece ' +
        m(e.sh) +
        '.'
    : 'Uzavrite z' + zvysne(n) + (e.z === 'plece' ? ' pleca' : e.z ? ' (' + e.z + ')' : '') + '.';
}
export function hemText(s: Section) {
  const N = s.N!,
    a: string[] = [],
    h = s.half as number,
    X = HEMX[s.type!],
    P = X ? null! : pat(s.type!),
    k = P ? P.a + P.b : 0,
    back = pat(s.prev!);
  /* pokračovanie v inom vzore, než v akom bol lem */
  const go = () => {
    if (s.next === s.type) return 'Pokračujte v tom istom vzore na čísle hustoty zo svojej vzorky.';
    if (P && P.kind === 'lat' && s.next === 'st') return 'Potom pokračujte hladko.';
    return setUp(s.next!, P && P.kind !== 'mock' ? s.type! : 'st', false) || '';
  };
  if (isRib(s.type!)) {
    const K = P.kind,
      one = P.a === 1 && P.b === 1;
    if (s.cast && !s.top) a.push(K === 'lat' ? 'Nahoďte ' + och(N) + '.' : castText(s.type!, N));
    else if (!s.cast)
      a.push(
        s.tube
          ? 'Očká zložte na pomocnú priadzu a nahoďte ich naplocho, každé druhé na druhé lôžko.'
          : s.prev === s.type
            ? 'Pokračujte v tom istom vzore.'
            : K === 'lat'
              ? back.beds === 2
                ? setUp('st', s.prev!)
                : 'Pokračujte na tých istých očkách.'
              : one && K === 'rib' && back.beds === 1
                ? 'Každé druhé očko prehoďte na druhé lôžko.'
                : setUp(s.type!, s.prev!, false),
      );
    else
      a.push(
        K === 'lat'
          ? 'Napichnite ' + och(N) + ' po okraji.'
          : K === 'all'
            ? 'Na hlavné lôžko napichnite ' +
              och(N) +
              ' a na druhom lôžku zaraďte do práce všetky ihly.'
            : K === 'rib' && !one
              ? P.a === 2 && P.b === 2
                ? 'Na hlavné lôžko napichnite ' +
                  och(N) +
                  ' a každé druhé dve očká prehoďte na druhé lôžko.'
                : 'Na hlavné lôžko napichnite ' +
                  och(N) +
                  ' a z každých ' +
                  k +
                  ' očiek ' +
                  P.b +
                  ' prehoďte na druhé lôžko.'
              : 'Na hlavné lôžko napichnite ' +
                och(N) +
                ' a každé druhé očko prehoďte na druhé lôžko.',
      );
    if (K === 'lat')
      a.push(
        'Upleťte ' +
          ria(s.rc1) +
          ' hladko na nižšom čísle hustoty. Obrátené rebrá (' +
          P.b +
          ' z každých ' +
          k +
          ' očiek) prehoďte jazýčkovou ihlou.',
      );
    else
      a.push(
        'Upleťte ' +
          ria(s.rc1) +
          (K === 'rib' ? ' patentu' : ' v ' + P.v) +
          ' na nižšom čísle hustoty.',
      );
    if (s.top) a.push('Voľne uzavrite.');
    else
      a.push(
        s.tube
          ? 'Patent sa pletie naplocho. Zložte ho na pomocnú priadzu a nahoďte späť do kruhu: ' +
              N / 2 +
              ' očiek na hlavné a ' +
              N / 2 +
              ' na druhé lôžko.'
          : go(),
      );
  } else {
    if (!s.cast && s.prev !== 'st') {
      const u = setUp('st', s.prev!);
      if (u) a.push(u);
    }
    if (P)
      a.push(
        P.b === 1 && KAZDU[k]
          ? 'Každú ' + KAZDU[k] + ' ihlu nechajte mimo práce.'
          : 'Z každých ' + k + ' ihiel nechajte ' + P.b + ' mimo práce.',
      );
    if (s.cast && !s.top)
      a.push(
        'Na pomocnú priadzu nahoďte ' +
          och(N) +
          (s.tube ? ', ' + N / 2 + ' na každé lôžko,' : '') +
          ' a prejdite na hlavnú priadzu.',
      );
    else if (s.top && s.cast) a.push('Napichnite ' + och(N) + ' po okraji.');
    a.push(
      'Upleťte ' +
        ria(h) +
        ', 1 riadok čo najvoľnejšie (prehyb) a ďalších ' +
        ria(h) +
        '.' +
        (s.tube ? ' V kruhu je to dvojnásobok prechodov vozíka.' : ''),
    );
    a.push(
      s.top
        ? 'Lem prehnite na polovicu a okraj prišite z rubu.'
        : 'Slučky prvého riadku hlavnej priadze zaveste na ihly, lem je dvojitý.' +
            (P ? ' Prázdne ihly vráťte do práce.' : '') +
            (s.next !== 'st' ? ' ' + setUp(s.next!, 'st', false) : ''),
    );
  }
  return a.filter(Boolean);
}
/* striedavé uberanie v hlavici rukáva: koľko úprav od i-tej ide za sebou s krokom raz o riadok kratším, raz dlhším */
export function altRun(l: ShapeEvent[], i: number) {
  const g = (k: number): number =>
    l[k + 1] && l[k + 1].how === 'dec' && l[k + 1].n === l[i].n ? l[k + 1].r - l[k].r : 0;
  if (l[i].z !== 'hlavica' || l[i].how !== 'dec' || Math.abs(g(i) - g(i + 1)) !== 1 || !g(i + 1))
    return 0;
  let k = i + 2;
  while (g(k) && g(k) === g(k - 2)) k++;
  if (g(k) === g(k - 1)) k--; /* posledné očko už patrí do nasledujúceho pravidelného kroku */
  return k - i + 1 >= 4 ? k - i + 1 : 0;
}
/* zoskupí úpravy do krokov návodu */
export function runs(s: Section) {
  const lines = new Map<string, ShapeEvent[]>(),
    out: Run[] = [],
    cut = s.ev.filter((e: ShapeEvent) => e.how === 'pat').map((e: ShapeEvent) => e.r);
  for (const e of s.ev) {
    const k = e.side + '|' + e.z + '|' + cut.filter((r: number) => r <= e.r).length;
    if (!lines.has(k)) lines.set(k, []);
    lines.get(k)!.push(e);
  }
  for (const list of lines.values()) {
    list.sort((a, b) => a.r - b.r);
    let q: Run | null = null;
    for (let i = 0; i < list.length; i++) {
      const e = list[i],
        st = q ? e.r - q.last : 0;
      if (
        q &&
        !q.alt &&
        e.how === q.how &&
        e.n === q.n &&
        e.how !== 'red' &&
        (q.times === 1 ? st <= (q.how === 'dec' || q.how === 'inc' ? 40 : 16) : st === q.step)
      ) {
        q.step = st;
        q.times++;
        q.last = e.r;
        q.at.push(e.r);
      } else {
        q = { ...e, r0: e.r, last: e.r, step: 0, times: 1, at: [e.r] };
        out.push(q);
        const k = altRun(list, i);
        if (k) {
          const a = (q.at = list.slice(i, i + k).map((x) => x.r));
          q.alt = [a[1] - a[0], a[2] - a[1]].sort((x, y) => x - y);
          q.step = q.alt[1];
          q.times = k;
          q.last = a[k - 1];
          i += k - 1;
        }
      }
    }
  }
  return out.sort((a, b) => a.r0 - b.r0);
}
export const rows = (n: number, s: Section) =>
  s.tube ? pl(n, 'prechod', 'prechody', 'prechodov') + ' vozíka' : ria(n);
export function runText(q: Run, s: Section) {
  const every = q.alt
      ? 'Striedavo po ' + q.alt[0] + ' a po ' + q.alt[1] + ' riadkoch'
      : q.step === 1
        ? 'V každom riadku'
        : 'Každý ' + q.step + '. ' + (s.tube ? 'prechod vozíka' : 'riadok'),
    alt = q.side === 'RL' || q.side === 'LR',
    two = twice(s, q.r) ? ', na každom lôžku' : '';
  if (q.how === 'pat') return swapText(q);
  if (alt) {
    if (q.how === 'bo' || q.how === 'co') {
      const v = q.how === 'bo' ? 'uzavrite' : 'nahoďte';
      return q.times === 1
        ? 'Na začiatku nasledujúcich 2 riadkov ' +
            v +
            ' po ' +
            (q.n === 1
              ? '1 očku'
              : q.n + (q.how === 'bo' ? ' očkách' : q.n <= 4 ? ' očká' : ' očiek')) +
            two +
            ' (najprv vpravo, potom vľavo).'
        : q.step === 2
          ? 'Na začiatku každého z nasledujúcich ' +
            2 * q.times +
            ' riadkov ' +
            v +
            ' ' +
            och(q.n) +
            two +
            '.'
          : every +
            ' ' +
            v +
            ' ' +
            och(q.n) +
            two +
            ' vpravo a v ďalšom riadku vľavo, spolu ' +
            q.times +
            '×.';
    }
    if (q.how === 'hold')
      return q.times === 1
        ? 'V nasledujúcich 2 riadkoch vysuňte na strane oproti vozíku ' +
            ihl(q.n) +
            two +
            ' do prídržnej polohy (D).'
        : 'V každom z nasledujúcich ' +
            2 * q.times +
            ' riadkov vysuňte na strane oproti vozíku ' +
            ihl(q.n) +
            two +
            ' do prídržnej polohy (D).';
    if (q.how === 'ret')
      return (
        'V každom z nasledujúcich ' +
        2 * q.times +
        ' riadkov vráťte na strane oproti vozíku ' +
        ihl(q.n) +
        ' do práce.'
      );
  }
  if (q.times === 1) return cap1(act(q, s)) + '.';
  return every + ' ' + act(q, s) + ', spolu ' + q.times + '×.';
}
/* tabuľka po riadkoch: stav počítadla, čo urobiť, očká a krajné ihly potom */
export const table = (s: Section) =>
  s.kind === 'hem'
    ? []
    : sim(s).rows.map((q) => ({
        rc: q.rc,
        t: q.it.map((e: ShapeEvent) => act(e, s)).join(' a '),
        n: onAll(s, q.rc, q.n),
        l: q.l,
        r: q.r,
        swap: q.it.find((e: ShapeEvent) => e.how === 'pat'),
      }));
export function steps(s: Section): Instruction[] {
  const out: Instruction[] = [];
  if (s.kind === 'hem') return out;
  const plain = (a: number, b: number) => {
    if (b - a >= 2) out.push({ a, b, plain: true, t: 'Pleťte rovno ' + rows(b - a, s) + '.' });
  };
  const rs = runs(s),
    end = (q: Run) => q.last + (q.side === 'RL' || q.side === 'LR' ? 1 : 0);
  let over = false,
    m = -1;
  for (const q of rs) {
    if (q.r0 < m) over = true;
    m = Math.max(m, end(q));
  }
  let cur = s.rc0;
  const tb = table(s);
  if (over && tb.length <= 16 && !tb.some((q) => q.swap)) {
    /* dve úpravy naraz: krátky úsek radšej po riadkoch */
    for (const q of tb) {
      if (q.rc - cur > 2) plain(cur, q.rc);
      out.push({ a: q.rc, b: q.rc, t: cap1(q.t) + '.', left: q.n });
      cur = q.rc;
    }
  } else
    for (const q of rs) {
      const par = q.r0 < cur;
      if (!par && q.r0 - cur > q.step) plain(cur, q.r0);
      const e = end(q),
        x = runText(q, s),
        w = widthAt(s, e);
      const clash = rs.some((o) => o !== q && o.r0 <= e && end(o) >= q.r0);
      out.push({
        a: q.r0,
        b: e,
        t: par && q.how !== 'pat' ? 'Súčasne ' + x.charAt(0).toLowerCase() + x.slice(1) : x,
        at: q.times > 1 && q.side !== 'RL' && q.side !== 'LR' ? q.at : null,
        on: q.side === 'RL' || q.side === 'LR' ? q.at.flatMap((r: number) => [r, r + 1]) : q.at,
        left:
          q.how === 'pat'
            ? onAll(s, q.r0, q.n1!)
            : q.how === 'mark' || clash
              ? null
              : onAll(s, e, w.n),
        swap: q.how === 'pat',
        work: q.how === 'hold' || q.how === 'ret',
      });
      cur = Math.max(cur, e);
    }
  plain(cur, s.rc1);
  if (s.end) out.push({ a: s.rc1, b: s.rc1, end: true, t: endText(s) });
  return out;
}
/* prípravný text pred časťou */
export function intro(p: Piece, s: Section, i: number): string[] {
  if (s.kind === 'hem') return hemText(s);
  const a: string[] = [],
    w = s.x1 - s.x0,
    prev = p.secs[i - 1],
    P = pat(s.p0 || 'st'),
    N = onAll(s, s.rc0, w);
  const D = 'Ihly ľavej polovice vysuňte do prídržnej polohy (D)',
    D2 = () => {
      if (P.beds === 2)
        a.push(
          'V patente to urobte na oboch lôžkach. Ak druhé lôžko prídržnú polohu nemá, zložte ľavú polovicu na pomocnú priadzu.',
        );
    };
  if (s.title === 'Pravá polovica' || s.title === 'Prvá polovica špičky') {
    const sp = prev.split!;
    if (sp.half)
      a.push(
        'Prácu rozdeľte na dve polovice po ' + och(N) + '. ' + D + ' a dokončite najprv pravú.',
      );
    else if (sp.v)
      a.push(
        'Prácu rozdeľte presne v strede. ' + D + ' a dokončite najprv pravú, má ' + och(N) + '.',
      );
    else if (sp.hold)
      a.push(
        'Do prídržnej polohy (D) vysuňte stredných ' +
          ihl(sp.c) +
          ' (výstrih) aj všetky ihly ľavej polovice. Dokončite najprv pravú, má ' +
          och(N) +
          '.',
      );
    else
      a.push(
        'Stredných ' +
          och(onAll(s, s.rc0, sp.c)) +
          ' uzavrite samostatným kúskom priadze (výstrih). ' +
          D +
          ' a dokončite najprv pravú, má ' +
          och(N) +
          '.',
      );
    D2();
  } else if (s.mirror) {
    a.push(
      'Pleťte zrkadlovo k prvej polovici: vozík presuňte na ľavú stranu a počítadlo vráťte na ' +
        rc3(s.rc0) +
        '. Úpravy robte pri tých istých stavoch počítadla, len na opačnej strane.',
    );
    const sp = p.secs[i - 2]?.split;
    if (sp && sp.hold && !sp.v && !sp.half)
      a.push('Nakoniec zložte pridržané očká výstrihu na pomocnú priadzu, použijete ich pri leme.');
  } else if (s.cup) {
    a.push(
      'Počítadlo vynulujte. ' +
        (s.tube === undefined && p.secs[i - 1].tube
          ? 'Pleťte len na hlavnom lôžku'
          : 'Ihly ľavej polovice vysuňte do prídržnej polohy (D), pleťte len pravú') +
        ': ' +
        och(w) +
        '. Priadzu vždy veďte popod prvú pridržanú ihlu, aby nevznikli dierky.',
    );
  } else if (s.short) {
    a.push(
      'Počítadlo vynulujte. Skrátené riadky zdvihnú zadný stred: na ' +
        s.short +
        ' kraji (vľavo) postupne vysúvajte ihly do prídržnej polohy (D). Priadzu vždy veďte popod prvú pridržanú ihlu.',
    );
  } else if (s.wedge) {
    a.push(castText(s.p0!, w));
    a.push(
      'Jeden klin má ' +
        ria(s.rc1) +
        ', upletiete ich ' +
        s.rep +
        ' za sebou. Pred každým klinom počítadlo vynulujte, vozík je vpravo. Priadzu vždy veďte popod prvú pridržanú ihlu.',
    );
  } else if (s.pick) {
    a.push(p.note!);
    a.push(
      'Spolu ' +
        och(N) +
        (s.tube ? ', ' + w + ' na každom lôžku' : '') +
        '. ' +
        (P.kind !== 'st' ? setUp(s.p0!, 'st') + ' ' : '') +
        'Počítadlo vynulujte.',
    );
  } else {
    if (!prev)
      a.push(
        s.tube
          ? 'Nahoďte ' + och(2 * w) + ', ' + w + ' na každé lôžko.'
          : castText(s.p0 || 'st', w),
      );
    a.push(
      'Počítadlo vynulujte' +
        (prev && prev.cup ? ', všetky ihly vráťte do práce' : '') +
        ', vozík je vpravo. Na stroji ' +
        jeOch(N) +
        (s.tube
          ? ' (' + w + ' a ' + w + '), pletie sa do kruhu: 2 prechody vozíka = 1 riadok'
          : P.kind !== 'st' && prev
            ? ', pletie sa ' + P.n
            : '') +
        '.',
    );
  }
  return a;
}
/* technika jednotlivých vzorov, uvádza sa raz pri diele */
export function patHow(ids: string[]): string[] {
  const t: string[] = [],
    K = new Set(ids.map((i) => pat(i).kind));
  if (K.has('rib'))
    t.push('Patent: striedanie ihiel si rozvrhnite od stredu lôžka, aby boli oba kraje rovnaké.');
  if (K.has('half'))
    t.push(
      'Poloanglický patent: v jednom smere pletú obe lôžka, v druhom smere robí jedno lôžko chytové očká (tuck). Riadky počítajte podľa počítadla.',
    );
  if (K.has('full'))
    t.push(
      'Anglický patent: v jednom smere robí chytové očká (tuck) hlavné lôžko, v druhom smere druhé lôžko. Jeden viditeľný riadok sú dva prechody vozíka, riadky počítajte podľa počítadla.',
    );
  if (K.has('all'))
    t.push(
      'Plný patent: pracujú všetky ihly oboch lôžok, preto je hrubší a na vozíkoch potrebuje nižšie čísla hustoty.',
    );
  if (K.has('mock'))
    t.push(
      'Falošný patent: prázdne ihly musia zostať mimo práce (A) v celej výške vzoru. Na kraji nechajte vždy aspoň 2 pracujúce ihly.',
    );
  if (K.has('lat'))
    t.push(
      'Ručne prehodený patent: po každých asi 10 cm spustite z ihly očko, ktoré má byť obrátené, až po začiatok úseku a jazýčkovou ihlou ho z druhej strany vyháčkujte späť.',
    );
  if (K.has('half') || K.has('full') || K.has('all'))
    t.push('Presné nastavenie vozíkov pre tento patent je v návode k druhému lôžku.');
  return t;
}
