/**
 * 精确删除一条记录（用户指定：2026-10-08 20:23 那条，id = draft-muzicels-ukzc8l）
 * 只删 Record 本体（照片关联走 RecordPhoto 级联）；**不动关注行**（关注是独立语义）。
 * 输出删前删后诊断，确认只少了 1 条。
 */
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
const TARGET = 'draft-muzicels-ukzc8l';

(async () => {
  const before = await p.record.count();
  const row = await p.record.findUnique({
    where: { id: TARGET },
    include: { profile: { select: { id: true, name: true } }, photos: true, author: { select: { nickname: true } } },
  });
  if (!row) {
    console.log('未找到目标记录，可能已删除：', TARGET);
    await p.$disconnect();
    return;
  }
  console.log('将删除：');
  console.log('  id        =', row.id);
  console.log('  作者      =', row.author?.nickname);
  console.log('  对象      =', row.profile?.name, `(${row.profile?.id})`);
  console.log('  类型      =', row.type);
  console.log('  时间      =', row.occurredAt.toISOString());
  console.log('  内容      =', (row.content || '').slice(0, 40));
  console.log('  照片数    =', row.photos.length);
  console.log('  locDesc   =', row.locDesc || '(无)');

  const del = await p.record.delete({ where: { id: TARGET } });
  console.log('已删除记录:', del.id);

  const after = await p.record.count();
  console.log(`记录总数：${before} → ${after}（差 ${before - after}，应为 1）`);
  const obs = await p.observation.count();
  console.log('关注行总数（未动，应 7）:', obs);

  // 顺带打印该档案现存记录，确认时间轴剩余内容
  const rest = await p.record.findMany({
    where: { profileId: row.profileId },
    orderBy: { occurredAt: 'desc' },
    select: { id: true, type: true, occurredAt: true, content: true },
  });
  console.log(`「${row.profile?.name}」剩余记录 ${rest.length} 条：`);
  rest.forEach((r) => console.log('  -', r.occurredAt.toISOString().slice(0, 16), r.type, (r.content || '').slice(0, 20)));

  await p.$disconnect();
})();
