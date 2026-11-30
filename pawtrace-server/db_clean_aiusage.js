/** 清空 ai_usages（AI 识别缓存 + 当日计数）——重出 S9-1 真识别功能版图前必跑
 *  否则同一张 demo 图的 photoKey 会命中「无 key 时期」缓存的 demo 结果。
 *  用法：拷进 pawtrace-server 目录跑（模块解析按脚本位置）
 */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  const before = await prisma.aiUsage.count();
  const r = await prisma.aiUsage.deleteMany({});
  const after = await prisma.aiUsage.count();
  console.log(`ai_usages: ${before} → ${after}（删除 ${r.count} 条）`);
  await prisma.$disconnect();
})().catch(async (e) => { console.error('ERR', e.message); await prisma.$disconnect(); process.exit(1); });
