const flavors = ['Fresa', 'Chocolate', 'Vainilla'];
const names = ['Cupcakes', 'Lluvia de ingredientes', 'La gran torta', 'Las velas'];
const { capacity } = require('../service');
function start(s) {
  s.breakAt = Infinity;
  s.objects = [
    ['Horno pastelero',180,350,180,90], ['Montaje',500,500,180,100],
    ['Decoración',820,350,180,90], ['Gustavo',500,850,220,100]
  ].map(([label,x,y,w,h])=>({label,x,y,w,h,factory:true}));
  s.players.forEach((p,i)=>{p.x=300+i*130;p.y=690;});
  s.endsAt=720;
  s.party={factory:true,index:0,name:names[0],count:s.players.length,done:0,goal:2,flavor:flavors[Math.floor(Math.random()*3)],drops:[],next:0,stack:0,candles:0,beat:0,beatAt:0,hint:'Atrapa un bizcocho en la cinta',cake:'mix'};
}
function update(s) {
  const b=s.party;
  if(b.index<3 && s.time>=b.next){
    b.next=s.time+[2.8,1.8,2.2][b.index];
    const flavor=Math.random()<.65?b.flavor:flavors[Math.floor(Math.random()*3)];
    b.drops.push({x:100+Math.random()*800,y:90,flavor,born:s.time});
  }
  for(const d of b.drops){
    d.y=90+(s.time-d.born)*(b.index===1?110:75);
    const p=s.players.find(p=>p.bag.length<capacity(p)&&Math.hypot(p.x-d.x,p.y-d.y)<34);
    if(p){p.bag.push({cake:'raw',name:d.flavor});d.caught=true;}
  }
  b.drops=b.drops.filter(d=>!d.caught&&d.y<280);
  if(b.index===3){b.beat=((s.time-b.beatAt)%2)/2;b.hint='Gustavo: pulsa E cuando la barra esté en verde';}
  else b.hint=`Gustavo quiere ${b.flavor} · atrapa, hornea, decora y monta (${b.stack}/${b.index===2?5:1})`;
}
function interact(s,p,o,k,dt){
  const b=s.party,a=p.bag[0];
  if(b.index===3){if(o.label==='Gustavo'&&k.press&&b.beat>=.32&&b.beat<=.68){b.candles++;b.beatAt=s.time;if(b.candles===3)b.won=true;}return true;}
  if(o.label==='Horno pastelero'&&a?.cake==='raw'&&k.use){p.progress+=dt/2;if(p.progress>=1){a.cake='baked';p.progress=0;s.stats[p.id].cooked++;}}
  if(o.label==='Decoración'&&a?.cake==='baked'&&k.use){p.progress+=dt/1.5;if(p.progress>=1){a.cake='decorated';p.progress=0;}}
  if(o.label==='Montaje'&&k.press&&a?.cake==='decorated'){
    p.bag.shift();if(a.name!==b.flavor){p.notice='Sabor incorrecto';p.noticeUntil=s.time+2;return true;}
    b.stack++;if(b.stack>=(b.index===2?5:1)){b.stack=0;b.done++;s.served++;s.cash+=20;s.stats[p.id].delivered++;if(b.done>=b.goal){b.index++;b.name=names[b.index];b.done=0;b.goal=b.index===1?3:1;b.drops=[];b.beatAt=s.time;} }
    if(b.index<3)b.flavor=flavors[Math.floor(Math.random()*3)];
  }
  return true;
}
module.exports={min:1,start,update,interact,rules(time,n,s){return {party:true,count:0,wave:s.party.index+1};},finished:s=>s.rep<=0||s.time>=s.endsAt||s.party.won,result:s=>s.party.won?'¡Feliz cumpleaños, Gustavo!':'Fiesta incompleta · '+s.party.name};
