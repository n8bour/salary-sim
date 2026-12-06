import { simulate, type Input, type Result } from './calc';
import { RULES } from './rules';
import { MEAL_EXEMPT_CARD_PER_DAY, MEAL_EXEMPT_CASH_PER_DAY, SS_EMPLOYEE_RATE } from './rules/pt-2026';
import { penultimateLimit } from './rules/table';
import { parseInput, type FieldErrors, type RawInput } from './parse';
import { fillForm, toQuery } from './share';
import './style.css';

const $ = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;

const form = $<HTMLFormElement>('#simulator');
const results = $('#results');
const mobileBar = $('#mobile-bar');
const netCompactEl = $('#net-compact');
const annualCompactEl = $('#annual-compact');
const netEl = $('#net');
const splitEl = $('#split');
const annualEl = $('#annual');
const novemberNoteEl = $('#november-note');
const invalidEl = $('#invalid');
const legend = $('#legend');
const breakdown = $('#breakdown');
const details = $('#details');
const copyButton = $<HTMLButtonElement>('#copy');
const copyStatusEl = $('#copy-status');
const resetButton = $<HTMLButtonElement>('#reset');
const grossHintEl = $('#gross-hint');
const mealHintEl = $('#meal-hint');
const moreIncomeEl = $<HTMLDetailsElement>('#more-income');
const moreSituationEl = $<HTMLDetailsElement>('#more-situation');
const wrapSpouseDisabled = $('#wrap-spouseDisabled');
const wrapDisabledDependents = $('#wrap-disabledDependents');
const grossMonthlyInput = $<HTMLInputElement>('input[name="grossMonthly"]');
const spouseDisabledInput = $<HTMLInputElement>('input[name="spouseDisabled"]');
const disabledDependentsInput = $<HTMLInputElement>('input[name="disabledDependents"]');
const dependentsInput = $<HTMLInputElement>('input[name="dependents"]');
const ssRateInput = $<HTMLInputElement>('input[name="ssRate"]');
const copyLabel = copyButton.textContent ?? '';

const eur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' });
const eurPrecise = new Intl.NumberFormat('pt-PT', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 3,
});
const percent = new Intl.NumberFormat('pt-PT', { style: 'percent', maximumFractionDigits: 1 });
const rate = new Intl.NumberFormat('pt-PT', { style: 'percent', maximumFractionDigits: 2 });
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const COUNT_MS = 320;
const COPIED_MS = 1800;

let initialized = false;
let shownNet = 0;
let frame = 0;
let copyTimer = 0;
let lastCopyMessage = '';
const touched = new Set<string>();

function parseDecimal(raw: string): number {
  const trimmed = raw.trim();
  return trimmed ? Number(trimmed.replace(',', '.')) : NaN;
}

function currentGrossMode(): 'monthly' | 'annual' {
  const checked = form.querySelector<HTMLInputElement>('input[name="grossMode"]:checked');
  return checked?.value === 'annual' ? 'annual' : 'monthly';
}

function readForm(): RawInput {
  const entries = [...new FormData(form)]
    .filter(([name]) => name !== 'grossMode')
    .map(([name, value]) => [name, String(value)] as const);
  const raw: RawInput = Object.fromEntries(entries);
  if (currentGrossMode() === 'annual' && raw.grossMonthly !== undefined) {
    const val = parseDecimal(raw.grossMonthly);
    if (Number.isFinite(val) && val >= 0) {
      raw.grossMonthly = String(Math.round((val / 14) * 100) / 100);
    }
  }
  return raw;
}

// The legal default lives in the rules; set it before the share-link defaults are read.
ssRateInput.defaultValue = String(Number((SS_EMPLOYEE_RATE * 100).toFixed(2)));
const defaults = readForm();

