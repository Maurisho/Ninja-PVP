import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';

const rooms = new Map();
const http = createServer((req, res) => res.end('Ninja PvP online'));
const sockets = new WebSocketServer({ server: http, maxPayload: 16384 });
const allowed = new Set(['hello','presence','start_match','return_lobby','state','cast','hit','rematch','leave']);

async function recordMatch() {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return;
  const response = await fetch(new URL('/rest/v1/ninja_match_starts', SUPABASE_URL), {
    method: 'POST', headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json' },
    body: '{}'
  });
  if (!response.ok) throw Error('Supabase HTTP ' + response.status);
}

sockets.on('connection', (ws, req) => {
  const params = new URL(req.url, 'http://localhost').searchParams;
  const room = params.get('room'), role = params.get('role'), id = params.get('id');
  const reject = reason => ws.close(1008, reason);
  if (!/^[A-Z2-9]{5}$/.test(room || '') || !['host','guest'].includes(role) || !id?.startsWith(role + '_')) return reject('Datos de sala inválidos.');
  if (role === 'host' && rooms.has(room)) return reject('Código en uso. Creá otra sala.');
  if (role === 'guest' && !rooms.has(room)) return reject('La sala no existe.');
  const peers = rooms.get(room) || new Map();
  if (peers.has(role)) return reject('La sala está llena.');
  peers.set(role, ws);
  rooms.set(room, peers);
  const forward = msg => {
    const other = peers.get(role === 'host' ? 'guest' : 'host');
    if (other?.readyState === WebSocket.OPEN) other.send(JSON.stringify(msg));
  };
  ws.on('error', () => ws.terminate());
  ws.on('message', raw => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return reject('Mensaje inválido.'); }
    if (!msg || !allowed.has(msg.type) || msg.senderId !== id || msg.roomCode !== room) return reject('Mensaje inválido.');
    if (msg.type === 'start_match') {
      if (role !== 'host' || peers.size !== 2) return;
      recordMatch().catch(error => console.error(error.message));
    }
    if (['presence','hello'].includes(msg.type)) msg.payload = { ...msg.payload, role, id };
    forward(msg);
  });
  ws.on('close', () => {
    forward({ type: 'leave', msgId: 'close_' + id + Date.now(), senderId: id, roomCode: room });
    peers.delete(role);
    if (role === 'host') {
      rooms.delete(room);
      peers.get('guest')?.close(1008, 'El anfitrión cerró la sala.');
    }
  });
});
http.listen(Number(process.env.PORT || 8080), '0.0.0.0');
