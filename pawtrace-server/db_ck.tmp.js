const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const users = await p.user.findMany({ where: { OR: [{ deviceId: { contains: 'probe' } }, { deviceId: { contains: 'fresh-user' } }] }, select: { id: true, deviceId: true, nickname: true, phone: true } });
  console.log('probe users:', JSON.stringify(users));
  const recs = await p.record.findMany({ where: { OR: [{ content: { contains: 'probe' } }, { content: { contains: '三花母猫，右耳缺角' } }] }, select: { id: true, content: true, authorId: true, createdAt: true } });
  console.log('probe records:', JSON.stringify(recs.map((r) => ({ id: r.id, c: r.content.slice(0, 24), t: r.createdAt }))));
  const xiaolu = await p.user.findFirst({ where: { deviceId: 'pawtrace-demo-001' }, select: { id: true, phone: true, nickname: true } });
  console.log('xiaolu:', JSON.stringify(xiaolu));
  await p.$disconnect();
})();