function syncConditionalControls(): void {
  const marital = form.querySelector<HTMLInputElement>('input[name="maritalStatus"]:checked')?.value;
  const allowSpouse = marital === 'married1';
  spouseDisabledInput.disabled = !allowSpouse;
  if (!allowSpouse) spouseDisabledInput.checked = false;
  wrapSpouseDisabled.classList.toggle('is-disabled', !allowSpouse);

  const depRaw = dependentsInput.value.trim();
  const depVal = depRaw ? Number(depRaw) : 0;
  const allowDisabledDep = Number.isFinite(depVal) && depVal > 0;
  disabledDependentsInput.disabled = !allowDisabledDep;
  if (!allowDisabledDep) disabledDependentsInput.value = '';
  wrapDisabledDependents.classList.toggle('is-disabled', !allowDisabledDep);
}

function updateHints(raw: RawInput): void {
  const mode = currentGrossMode();
  const monthly = parseDecimal(raw.grossMonthly ?? '');
  if (Number.isFinite(monthly) && monthly >= 0) {
    grossHintEl.textContent =
      mode === 'annual'
        ? `Equivale a ${eur.format(monthly)} por mês (÷14)`
        : `Equivale a ${eur.format(monthly * 14)} por ano (×14)`;
  } else {
    grossHintEl.textContent = '';
  }

  const mealType = form.querySelector<HTMLInputElement>('input[name="mealType"]:checked')?.value;
  const cap = mealType === 'card' ? MEAL_EXEMPT_CARD_PER_DAY : MEAL_EXEMPT_CASH_PER_DAY;
  mealHintEl.textContent = `Isento até ${eurPrecise.format(cap)}/dia`;
}

function visibleErrors(errors: FieldErrors, raw: RawInput): FieldErrors {
  const focusedName = document.activeElement?.getAttribute('name');
  const shown: FieldErrors = {};
  for (const [field, message] of Object.entries(errors) as [keyof Input, string][]) {
    const isUnblurredEmpty = field === focusedName && !touched.has(field) && (raw[field] ?? '') === '';
    if (!isUnblurredEmpty) shown[field] = message;
  }
  return shown;
}

function showErrors(errors: FieldErrors): void {
  for (const el of form.querySelectorAll<HTMLElement>('[data-error]')) {
    const field = el.dataset.error as keyof FieldErrors;
    const message = errors[field] ?? '';
    el.textContent = message;
    const control = form.elements.namedItem(field);
    if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
      if (message) control.setAttribute('aria-invalid', 'true');
      else control.removeAttribute('aria-invalid');
    }
  }
}

