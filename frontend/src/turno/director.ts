import { Component, input, output } from '@angular/core';
import type { State } from './turno';

@Component({
  selector: 'director-panel',
  template: `
    @if (state().director; as d) {
      <strong>El encargado</strong>
      <p>Reduce la reputación a cero.</p>
      <div>
        Energía <b>{{ floor(d.energy) }} / 100</b>
      </div>
      <progress [value]="d.energy" max="100"></progress>
      @for (power of d.powers; track power.label; let i = $index) {
        <button [disabled]="!!blocked(i)" (click)="use.emit(i)">
          <kbd>{{ i + 1 }}</kbd> {{ power.label }}
          <span>{{ blocked(i) || '−' + power.cost }}</span>
        </button>
      }
      <p aria-live="polite">{{ d.showUntil > state().time ? '✓ ' + d.last : 'Teclas 1–6 o clic' }}</p>
    }
  `,
  styles: [
    `
      :host {
        position: absolute;
        inset: 13% 0 0 67.568%;
        background: #102e30;
        padding: 1.9cqw;
        text-align: left;
        color: #fff0cc;
        font: 700 1.5cqw system-ui;
      }
      strong {
        color: #ffd46d;
        font: 700 2.45cqw Georgia;
      }
      p {
        font-size: 1.4cqw;
        margin: 0.7cqw 0 2cqw;
      }
      div {
        display: flex;
        justify-content: space-between;
        color: #84e1bc;
      }
      progress {
        width: 100%;
        height: 1.5cqw;
        accent-color: #ffc045;
        margin: 0 0 1.1cqw;
      }
      button {
        cursor: pointer;
        background: #ffedc5;
        color: #183636;
        border: 0;
        border-radius: 0.65cqw;
        width: 100%;
        font: inherit;
        display: flex;
        align-items: center;
        gap: 0.7cqw;
        margin: 0 0 1cqw;
        padding: 1.1cqw 0.8cqw;
        box-shadow: 0 0.28cqw #b98246;
      }
      kbd {
        padding: 0.3cqw 0.55cqw;
        border-radius: 0.38cqw;
        background: #18564b;
        color: #fff4d6;
      }
      button:hover:enabled {
        background: #ffcf79;
      }
      button:disabled {
        background: #315553;
        color: #d4e4d7;
        box-shadow: none;
        cursor: default;
      }
      span {
        margin-left: auto;
        font-size: 1.2cqw;
      }
    `,
  ],
})
export class DirectorPanel {
  state = input.required<State>();
  use = output<number>();
  floor = Math.floor;
  blocked(i: number) {
    const s = this.state(),
      d = s.director!,
      power = d.powers[i];
    const wait = Math.ceil(Math.max(d.next, power.readyAt) - s.time);
    if (wait > 0) return wait + ' s';
    if (power.cost > d.energy) return 'Falta ' + Math.ceil(power.cost - d.energy);
    if ((i === 1 && s.broken) || (i === 3 && s.fire) || (i === 4 && !!s.alejo)) return 'En uso';
    if (
      i === 5 &&
      !s.objects.some(
        (o) => o.phase === 'order' && o.order.length === 1 && !o.dishes.length && o.wait >= 15,
      )
    )
      return 'Sin mesa';
    return '';
  }
}
