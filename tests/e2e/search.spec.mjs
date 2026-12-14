import { test, expect } from '@playwright/test';
import { setup } from '../fixtures/backend.mjs';

test.use({ deviceScaleFactor: 2 });

const searchBox = (page) => page.getByPlaceholder('搜索学生、课堂、知识点或月报');
const openSearch = async (page) => {
  await page.getByRole('button', { name: '搜索工作台', exact: true }).click();
  await expect(searchBox(page)).toBeVisible();
};
const dialog = (page) => page.getByRole('dialog').last();

async function setupSearch(page) {
  const session = await setup(page);
  const { data } = session;
  data.students[2].archived = true;
  // Match the size of the reported material without retaining classroom data.
  data.lessons[0].content = '以三角形相似为例，结合比例线段、辅助线与面积比整理课堂练习。'
    .repeat(5)
    .slice(0, 96);
  data.lessons[1].content = '代数运算与函数图像'.repeat(220) + '尾部特征词';
  data.lessons[2].content = 'x'.repeat(4000);
  data.lessons[3].problems = '换元时忘记回代';
  data.knowledge_points[0].title = '函数性质'.repeat(36);
  data.monthly_reports[0].title = '阶段性数学学习报告'.repeat(22);
  await session.login();
  return session;
}

async function checkHorizontalBounds(page) {
  const layout = await dialog(page).evaluate((root) => {
    const body = root.querySelector('.ant-modal-body');
    const bounds = body.getBoundingClientRect();
    const els = Array.from(
      root.querySelectorAll(
        '.ant-input-affix-wrapper,.search-list,.search-list button,.search-list .student-avatar',
      ),
    );
    return {
      documentOverflow: document.documentElement.scrollWidth - window.innerWidth,
      internalOverflow: body.scrollWidth - body.clientWidth,
      horizontalShift: body.scrollLeft,
      rowOverflow: Array.from(root.querySelectorAll('.search-list')).some(
        (el) => el.scrollWidth > el.clientWidth + 1,
      ),
      clipped: els
        .filter((el) => {
          const box = el.getBoundingClientRect();
          return box.left < bounds.left - 1 || box.right > bounds.right + 1;
        })
        .map((el) => el.tagName),
    };
  });
  expect(layout).toEqual({
    documentOverflow: 0,
    internalOverflow: 0,
    horizontalShift: 0,
    rowOverflow: false,
    clipped: [],
  });
}

test('long titles never widen the search field or cut through the portraits', async ({ page }) => {
  await page.setViewportSize({ width: 1593, height: 875 });
  const { audit } = await setupSearch(page);
  await openSearch(page);
  await expect(dialog(page).locator('.student-avatar').first()).toBeVisible();
  for (const [width, height] of [
    [1593, 875],
    [768, 920],
    [390, 844],
    [320, 710],
  ]) {
    await page.setViewportSize({ width, height });
    await checkHorizontalBounds(page);
    await expect(searchBox(page)).toBeInViewport({ ratio: 0.99 });
    await searchBox(page).fill('x'.repeat(200));
    await expect(dialog(page).locator('.search-list button')).toHaveCount(1);
    await checkHorizontalBounds(page);
    await searchBox(page).clear();
    await checkHorizontalBounds(page);
  }
  expect(audit.errors).toEqual([]);
  expect(audit.unexpected).toEqual([]);
});

test('scrolling the result set keeps search visible, and a new term returns to the first match', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 768 });
  await setupSearch(page);
  await openSearch(page);
  const items = dialog(page).locator('.search-list button');
  const first = items.first();
  await items.last().scrollIntoViewIfNeeded();
  await expect(searchBox(page)).toBeInViewport({ ratio: 0.9 });
  await searchBox(page).fill('回代');
  await expect(first).toContainText('换元时忘记回代');
  await expect(first).toBeInViewport({ ratio: 0.9 });
  await searchBox(page).fill('尾部特征词');
  await expect(first).toContainText('尾部特征词');
  await first.click();
  await expect(page.locator('#lesson-feedback')).toBeVisible();
  await page.getByText('查看本节课原始记录', { exact: true }).click();
  await expect(dialog(page).locator('dd').first()).toContainText('尾部特征词');
});

