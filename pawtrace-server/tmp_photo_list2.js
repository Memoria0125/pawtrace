const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const rows = await p.photo.findMany({ orderBy: { createdAt: 'asc' } });
  console.log(JSON.stringify(rows.map(r => ({ id: r.id, createdAt: r.createdAt, ...r })), null, 1).slice(0, 2500));
  await p.$disconnect();
})();
