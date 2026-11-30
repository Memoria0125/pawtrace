/** 清理定位链路探针写的测试记录（UI 新建 LOCATION 记录带 lat 的只有探针那条；seed 记录无 lat） */
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const r = await p.record.deleteMany({ where: { authorId: 'seed-user-01', type: 'LOCATION', lat: { not: null } } });
  console.log('测试记录删除:', r.count);
  const obs = await p.observation.count();
  console.log('关注行总数（应 7）:', obs);
  await p.$disconnect();
})();
