/**
 * 清理今天（探针跑出）的孤儿照片：profileId = null 且不被任何 record 引用。
 * 用法：node tmp_db_clean_today_photos.js [YYYY-MM-DD]
 * 安全阀：只删 created 于指定日期、profileId 为 null、records 为空 的行；打印 + 返回待删文件路径。
 */
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const day = process.argv[2] || new Date().toISOString().slice(0, 10);
  const rows = await p.photo.findMany({ include: { records: true } });
  const targets = rows.filter(
    (r) => r.createdAt.toISOString().startsWith(day) && !r.profileId && r.records.length === 0,
  );
  for (const r of targets) console.log('待删:', r.id, r.url, r.size, r.createdAt.toISOString());
  if (!targets.length) { console.log('没有可清理的照片行'); await p.$disconnect(); return; }
  const del = await p.photo.deleteMany({ where: { id: { in: targets.map((t) => t.id) } } });
  console.log('已删行数:', del.count, '/ 剩余:', await p.photo.count());
  console.log('FILES:');
  for (const r of targets) console.log(r.url.replace('/uploads/', 'uploads/'));
  await p.$disconnect();
})();
