import { test, expect } from '@playwright/test';
import { setup } from '../fixtures/backend.mjs';

const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const nav = (page, name) => button(page.getByRole('navigation'), name).click();
const modal = (page) => page.getByRole('dialog').last();
// Firefox emits compositionend for filled Chinese text. Let the input method
// finish its 200 ms Escape guard, even when running with a virtual clock.
async function escapeKey(page) {
  await page.clock.fastForward(250);
  await page.keyboard.press('Escape');
}
const closeDialog = async (page) => {
  await escapeKey(page);
  await expect(page.getByRole('dialog')).toHaveCount(0);
};
const firstLesson = (page) => page.locator('.student-recent .lesson-summary').first();

const audits = new WeakMap();
async function start(page, mode = 'normal') {
  const f = await setup(page, mode);
  audits.set(page, f.audit);
  await f.login();
  return f;
}
test.afterEach(async ({ page }) => {
  const audit = audits.get(page);
  if (!audit) return;
  expect(audit.unexpected).toEqual([]);
  expect(audit.errors).toEqual([]);
});

test('denied users never read classroom tables', async ({ page }) => {
  const { audit } = await start(page, 'denied');
  expect(audit.requests.map((r) => r.endpoint)).toEqual(['token', 'user', 'app_owner']);
  await expect(page.getByRole('navigation')).toHaveCount(0);
});

test('an empty workspace validates required fields and creates a profile', async ({ page }) => {
  const { audit, data } = await start(page, 'empty');
  await button(page, '添加第一位学生').click();
  const sheet = modal(page);
  await button(sheet, '保存学生档案').click();
  await expect(sheet.getByText('请填写学生姓名')).toBeVisible();
  await expect(sheet.getByText('请填写年级')).toBeVisible();
  expect(audit.requests.filter((r) => r.endpoint === 'students' && r.method === 'POST')).toHaveLength(0);
  await sheet.locator('#student_name').fill('测试学生');
  await sheet.locator('#student_grade').fill('七年级');
  await sheet.locator('#student_school').fill('示例学校');
  await sheet.locator('#student_notes').fill('保留档案备注');
  await button(sheet, '保存学生档案').click();
  await expect(page.locator('.profile-info h2')).toHaveText('测试学生');
  await expect(page.locator('.profile-info')).toContainText('示例学校');
  expect(data.students[0].notes).toBe('保留档案备注');
});

test('switching the portrait changes the focus, next plan and locked lesson student', async ({ page }) => {
  const { data } = await start(page);
  const first = page.locator('.gallery-person').first();
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.focus-student h2').first()).toHaveText('陈屿');
  await expect(page.locator('.next-plan')).toContainText(data.lessons[1].next_plan);
  await expect(page.locator('.gallery-person').nth(1)).toHaveAttribute('aria-pressed', 'true');
  await button(page, '为陈屿记录课堂').click();
  await expect(page.locator('#lesson_student')).toBeDisabled();
  await page.locator('#lesson_content').fill('三角形证明');
  await button(modal(page), '保存课堂记录').click();
  await expect(modal(page)).toHaveCount(0);
  await expect(firstLesson(page)).toContainText('三角形证明');
  expect(data.lessons[0].student_id).toEqual(data.students[1].id);
});

test('read a full data set even with a smaller server cap and search the last row', async ({ page }) => {
  const f = await setup(page, 'capacity');
  audits.set(page, f.audit);
  f.control.pageSize = 137;
  await f.login();
  await expect(page.locator('.metric-grid')).toContainText('1025');
  await nav(page, '课堂记录');
  await expect(page.getByText('1025 次课堂')).toBeVisible();
  await page.getByPlaceholder('搜索课堂内容、问题或反馈').fill('第1025条记录');
  await expect(page.locator('.record-topic')).toHaveText('第1025条记录');
  const reads = f.audit.requests.filter((r) => r.endpoint === 'lessons' && r.method === 'GET');
  expect(reads.some((r) => r.query.includes('offset=137'))).toBe(true);
  expect(reads.every((r) => new URLSearchParams(r.query).get('order').endsWith('id.asc'))).toBe(true);
});

