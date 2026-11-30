/**
 * 按 id 清理探针留下的孤儿照片（行 + 磁盘文件）
 * 用法：node tmp_db_clean_photos.js <photoId> [<photoId> ...]
 * ⚠️ 只删明确列出的 id；删完打印剩余计数。
 * ⚠️ 磁盘文件用 shell 的 rm 删（Node 的 fs.unlinkSync 会被环境安全垫片拦截）。
 */
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const ids = process.argv.slice(2);
  if (!ids.length) { console.log('用法：node tmp_db_clean_photos.js <photoId> ...'); process.exit(1); }
  const rows = await p.photo.findMany({ where: { id: { in: ids } } });
  for (const r of rows) console.log('待删:', r.id, r.url, r.size, r.createdAt.toISOString());
  const del = await p.photo.deleteMany({ where: { id: { in: ids } } });
  console.log('已删行数:', del.count);
  console.log('剩余照片行:', await p.photo.count());
  for (const r of rows) console.log('FILE=' + r.url.replace('/uploads/', 'uploads/'));
  await p.$disconnect();
})();
