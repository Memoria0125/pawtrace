# PawTrace 项目全景图（PROJECT_MAP）

> 给 AI 编码助手的完整地图：这个项目做过什么、东西都放在哪、UI 是怎么一步步演变的。  
> 入口摘要见仓库根 `AGENTS.md`；本文件是展开版。

## 1. 两个根目录

- **代码仓** `M:\pawtrace\`
  - `pawtrace-app/`：Vue3 + uni-app 前端。页面在 `pages/`（launch/home/map/profile/record/encounter/history/space/login/my 十个目录），公共逻辑在 `common/`（api/auth/config/drafts/location/map/nav/profile-fields/sharecard/uploader），自绘组件 `components/`（paw-navbar/paw-tabbar 等），设计令牌 `uni.scss`。
  - `pawtrace-server/`：NestJS 后端。业务模块在 `src/`，数据模型在 `prisma/schema.prisma`（6 实体：User/Profile/Record/Photo/Space/SpaceMember + joinRequest），seed 在 `prisma/seed.js`（幂等）。上传目录 `uploads/`。
  - `docs/API契约.md`：前后端接口契约（改接口必须同步）。
  - `shared/types.ts`：前后端共享类型。
- **文档/交付物仓** `M:\项目案例\liulangmao\`
  - `deliverables/`：所有产出物（见 §3）。
  - `tests/`：四层测试体系（见仓库根 AGENTS.md §4）。
  - `.workbuddy/memory/`：`REFERENCE.md`（A~I 工程细则，**最有价值**）+ `YYYY-MM-DD.md` 每日工作日志（2026-08-24 起约 26 天）+ `MEMORY.md`（索引级备忘）。

## 2. 项目演进时间线（关键节点）

| 时间                 | 里程碑                                                                          |
| ------------------ | ---------------------------------------------------------------------------- |
| 2026-08-24         | PRD v1.1 定稿（流浪动物痕迹记录器，eBird 公民科学范式）                                          |
| 2026-08 下旬         | 线框原型（Ardot 画布 S0~S13，20 屏）                                                   |
| 2026-09 中旬         | Vue3+uni-app 逐像素还原 20 屏（残差 ≤0.34–1.7pt，冻结基线）                                 |
| 2026-09 下旬         | NestJS 后端、Prisma schema、地图（腾讯位置服务）、AI 照片识别代理                                 |
| 2026-10 上旬         | 阶段3功能版：真登录态真数据、游客模式、记录链路真实化、AI 匹配、小组两级权限、S-LAUNCH 启动页                        |
| 2026-10-12         | 结题报告 docx + 答辩 PPT（9 页）定稿                                                    |
| 2026-10-14         | 「视觉管线 + BLE 标签」双通道方案拍板（当时定为答辩口头储备，**不进报告/PPT**）                              |
| 2026-10-31 ~ 11-01 | 四层测试体系建成（Jest 22 / pytest 69 / Selenium 13 / JMeter 200 采样全绿）                |
| 2026-11 起          | **新毕设方向开发**：拟题「基于 BLE 近场标识与视觉重识别融合的流浪猫个体识别与观测系统设计与开发」，BLE + 重识别从口头储备转为正式开发内容 |

## 3. deliverables 文档索引（`M:\项目案例\liulangmao\deliverables\`）

### 产品与需求

- `PawTrace-PRD-v1.1.md` — 产品需求文档（1063 行）：定位、用户画像、四正五负、F1~F5 功能规格、路线图。
- `PawTrace-开发执行路线图.md` — 16 周开发节奏。
- `PawTrace-毕设项目说明.md` — 一页纸项目说明。
- `PawTrace-开发执行路线图.md`、`PawTrace-功能测试用例清单.md`（12 条手动用例）。

### UI 设计与还原演变（重点）

- **设计源**：`M:\项目案例\liulangmao\PawTrace 爪迹 - 线框与交互原型.pdf`（1109×2400，**无文本层**，需 pymupdf+OCR）。⚠️ 该目录下 `screenshots/sNN.png` 是作废旧编号，勿当设计源。
- **权威屏幕编号**：主线 S1–S10 + 辅助屏（S0 登录/注册、S9-1/S9-2 科普、S10-1/2/3 小组、S7-P1 绑定手机、S4-编辑档案、S-LAUNCH 启动页——后四个无设计稿、是功能页）。
- **截图三种口径**（同目录 117 张 png）：
  - `Sxx-描述-实现截图.png` / `Sxx-描述-设计vs实现.png` = **像素验收冻结基线**，不随功能演进重出；
  - `Sxx-描述-阶段3功能版.png` = 真登录态真数据展示图，不参与像素对比。
- **逐屏验收账本**：`PawTrace-线框原型版本核对.md`（2954 行，**52 章**）——每一屏的还原记录、残差、刻意偏离清单。改 UI 前先查对应章节。

### 报告与答辩

- `PawTrace-项目案例结题报告.docx`（原件，禁改）+ `-修改版.docx/.pdf`（按老师 9 条反馈改的副本）。
- `爪迹PawTrace-结题答辩/`：PPT + slides 源 + 截图素材。
- `PawTrace-演示视频脚本.md` / `.srt`。

### 面试材料（与开发无关，仅供了解用户背景）

- `PawTrace-软件测试岗面试问答手册.docx`、`PawTrace-软件测试面试真题精讲(.docx/.md/-v2)`。

## 4. 前后端契约要点（详见 `pawtrace/docs/API契约.md`）

- 全局 `JwtAuthGuard`；`@Public` = auth 3 接口 + 9 个公开浏览接口（含 `GET /profiles/nearby`）。
- 游客态：`mine/observed` 恒 false（哨兵 `__guest__`）；登录状态只决定「有没有我的数据」，不决定「能不能看见别人的数据」。
- `GET /records/stats` = `{today, spots, cities}`；`GET /profiles/blindbox` = 随机一只「别人建档+我未关注」返回 `{cat, remain}`。
- 小组猫咪 m-n：添加 = 任意成员，移除 = 仅组长（后端 403）。
- `GET /profiles/:id` 的 `spots/spotNames` 同源同序 = `[档案常驻点] + 记录 locDesc 去重`。
- 记录类型：界面 5 胶囊可多选（主 `type` + `subTypes`）；「相遇」落库 `LOCATION`（传 `ENCOUNTER` 必 400）；`DEVICE` 枚举存在但此前 UI 不可达（BLE 方向将启用它）。

## 5. 数据基线（seed 幂等后）

- users≈7 / profiles=11（均 CAT，5 校内 + 翰墨 + 浪漫和山 + 浙外）/ records≈22 / photos≈19 / spaces=4（CAT666/HMLV202/LMSH202/ZYW202）/ joinRequest 3（含 2 待审）。
- 主猫：大胖、阿黑、小白、团子、布丁（坐标均为腾讯 POI 真值 GCJ-02）。
- 改 seed 后必跑 `npm run seed`；跑测试自动清数据回基线。

## 6. 新方向（BLE + 视觉重识别）开发落点建议

### 6.0 已拍板决策（2026-11-30，与用户确认过，代理不得重新讨论）

1. **模型选型**：YOLOv8n/11n 检测 + MobileSAM/FastSAM 分割 + CLIP ViT-B/32 主线特征、DINOv3 做对比实验（论文消融用）。
2. **部署形态**：独立 Python FastAPI 推理服务（CPU 即可），NestJS 走 HTTP 调用；不把模型塞进 NestJS。
3. **向量索引**：MySQL 存向量（JSON 列）+ 内存 FAISS 启动时加载重建；**不引入 pgvector/Postgres**。
4. **首版范围**：视觉闭环做全（上传→候选→大模型佐证→人工确认→入库）；BLE 只做「扫描到信标→作为出现证据上报」的独立可验证链路，完整融合判定放最后。
5. **多猫照片**：默认取最大检测框，检测到多只时让用户点选。
6. **BLE 硬件**：开发期用安卓手机 nRF Connect 模拟 iBeacon 广播，绑定键 = UUID+major/minor，不依赖真实信标；真信标后期联调再买。
7. **页面载体**：复用 S9 拍照记录链路，加「候选个体确认」步骤，**不新增页面**；BLE 入口条件编译 `#ifdef MP-WEIXIN || APP-PLUS`（小程序与 App 双端可用）；**平台口径：H5 已弃用（仅作 Selenium 测试载体），不为 H5 写新功能**；**20 屏冻结基线严禁改动**。
8. **报告/PPT**：暂不动（10-12 已定稿），等管线跑通有实验数据后统一改版。
9. **数据准备**：每只演示猫需 3~5 张不同角度/光照实拍照片，库/评测分离——这是启动第 2 步前的第一优先级。

