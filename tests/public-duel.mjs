import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const role = process.argv[2];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling'] });
const page = await browser.newPage({viewport:{width:720,height:480},deviceScaleFactor:1});
try {
  const health = await page.request.get('https://maurisho-ninja-pvp.onrender.com/',{timeout:100000});
  console.log('Render health:',health.status(),await health.text());
  const ip = (await (await page.request.get('https://api.ipify.org')).text()).trim();
  assert.match(ip,/^[\d.:a-f]+$/i);
  const network = createHash('sha256').update(process.env.GITHUB_RUN_ID + ip).digest('hex');
  let receivedStates = 0;
  page.on('websocket', socket => {
    if (new URL(socket.url()).hostname !== 'maurisho-ninja-pvp.onrender.com') return;
    console.log('Opened game WebSocket as',role);
    socket.on('socketerror', console.error);
    socket.on('close',()=> console.log('Game socket closed'));
    socket.on('framereceived', ({payload}) => {
      try { if (JSON.parse(payload).type === 'state') receivedStates++; } catch {}
    });
  });
  page.on('dialog', async dialog=>{console.log('Game dialog:',dialog.message());await dialog.dismiss();});
  page.on('pageerror', err => console.error(err.message));
  page.setDefaultTimeout(180000);
  const response = await page.goto('https://maurisho.github.io/Ninja-PVP/?test=' + process.env.GITHUB_RUN_ID, {waitUntil:'domcontentloaded'});
  assert.match(await response.text(),/id="title-overlay" inert/,'Expected the published initialization fix');
  await page.locator('#title-overlay:not([inert])').waitFor({timeout:90000});
  await page.waitForFunction(()=>Boolean(document.querySelector('#input-player-name')?.value),null,{timeout:60000});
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
  await page.waitForFunction(()=>document.querySelector('#lobby-ready-count')?.textContent.includes('/2'),null,{timeout:150000});
  await page.locator('#btn-lobby-ready').click();
  if (role === 'host') await page.locator('#btn-lobby-start').click();
  await page.locator('#hud-layer').waitFor({state:'visible'});
  const limit = Date.now()+90000;
  while (receivedStates < 5 && Date.now()<limit) await new Promise(resolve=>setTimeout(resolve,200));
  assert.ok(receivedStates >= 5,'Expected live opponent state from Render');
  console.log(role + ' entered duel and received ' + receivedStates + ' opponent updates');
  await new Promise(resolve=>setTimeout(resolve,30000));
} catch(error) {
  console.error('Game screen:',(await page.locator('body').innerText()).slice(0,1200));
  throw error;
} finally { await browser.close(); }
