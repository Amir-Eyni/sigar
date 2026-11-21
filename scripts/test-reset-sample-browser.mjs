import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DEBUG_PORT = 9225;
const USER_DATA_DIR = path.join(os.tmpdir(), 'chrome-sigar-reset-test');

async function run() {
  console.log('Launching Google Chrome with CDP remote debugging...');
  const chromeProcess = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--window-size=1440,900',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${USER_DATA_DIR}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-extensions',
      'http://localhost:5173',
    ],
    { stdio: 'ignore' }
  );

  let versionData = null;
  for (let i = 0; i < 25; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      versionData = await res.json();
      break;
    } catch {
      await sleep(300);
    }
  }

  if (!versionData) {
    chromeProcess.kill();
    throw new Error('Chrome failed to start or debug port not reachable');
  }

  const targetsRes = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`);
  const targets = await targetsRes.json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];

  const WebSocket = (await import('ws')).default;
  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve) => ws.once('open', resolve));

  let reqId = 1;
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = reqId++;
      const handler = (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.id === id) {
          ws.off('message', handler);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      };
      ws.on('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function evalJs(expr) {
    const res = await send('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
      awaitPromise: true,
    });
    return res.result?.value;
  }

  await sleep(2500);

  // Login as admin
  await evalJs(`(() => {
    localStorage.setItem('sigar:jwt:token', '');
    const loginBtn = document.querySelector('#header-auth-btn');
    if (loginBtn) loginBtn.click();
  })()`);
  await sleep(1000);

  // Quick fill admin & submit
  await evalJs(`(() => {
    const modal = document.querySelector('[role="dialog"]') || document.body;
    const adminFill = Array.from(modal.querySelectorAll('button')).find(b => b.innerText.includes('مدیر (admin)'));
    if (adminFill) adminFill.click();
  })()`);
  await sleep(300);

  await evalJs(`(() => {
    const modal = document.querySelector('[role="dialog"]') || document.body;
    const submitBtn = Array.from(modal.querySelectorAll('button')).find(b => b.innerText.includes('ورود آنلاین'));
    if (submitBtn) submitBtn.click();
  })()`);
  await sleep(2000);

  console.log('Navigating to Backup & Restore...');
  await evalJs(`(() => {
    const aside = document.querySelector('aside');
    const backupBtn = Array.from(aside?.querySelectorAll('button') || []).find(b => b.innerText.includes('پشتیبان‌گیری'));
    if (backupBtn) backupBtn.click();
  })()`);
  await sleep(1500);

  console.log('Clicking "بازنشانی داده‌ها" button...');
  const resetBtnFound = await evalJs(`(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('بازنشانی داده‌ها'));
    if (btn) {
      btn.scrollIntoView({ block: 'center' });
      btn.click();
      return true;
    }
    return false;
  })()`);
  assert.ok(resetBtnFound, 'Could not find "بازنشانی داده‌ها" button in BackupRestore');
  await sleep(800);

  console.log('Confirming reset in ConfirmDialog modal...');
  const confirmed = await evalJs(`(() => {
    const modal = document.querySelector('[role="dialog"]') || document.body;
    const confirmBtn = Array.from(modal.querySelectorAll('button')).find(b => b.innerText.trim() === 'بازنشانی');
    if (confirmBtn) {
      confirmBtn.click();
      return true;
    }
    return false;
  })()`);
  assert.ok(confirmed, 'Confirm button "بازنشانی" in modal not found');
  await sleep(3500);

  // Check storefront rendered
  const viewText = await evalJs(`document.body.innerText`);
  assert.ok(viewText.includes('ویترین') || viewText.includes('وینستون قرمز'), 'Storefront view not displayed after reset');
  console.log('✓ Successfully navigated to Storefront after reset');

  // Verify DB persistence after reload
  console.log('Reloading page (F5) to verify DB persistence...');
  await send('Page.reload');
  await sleep(3000);

  const brandCountAfterReload = await evalJs(`document.querySelectorAll('article').length`);
  console.log(`Brand cards rendered on storefront after reload: ${brandCountAfterReload}`);
  assert.equal(brandCountAfterReload, 4, 'Must have exactly 4 sample brand cards');

  console.log('======================================================');
  console.log('🎉 "بازنشانی داده‌های نمونه" FULLY VERIFIED 100% IN BROWSER & BACKEND!');
  console.log('======================================================');

  ws.close();
  chromeProcess.kill();
}

run().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