/** Counts the net amount up or down to `target`; jumps straight there when reduced motion is on. */
function animateNet(target: number): void {
  cancelAnimationFrame(frame);
  const from = shownNet;
  const start = performance.now();
  const step = (now: number) => {
    const t = reduceMotion.matches ? 1 : Math.min(1, (now - start) / COUNT_MS);
    shownNet = from + (target - from) * (1 - (1 - t) ** 3);
    netEl.textContent = eur.format(shownNet);
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

/** Splits everything the employer pays (salary, meal allowance, exempt income) into net, Segurança Social and IRS. */
function renderShares(r: Result): void {
  const total = r.gross + r.mealExempt + r.mealTaxable + r.exempt || 1;
  const parts = [
    { key: 'net', label: 'Para si', value: r.net },
    { key: 'ss', label: 'Segurança Social', value: r.socialSecurity },
    { key: 'irs', label: 'IRS', value: r.irs },
  ];
  legend.replaceChildren(
    ...parts.map(({ key, label, value }) => {
      const share = value / total;
      const seg = results.querySelector<HTMLElement>(`.seg-${key}`)!;
      seg.style.width = `${(share * 100).toFixed(4)}%`;
      return legendItem(key, label, `${eur.format(value)} · ${percent.format(share)}`);
    }),
  );
}

function legendItem(key: string, label: string, value: string): HTMLLIElement {
  const li = document.createElement('li');
  li.className = `key-${key}`;
  const name = document.createElement('span');
  name.textContent = label;
  const amount = document.createElement('strong');
  amount.textContent = value;
  li.append(name, amount);
  return li;
}

function entry(label: string, value: string, sub = false): [HTMLElement, HTMLElement] {
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.textContent = value;
  if (sub) {
    dt.className = 'is-sub';
    dd.className = 'is-sub';
  }
  return [dt, dd];
}

/** An `entry` only when `amount` is not zero. */
const optionalEntry = (label: string, amount: number, sub = false): HTMLElement[] =>
  amount === 0 ? [] : entry(label, eur.format(amount), sub);

function renderBreakdown(r: Result, input: Input): void {
  const grossSubRows =
    r.gross !== input.grossMonthly
      ? [
          ...entry('Vencimento base', eur.format(input.grossMonthly), true),
          ...optionalEntry('Duodécimos', r.twelfths, true),
          ...optionalEntry('Trabalho suplementar', input.overtime, true),
          ...optionalEntry('Outros rendimentos (IRS e SS)', input.otherIrsSs, true),
          ...optionalEntry('Outros rendimentos (só IRS)', input.otherIrsOnly, true),
        ]
      : [];

  breakdown.replaceChildren(
    ...entry('Bruto mensal', eur.format(r.gross)),
    ...grossSubRows,
    ...optionalEntry('Rendimentos isentos', r.exempt),
    ...optionalEntry('Subsídio de alimentação isento', r.mealExempt),
    ...optionalEntry('Subsídio de alimentação tributável', r.mealTaxable),
    ...entry(`Segurança Social (${rate.format(input.ssRate)})`, `−${eur.format(r.socialSecurity)}`),
    ...entry(`IRS retido, tabela ${r.table}`, `−${eur.format(r.irs)}`),
    ...entry('Taxa efetiva de IRS', percent.format(r.effectiveIrsRate)),
  );
}

/** The bracket's range: "até X €", or "acima de X €" for the last band, whose lower limit is the previous band's. */
function bracketRange(r: Result, input: Input): string {
  const { upTo } = r.bracket;
  if (Number.isFinite(upTo)) return `até ${eur.format(upTo)}`;
  const table = RULES[input.region].tables[r.table];
  return `acima de ${eur.format(penultimateLimit(table))}`;
}

function renderDetails(r: Result, input: Input): void {
  details.replaceChildren(
    ...entry(`Escalão, tabela ${r.table}`, bracketRange(r, input)),
    ...entry('Taxa marginal', rate.format(r.bracket.rate)),
    ...entry('Parcela a abater', eur.format(r.bracket.deduction)),
    ...(input.dependents > 0 ? entry('Parcela por dependente', eur.format(r.bracket.perDependent)) : []),
    ...entry('Bruto anual', eur.format(r.annualGross)),
    ...entry('Custo mensal para a entidade patronal', eur.format(r.employerCostMonthly)),
    ...entry('Custo anual para a entidade patronal', eur.format(r.employerCostAnnual)),
  );
}

function renderResult(r: Result, input: Input): void {
  if (!initialized) {
    initialized = true;
    shownNet = r.net;
    netEl.textContent = eur.format(r.net);
  } else {
    animateNet(r.net);
  }

  if (r.netCard > 0) {
    splitEl.textContent = `${eur.format(r.netBank)} em conta · ${eur.format(r.netCard)} em cartão refeição`;
    splitEl.hidden = false;
  } else {
    splitEl.hidden = true;
  }

  annualEl.textContent = `${eur.format(r.annualNet)} por ano (inclui subsídios)`;

  if (input.period === 'november') {
    const reduction = percent.format(1 - RULES[input.region].novemberRelief.factor);
    novemberNoteEl.hidden = false;
    novemberNoteEl.textContent = r.novemberReliefApplied
      ? `Alívio de novembro aplicado: retenção reduzida em ${reduction}.`
      : 'Sem alívio de novembro: remuneração acima do penúltimo escalão.';
  } else {
    novemberNoteEl.hidden = true;
  }

  netCompactEl.textContent = eur.format(r.net);
  annualCompactEl.textContent = `${eur.format(r.annualNet)} / ano`;

  renderShares(r);
  renderBreakdown(r, input);
  renderDetails(r, input);
}

function saveLink(query: string): void {
  history.replaceState(null, '', query ? `?${query}` : location.pathname);
}

async function copyLink(): Promise<void> {
  let message: string;
  try {
    await navigator.clipboard.writeText(location.href);
    message = 'Ligação copiada';
  } catch {
    message = 'Não foi possível copiar';
  }
  const announced = message === lastCopyMessage ? `${message}\u00A0` : message;
  lastCopyMessage = announced;
  copyButton.textContent = message;
  copyStatusEl.textContent = '';
  requestAnimationFrame(() => {
    copyStatusEl.textContent = announced;
  });
  clearTimeout(copyTimer);
  copyTimer = window.setTimeout(() => {
    copyButton.textContent = copyLabel;
    copyStatusEl.textContent = '';
  }, COPIED_MS);
}

function openChangedDisclosures(raw: RawInput): void {
  const incomeFields: (keyof Input)[] = ['overtime', 'otherIrsSs', 'otherIrsOnly', 'otherExempt', 'ssRate'];
  const situationFields: (keyof Input)[] = ['disabled', 'spouseDisabled', 'disabledDependents', 'period'];
  const differs = (fields: (keyof Input)[]): boolean =>
    fields.some((name) => (raw[name] ?? '') !== (defaults[name] ?? ''));
  if (differs(incomeFields)) moreIncomeEl.open = true;
  if (differs(situationFields)) moreSituationEl.open = true;
}

function render(): void {
  syncConditionalControls();
  const raw = readForm();
  updateHints(raw);
  const query = toQuery(raw, defaults);
  resetButton.hidden = query === '';

  const parsed = parseInput(raw);
  showErrors(parsed.ok ? {} : visibleErrors(parsed.errors, raw));
  results.classList.toggle('is-invalid', !parsed.ok);
  mobileBar.classList.toggle('is-invalid', !parsed.ok);
  invalidEl.hidden = parsed.ok;
  copyButton.disabled = !parsed.ok;
  if (!parsed.ok) return;

  renderResult(simulate(parsed.input, RULES[parsed.input.region]), parsed.input);
  saveLink(query);
}

function handleGrossModeChange(): void {
  const val = parseDecimal(grossMonthlyInput.value);
  if (Number.isFinite(val) && val >= 0) {
    const converted = currentGrossMode() === 'annual' ? val * 14 : val / 14;
    grossMonthlyInput.value = String(Number(converted.toFixed(2)));
  }
  render();
}

function handleReset(): void {
  touched.clear();
  form.reset();
  moreIncomeEl.open = false;
  moreSituationEl.open = false;
  history.replaceState(null, '', location.pathname);
  render();
}

for (const radio of form.querySelectorAll<HTMLInputElement>('input[name="grossMode"]')) {
  radio.addEventListener('change', handleGrossModeChange);
}
form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('focusout', (event) => {
  const name = (event.target as HTMLElement | null)?.getAttribute('name');
  if (!name || name === 'grossMode' || touched.has(name)) return;
  touched.add(name);
  render();
});
form.addEventListener('input', (event) => {
  if ((event.target as HTMLInputElement | null)?.name === 'grossMode') return;
  render();
});
copyButton.addEventListener('click', copyLink);
resetButton.addEventListener('click', handleReset);

fillForm(form, location.search);
for (const [name] of new URLSearchParams(location.search)) {
  if (name !== 'grossMode') touched.add(name);
}
syncConditionalControls();
openChangedDisclosures(readForm());
render();
