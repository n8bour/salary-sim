import { simulate, type Result } from './calc';
import { CONTINENTE_2026, SS_EMPLOYEE_RATE } from './rules/pt-2026';
import { parseInput, type FieldErrors, type RawInput } from './parse';
import './style.css';

const $ = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;

const form = $<HTMLFormElement>('#simulator');
const results = $('#results');
const netEl = $('#net');
const annualEl = $('#annual');
const invalidEl = $('#invalid');
const legend = $('#legend');
const breakdown = $('#breakdown');

const eur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' });
const percent = new Intl.NumberFormat('pt-PT', { style: 'percent', maximumFractionDigits: 1 });
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const COUNT_MS = 320;

let shownNet = 0;
let frame = 0;

function readForm(): RawInput {
  const entries = [...new FormData(form)].map(([name, value]) => [name, String(value)]);
  const fields = Object.fromEntries(entries);
  const twelfthsShare = fields.twelfths === undefined ? '0' : '2';
  return { region: 'continente', ssRate: '11', period: 'regular', twelfthsShare, ...fields };
}

function showErrors(errors: FieldErrors): void {
  for (const el of form.querySelectorAll<HTMLElement>('[data-error]')) {
    el.textContent = errors[el.dataset.error as keyof FieldErrors] ?? '';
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

/** Splits everything the employer pays (salary plus meal allowance) into net, Segurança Social and IRS. */
function renderShares(r: Result): void {
  const total = r.gross + r.mealExempt + r.mealTaxable || 1;
  const parts = [
    { key: 'net', label: 'Para si', value: r.net },
    { key: 'ss', label: 'Segurança Social', value: r.socialSecurity },
    { key: 'irs', label: 'IRS', value: r.irs },
  ];
  let offset = 0;
  legend.replaceChildren(
    ...parts.map(({ key, label, value }) => {
      const share = value / total;
      const seg = results.querySelector<HTMLElement>(`.seg-${key}`)!;
      seg.style.transform = `translateX(${offset * 100}%) scaleX(${share})`;
      offset += share;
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

function entry(label: string, value: string): [HTMLElement, HTMLElement] {
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.textContent = value;
  return [dt, dd];
}

function renderBreakdown(r: Result): void {
  breakdown.replaceChildren(
    ...entry('Bruto mensal', eur.format(r.gross)),
    ...entry('Subsídio de alimentação isento', eur.format(r.mealExempt)),
    ...entry('Subsídio de alimentação tributável', eur.format(r.mealTaxable)),
    ...entry(`Segurança Social (${percent.format(SS_EMPLOYEE_RATE)})`, `−${eur.format(r.socialSecurity)}`),
    ...entry(`IRS retido, tabela ${r.table}`, `−${eur.format(r.irs)}`),
    ...entry('Taxa efetiva de IRS', percent.format(r.effectiveIrsRate)),
  );
}

function renderResult(r: Result, twelfths: boolean): void {
  animateNet(r.net);
  annualEl.textContent = `${eur.format(r.annualNet)} por ano, em ${twelfths ? 12 : 14} pagamentos`;
  renderShares(r);
  renderBreakdown(r);
}

function render(): void {
  const parsed = parseInput(readForm());
  showErrors(parsed.ok ? {} : parsed.errors);
  results.classList.toggle('is-invalid', !parsed.ok);
  invalidEl.hidden = parsed.ok;
  if (parsed.ok) renderResult(simulate(parsed.input, CONTINENTE_2026), parsed.input.twelfthsShare > 0);
}

form.addEventListener('input', render);
render();
