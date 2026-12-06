import { simulate, type Input, type Result } from './calc';
import { RULES } from './rules';
import { SS_EMPLOYEE_RATE } from './rules/pt-2026';
import { penultimateLimit } from './rules/table';
import { parseInput, type FieldErrors, type RawInput } from './parse';
import { fillForm, toQuery } from './share';
import './style.css';

const $ = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;

const form = $<HTMLFormElement>('#simulator');
const results = $('#results');
const netEl = $('#net');
const annualEl = $('#annual');
const invalidEl = $('#invalid');
const legend = $('#legend');
const breakdown = $('#breakdown');
const details = $('#details');
const copyButton = $<HTMLButtonElement>('#copy');
const copyLabel = copyButton.textContent;

const eur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' });
const percent = new Intl.NumberFormat('pt-PT', { style: 'percent', maximumFractionDigits: 1 });
const rate = new Intl.NumberFormat('pt-PT', { style: 'percent', maximumFractionDigits: 2 });
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const COUNT_MS = 320;
const COPIED_MS = 1800;

let shownNet = 0;
let frame = 0;

function readForm(): RawInput {
  const entries = [...new FormData(form)].map(([name, value]) => [name, String(value)]);
  return Object.fromEntries(entries);
}

// The legal default lives in the rules; set it before the share-link defaults are read.
$<HTMLInputElement>('input[name="ssRate"]').defaultValue = String(Number((SS_EMPLOYEE_RATE * 100).toFixed(2)));
const defaults = readForm();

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

/** Splits everything the employer pays (salary, meal allowance, exempt income) into net, Segurança Social and IRS. */
function renderShares(r: Result): void {
  const total = r.gross + r.mealExempt + r.mealTaxable + r.exempt || 1;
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

/** An `entry` only when `amount` is not zero. */
const optionalEntry = (label: string, amount: number): HTMLElement[] =>
  amount === 0 ? [] : entry(label, eur.format(amount));

function renderBreakdown(r: Result, input: Input): void {
  breakdown.replaceChildren(
    ...entry('Bruto mensal', eur.format(r.gross)),
    ...optionalEntry('Inclui trabalho suplementar', input.overtime),
    ...optionalEntry('Inclui outros rendimentos sujeitos a IRS e SS', input.otherIrsSs),
    ...optionalEntry('Inclui outros rendimentos sujeitos só a IRS', input.otherIrsOnly),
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
    ...entry('Parcela por dependente', eur.format(r.bracket.perDependent)),
    ...entry('Bruto anual', eur.format(r.annualGross)),
    ...entry('Custo mensal para a entidade patronal', eur.format(r.employerCostMonthly)),
    ...entry('Custo anual para a entidade patronal', eur.format(r.employerCostAnnual)),
  );
}

/** 12 monthly payments plus one per subsídio paid as a lump sum (a half counts as a payment). */
const paymentCount = (input: Input): number => 12 + Math.ceil(2 - input.twelfthsShare);

function renderResult(r: Result, input: Input): void {
  animateNet(r.net);
  annualEl.textContent = `${eur.format(r.annualNet)} por ano, em ${paymentCount(input)} pagamentos`;
  renderShares(r);
  renderBreakdown(r, input);
  renderDetails(r, input);
}

function saveLink(): void {
  const query = toQuery(readForm(), defaults);
  history.replaceState(null, '', query ? `?${query}` : location.pathname);
}

async function copyLink(): Promise<void> {
  try {
    await navigator.clipboard.writeText(location.href);
    copyButton.textContent = 'Ligação copiada';
  } catch {
    copyButton.textContent = 'Não foi possível copiar';
  }
  setTimeout(() => (copyButton.textContent = copyLabel), COPIED_MS);
}

function render(): void {
  const parsed = parseInput(readForm());
  showErrors(parsed.ok ? {} : parsed.errors);
  results.classList.toggle('is-invalid', !parsed.ok);
  invalidEl.hidden = parsed.ok;
  if (!parsed.ok) return;
  renderResult(simulate(parsed.input, RULES[parsed.input.region]), parsed.input);
  saveLink();
}

form.addEventListener('input', render);
copyButton.addEventListener('click', copyLink);
fillForm(form, location.search);
render();