test('a lost acknowledgement and a failed confirmation read cannot duplicate a lesson', async ({ page }) => {
  const { data, control, audit } = await start(page);
  control.dropSaveOnce = true;
  control.dropReadOnce = true;
  await button(page, '为林知夏记录课堂').click();
  const sheet = modal(page);
  await sheet.locator('#lesson_content').fill('断线重试');
  await button(sheet, '保存课堂记录').click();
  await expect(sheet.locator('.dialog-error')).toContainText('暂时无法确认保存结果');
  await button(sheet, '保存课堂记录').click();
  await expect(sheet).toHaveCount(0);
  expect(data.lessons.filter((l) => l.content === '断线重试')).toHaveLength(1);
  const writes = audit.requests.filter((r) => r.endpoint === 'save_lesson');
  expect(writes).toHaveLength(2);
  expect(writes[0].body.p_lesson.id).toBeTruthy();
  expect(writes[0].body.p_lesson.id).toBe(writes[1].body.p_lesson.id);
});

test('a stale profile edit leaves the new goal intact and keeps the local draft', async ({ page }) => {
  const { data, audit } = await start(page);
  await nav(page, '学生档案');
  await button(page, '编辑档案').click();
  const sheet = modal(page);
  await sheet.locator('#student_notes').fill('只改备注');
  data.students[0].goal = '另一台设备修改了目标';
  data.students[0].updated_at = '2026-12-13T08:00:00Z';
  await button(sheet, '保存学生档案').click();
  await expect(sheet.locator('.dialog-error')).toContainText('其他设备更新');
  expect(data.students[0].goal).toBe('另一台设备修改了目标');
  const patch = audit.requests.find((r) => r.endpoint === 'students' && r.method === 'PATCH');
  expect(patch.body).toEqual({ notes: '只改备注' });
  expect(patch.query).toContain('updated_at=eq.');
  await expect(sheet.locator('#student_notes')).toHaveValue('只改备注');
});

test('late reads, interrupted refresh, reconnect and sign-out', async ({ page }) => {
  const { data, control } = await start(page);
  let release;
  control.holdStudents = new Promise((done) => {
    release = done;
  });
  const reconnect = () => page.evaluate(() => window.dispatchEvent(new Event('online')));
  await reconnect();
  await expect.poll(() => control.captured).toBe(true);
  data.students[0].name = '更新后的姓名';
  await reconnect();
  await expect(page.locator('.focus-student h2').first()).toHaveText('更新后的姓名');
  release();
  await expect(page.locator('.focus-student h2').first()).toHaveText('更新后的姓名');
  control.failRead = true;
  await reconnect();
  await expect(page.locator('.sync-warning')).toBeVisible();
  control.failRead = false;
  await page.locator('.sync-warning button').click();
  await expect(page.locator('.sync-warning')).toHaveCount(0);
  await page.locator('.account-button').click();
  await page.getByText('退出登录', { exact: true }).click();
  await expect(page.locator('#email')).toBeVisible();
  await expect(page.locator('.workbench')).toHaveCount(0);
});

test('dirty feedback can be kept, generation failure does not erase it, save survives reopening', async ({
  page,
}) => {
  const { audit, data, control } = await start(page);
  await firstLesson(page).click();
  const input = page.locator('#lesson-feedback');
  await input.fill('教师保留草稿');
  await escapeKey(page);
  await expect(page.getByText('放弃未保存的修改？')).toBeVisible();
  await button(modal(page), '继续编辑').click();
  await expect(input).toHaveValue('教师保留草稿');
  control.failAI = true;
  await button(modal(page), 'AI 整理反馈').click();
  await button(page, '重新整理').click();
  await expect(page.locator('.dialog-error')).toContainText('模拟服务暂时不可用');
  await expect(input).toHaveValue('教师保留草稿');
  expect(audit.requests.filter((r) => r.endpoint === 'save_lesson')).toHaveLength(0);
  await button(modal(page), '保存反馈').click();
  await expect.poll(() => data.lessons[0].feedback).toBe('教师保留草稿');
  await expect(page.getByText('课后反馈已保存', { exact: true })).toBeVisible();
  await expect(button(modal(page), '保存反馈')).toHaveAttribute('aria-busy', 'false');
  await closeDialog(page);
  await firstLesson(page).click();
  await expect(input).toHaveValue('教师保留草稿');
});

test('a stale delete cannot remove a newer lesson', async ({ page }) => {
  const { data } = await start(page);
  await nav(page, '课堂记录');
  await page.locator('.lesson-list li').first().getByText('删除').click();
  await expect(modal(page)).toContainText('删除后无法恢复');
  data.lessons[0].updated_at = '2026-12-13T09:00:00Z';
  await button(modal(page), '确认删除').click();
  await expect(modal(page).locator('.dialog-error')).toContainText('本次未删除');
  expect(data.lessons).toHaveLength(24);
});

