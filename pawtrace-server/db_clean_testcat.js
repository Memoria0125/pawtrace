/**
 * 清理「只做猫」验证脚本建出来的 __测试猫 档案（2026-10-07）
 * 用法：拷进 M:/pawtrace/pawtrace-server 后 node db_clean_testcat.js
 */
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

(async () => {
  const rows = await p.profile.findMany({ where: { name: { startsWith: '__测试猫' } }, select: { id: true, name: true } });
  console.log('待清理:', rows.length, rows.map((r) => r.name).join(' / ') || '(无)');
  if (rows.length) {
    const ids = rows.map((r) => r.id);
    await p.observation.deleteMany({ where: { profileId: { in: ids } } });
    await p.record.deleteMany({ where: { profileId: { in: ids } } });
    await p.profile.deleteMany({ where: { id: { in: ids } } });
  }
  const all = await p.profile.findMany({ select: { name: true, animalType: true }, orderBy: { id: 'asc' } });
  console.log('终态档案 ×' + all.length + ':', all.map((x) => `${x.name}(${x.animalType})`).join(' '));
  const dog = await p.profile.count({ where: { animalType: 'DOG' } });
  console.log('库中 DOG 档案数:', dog, dog === 0 ? '✅ 已无狗' : '❌ 仍有狗');
  await p.$disconnect();
})().catch(async (e) => { console.error(e.message); await p.$disconnect(); process.exit(1); });
