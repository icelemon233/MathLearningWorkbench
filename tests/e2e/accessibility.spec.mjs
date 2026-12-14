import { createRequire } from 'node:module';
import { test, expect } from '@playwright/test';
import { setup, origin } from '../fixtures/backend.mjs';

const require = createRequire(import.meta.url);
const script = require.resolve('axe-core/axe.min.js');

async function checkPage(page, view) {
  if (!(await page.evaluate(() => Boolean(window.axe)))) await page.addScriptTag({ path: script });
  const problems = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      resultTypes: ['violations'],
    });
    return result.violations.map((v) => ({
      rule: v.id,
      impact: v.impact,
      nodes: v.nodes.length,
      example: v.nodes[0].target,
      summary: v.nodes[0].failureSummary,
    }));
  });
  expect.soft(problems, view).toEqual([]);
}

test('login and workspace screens expose usable page structure and controls', async ({ page }) => {
  test.setTimeout(90000);
  const { login, audit } = await setup(page);
  await page.goto(origin);
  await expect(page).toHaveTitle('数学学习工作台');
  await expect(page.locator('.brand')).toHaveText('数学学习工作台');
  await expect(page.locator('#email')).toBeVisible();
  await checkPage(page, '登录');
  await login();
  for (const [menu, heading] of [
    ['工作台', '我的学生'],
    ['学生档案', '学生档案'],
    ['课堂记录', '课堂记录'],
    ['知识目录', '数学知识目录'],
    ['月度报告', '月度报告'],
  ]) {
    await page.getByRole('navigation').getByText(menu, { exact: true }).click();
    await expect(page.locator('main h1')).toHaveText(heading);
    await checkPage(page, menu);
  }
  expect(audit.unexpected).toEqual([]);
  expect(audit.errors).toEqual([]);
});