test('form chunk failure is isolated; the rest of the workspace and reload work', async ({ page }) => {
  const { control } = await start(page);
  control.failChunk = true;
  await button(page, '为林知夏记录课堂').click();
  await expect(modal(page)).toContainText('内容加载失败');
  await expect(page.locator('main h1')).toHaveText('我的学生');
  control.failChunk = false;
  await closeDialog(page);
  await nav(page, '知识目录');
  await expect(page.locator('main h1')).toHaveText('数学知识目录');
  await nav(page, '工作台');
  await button(page, '为林知夏记录课堂').click();
  await Promise.all([page.waitForEvent('load'), button(modal(page), '重新加载').click()]);
  await button(page, '为林知夏记录课堂').click();
  await expect(page.locator('#lesson_content')).toBeVisible();
});

test('global search, date filtering, report snapshot and Word download', async ({ page }) => {
  const { data, audit } = await start(page);
  await button(page, '搜索工作台').click();
  await modal(page).getByPlaceholder('搜索学生、课堂、知识点或月报').fill('陈屿');
  await modal(page).getByText('陈屿', { exact: true }).first().click();
  await expect(page.locator('.profile-info h2')).toHaveText('陈屿');
  await nav(page, '工作台');
  await page.locator('.metric-grid button').last().click();
  await expect(page.locator('.reports-list>li')).toHaveCount(4);
  expect(
    audit.requests
      .filter((r) => r.endpoint === 'monthly_reports')
      .every((r) => !r.query.includes('select=*')),
  ).toBe(true);
  data.students[5].name = '改名后的档案';
  await page.getByText('查看与导出', { exact: true }).first().click();
  await expect(modal(page)).toContainText('姜禾');
  await expect(modal(page)).not.toContainText('改名后的档案');
  const download = page.waitForEvent('download');
  await button(modal(page), '导出 Word').click();
  const doc = await download;
  expect(doc.suggestedFilename()).toContain('姜禾');
  expect(await doc.failure()).toBeNull();
});

