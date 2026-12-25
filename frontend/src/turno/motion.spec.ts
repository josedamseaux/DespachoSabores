import { describe, expect, it } from "vitest";
import { Motion, simulate } from "./motion";
import type { State, Player } from "./turno";

const player=(id:string,x=100,y=100):Player => ({id,x,y,role:"Cocina",cool:0,inputSeq:0,inputX:0,inputY:0} as Player);
const state=(players:Player[],time=0,objects:State["objects"]=[]):State =>
  ({players,time,objects,status:"play",spills:[],floor:[],alejo:null,flor:null} as unknown as State);

describe("movimiento con latencia",()=>{
  it("responde al siguiente fotograma antes del acuse del servidor",()=>{
    const motion=new Motion();
    motion.receive(state([player("me")]),"me",1000,145);
    motion.input({x:1,y:0},1000);
    expect(motion.frame(1016).get("me")!.x).toBeCloseTo(103.52,1);
    expect(motion.frame(1032).get("me")!.x).toBeCloseTo(107.04,1);
    motion.input({x:0,y:0},1032);
    expect(motion.frame(1064).get("me")!.x).toBeCloseTo(107.04,1);
  });
  it("respeta paredes, objetos del suelo y colisión de jugadores",()=>{
    const p=player("me",100);
    const wall={label:"Pared",x:135,y:100,w:10,h:150} as State["objects"][number];
    expect(simulate(state([p],0,[wall]),p,{x:100,y:100,cool:0},{x:1,y:0},200).x).toBeLessThanOrEqual(114.1);
    const s=state([p,player("otro",145)]);
    expect(simulate(s,p,{x:100,y:100,cool:0},{x:1,y:0},200).x).toBeLessThanOrEqual(113.1);
    s.players.pop();s.floor=[{x:140,y:100,item:{name:"objeto"}}];
    expect(simulate(s,p,{x:100,y:100,cool:0},{x:1,y:0},200).x).toBeLessThanOrEqual(112.1);
  });
  it("normaliza diagonales y no predice indefinidamente sin conexión",()=>{
    const motion=new Motion(),p=player("me");
    motion.receive(state([p]),"me",1000,100);
    motion.input({x:1,y:1},1000);
    const a=motion.frame(1100).get("me")!;
    expect(Math.hypot(a.x-100,a.y-100)).toBeCloseTo(22,1);
    const b=motion.frame(3000).get("me")!;
    expect(motion.frame(5000).get("me")).toEqual(b);
    expect(Math.hypot(b.x-100,b.y-100)).toBeLessThan(49);
  });
  it("el acuse consume la predicción y converge a la posición autorizada",()=>{
    const motion=new Motion(),p=player("me");
    motion.receive(state([p]),"me",1000,120);
    const seq=motion.input({x:1,y:0},1000);
    motion.frame(1040);
    motion.input({x:0,y:0},1040);
    motion.receive(state([{...p,x:106,inputSeq:seq,inputX:1}],.05),"me",1120,120);
    motion.receive(state([{...p,x:108,inputSeq:seq+1,inputX:0}],.1),"me",1170,120);
    for(let i=1186;i<1800;i+=16)motion.frame(i);
    expect(motion.frame(1800).get("me")!.x).toBeCloseTo(108,1);
  });
  it("interpola a otro jugador sin avanzar más allá de lo confirmado",()=>{
    const motion=new Motion(),p=player("me");
    motion.receive(state([p,player("other",100)],0),"me",1000,100);
    for (const t of [1016,1032,1048]) motion.frame(t);
    motion.receive(state([p,player("other",111)],.05),"me",1050,100);
    for (const t of [1064,1080,1096]) motion.frame(t);
    motion.receive(state([p,player("other",122)],.1),"me",1100,100);
    const x=motion.frame(1116).get("other")!.x;
    expect(x).toBeGreaterThan(100);expect(x).toBeLessThan(111);
    expect(motion.frame(1500).get("other")!.x).toBeLessThanOrEqual(122);
  });
  it("reinicia el historial para una partida nueva",()=>{
    const motion=new Motion();
    motion.receive(state([player("me")]),"me",1000,100);
    motion.input({x:1,y:0},1000);
    motion.reset();
    expect(motion.frame(1050).size).toBe(0);
    motion.receive(state([player("me",500)]),"me",1100,100);
    expect(motion.frame(1120).get("me")!.x).toBe(500);
  });
});
