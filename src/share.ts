import type { RawInput } from './parse';

/** Query string with the fields whose value differs from `defaults`; empty when nothing differs. */
export function toQuery(raw: RawInput, defaults: RawInput): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(raw)) {
    if (value !== defaults[name as keyof RawInput]) params.set(name, value);
  }
  return params.toString();
}

/** Fills the form controls named in `search`; unknown names and `grossMode` are ignored, checkboxes are checked when present. */
export function fillForm(form: HTMLFormElement, search: string): void {
  for (const [name, value] of new URLSearchParams(search)) {
    if (name === 'grossMode') continue;
    const control = form.elements.namedItem(name);
    if (control instanceof RadioNodeList) control.value = value;
    else if (control instanceof HTMLInputElement && control.type === 'checkbox') control.checked = true;
    else if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) control.value = value;
  }
}
