# AGENTS.md — PawTrace 爪迹 项目说明书（给 AI 编码助手看）

> Codex / Claude Code 等编码代理进入本仓库前请先读完本文件。
> 更细的全景图（文档索引 / UI 演变 / 测试体系 / 数据基线）→ `docs/PROJECT_MAP.md`。

## 0. 项目是什么 & 正在做的新方向

- **PawTrace 爪迹**：流浪猫观测手账 App（毕业设计）。米绿手账风：米底 `#F0EBDF` / 苔绿 `#8FA08B` / 陶土 `#C68B6F`。
- **平台口径（用户定案，不得更改）**：**H5 端已弃用**，正式交付端 = **微信小程序 + App（uni-app 打包）**。H5 仅保留一个用途：Selenium UI 自动化的测试载体，不作为产品形态，不再为 H5 写新功能或适配。
- **口径只做流浪猫**（不做狗/其他动物，历史枚举里 DOG 仅兜底、UI 不可达）。
- **新毕设方向（2026-11 起，正在开发）**：拟题「**基于 BLE 近场标识与视觉重识别融合的流浪猫个体识别与观测系统设计与开发**」。即：
  - 视觉管线（Re-ID）：YOLO 猫体检测 → SAM 精细分割 → CLIP/DINOv3 外观特征向量 → 向量库最近邻检索候选个体 → 大模型（glm-4v-flash）生成自然语言描述佐证，解决「同一只猫多张照片对得上」；**免训练**：全部用现成预训练权重，禁止引入训练/微调流程（唯一例外 = 可选用公开数据集微调 YOLO 作论文对比实验，见 docs/PROJECT_MAP.md §6.1）；
  - BLE 近场标识：猫戴 BLE 标签（信标），手机近场扫描辅助确认「这只猫就是档案里那只」，与视觉结果做融合判定；
  - 融合结果落观测记录，形成「视觉初判 + BLE 近场确认」的双通道。
- ⚠️ **方向硬约束（必须遵守）**：
  1. BLE 在**微信小程序端与 App 端都可用**（`uni.openBluetoothAdapter` 系列，条件编译 `#ifdef MP-WEIXIN || APP-PLUS`）；H5 已弃用、无需为它做 BLE 或降级适配；小程序端预览/真机调试走微信开发者工具（**已安装：`M:\小程序\微信web开发者工具`，CLI = `cli.bat`，appid 见 §4；首次用需在工具里扫码登录并开启「服务端口」**）；
  2. 文案上**禁止出现「芯片」「追踪」**字样（答辩口径风险），用「近场标识 / 信标 / 出现确认」；
  3. 涉及地图/坐标一律 GCJ-02（腾讯位置服务），坐标必须取真实 POI，禁止自造地物名；
  4. `RecordType` 枚举里已有 `DEVICE` 值（此前 UI 不可达），BLE 相关记录可走该枚举 + 界面 5 胶囊口径不变（主 `type` + `subTypes` 多选）。

## 1. 仓库与文档在哪

| 内容 | 路径 |
|---|---|
| 前端 uni-app | `M:\pawtrace\pawtrace-app`（**无 package.json**，由 HBuilderX 编译运行） |
| 后端 NestJS | `M:\pawtrace\pawtrace-server`（Prisma + MySQL） |
| 共享类型 | `M:\pawtrace\shared\types.ts` |
| 后端接口契约 | `M:\pawtrace\docs\API契约.md` |
| **文档/交付物根** | `M:\项目案例\liulangmao`（PRD、测试、报告、截图都在这，**不在本仓库内**） |
| 工程细则手册 | `M:\项目案例\liulangmao\.workbuddy\memory\REFERENCE.md`（A~I 九节：组件真值/前端坑/逐屏实测/出图/后端坑/地图/进度/契约/索引事实）——**遇到诡异问题先查这里** |

## 2. 技术栈与铁律

- 前端：Vue3 + uni-app（交付端 = 微信小程序 + App；H5 已弃用，仅作 Selenium 测试载体）。**import 一律相对路径，禁止 `@/xxx`**。
- 设计还原：**1 设计 px = 2rpx**；设计令牌唯一来源 `uni.scss`；基座类 `.paw-page / .paw-card / .paw-btn / .paw-tape`；`paw-navbar` / `paw-tabbar` 组件**禁止各页手抄**。
- style 块里**禁止 `//` 注释**（会让整页打不开，必须 `/* */`）。
- 后端：NestJS + Prisma + MySQL；全局前缀 `/api`（裸路径 404）；全局 `JwtAuthGuard`，公开接口显式 `@Public()`（auth 3 个 + 9 个公开浏览接口）；响应统一 `{code, msg, data}`。
- 归属字段一律服务端从 token 取（**模型叫 `Profile`、字段是 `creatorId` 不是 `ownerId`**）。
- 隐私：上传剥 EXIF/GPS；坐标客户端做 0.002° 网格模糊（`pawtrace-app/common/location.ts`），服务端城市判定 `pawtrace-server/src/common/city.ts`（最近邻，90km 上限）——**这两处有 Jest 单测盯着，改算法必须同步跑测试**。

