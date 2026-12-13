// Real-input gameplay showcase script for ga pack --gif with --seed 1000
// Plays through Job -> New PCB -> Active Ready -> Running -> I/O Blocked -> 2-CPU Parallelism -> Suspend & Activate!
export default async function (page, { mark }) {
  const startBtn = page.locator('[data-ga-ui="start"]').filter({ visible: true });
  if (await startBtn.count()) {
    await startBtn.first().click();
    await page.waitForTimeout(350);
  }
  mark();
  const clickAction = async (id, wait = 520) => {
    const loc = page.locator(`[data-ga-action="${id}"]`);
    if (await loc.count()) {
      const box = await loc.first().boundingBox();
      if (box) {
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForTimeout(wait);
        return true;
      }
    }
    return false;
  };
  const script = [
    'admit', 'dispatch-0', 'admit', 'dispatch-0',
    'admit', 'dispatch-1', 'admit', 'preempt',
    'dispatch-1', 'dispatch-1', 'admit', 'dispatch-0',
    'admit', 'dispatch-0', 'suspend-blocked', 'admit',
    'dispatch-0', 'admit', 'dispatch-0', 'admit',
    'dispatch-0', 'activate-ready', 'dispatch-0',
  ];
  for (const act of script) {
    const ok = await clickAction(act, 480);
    if (!ok) throw new Error(`Unavailable action ${act}. Record with --seed 1000.`);
  }
  await page.waitForTimeout(900);
}
