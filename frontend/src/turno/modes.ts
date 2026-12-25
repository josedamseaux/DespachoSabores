export const serverUrl = location.port === '4200' ? 'http://localhost:3000' : location.origin;

export const modes = [
  {
    id: 'survival',
    name: 'Supervivencia',
    count: '1–4',
    kind: 'Cooperativo',
    rules:
      'Mantén el restaurante abierto todo lo que puedas. Si la reputación llega a cero, se acaba el turno.',
  },
  {
    id: 'birthday',
    name: 'Cumpleaños',
    count: '1–4',
    kind: 'Por fases',
    rules:
      'Atrapa bizcochos, hornéalos, decóralos y monta las tortas favoritas de Gustavo antes de soplar las velas.',
  },
  {
    id: 'manager',
    name: 'El encargado',
    count: '3 vs. 1',
    kind: 'Asimétrico',
    rules:
      'Tres jugadores defienden el restaurante durante 10 minutos. El encargado usa las teclas 1–6 para provocar incidentes y llevar la reputación a cero.',
  },
  {
    id: 'chain',
    name: 'La cadena humana',
    count: '4',
    kind: 'Por relevos',
    rules:
      'Sirvan 8 mesas en 6 minutos. Cada 90 s cambian los puestos. Usen E en los pases o F para lanzar al siguiente jugador. X descarta sobrantes.',
  },
  {
    id: 'tips',
    name: 'La última propina',
    count: '2–4',
    kind: 'Rivalidad',
    rules:
      'Gana quien acumule más propinas en 5 minutos. Comanda +1 €, cocina +2 €, entrega +3 € y lavado +1 €. Hay extras por rapidez y clientes generosos. Si la reputación llega a cero, pierden todos.',
  },
  {
    id: 'cook',
    name: 'Let’s Cook',
    count: '1',
    kind: 'Individual',
    rules: 'Elige un plato y acierta en la zona verde en cada paso.',
  },
];
export const description = (id: string) => modes.find((m) => m.id === id) || modes[0];
export const multiplayer = modes.filter((m) => m.id !== 'cook');
export interface Director {
  energy: number;
  next: number;
  rushUntil: number;
  last: string;
  showUntil: number;
  uses: number;
  powers: { label: string; cost: number; readyAt: number }[];
}
export interface Party {
  factory?:boolean; flavor?:string; stack?:number; goal?:number; drops?:{x:number;y:number;flavor:string}[];
  name: string;
  index: number;
  hint: string;
  done: number;
  count: number;
  carrier?: string;
  candles: number;
  beat: number;
  cake: string;
}
