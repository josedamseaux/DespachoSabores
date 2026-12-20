import { Component, input, output, signal } from '@angular/core';
import { ModeIcon } from './mode-icon';
import { Cook } from './cook';
import { description, modes } from './modes';

@Component({
  selector: 'game-entrance',
  imports: [ModeIcon, Cook],
  templateUrl: './entrance.html',
  styleUrl: './entrance.scss',
})
export class Entrance {
  busy = input(false);
  error = input('');
  enter = output<{ name: string; code: string; mode: string; role: string }>();
  reset = output<void>();
  modes = modes;
  description = description;
  selected = signal('');
  role = 'Cocina';
  name = '';
  code = '';
  open(mode: string) {
    this.reset.emit();
    this.selected.set(mode);
  }
  submit() {
    this.enter.emit({
      name: this.name,
      code: this.selected() === 'join' ? this.code : '',
      mode: this.selected(),
      role: this.role,
    });
  }
}
