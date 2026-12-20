// Desde la raíz, ejecuta node frontend/modes-smoke.cjs tras instalar ambas carpetas.
const { io } = require('socket.io-client');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const { menu } = require('../backend/turno/menu');

function waitFor(client, check) {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      client.off('state', listener);
    };
    const listener = (s) => {
      if (check(s)) {
        stop();
        resolve(s);
      }
    };
    const timer = setTimeout(() => {
      stop();
      reject(new Error('No llegó el estado de sala esperado'));
    }, 4500);
    client.on('state', listener);
  });
}
function request(client, op, data) {
  return new Promise((resolve, reject) => {
    client.timeout(4000).emit(op, data, (err, ...response) => (err ? reject(err) : resolve(response)));
  });
}

test('cuatro clientes, cinco modos de sala, vuelta al lobby y carta individual', async (t) => {
  process.env.PORT = '0';
  const server = require('../backend/turno/server');
  if (!server.listening) await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  const clients = [];
  t.after(() => {
    for (const c of clients) c.disconnect();
    server.close();
  });
  const response = await fetch(url + '/api/recipes');
  assert.ok(response.ok);
  assert.deepEqual(
    await response.json(),
    Object.entries(menu).map(([name, { path }]) => ({ name, path })),
  );
  let code = '';
  for (let i = 0; i < 5; i++) {
    const c = io(url, { reconnection: false });
    clients.push(c);
    const [error, key] = await request(c, 'join', { name: 'Jugador ' + i, mode: 'manager', code });
    if (i === 4) assert.ok(error);
    else {
      assert.equal(error, null);
      code = key;
    }
  }
  const [host, boss, other, guest] = clients;
  const all = (check) => Promise.all(clients.slice(0, 4).map((c) => waitFor(c, check)));
  for (const mode of ['manager', 'chain', 'tips', 'birthday', 'survival']) {
    const lobby = all((s) => s.status === 'lobby' && s.mode === mode && s.players.length === 4);
    host.emit('configure', { mode, bossId: boss.id });
    await lobby;
    const playing = all((s) => s.status === 'play' && s.mode === mode && s.time > 0);
    host.emit('start');
    const states = await playing;
    for (const s of states) {
      assert.equal(s.players.length, 4);
      assert.equal(s.rep, 100);
      assert.equal(s.cash, 0);
      if (mode === 'chain')
        assert.deepEqual(
          s.players.map((p) => p.zone),
          [0, 1, 2, 3],
        );
      if (mode === 'birthday') assert.equal(s.party.index, 0);
      if (mode === 'tips')
        assert.deepEqual(
          s.players.map((p) => s.stats[p.id].tips),
          [0, 0, 0, 0],
        );
      if (mode === 'survival') assert.equal(s.endsAt, undefined);
    }
    if (mode === 'manager') {
      assert.equal(states[0].bossId, boss.id);
      assert.deepEqual(await request(other, 'power', 3), [false]);
      const flames = all((s) => s.fire && s.director.uses === 1);
      assert.deepEqual(await request(boss, 'power', 3), [true]);
      await flames;
      assert.deepEqual(await request(boss, 'power', 3), [false]);
    }
    const moved = all((s) => s.status === 'play' && s.players[0].x > states[0].players[0].x + 6);
    host.emit('keys', { x: 1 });
    await moved;
    const reset = all((s) => s.status === 'lobby' && s.mode === mode && !s.fire && s.time === 0);
    host.emit('lobby');
    await reset;
  }
  const ready = all((s) => s.status === 'play' && s.mode === 'chain');
  host.emit('configure', { mode: 'chain' });
  host.emit('start');
  await ready;
  const fewer = waitFor(host, (s) => s.status === 'lobby' && s.players.length === 3);
  guest.disconnect();
  assert.ok((await fewer).message);
});
