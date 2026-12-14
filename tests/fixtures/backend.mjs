import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dataset, owner, gid, stamp } from './records.mjs';
const dir = fileURLToPath(new URL('../../test-results/site/', import.meta.url));
export const origin = 'https://preview.invalid/MathLearningWorkbench/';
export async function setup(page, mode = 'normal') {
  const ctx = page.context();
  const data = dataset(mode),
    audit = { requests: [], unexpected: [], errors: [], console: [], joined: 0 },
    control = {};
  const user = {
    id: owner,
    email: 'math@example.invalid',
    role: 'authenticated',
    aud: 'authenticated',
    app_metadata: { provider: 'email' },
    user_metadata: {},
    created_at: stamp(1),
  };

  await page.clock.install({ time: new Date('2026-12-13T06:30:00.000Z') });
  const token = [
    'eyJhbGciOiJIUzI1NiJ9',
    Buffer.from(JSON.stringify({ sub: owner, exp: 1893456000, role: 'authenticated' })).toString('base64url'),
    'test',
  ].join('.');
  const session = {
    access_token: token,
    refresh_token: 'local-fake-token',
    token_type: 'bearer',
    expires_at: 1893456000,
    expires_in: 86400,
    user,
  };
  page.on('pageerror', (e) => audit.errors.push(String(e)));
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) audit.console.push(m.text().slice(0, 225));
  });
  await ctx.routeWebSocket(/.*/, (socket) => {
    const url = new URL(socket.url());
    if (url.host !== 'isolated-workbench-qa.supabase.co') {
      audit.unexpected.push(url.hostname);
      socket.close();
      return;
    }
    socket.onMessage((raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      const arr = Array.isArray(msg);
      const [join_ref, ref, topic, event, payload] = arr
        ? msg
        : [msg.join_ref, msg.ref, msg.topic, msg.event, msg.payload];
      const changes = payload?.config?.postgres_changes?.map((r, i) => ({ ...r, id: i + 1 })) || [];
      const out = { status: 'ok', response: changes.length ? { postgres_changes: changes } : {} };
      socket.send(
        JSON.stringify(
          arr
            ? [join_ref, ref, topic, 'phx_reply', out]
            : { event: 'phx_reply', topic, ref, join_ref, payload: out },
        ),
      );
      if (event === 'phx_join') {
        audit.joined++;
        control.notify = (table, type = 'UPDATE') => {
          const subscription = changes.find((entry) => entry.table === table);
          if (!subscription) throw new Error('Missing Realtime subscription ' + table);
          const change = {
            ids: [subscription.id],
            data: {
              schema: 'public',
              table,
              type,
              commit_timestamp: stamp(13),
              columns: [],
              record: {},
              old_record: {},
              errors: null,
            },
          };
          socket.send(
            JSON.stringify(
              arr
                ? [join_ref, null, topic, 'postgres_changes', change]
                : { event: 'postgres_changes', topic, ref: null, join_ref, payload: change },
            ),
          );
        };
      }
    });
  });
  await ctx.route('**/*', async (route) => {
    const req = route.request(),
      u = new URL(req.url()),
      method = req.method();
    if (req.url().startsWith(origin)) {
      const p = u.pathname.slice('/MathLearningWorkbench/'.length) || 'index.html';
      if (!/^(?:index\.html|favicon\.svg|assets\/[A-Za-z0-9_.-]+)$/.test(p)) {
        audit.unexpected.push(p);
        return route.abort();
      }
      if (control.failChunk && p.startsWith('assets/LessonForm-')) {
        control.failedFile = p;
        return route.abort('failed');
      }
      return route.fulfill({ path: path.join(dir, p) });
    }
    if (u.host !== 'isolated-workbench-qa.supabase.co') {
      audit.unexpected.push(u.hostname);
      return route.abort();
    }
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': '*',
      'access-control-expose-headers': 'Content-Range',
    };
    const reply = (value, status = 200, h = {}) =>
      route
        .fulfill({
          status,
          headers: { ...headers, ...h },
          contentType: 'application/json',
          body: status === 204 ? '' : JSON.stringify(value),
        })
        .catch(() => {});
    if (method === 'OPTIONS') return reply(null, 204);
    const endpoint = u.pathname.split('/').pop();
    const body = req.postDataJSON();
    const event = { endpoint, method, query: u.search, range: req.headers().range ?? null };
    if (method !== 'GET' && !u.pathname.includes('auth/')) event.body = body;
    audit.requests.push(event);
    if (endpoint === 'token') return reply(session);
    if (endpoint === 'user') return reply(user);
    if (endpoint === 'logout') return reply({}, 204);
    if (endpoint === 'app_owner') return reply(mode === 'denied' ? [] : [{ owner_id: owner }]);
    if (control.dropReadOnce && endpoint === 'lessons' && u.searchParams.has('id')) {
      control.dropReadOnce = false;
      return reply({ message: '模拟回读失败' }, 400);
    }
    if (control.failRead && method === 'GET') return reply({ message: '模拟读失败' }, 400);
    if (
      endpoint === 'save_monthly_report' ||
      (endpoint === 'ai-assistant' && body.action === 'monthly_report')
    ) {
      const sid = body.p_student_id ?? body.student_id;
      const start = body.p_period_start ?? body.period_start,
        end = body.p_period_end ?? body.period_end;
      let saved = data.monthly_reports.find(
        (r) => r.student_id === sid && r.period_start === start && r.period_end === end,
      );
      if (!saved) {
        saved = {
          id: gid(9, data.monthly_reports.length),
          student_id: sid,
          owner_id: owner,
          title: '数学学习报告',
          content: body.p_content ?? {
            state: '上课专注。',
            level: '掌握基础知识。',
            guidance: '复习重点。',
            supplement: '',
            plan: '巩固练习。',
          },
          period_start: start,
          period_end: end,
          created_at: stamp(13),
          snapshot: structuredClone({
            student: data.students.find((s) => s.id === sid),
            lessons: data.lessons.filter(
              (l) => l.student_id === sid && l.lesson_date >= start && l.lesson_date <= end,
            ),
            knowledge: [],
          }),
        };
        data.monthly_reports.unshift(saved);
      }
      return reply(endpoint === 'ai-assistant' ? { report: saved } : saved);
    }
    if (endpoint === 'ai-assistant')
      return control.failAI
        ? reply({ error: { code: 'provider_unavailable', message: '模拟服务暂时不可用' } }, 502)
        : reply({ feedback: '已整理的示例反馈。', insights: '复习例题。', suggestions: ['检查符号。'] });
    if (endpoint === 'save_lesson') {
      const l = body.p_lesson;
      let existing = data.lessons.find((r) => r.id === l.id);
      if (
        (existing && existing.updated_at !== body.p_expected_updated_at) ||
        (!existing && body.p_expected_updated_at)
      )
        return reply({ code: '40001', message: 'lesson_conflict' }, 409);
      if (!existing) {
        existing = {
          id: l.id ?? gid(7, data.lessons.length),
          owner_id: owner,
          created_at: stamp(13),
          feedback: '',
        };
        data.lessons.unshift(existing);
      }
      Object.assign(existing, l, { updated_at: new Date().toISOString() });
      if (control.dropSaveOnce) {
        control.dropSaveOnce = false;
        return route.abort('failed');
      }
      return reply(existing);
    }
    if (endpoint === 'delete_lesson') {
      const i = data.lessons.findIndex((r) => r.id === body.p_lesson_id);
      if (i < 0) return reply({ message: 'lesson_missing' }, 404);
      if (data.lessons[i].updated_at !== body.p_expected_updated_at)
        return reply({ message: 'lesson_delete_conflict' }, 409);
      return reply(data.lessons.splice(i, 1)[0].id);
    }
    if (!Array.isArray(data[endpoint])) {
      audit.unexpected.push(endpoint);
      return reply({ message: 'unsupported-mock-endpoint' }, 400);
    }
    const table = data[endpoint];
    let result = table;
    for (const [k, v] of u.searchParams)
      if (v.startsWith('eq.')) result = result.filter((row) => String(row[k]) === v.slice(3));
    if (method === 'POST' && Array.isArray(body) && endpoint === 'student_knowledge') {
      for (const item of body)
        if (
          !table.some(
            (row) => row.student_id === item.student_id && row.knowledge_point_id === item.knowledge_point_id,
          )
        ) {
          table.push({
            ...item,
            owner_id: owner,
            id: gid(4, table.length),
            updated_at: stamp(13),
            note: '',
            last_lesson_id: null,
          });
        }
      return reply([], 201);
    }
    if (method === 'POST') {
      result = [
        {
          ...body,
          id: body.id ?? gid(8, table.length),
          owner_id: owner,
          archived: false,
          created_at: stamp(13),
          updated_at: stamp(13),
        },
      ];
      table.unshift(result[0]);
    }
    if (method === 'PATCH')
      result.forEach((d) => Object.assign(d, body, { updated_at: new Date().toISOString() }));
    if (endpoint === 'monthly_reports' && u.searchParams.get('select')?.includes('student_name:'))
      result = result.map((r) => ({
        id: r.id,
        student_id: r.student_id,
        student_name: r.snapshot.student.name,
        title: r.title,
        created_at: r.created_at,
        period_start: r.period_start,
        period_end: r.period_end,
      }));
    const offset = Number(u.searchParams.get('offset') ?? event.range?.split('-')[0] ?? 0);
    const lim = Math.min(Number(u.searchParams.get('limit') ?? 1000), control.pageSize ?? 1000);
    const response = structuredClone(result.slice(offset, offset + lim));
    if (control.holdStudents && method === 'GET' && endpoint === 'students') {
      const wait = control.holdStudents;
      control.holdStudents = null;
      control.captured = true;
      await wait;
    }
    return reply(
      req.headers().accept?.includes('vnd.pgrst.object') ? response[0] : response,
      result.length > lim ? 206 : 200,
      { 'content-range': offset + '-' + (response.length + offset - 1) + '/' + result.length },
    );
  });
  async function login() {
    await page.goto(origin);
    await page.locator('input[type=email]').fill(user.email);
    await page.locator('input[type=password]').fill('offline-example');
    await page.locator('[type=submit]').click();
    if (mode === 'denied') await page.getByText('此账户没有工作台访问权限').first().waitFor();
    else {
      await page.getByText('我的学生', { exact: true }).waitFor();
      await page.getByRole('button', { name: '教师账户，云端已同步' }).waitFor();
    }
  }
  return { data, audit, control, login };
}
