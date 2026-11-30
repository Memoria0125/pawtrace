const { PrismaClient } = require('@prisma/client');
const { writeFileSync } = require('node:fs');
const { resolve } = require('node:path');

const prisma = new PrismaClient();
const output = resolve(__dirname, '../../docs/数据盘点-库实况.md');

async function main() {
  const [profiles, records, count, photos] = await prisma.$transaction([
    prisma.profile.count(),
    prisma.record.count(),
    prisma.photo.count(),
    prisma.photo.findMany({
      select: {
        profileId: true,
        avatarOfProfile: { select: { id: true } },
        records: { select: { profileId: true } },
      },
    }),
  ], { isolationLevel: 'RepeatableRead' });
  const patterns = Array(8).fill(0);
  let conflicts = 0;
  let recordLinks = 0;
  for (const photo of photos) {
    const avatar = photo.avatarOfProfile?.id;
    const pattern = Number(Boolean(photo.profileId)) * 4
      + Number(Boolean(avatar)) * 2 + Number(photo.records.length > 0);
    patterns[pattern]++;
    recordLinks += photo.records.length;
    const owners = new Set([
      photo.profileId, avatar, ...photo.records.map(record => record.profileId),
    ].filter(Boolean));
    if (owners.size > 1) conflicts++;
  }
  const countFor = bit => patterns.reduce((sum, value, index) => sum + (index & bit ? value : 0), 0);
  const lines = [
    '# PawTrace 数据盘点 · 库实况', '',
    `采集时间（UTC） ${new Date().toISOString()}。在同一快照内执行 Prisma count / findMany。`, '',
    '| 档案 | 观测记录 | 照片 |', '| ---: | ---: | ---: |',
    `| ${profiles} | ${records} | ${count} |`, '',
    `直接归属 ${countFor(4)} 张，头像归属 ${countFor(2)} 张，记录归属 ${countFor(1)} 张。三类可以重叠。`,
    `照片与记录的关联共 ${recordLinks} 条。跨关系指向多个档案的照片共 ${conflicts} 张。`, '',
    '| 直接 | 头像 | 记录 | 照片数 |', '| --- | --- | --- | ---: |',
    ...patterns.map((value, index) => `| ${index & 4 ? '有' : '无'} | ${index & 2 ? '有' : '无'} | ${index & 1 ? '有' : '无'} | ${value} |`),
    '', '照片归属来自业务关系。实验身份、拍摄批次和可用图片数需要逐图核验。', '',
  ];
  writeFileSync(output, lines.join('\n'), 'utf8');
  console.log(output);
}

main().catch(error => {
  console.error(error.errorCode || error.code || error.name, error.message.split('\n').filter(Boolean).at(-1));
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
