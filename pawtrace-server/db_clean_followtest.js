/** 清理关注链路验证的测试数据：test-follow-record-01 记录 + 阿茶对 seed-profile-01 的关注行 */
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const r1 = await p.record.deleteMany({ where: { id: 'test-follow-record-01' } });
  const r2 = await p.observation.deleteMany({ where: { userId: 'seed-user-02', profileId: 'seed-profile-01' } });
  console.log('记录删除:', r1.count, '| 关注行删除:', r2.count);
  // 终态校验：回到 seed 原状（阿茶关注 04/05，小鹿关注 01-04）
  const chk = await p.observation.findMany({ orderBy: [{ userId: 'asc' }, { profileId: 'asc' }] });
  console.log('剩余关注行:', chk.map((o) => o.userId.slice(-2) + '→' + o.profileId.slice(-2)).join(' '));
  await p.$disconnect();
})();
