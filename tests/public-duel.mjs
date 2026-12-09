import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const role = process.argv[2];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling'] });
try {
  const page = await browser.newPage();
  const ip = (await (await page.request.get('https://api.ipify.org')).text()).trim();
  assert.match(ip,/^[\d.:a-f]+$/i);
  const network = createHash('sha256').update(process.env.GITHUB_RUN_ID + ip).digest('hex');
  let receivedStates = 0;
  page.on('websocket', socket => {
    if (new URL(socket.url()).hostname !== 'maurisho-ninja-pvp.onrender.com') return;
    socket.on('framereceived', ({payload}) => {
      try { if (JSON.parse(payload).type === 'state') receivedStates++; } catch {}
    });
  });
  page.on('pageerror', err => console.error(err.message));
  page.setDefaultTimeout(180000);
  await page.goto('https://maurisho.github.io/Ninja-PVP/', { waitUntil: 'domcontentloaded' });
  await page.locator('#input-player-name').fill('Ninja-' + role);
  if (role === 'host') {
    await page.locator('#btn-create-room').click();
    const code = await page.locator('#lobby-code-text').innerText();
    assert.match(code,/^[A-Z2-9]{5}$/);
    await fs.writeFile('room.json',JSON.stringify({code,network}));
  } else {
    const room = JSON.parse(await fs.readFile('room.json','utf8'));
    assert.notEqual(network,room.network,'Both clients have the same public IP');
    console.log('Confirmed distinct public network addresses');
    await page.locator('#input-room-code').fill(room.code);
    await page.locator('#btn-join-room').click();
  }
  await page.locator('#lobby-member-list').getByText('Ninja-' + (role === 'host' ? 'guest' : 'host'),{exact:false}).first().waitFor();
  await page.locator('#btn-lobby-ready').click();
  if (role === 'host') await page.locator('#btn-lobby-start').click();
  await page.locator('#hud-layer').waitFor({state:'visible'});
  const limit = Date.now()+30000;
  while (receivedStates < 5 && Date.now()<limit) await new Promise(resolve=>setTimeout(resolve,200));
  assert.ok(receivedStates >= 5,'Expected live opponent state from Render');
  console.log(role + ' entered duel and received ' + receivedStates + ' opponent updates');
  await new Promise(resolve=>setTimeout(resolve,4000));
} finally { await browser.close(); }
