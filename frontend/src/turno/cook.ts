import { Component, HostListener, OnDestroy, output, signal } from '@angular/core';
import { serverUrl } from './modes';

type Recipe = { name: string; path: string[] };
const steps: Record<string, string> = {
  Heladera: 'Elige los ingredientes',
  Preparación: 'Prepara la mezcla',
  Horno: 'Retira del horno',
  Hornillas: 'Apaga el fuego',
  Cafetera: 'Extrae el café',
  Bebidas: 'Mezcla la bebida',
  Tortas: 'Corta una porción',
  Servir: '¡Sirve el pedido!',
};
const icons: [RegExp, string][] = [
  [/Pan de/, '🥖'],
  [/Yogurt/, '🥣'],
  [/toast/, '🥑'],
  [/Tostado/, '🥪'],
  [/Wok/, '🍚'],
  [/Pollo/, '🍗'],
  [/Hamburguesa/, '🍔'],
  [/Ñoquis/, '🍝'],
  [/Papas/, '🥔'],
  [/frutos rojos/, '🍓'],
  [/Carrot/, '🥕'],
  [/Lemon/, '🍋'],
  [/Rogel|Bombón/, '🍰'],
  [/Espresso|Café|Cortado/, '☕'],
  [/Jugo|Licuado|Pomelada/, '🥤'],
];

@Component({
  selector: 'solo-cook',
  templateUrl: './cook.html',
  styleUrl: './cook.scss',
})
export class Cook implements OnDestroy {
  exit = output<void>();
  all = signal<Recipe[]>([]);
  group = 'Platos';
  groups = ['Platos', 'Tortas', 'Cafés', 'Bebidas'];
  error = signal(false);
  recipe?: Recipe;
  tasks: string[] = [];
  index = signal(0);
  cursor = signal(0);
  center = signal(52);
  mark = signal<number | null>(null);
  score = signal<number | null>(null);
  best = signal<Record<string, number>>({});
  record = false;
  saved = true;
  private points = 0;
  private frame = 0;
  private delay?: ReturnType<typeof setTimeout>;
  private since = 0;
  private store = 'despacho.cook.v1';

  constructor() {
    try {
      this.best.set(JSON.parse(localStorage.getItem(this.store) || '{}') || {});
    } catch {
      this.saved = false;
    }
    void this.load();
  }

  async load() {
    this.error.set(false);
    try {
      const r = await fetch(serverUrl + '/api/recipes');
      if (!r.ok) throw new Error();
      const list: Recipe[] = await r.json();
      if (!Array.isArray(list) || !list.length) throw new Error();
      this.all.set(list);
    } catch {
      this.error.set(true);
    }
  }
  recipes() {
    return this.all().filter(
      (r) =>
        (({ Cafetera: 'Cafés', Tortas: 'Tortas', Bebidas: 'Bebidas' }) as Record<string, string>)[
          r.path[0]
        ] === this.group ||
        (r.path[0] === 'Heladera' && this.group === 'Platos'),
    );
  }
  icon(name: string) {
    return icons.find(([re]) => re.test(name))?.[1] || '🥧';
  }
  medal(n: number) {
    return n >= 90 ? '🥇 Oro' : n >= 75 ? '🥈 Plata' : n >= 55 ? '🥉 Bronce' : 'Sigue practicando';
  }
  task() {
    const step = this.tasks[this.index()];
    const name = this.recipe!.name;
    if (step === 'Preparación') {
      if (name === 'Papas al horno') return 'Corta las papas';
      if (name.startsWith('Wok')) return 'Pica las verduras';
      if (name === 'Avocado toast') return 'Tritura la palta';
      if (name === 'Pollo crocante') return 'Reboza el pollo';
      if (name === 'Hamburguesa') return 'Dale forma a la carne';
      if (name.startsWith('Tostado')) return 'Arma el tostado';
      if (name.startsWith('Yogurt')) return 'Añade la granola';
    }
    if (step === 'Hornillas' && name === 'Ñoquis') return 'Escurre los ñoquis';
    if (step === 'Hornillas' && name.startsWith('Wok')) return 'Saltea en el wok';
    if (step === 'Bebidas' && name.startsWith('Jugo')) return 'Exprime la fruta';
    if (step === 'Servir' && /Cortado|Café con/.test(name)) return 'Añade la leche';
    return steps[step];
  }

  start(r: Recipe) {
    this.stop();
    this.recipe = r;
    this.tasks = [...r.path, 'Servir'];
    this.points = 0;
    this.score.set(null);
    this.index.set(0);
    this.beginStep();
  }
  private beginStep() {
    this.mark.set(null);
    this.center.set(28 + Math.random() * 44);
    this.cursor.set(0);
    this.since = performance.now();
    const update = () => {
      const t = (performance.now() - this.since) / (1750 - 130 * this.index());
      this.cursor.set(100 * (1 - Math.abs(1 - (t % 2))));
      this.frame = requestAnimationFrame(update);
    };
    this.frame = requestAnimationFrame(update);
  }
  @HostListener('window:keydown', ['$event'])
  key(e: KeyboardEvent) {
    if (!this.recipe || this.score() !== null || !['Space', 'KeyE'].includes(e.code)) return;
    e.preventDefault();
    if (!e.repeat) this.hit();
  }
  hit() {
    if (!this.recipe || this.mark() !== null || this.score() !== null) return;
    cancelAnimationFrame(this.frame);
    const diff = Math.abs(this.cursor() - this.center());
    const timePenalty = Math.max(0, Math.floor((performance.now() - this.since - 3500) / 1000));
    const value = Math.max(0, Math.round(100 - 2 * diff - (diff > 14 ? 20 : 0) - timePenalty));
    this.mark.set(value);
    this.points += value;
    this.delay = setTimeout(() => {
      if (this.index() + 1 < this.tasks.length) {
        this.index.update((i) => i + 1);
        this.beginStep();
      } else {
        const name = this.recipe!.name;
        const total = Math.round(this.points / this.tasks.length);
        this.score.set(total);
        this.record = total > (this.best()[name] ?? -1);
        if (this.record) {
          this.best.update((old) => ({ ...old, [name]: total }));
          try {
            localStorage.setItem(this.store, JSON.stringify(this.best()));
          } catch {
            this.saved = false;
          }
        }
      }
    }, 650);
  }
  stop() {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.delay);
    this.recipe = undefined;
  }
  ngOnDestroy() {
    this.stop();
  }
}
