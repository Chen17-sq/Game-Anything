import { launchBrowser } from '../harness/core/runtime.mjs';

// Exercise the same runtime selection as games, before reading submission code.
// Failure is infrastructure failure, never a verdict about a submitted game.
const checks = [];
for (const engine of ['2d', '3d']) {
  const result = await launchBrowser(undefined, { manifest: { engine } });
  const { browser, ...details } = result;
  try {
    if (browser) {
      const page = await browser.newPage();
      await page.setContent('<title>Verifier environment</title>');
      if (await page.title() !== 'Verifier environment') throw new Error('Browser page did not execute');
    }
    checks.push({ requestedEngine: engine, ...details });
  } catch (error) {
    checks.push({ requestedEngine: engine, status: 'unavailable', message: error.message });
  } finally {
    await browser?.close();
  }
}
const status = checks.every(({ status }) => status === 'supported') ? 'PASS' : 'ENVIRONMENT_ERROR';
console.log(JSON.stringify({ scope: 'verifier-environment', status, checks }, null, 2));
// Inventory is diagnostic. The actual worker blocks on the channel selected by browserSettings.
if (!process.argv.includes('--inventory') && status !== 'PASS') process.exitCode = 2;
