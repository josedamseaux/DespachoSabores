import { Component, signal, HostListener, OnDestroy } from "@angular/core";
import { io } from "socket.io-client";
import type { Game } from "phaser";
export interface Item {
  name?: string;
  dirty?: string;
  lot?: string;
  ready?: boolean;
  prepared?: boolean;
}
export interface Player {
  id: string;
  slot: number;
  name: string;
  role: string;
  x: number;
  y: number;
  progress: number;
  bag: Item[];
  choice: string;
  lot: string;
  route: string[];
  cool: number;
  target?: number;
}
export interface Station {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  phase?: string;
  order: string[];
  item?: string;
  wait: number;
  limit: number;
  dishes: string[];
}
export interface State {
  players: Player[];
  objects: Station[];
  cash: number;
  time: number;
  wave: number;
  combo: number;
  rep: number;
  clean: { plato: number; taza: number; vaso: number };
  sink: string[];
  wash: number;
  pass: Item[];
  stock: Record<string, number>;
  oven?: { name: string; wait: number };
  served: number;
  status: string;
}
@Component({
  selector: "app-root",
  templateUrl: "./turno.html",
  styleUrl: "./turno.scss",
})
export class Turno implements OnDestroy {
  socket = io(
    location.port === "4200" ? "http://localhost:3000" : location.origin,
    { autoConnect: false },
  );
  state = signal<State | null>(null);
  error = signal("");
  busy = signal(false);
  code = signal("");
  role = "Cocina";
  keys = new Set<string>();
  game?: Game;
  constructor() {
    this.socket.on("state", (s: State) => this.state.set(s));
    this.socket.on("connect_error", () =>
      this.fail("No hay conexión con el servidor"),
    );
    this.socket.on("disconnect", () =>
      this.fail("Conexión cerrada. Vuelve a entrar."),
    );
  }
  fail(message: string) {
    this.state.set(null);
    this.code.set("");
    this.busy.set(false);
    this.error.set(message);
    this.socket.disconnect();
    this.keys.clear();
  }
  async join(name: string, code: string) {
    if (!name.trim()) {
      this.error.set("Escribe tu nombre");
      return;
    }
    this.error.set("");
    this.busy.set(true);
    try {
      if (!this.game)
        this.game = (await import("./render")).mount(
          () => this.state(),
          () => this.socket.id,
        );
      this.socket.connect();
      this.socket
        .timeout(9000)
        .emit(
          "join",
          { name, role: this.role, code },
          (err: unknown, msg: string, key: string) => {
            this.busy.set(false);
            if (err || msg) {
              this.fail(msg || "Tiempo de espera agotado");
              return;
            }
            this.code.set(key);
          },
        );
    } catch {
      this.fail("Error al cargar el juego");
    }
  }
  @HostListener("window:keydown", ["$event"])
  @HostListener("window:keyup", ["$event"])
  keyboard(e: KeyboardEvent) {
    if (e.repeat || this.state()?.status !== "play") return;
    const down = e.type === "keydown";
    if (e.code === "Space") e.preventDefault();
    if (down) this.keys.add(e.code);
    else this.keys.delete(e.code);
    this.send(down ? e.code : "");
  }
  @HostListener("window:blur")
  clear() {
    this.keys.clear();
    this.send("");
  }
  send(key: string) {
    const k = (c: string) => +this.keys.has(c);
    if (this.socket.connected)
      this.socket.emit("keys", {
        x: k("KeyD") - k("KeyA"),
        y: k("KeyS") - k("KeyW"),
        use: k("KeyE") || k("Space"),
        dash: key.startsWith("Shift"),
        swap: key === "KeyQ",
        next: key === "KeyR",
        batch: key === "KeyB",
        discard: key === "KeyX",
      });
  }
  leave() {
    location.reload();
  }
  ngOnDestroy() {
    this.socket.disconnect();
    this.game?.destroy(true);
  }
}