### 6.1 落点建议（细节）

- **视觉识别管线（Re-ID，2026-11 定稿方向）**：从「单张照片大模型描述」升级为完整识别管线：


  ```
  照片输入
    → ① 猫体检测：YOLO（定位画面中的猫，支持多猫裁剪）
    → ② 精细分割：SAM（从背景中抠出猫体，抑制环境干扰）
    → ③ 外观特征向量：CLIP / DINOv3（分割后的猫体图 → 归一化 embedding）
    → ④ 向量库检索最近邻：与库中已有猫 embedding 比 cos 相似度 → top-k 候选个体
    → ⑤ 大模型佐证：glm-4v-flash 对比候选档案照片，生成自然语言差异描述（花纹/毛色/特征点）供人工确认
  ```
  即**动物个体重识别（Re-ID）**&#x601D;路，解决「同一只猫多张照片对得上」的问题。
  - 工程落点：①~③ 是计算密集步骤，**建议离线/异步**（上传后走后台任务，不阻塞前端）；向量库可先用轻量方案（pgvector / sqlite-vss / 内存 FAISS，毕设规模不必上 Milvus）；Prisma 新表如 `CatEmbedding`（profileId、vector、model 版本、分割质量分）；阈值分档：高置信自动入库、中置信候选列表人工确认、低置信建新档。
  - ⚠️ 保留现有 glm-4v-flash 文字描述链路作为⑤的佐证层，不推翻重写；模型版本要存进向量行（换模型后旧向量不可直接比）。
  - **免训练口径（已定）**：MVP 管线全部用现成预训练权重，**不做任何网络训练**——YOLO 用 COCO 预训练（含 cat 类）、SAM zero-shot、CLIP/DINOv3 仅作特征提取器、阈值靠评测集标定；Re-ID 靠预训练特征的度量检索实现。唯一建议的训练项 = 用公开猫检测数据集（Oxford-IIIT Pet / Roboflow 流浪猫集）**微调 YOLOv8n**（免费 Colab 可跑），作为论文的工程优化对比实验；CLIP 度量学习微调因数据量不足**不做**，写进未来工作。用户手拍照片定位 = gallery + 评测集，不是训练集。
