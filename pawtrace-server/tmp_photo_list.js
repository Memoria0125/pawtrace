/** 列出照片行（判断探针是否留下孤儿照片） */
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const rows = await p.photo.findMany({ select: { id: true, createdAt: true, size: true } , orderBy: { createdAt: 'asc' } });
  console.log('total', rows.length);
  for (const r of rows) console.log(r.createdAt.toISOString(), r.id, 'record=' + (r.recordId || 'null'), r.size);
  await p.$disconnect();
})();