test('picking the same student again resets stale filters even on the same page', async ({ page }) => {
  const { data } = await setupSearch(page);
  const openProfile = async (s) => {
    await openSearch(page);
    await searchBox(page).fill(s.name);
    await dialog(page).getByText(s.name, { exact: true }).click();
    await expect(page.locator('.profile-info h2')).toHaveText(s.name);
  };
  await openProfile(data.students[0]);
  await page.locator('.roster-scroll button').nth(1).click();
  await expect(page.locator('.profile-info h2')).toHaveText(data.students[1].name);
  await openProfile(data.students[0]);
  await openProfile(data.students[2]);
  await expect(page.getByRole('button', { name: '恢复学生' })).toBeVisible();
});

test('search can reach matches beyond the first six lessons and open the requested one', async ({ page }) => {
  const { data, login } = await setup(page);
  data.lessons.slice(0, 9).forEach((row, index) => {
    row.content = '分组复习第' + (index + 1) + '讲';
  });
  await login();
  await openSearch(page);
  await searchBox(page).fill('分组复习');
  await dialog(page).getByText('分组复习第9讲', { exact: true }).click();
  await page.getByText('查看本节课原始记录', { exact: true }).click();
  await expect(dialog(page).locator('dd').first()).toHaveText('分组复习第9讲');
});

test('duplicate topic titles open the selected grade even after filtering the current page', async ({
  page,
}) => {
  const { data, login } = await setup(page);
  Object.assign(data.knowledge_points[0], { grade: '八年级', chapter: '代数基础', title: '图像交点' });
  Object.assign(data.knowledge_points[1], { grade: '九年级', chapter: '应用题', title: '图像交点' });
  await login();
  const go = async () => {
    await openSearch(page);
    await searchBox(page).fill('图像交点');
    await dialog(page).getByText('九年级 · 应用题', { exact: true }).click();
    await expect(page.locator('.knowledge-list li')).toHaveCount(1);
    await expect(page.locator('.knowledge-list')).toContainText('九年级 · 应用题');
  };
  await go();
  await page.getByPlaceholder('搜索章节或知识点').clear();
  await expect(page.locator('.knowledge-list li')).not.toHaveCount(1);
  await go();
});

test('global shortcut, keyboard traversal, empty search, and opening the correct saved report', async ({
  page,
}) => {
  const { data, login, audit } = await setup(page);
  data.monthly_reports[2].title = '月度报告检索示例';
  await login();
  await page.keyboard.press('Control+k');
  const box = searchBox(page);
  await expect(box).toBeFocused();
  await box.fill('不存在的词条');
  await expect(dialog(page).getByText('没有匹配的记录')).toBeVisible();
  await box.press('Enter');
  await expect(box).toBeVisible();
  await box.fill('月度报告检索示例');
  const first = dialog(page).locator('.search-list button').first();
  await box.press('ArrowDown');
  await expect(first).toBeFocused();
  await first.press('ArrowUp');
  await expect(box).toBeFocused();
  await box.press('Enter');
  await expect(dialog(page)).toContainText('已固定保存');
  await expect(dialog(page)).toContainText(data.monthly_reports[2].snapshot.student.name);
  expect(
    audit.requests.filter(
      (r) => r.endpoint === 'monthly_reports' && r.query.includes('id=eq.' + data.monthly_reports[2].id),
    ),
  ).toHaveLength(1);
  expect(audit.unexpected).toEqual([]);
});

test('more results remain reachable and the query survives a failed report lookup', async ({ page }) => {
  const { data, login, control } = await setup(page, 'capacity');
  await login();
  await openSearch(page);
  const box = searchBox(page);
  await box.fill('条记录');
  await dialog(page)
    .getByRole('button', { name: /查看更多/ })
    .click();
  await expect(dialog(page).getByText('第49条记录', { exact: true })).toBeVisible();
  await box.fill(data.monthly_reports[0].title);
  control.failRead = true;
  await dialog(page).locator('.search-list button').first().click();
  await expect(dialog(page).locator('.dialog-error')).toBeVisible();
  await expect(box).toHaveValue(data.monthly_reports[0].title);
  control.failRead = false;
  await dialog(page).locator('.search-list button').first().click();
  await expect(dialog(page)).toContainText('已固定保存');
});
