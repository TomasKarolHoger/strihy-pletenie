import { AfterViewChecked, Directive, ElementRef, inject, input } from '@angular/core';

/**
 * Keeps an input or select showing the project value. An input that is being typed into
 * is left alone until it loses focus, so half written numbers are not rewritten.
 */
@Directive({
  selector: 'input[appValue], select[appValue]',
  host: { '(blur)': 'write(true)' },
})
export class AppValue implements AfterViewChecked {
  readonly appValue = input.required<string>();
  private readonly element =
    inject<ElementRef<HTMLInputElement | HTMLSelectElement>>(ElementRef).nativeElement;

  ngAfterViewChecked() {
    this.write(false);
  }

  write(blurred: boolean) {
    const typing =
      !blurred && this.element.tagName === 'INPUT' && document.activeElement === this.element;
    if (!typing && this.element.value !== this.appValue()) this.element.value = this.appValue();
  }
}