- **BLE 近场标识**：小程序端 `uni.openBluetoothAdapter / startBeaconDiscovery`（iBeacon 协议）；猫侧硬件 = BLE 信标（MAC/UUID 与 Profile 绑定，Prisma 加字段如 `Profile.beaconUuid`）；扫描到信标 ⇒ 近场确认该档案猫「在此出现」，可自动生成一条 `DEVICE` 类记录或为视觉识别提供辅助证据。
- **融合策略**：视觉高置信 → 直接入库；视觉低置信 + BLE 在场 → 融合确认；仅 BLE → 记「出现」轻记录。BLE 入口条件编译 `#ifdef MP-WEIXIN || APP-PLUS`（小程序与 App 双端可用；H5 已弃用，无需适配）。
- **验收**：新功能必须同步四层测试（单测进 `tests/unit/`、接口进 pytest、UI 条件渲染进 Selenium H5 skip/断言）。

## 7. 找答案的优先级

1. 本文件 + 仓库根 `AGENTS.md`
2. `M:\项目案例\liulangmao\.workbuddy\memory\REFERENCE.md`（A~I 细则）
3. `pawtrace/docs/API契约.md` 与 `prisma/schema.prisma`
4. `deliverables/PawTrace-线框原型版本核对.md` 对应屏幕章节
5. `deliverables/PawTrace-PRD-v1.1.md`（产品口径源头）