## 3. 环境与命令

```bash
# 后端（改代码后）
cd M:/pawtrace/pawtrace-server
npm run start:dev        # watch 开发；跑探针/出图时改用 npm run start（无 watch）
npm run seed             # 幂等，改 seed 后必跑
npm run prisma:migrate   # 改 schema 后

# H5（命令行拉起）
"M:\HBuilderX\HBuilderX\cli.exe" launch web --project "M:\pawtrace\pawtrace-app" --browser Chrome   # ~35s
# H5 = http://localhost:5173 ；改 manifest.json 必须重跑 HBuilderX；改 pages.json 不用

# 任何 node 脚本跑 Prisma/依赖时
NODE_PATH=M:/pawtrace/pawtrace-server/node_modules node <script.js>
# ⚠️ NODE_PATH 与脚本路径必须用 Windows 盘符形式（M:/...），Git Bash 的 /m/... 会 MODULE_NOT_FOUND
```

- 微信小程序端：appid `wxeff58729f6b46493`；后端地址 = `pawtrace-app/config.ts` 的 `MP_DEV_HOST`（电脑局域网 IP，**换 Wi-Fi 必改**）。
- AI 代理：`pawtrace-server/.env` 的 `AI_API_URL / AI_API_KEY / AI_MODEL`（当前智谱 glm-4v-flash，无 key 自动降级 demo）。

## 4. 测试体系（改完代码请跑）

测试根目录在**文档仓**：`M:\项目案例\liulangmao\tests\`

| 层 | 位置 | 说明 |
|---|---|---|
| 单元 Jest | `tests/unit/` | 22 条，直接 import 前后端源码纯函数（location/city），**禁止复制算法来测** |
| API pytest | `tests/*.py` | 69 条（含 1 条 xfail=已知缺陷 DEF-01），账号 `13866667777/12345678` |
| UI Selenium | `tests/test_ui_h5.py` + `test_ui_flow.py` | 13 条，只测 H5（需先手动/CLI 拉起 H5） |
| 性能 JMeter | `tests/jmeter/` | 40 并发链路压测 |
| 一键入口 | `tests/run_tests.py` | `--no-unit / --no-ui / --no-report / --open` |

- 测试数据零污染：跑完自动调 `tests/tools/clean_auto.js` 回基线（users≈7/profiles=11/records≈22/photos≈19/spaces=4）；`PT_NO_CLEAN=1` 跳过。
- 演示账号密码均 `12345678`：小鹿 13866667777（主）/ 阿茶 13800000002（浙科技会长）/ 林阿姨 13800000004（翰墨组长）/ 陈同学 13800000005（浙外会长）等。

## 5. 已知边界与易踩坑（最高频几条）

- tabBar 页切账号**不销毁实例**、`onLoad` 只跑一次 ⇒ 带用户维度的缓存/状态必须 **uid 分区 + onShow 无条件重算**（踩过：盲盒串号 bug）。
- storage 一次性传参键（如 `pending_photo`/`ai_result`）**读完即删**，且入口页 `onLoad` 再兜底清一次（H5 `onUnload` 不保证触发）。
- uni-app 密码框动态 `:type` 重渲染会吞一次性输入（自动化测试要逐字符输入）；H5 底层 input 写死 `autocomplete="off"`。
- seed 时间是 `ago(N)` 相对今天 ⇒ 断言里禁止写死日期/计数。
- 报障先分型：点不动（权限/提前 return/伪交互）、数字不对（算法/数据）、元素不见（显示条件/数据分布）。
- 更多坑 → `M:\项目案例\liulangmao\.workbuddy\memory\REFERENCE.md` §B/§E/§F。

## 6. 代码修改守则

1. 改前端 UI 前，先看 `docs/PROJECT_MAP.md` 的「屏幕编号与设计基线」——20 屏已按设计稿逐像素还原并冻结基线，**改动不允许破坏冻结基线**；新增功能优先做条件渲染/门控，不满足才登记刻意偏离。
2. 改后端接口必须同步 `docs/API契约.md` 和 `M:\项目案例\liulangmao\tests\` 里的对应用例。
3. 新增 BLE/重识别相关功能：后端新模块放 `pawtrace-server/src/`（参考现有 module 结构），Prisma 改动先 migrate 再同步 `API契约.md`；前端面向**微信小程序 + App 端**开发（H5 已弃用，不做适配）。
4. 同一字段多入口必须同步；同类字段只留一个真值来源；用户写的值 > 系统衍生的值。
