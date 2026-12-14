// Synthetic teaching data for the isolated browser suite only.
function makeSample() {
  const people = [
    [
      '林知夏',
      '八年级',
      '一次函数的图像与性质',
      '能由表达式画图，斜率为负时还要注意变化方向。',
      '通过两个已知点求一次函数的表达式。',
    ],
    [
      '陈屿',
      '九年级',
      '相似三角形的判定',
      '能找到对应角，写比例式时要对齐对应边。',
      '复习平行线分线段成比例。',
    ],
    [
      '许言',
      '七年级',
      '一元一次方程的应用',
      '能列出等量关系，移项时偶尔漏改符号。',
      '用代入法检验方程的解。',
    ],
    [
      '沈一诺',
      '八年级',
      '勾股定理与最短路径',
      '能画出展开图，已能独立完成基础题。',
      '尝试用对称作图找最短路径。',
    ],
    [
      '周予安',
      '九年级',
      '二次函数的顶点式',
      '配方步骤清楚，读顶点坐标时需注意符号。',
      '在同一坐标系里比较平移前后的图像。',
    ],
    ['姜禾', '七年级', '整式的加减', '能辨认同类项，去括号后需要再检查符号。', '练习合并同类项。'],
    ['顾宁', '八年级', '全等三角形的证明', '能独立找出公共边。', '补全辅助线的作法和理由。'],
    ['程越', '九年级', '圆周角定理', '可以从图形中找出同弧所对的圆周角。', '梳理直径所对的圆周角性质。'],
    ['陆晓', '九年级', '反比例函数与面积', '能定位图像的象限。', '练习反比例函数的几何意义。'],
    ['方可', '七年级', '平行线的性质', '熟悉同位角，内错角还要再辨认。', '整理角之间的数量关系。'],
    ['江澄', '八年级', '分式的乘除', '会用因式分解进行约分。', '归纳分式有意义的条件。'],
    ['苏桐', '九年级', '锐角三角函数', '能根据已知两边选择合适的三角函数。', '由角度和边长求未知边。'],
  ].map(([name, grade, topic, note, plan], id) => ({
    id,
    name,
    grade,
    topic,
    note,
    plan,
    counts: [
      [5, 3, 1, 1],
      [7, 2, 0, 1],
      [5, 2, 2, 1],
      [6, 3, 0, 1],
      [4, 3, 1, 2],
      [6, 2, 1, 1],
      [5, 3, 1, 1],
      [5, 3, 0, 2],
      [4, 4, 1, 1],
      [5, 3, 1, 1],
      [5, 3, 0, 2],
      [6, 3, 0, 1],
    ][id],
  }));
  const days = [1, 2, 1, 2, 1, 3, 2, 1, 2, 2, 2, 3, 2];
  const names = [
    '直线的平移',
    '比例线段',
    '等式的性质',
    '勾股定理的证明',
    '二次函数的图像',
    '同类项',
    '轴对称图形',
    '圆的基本性质',
    '反比例函数的图像',
    '两直线平行的判定',
    '分式的基本性质',
    '直角三角形的边角关系',
  ];
  const lessons = days
    .flatMap((n, i) => Array(n).fill(i + 1))
    .reverse()
    .map((day, id) => {
      const uid = id % 12,
        p = people[uid];
      const topic = id < 12 ? p.topic : names[uid];
      return {
        id,
        uid,
        day,
        topic,
        note: id < 12 ? p.note : '结合例题复习' + topic + '，可独立完成基础练习。',
        plan: id < 12 ? p.plan : '下节课复习' + p.topic + '。',
        feedback: [0, 2, 4].includes(id)
          ? ''
          : id < 12
            ? p.note + p.plan
            : '本节课复习了' + topic + '，下节课继续学习' + p.topic + '。',
      };
    });
  const reports = [5, 6, 7, 8].map((uid) => ({ uid, start: 1, end: 7 }));
  return { people, lessons, reports };
}

export const gid = (n, v = 0) =>
  String(n).padEnd(8, '0') + '-0000-4000-8000-' + String(v + 1).padStart(12, '0');
export const date = (n) => '2026-12-' + String(n).padStart(2, '0');
export const stamp = (n) => date(n) + 'T06:00:00.000Z';
export const owner = gid(1);
export function dataset(mode) {
  const { people, lessons: raw, reports } = makeSample();
  const common = { archived: false, owner_id: owner, created_at: stamp(1), updated_at: stamp(1) };
  const students = people.map((p, i) => ({
    ...common,
    id: gid(2, i),
    name: p.name,
    grade: p.grade,
    start_date: '2026-10-01',
    goal: p.plan,
    notes: '',
    school: '',
    traits: '',
    school_context: '',
    parent_requirements: '',
  }));
  const knowledge_points = people.map((p, i) => ({
    ...common,
    id: gid(3, i),
    grade: p.grade,
    chapter: [
      '函数',
      '相似',
      '代数',
      '三角形',
      '二次函数',
      '代数',
      '三角形',
      '圆',
      '函数',
      '平行线',
      '分式',
      '三角函数',
    ][i],
    title: p.topic,
    sort_order: i,
  }));
  const student_knowledge = people.flatMap((p, i) =>
    p.counts
      .flatMap((n, j) => Array(n).fill(['mastered', 'basic', 'weak', 'pending'][j]))
      .map((status, k) => ({
        owner_id: owner,
        id: gid(4, i * 10 + k),
        status,
        student_id: students[i].id,
        knowledge_point_id: knowledge_points[(k + i + 4) % 12].id,
        last_lesson_id: null,
        updated_at: stamp(10),
        note: k === 8 ? p.note : '',
      })),
  );
  const lessons = raw.map((r, i) => ({
    id: gid(5, i),
    owner_id: owner,
    student_id: students[r.uid].id,
    lesson_date: date(r.day),
    content: r.topic,
    performance: r.note,
    problems: r.id === 0 ? '斜率为负时对变化方向判断不稳。' : '',
    homework_completion: '已完成',
    homework: '',
    next_plan: r.plan,
    feedback: r.feedback,
    knowledge_updates: [],
    created_at: new Date(Date.parse(stamp(r.day)) - i * 60000).toISOString(),
    updated_at: stamp(r.day),
  }));
  const monthly_reports = reports.map(({ uid, start, end }, i) => ({
    owner_id: owner,
    id: gid(6, i),
    student_id: students[uid].id,
    period_start: date(start),
    period_end: date(end),
    title: '数学学习报告',
    content: {
      state: '能主动订正课堂练习。',
      level: people[uid].note,
      guidance: '整理典型例题，复习基础概念。',
      supplement: '',
      plan: people[uid].plan,
    },
    snapshot: {
      student: { ...students[uid] },
      lessons: lessons.filter((l) => l.student_id === students[uid].id && l.lesson_date <= date(end)),
      knowledge: [],
    },
    created_at: stamp(8),
  }));
  if (mode === 'empty')
    return { students: [], knowledge_points: [], student_knowledge: [], lessons: [], monthly_reports: [] };
  if (mode === 'long') {
    students[0].name = '林'.repeat(60);
    students[0].grade = '课'.repeat(40);
    lessons[0].content = 'A'.repeat(4000);
  }
  if (mode === 'capacity') {
    for (let i = 24; i < 1025; i++)
      lessons.push({ ...lessons[23], id: gid(5, i), content: '第' + (i + 1) + '条记录' });
  }
  return { students, knowledge_points, student_knowledge, lessons, monthly_reports };
}
