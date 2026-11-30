/** 撤掉用户手点的「小鹿→大黄」关注行（seed-user-01 → seed-profile-05），恢复发现链路演示态 */
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const r = await p.observation.deleteMany({ where: { userId: 'seed-user-01', profileId: 'seed-profile-05' } });
  console.log('关注行删除:', r.count);
  const chk = await p.observation.findMany({ orderBy: [{ userId: 'asc' }, { profileId: 'asc' }] });
  console.log('剩余关注行:', chk.map((o) => o.userId.slice(-2) + '→' + o.profileId.slice(-2)).join(' '));
  await p.$disconnect();
})();
