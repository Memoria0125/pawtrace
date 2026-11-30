const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const users = await p.user.findMany({ select: { id: true, nickname: true, phone: true } });
  const profiles = await p.profile.findMany({ select: { id: true, name: true, animalType: true, creatorId: true } });
  const obs = await p.observation.findMany({ select: { userId: true, profileId: true } });
  const uname = (id) => (users.find((u) => u.id === id) || {}).nickname || id;
  const pname = (id) => (profiles.find((x) => x.id === id) || {}).name || id;
  console.log('观察关注行 ×' + obs.length);
  obs.forEach((o) => console.log('  ', uname(o.userId), '→', pname(o.profileId)));
  console.log('\n档案:', profiles.map((x) => `${x.name}(${x.animalType}/建档=${uname(x.creatorId)})`).join(' '));
  const r = await p.record.groupBy({ by: ['profileId'], _count: { _all: true } });
  console.log('记录:', r.map((x) => `${pname(x.profileId)}×${x._count._all}`).join(' '));
  await p.$disconnect();
})().catch(async (e) => { console.error(e.message); await p.$disconnect(); });
