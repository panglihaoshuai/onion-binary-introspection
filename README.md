# 剥洋葱 · 二分溯源法 (onion-binary-introspection)

> 本地优先的内心阻塞点溯源工具。核心交互是一个可编辑、可回退、可复核的**二分查找树**，AI 只负责回填流程字段，不做自由聊天。

## 项目起源

把"剥洋葱·二分溯源法"算法落到一个真实可用的 Next.js 应用：让你能在浏览器里**一层一层**剥开模糊感受、反复行为或自我设限，直到看清支撑它的**核心前提**。

不再靠记忆和对话记录"猜"自己的内心在做什么——所有回答、所有分支、所有回退、所有版本，都持久化在本地，可在 UI 上任意回放与修订。

## 它解决什么问题

旧版的工作表/聊天记录式复盘有三个痛点：

- **分支丢失**：每次反思只能走一条线，另一半前提被忘掉。
- **无法回退**：改了一个判断，下游全废，没有"旧答案对照"机制。
- **AI 跑偏**：让 LLM 自由聊天，容易变成安慰、鸡汤或外归因。

本项目把以上三条变成硬约束：

- 二分树同时保留已选和未选分支，混合前提拆成两条候选。
- 每次保存生成 `AnswerCommit`，旧答案可对照但**不进入当前有效路径**。
- AI 只在 `GUARD_*` / `STOP_REFER` / `CLARIFY` / `NEXT_QUESTION` 触发点介入，绝不替代人做判断。

## 核心特性

- **可编辑二分查找树**：黑线=当前有效路径，虚线=未选分支，蓝框=当前节点，红框=需复核节点。
- **版本化回答**：底层类似 commit；改旧答案不覆盖，下游标记 `needs_review`。
- **本地优先**：localStorage 保存草稿、历史、当前有效路径，**首版无账号、无云同步、无数据库**。
- **AI 仅回填**：调用方可控；通过 `/api/intervene` 在特定节点触发 AI 介入。
- **状态机驱动**：13 个内置阶段 (`GROUND / S0 / S1 / S2A / S2B / S3_LOGIC / ...`)，引导而非建议。
- **三栏 UI**：左侧路径 / 中间树 / 右侧问题检查器；移动端三栏→stepper + drawer。

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev          # http://localhost:3000

# 类型检查
npm run typecheck

# 运行测试
npm run test         # vitest

# 构建
npm run build
```

要求：Node 20+。

## 项目结构

```
.
├── docs/                          设计文档与 skill 定义（核心规则源）
│   ├── design.md                  v0.7 产品设计文档
│   ├── skill.md                   v0.6 剥洋葱 skill 核心规则
│   ├── skill-review.md            skill 自查记录（v0.4 → v0.5 → v0.6）
│   ├── skill-pressure-tests.md    skill 压力测试记录
│   └── spec-*.md                  session state / ui flow / ai provider 子规范
├── src/
│   ├── app/                       Next.js App Router
│   │   ├── api/intervene/         AI 介入端点
│   │   ├── session/[id]/          单次会话详情
│   │   ├── session/new/           新建会话
│   │   ├── history/               历史会话列表
│   │   └── skill/                 内嵌 skill 文档
│   ├── components/onion/          二分树 UI 组件
│   │   ├── BinaryTreeCanvas.tsx   可编辑二分树画布
│   │   ├── SessionApp.tsx         会话主壳
│   │   ├── SessionDetail.tsx
│   │   ├── SessionRail.tsx        左侧路径栏
│   │   ├── HistoryView.tsx
│   │   └── QuestionInspector.tsx  右侧问题检查器
│   └── lib/
│       ├── onion/                 核心状态层
│       │   ├── types.ts           Session / Node / Commit / Version 类型
│       │   ├── tree-reducer.ts    状态机 reducer（含 seed 流程）
│       │   ├── tree-reducer.test.ts
│       │   └── storage.ts         localStorage 持久化
│       └── ai/                    AI 介入层
│           ├── intervention.ts    触发点逻辑
│           ├── provider-registry.ts
│           └── provider-registry.test.ts
├── package.json
└── tsconfig.json
```

## 状态机（节选自 docs/skill.md）

```
ENTRY
  → GROUND        正念锚定
  → S0-PRE        现象挖掘
  → S0            现象锚定
  → S1            驱动力定位
  → S2a           外部判断路径
  → S2b           自身评价/信念考古路径
  → S3-PRE        前提强度前测
  → S3-LOGIC      逻辑拆分
  → S3-EVIDENCE   四象限证据
  → S3-POST
  → CLASSIFY      双轴分类（真实约束 / 技能缺口 / 过时信念 / 恐惧幻觉 / 价值冲突）
  → ACTION        行动实验
  → OUTPUT        输出更新后的信念 + 最小行为实验
  → STOP-REFER    SUDS 8-10 或强烈痛苦时停止并转介
```

核心规则（节选）：

1. 每次只推进一个节点，不跳层。
2. 每个关键节点只问一个问题，等用户回答后再继续。
3. 用户说"都有""不知道""说不清""全是外部原因"时，先执行**诚实守卫**。
4. SUDS 8-10 / 强烈痛苦时执行 **STOP-REFER**，不继续信念考古。
5. 所有输出简体中文，语气平静、直接、不夸张。
6. AI 介入的目标是**回填流程字段**，不是自由聊天。

## 设计边界（v0.7）

- `raw/` Obsidian 源文件**只读**——不移动、不改名、不写入。
- 新项目只写入本仓库根目录。
- **首版不做**账号、云同步、数据库。
- **首版不做**移动端原生应用，但 Web 端有响应式三栏→stepper+drawer 退化。

## 路线图

- [ ] 多主题 session（一个项目下挂多个独立探索）
- [ ] 可选云同步（用户主动开启）
- [ ] 导出/导入 session JSON
- [ ] 节点导出为 Markdown 笔记（喂给 Obsidian）
- [ ] SUDS 可视化轨迹

## 许可

未指定。如需使用请联系作者。

---

**核心哲学**：少认可，多追问。不替用户下结论，不做鸡汤安慰，只把搜索空间一次次二分到不能再分。