test('five views and lesson editing fit narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await start(page);
  for (const [label, title] of [
    ['工作台', '我的学生'],
    ['学生档案', '学生档案'],
    ['课堂记录', '课堂记录'],
    ['知识目录', '数学知识目录'],
    ['月度报告', '月度报告'],
  ]) {
    await nav(page, label);
    await expect(page.locator('main h1')).toHaveText(title);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
  await nav(page, '课堂记录');
  await page.locator('.lesson-list li').first().getByText('编辑', { exact: true }).click();
  await expect(modal(page).locator('#lesson_content')).toHaveValue('一次函数的图像与性质');
  await expect(button(modal(page), '保存课堂记录')).toBeInViewport({ ratio: 0.9 });
  await expect(modal(page).locator('.learner-locked')).toContainText('林知夏');
  expect(await modal(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

test('successful lesson edit, feedback generation and confirmed removal update both entry points', async ({
  page,
}) => {
  const { data, audit } = await start(page);
  const initial = data.lessons[0];
  await nav(page, '课堂记录');
  const row = page.locator('.lesson-list li').first();
  await row.getByText('编辑', { exact: true }).click();
  const input = modal(page).locator('#lesson_content');
  await input.fill('一次函数图像与应用');
  await button(modal(page), '保存课堂记录').click();
  await expect(modal(page)).toHaveCount(0);
  await expect(row).toContainText('一次函数图像与应用');
  await row.getByText('整理反馈', { exact: true }).click();
  await button(modal(page), 'AI 整理反馈').click();
  await expect(page.locator('#lesson-feedback')).toHaveValue('已整理的示例反馈。');
  expect(initial.feedback).toBe('');
  expect(audit.requests.find((r) => r.endpoint === 'ai-assistant').body).toEqual({
    action: 'lesson_feedback',
    lesson_id: initial.id,
  });
  await button(modal(page), '保存反馈').click();
  await expect(page.getByText('课后反馈已保存', { exact: true })).toBeVisible();
  await page.locator('.workspace-modal .ant-modal-close').click();
  await expect(row).toContainText('已有反馈');
  await row.getByText('删除', { exact: true }).click();
  await button(modal(page), '确认删除').click();
  await expect(modal(page)).toHaveCount(0);
  expect(data.lessons.some((l) => l.id === initial.id)).toBe(false);
  await nav(page, '工作台');
  await expect(page.locator('.metric-grid')).toContainText('23');
  await expect(page.locator('.student-recent .lesson-summary')).toHaveCount(1);
});

test('the profile can be archived and restored without changing its saved records', async ({ page }) => {
  const { data } = await start(page);
  await nav(page, '学生档案');
  await button(page, '归档学生').click();
  await page.locator('.ant-popconfirm .ant-btn-primary').click();
  await expect.poll(() => data.students[0].archived).toBe(true);
  await expect(page.locator('.page-count')).toHaveText('11 位');
  const notice = page.getByText('学生已归档，历史记录保留', { exact: true });
  await expect(notice).toBeVisible();
  const navigation = page.getByRole('navigation');
  const lessonsButton = button(navigation, '课堂记录');
  // The confirmation popup may scroll the page. Check the hit target with
  // both the navigation and the success message visible at the same time.
  await lessonsButton.scrollIntoViewIfNeeded();
  await expect(notice).toBeVisible();
  expect(
    await lessonsButton.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return element.contains(
        document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2),
      );
    }),
  ).toBe(true);
  const navBar = await navigation.boundingBox();
  await expect
    .poll(async () => (await notice.boundingBox())?.y ?? -1)
    .toBeGreaterThanOrEqual(navBar.y + navBar.height);
  await expect(notice).toBeVisible();
  await nav(page, '课堂记录');
  const row = page.locator('.lesson-list li').first();
  await expect(row.getByRole('button', { name: /编.*辑/ })).toBeDisabled();
  await row.getByText('查看反馈', { exact: true }).click();
  await expect(page.locator('#lesson-feedback')).toHaveAttribute('readonly', '');
  await closeDialog(page);
  await row.locator('.by-student').click();
  await button(page, '恢复学生').click();
  await expect.poll(() => data.students[0].archived).toBe(false);
  await expect(page.locator('.roster-scroll button')).toHaveCount(0);
  await nav(page, '工作台');
  await expect(page.locator('.gallery-person')).toHaveCount(12);
  expect(data.lessons).toHaveLength(24);
});

test('knowledge filters, assessment editing and optimistic conflicts share the catalog', async ({ page }) => {
  const { data, audit } = await start(page);
  await page.locator('.mastery-legend button').filter({ hasText: '薄弱' }).click();
  const row = page.locator('.mastery-list li').first();
  await expect(row).toContainText('薄弱');
  await row.getByRole('button', { name: /^修改/ }).click();
  await page.locator('#mastery_note').fill('这次能独立解释步骤。');
  await button(modal(page), '保存掌握情况').click();
  await expect(modal(page)).toHaveCount(0);
  await expect(row).toContainText('这次能独立解释步骤。');
  await nav(page, '知识目录');
  await page.locator('.knowledge-list li').first().getByRole('button', { name: /^编辑/ }).click();
  await page.locator('#knowledge_chapter').fill('函数与方程');
  data.knowledge_points[0].title = '另一台设备修改的标题';
  data.knowledge_points[0].updated_at = '2026-12-13T10:00:00Z';
  await button(modal(page), '保存知识点').click();
  await expect(page.locator('.dialog-error')).toContainText('其他设备更新');
  const patch = audit.requests.find((r) => r.endpoint === 'knowledge_points' && r.method === 'PATCH');
  expect(patch.body).toEqual({ chapter: '函数与方程' });
  expect(patch.query).toContain('updated_at=eq.');
  await escapeKey(page);
  await button(modal(page), '放弃修改').click();
  await expect(modal(page)).toHaveCount(0);
  await page.getByText('只看薄弱项', { exact: true }).click();
  await expect(page.locator('.weak-list li')).toHaveCount(8);
});

test('create a reusable knowledge option and record a first assessment', async ({ page }) => {
  const { data } = await start(page);
  await nav(page, '学生档案');
  await page.getByRole('tab', { name: '知识掌握' }).click();
  await button(page, '关联知识点').click();
  const search = page.locator('#mastery_point');
  await search.fill('数轴上的动点');
  await search.press('Enter');
  await expect.poll(() => data.knowledge_points.length).toBe(13);
  await expect(modal(page).locator('.knowledge-picker')).toContainText('数轴上的动点');
  await modal(page).locator('#mastery_note').fill('首次判断');
  await button(modal(page), '保存掌握情况').click();
  await expect(modal(page)).toHaveCount(0);
  expect(data.student_knowledge).toHaveLength(121);
  expect(data.student_knowledge[0].note).toBe('首次判断');
});

test('manual and generated reports use fixed period snapshots and prevent resubmission', async ({ page }) => {
  const { data, audit } = await start(page);
  await nav(page, '月度报告');
  await button(page, '生成月报').click();
  const dialog = modal(page);
  await dialog.getByText('手动整理', { exact: true }).click();
  for (const name of ['state', 'level', 'guidance', 'plan']) {
    await dialog.locator('#report_' + name).fill('仅使用这份报告中的课堂观察。');
  }
  await button(dialog, '生成并保存月报').click();
  await expect(dialog).toContainText('已固定保存');
  await expect(dialog).toContainText('2 次课堂');
  expect(data.monthly_reports).toHaveLength(5);
  await closeDialog(page);
  await button(page, '生成月报').click();
  await expect(button(dialog, '生成并保存月报')).toBeDisabled();
  await expect(dialog).toContainText('这个周期已生成月报');
  await closeDialog(page);
  await nav(page, '工作台');
  await page.locator('.gallery-person').nth(1).click();
  await nav(page, '月度报告');
  await button(page, '生成月报').click();
  await button(dialog, '生成并保存月报').click();
  await expect(dialog).toContainText('陈屿');
  await expect(dialog).toContainText('已固定保存');
  expect(data.monthly_reports).toHaveLength(6);
  expect(audit.requests.filter((r) => r.endpoint === 'save_monthly_report')).toHaveLength(1);
  expect(audit.requests.filter((r) => r.endpoint === 'ai-assistant')).toHaveLength(1);
});

test('selecting a new color persists, and reset restores the gallery default', async ({ page }) => {
  await start(page);
  await page.locator('.account-button').click();
  await page.getByText('主题色设置', { exact: true }).click();
  const input = page.locator('#theme-color-value');
  await expect(input).toHaveValue('#6047ac');
  await input.fill('#0f766e');
  await button(modal(page), '应用颜色').click();
  const accent = () =>
    page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--workbench-primary'));
  await expect.poll(accent).toBe('#0f766e');
  await modal(page).getByText('完成', { exact: true }).click();
  await page.reload();
  await expect(page.locator('.focus-grid')).toBeVisible();
  await expect.poll(accent).toBe('#0f766e');
  await page.locator('.account-button').click();
  await page.getByText('主题色设置', { exact: true }).click();
  await button(modal(page), '恢复默认').click();
  await expect.poll(accent).toBe('#6047ac');
});

test('long profile and lesson text remains accessible on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  const { data } = await start(page, 'long');
  await expect(page.locator('.focus-student h2').first()).toHaveText(data.students[0].name);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await nav(page, '学生档案');
  await expect(page.locator('.profile-info h2')).toHaveText(data.students[0].name);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await nav(page, '课堂记录');
  await page.locator('.record-topic').first().click();
  await modal(page).getByText('查看本节课原始记录').click();
  await expect(modal(page).locator('dd').first()).toHaveText(data.lessons[0].content);
  expect(await modal(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

test('a student filter also selects the correct learner on first save', async ({ page }) => {
  const { data } = await start(page);
  await nav(page, '课堂记录');
  await page.locator('.lesson-filters .ant-select').first().click();
  await page.locator('.ant-select-item-option').filter({ hasText: '陈屿' }).click();
  await expect(page.locator('.lesson-list li')).toHaveCount(2);
  await button(page, '记录课堂').click();
  await modal(page).locator('#lesson_content').fill('相似三角形再练');
  await button(modal(page), '保存课堂记录').click();
  await expect(page.locator('.lesson-list li')).toHaveCount(3);
  expect(data.lessons[0].student_id).toBe(data.students[1].id);
  await nav(page, '学生档案');
  await page.getByRole('tab', { name: '知识掌握' }).click();
  await page.locator('.roster-scroll button').nth(2).click();
  await expect(page.getByRole('tab', { name: '知识掌握' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.profile-info h2')).toHaveText('许言');
});

test('a lesson keeps the mastery version from the instant of selection', async ({ page }) => {
  const { data, audit } = await start(page);
  const state = data.student_knowledge[0],
    point = data.knowledge_points.find((p) => p.id === state.knowledge_point_id);
  const previous = state.updated_at;
  await button(page, '为林知夏记录课堂').click();
  const sheet = modal(page);
  await sheet.locator('#lesson_content').fill('勾选时版本核对');
  await sheet.locator('.assessment-picker summary').click();
  await sheet.getByPlaceholder('搜索知识点或章节').fill(point.title);
  await sheet.locator('.knowledge-check input[type=checkbox]').first().check();
  state.updated_at = '2026-12-13T09:00:00Z';
  data.students[0].name = '最新名字';
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.locator('.focus-student h2').first()).toHaveText('最新名字');
  await button(sheet, '保存课堂记录').click();
  await expect.poll(() => audit.requests.filter((r) => r.endpoint === 'save_lesson').length).toBe(1);
  const payload = audit.requests.find((r) => r.endpoint === 'save_lesson').body;
  expect(payload.p_mastery_versions[point.id]).toBe(previous);
  expect(payload.p_lesson.knowledge_updates[0].knowledge_point_id).toBe(point.id);
});

test('a dropped save with a successful read-back recovers on the first attempt', async ({ page }) => {
  const { data, control, audit } = await start(page);
  control.dropSaveOnce = true;
  await button(page, '为林知夏记录课堂').click();
  await page.locator('#lesson_content').fill('核对已提交的记录');
  await button(modal(page), '保存课堂记录').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(firstLesson(page)).toContainText('核对已提交的记录');
  expect(data.lessons).toHaveLength(25);
  expect(audit.requests.filter((r) => r.endpoint === 'save_lesson')).toHaveLength(1);
});

test('a 367 day period is rejected locally before invoking a function', async ({ page }) => {
  const { audit } = await start(page);
  await nav(page, '月度报告');
  await button(page, '生成月报').click();
  const input = modal(page).locator('#report_period_start');
  await input.click();
  await input.fill('2025-12-30');
  await input.press('Enter');
  await button(modal(page), '生成并保存月报').click();
  await expect(
    modal(page)
      .getByText(/最多包含 366 天/)
      .first(),
  ).toBeVisible();
  expect(
    audit.requests.filter((r) => ['save_monthly_report', 'ai-assistant'].includes(r.endpoint)),
  ).toHaveLength(0);
});

test('Realtime invalidates only touched tables, never trusts event rows', async ({ page }) => {
  const { data, control, audit } = await start(page);
  await expect.poll(() => audit.joined).toBeGreaterThan(0);
  const previous = audit.requests.length;
  data.students[0].name = '更新姓名';
  control.notify('students');
  await expect(page.locator('.focus-student h2').first()).toHaveText('更新姓名');
  expect(audit.requests.slice(previous).map((r) => r.endpoint)).toEqual(['students']);
  const before = audit.requests.length;
  data.lessons.shift();
  control.notify('lessons', 'DELETE');
  await expect(page.locator('.metric-grid')).toContainText('23');
  expect(
    audit.requests
      .slice(before)
      .map((r) => r.endpoint)
      .sort(),
  ).toEqual(['lessons', 'student_knowledge']);
});

test('printing uses the fixed snapshot and removes its frame after printing', async ({ page }) => {
  const { data } = await start(page);
  data.students[5].name = '当前档案姓名';
  await nav(page, '月度报告');
  await page.getByText('查看与导出', { exact: true }).first().click();
  // Intercept only the final system dialog. The application builds the actual
  // print document and runs its afterprint cleanup.
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const frame = document.querySelector('iframe[title="月报打印文档"]');
      if (!frame?.contentWindow) return;
      observer.disconnect();
      frame.contentWindow.print = () => {
        window.printedReport = frame.contentDocument.body.textContent;
        frame.contentWindow.dispatchEvent(new Event('afterprint'));
      };
    });
    observer.observe(document.body, { childList: true });
  });
  await button(modal(page), '打印 / 保存 PDF').click();
  await expect.poll(() => page.evaluate(() => window.printedReport)).toContain('姜禾');
  const text = await page.evaluate(() => window.printedReport);
  expect(text).toContain('2026-12-01 至 2026-12-07');
  expect(text).not.toContain('当前档案姓名');
  await expect(page.locator('iframe[title="月报打印文档"]')).toHaveCount(0);
});
