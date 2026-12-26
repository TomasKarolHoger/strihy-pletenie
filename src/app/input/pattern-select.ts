import {
  AfterViewChecked,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { hemInfo, pat } from '../pattern';
import { AppValue } from '../ui/app-value';

/** Own stripes of knit and purl, which are not in the offered list. */
export const isOwnStripes = (id: string, list: string[]) =>
  /^(rib|lat)\d/.test(id) && !list.includes(id);
export const defaultStripes = (twoBeds: boolean) => (twoBeds ? 'rib5x2' : 'lat5x2');

/** A select of patterns or hems. The last choice starts own stripes. */
@Component({
  selector: 'select[appPatternSelect]',
  host: { '(change)': 'choose()' },
  template: `@for (o of options(); track o[0]) {
    <option [value]="o[0]">{{ o[1] }}</option>
  }`,
})
export class PatternSelect implements AfterViewChecked {
  readonly list = input.required<string[]>();
  readonly value = input.required<string>();
  readonly twoBeds = input.required<boolean>();
  /** Label of an empty choice, meaning "same as elsewhere". */
  readonly empty = input('');
  readonly pick = output<string>();
  private readonly element = inject<ElementRef<HTMLSelectElement>>(ElementRef).nativeElement;

  readonly options = computed(() => {
    const list = this.list();
    const now = this.value();
    const ids = now && !list.includes(now) && now !== 'x' ? [...list, now] : list;
    const options = ids.map((id) => {
      const label = hemInfo(id).l + (isOwnStripes(id, list) ? ' (vlastný)' : '');
      return [id, label] as [string, string];
    });
    if (this.empty()) options.unshift(['', this.empty()]);
    const custom = this.twoBeds() ? 'Vlastné striedanie…' : 'Ručne prehodený, vlastné striedanie…';
    return [...options, ['x', custom] as [string, string]];
  });

  /* runs after the options exist */
  ngAfterViewChecked() {
    if (this.element.value !== this.value()) this.element.value = this.value();
  }

  choose() {
    const id = this.element.value;
    this.pick.emit(id === 'x' ? defaultStripes(this.twoBeds()) : id);
  }
}

/** The two numbers of own stripes: knit × purl. */
@Component({
  selector: 'div[appStripes]',
  imports: [AppValue],
  host: { class: 'ab' },
  template: `<span>líce</span>
    <span class="inp">
      <input
        #a
        inputmode="numeric"
        autocomplete="off"
        aria-label="Počet hladkých očiek"
        [appValue]="'' + stripes().a"
        (input)="set('a', a.value)"
      />
    </span>
    <span>× rub</span>
    <span class="inp">
      <input
        #b
        inputmode="numeric"
        autocomplete="off"
        aria-label="Počet obrátených očiek"
        [appValue]="'' + stripes().b"
        (input)="set('b', b.value)"
      />
    </span>`,
})
export class Stripes {
  readonly id = input.required<string>();
  readonly pick = output<string>();
  readonly stripes = computed(() => pat(this.id()));

  set(side: 'a' | 'b', text: string) {
    const x = Math.round(parseFloat(text));
    if (!(x >= 1 && x <= 20)) return;
    const { kind, a, b } = this.stripes();
    this.pick.emit(kind + (side === 'a' ? `${x}x${b}` : `${a}x${x}`));
  }
}
