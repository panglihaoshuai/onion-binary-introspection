# 剥洋葱可编辑二分树网站设计文档 v0.7

日期：2026-05-14

## 目标

把“剥洋葱·二分溯源法”落地成本地优先的 Next.js 应用。核心界面不是旧版工作表，而是一个可编辑、可回退、可复核的二分查找树。

边界：

- `raw/` Obsidian 源文件只读，不移动、不改名、不写入。
- 新项目只写入 `/Users/songshiyao/Desktop/onion-binary-introspection`。
- 首版不做账号、云同步、数据库。
- localStorage 保存草稿、历史、当前有效路径。
- AI 只辅助生成下一问或澄清，不做自由聊天。

## 产品形态

主界面是三栏结构：

- 左侧：探索路径、节点状态、全局控制。
- 中间：可编辑二分查找树，黑线为当前有效路径，虚线为未选分支，蓝框为当前节点，红框为需复核节点。
- 右侧：当前问题检查器，展示 A/B/C/D/E 选项、保存、预览影响、版本摘要。

移动端：

- 左侧路径变顶部 stepper。
- 右侧检查器变底部 drawer。
- 中间树画布支持横向滚动和缩放。
- 不保留固定 1440px 页面宽度。

## 状态机映射

`docs/skill.md` v0.6 是核心规则源。前端节点阶段映射为：

```text
ENTRY
GROUND
S0_PRE
S0
S1
S2A
S2B
S3_PRE
S3_LOGIC
S3_EVIDENCE
S3_POST
CLASSIFY
ACTION
OUTPUT
STOP_REFER
```

首版 seed 流程聚焦自由泳样例：

```text
Q1 现象是什么？
Q2 身体还是动作？
Q3 趋近还是回避？
Q4 事实约束还是恐惧前提？
Q5 逻辑检验
Q6 双轴分类
Q7 行动实验
```

## 版本策略

普通用户只看到：

- 保存回答
- 改此题
- 预览影响
- 从这里继续

底层实现类似 commit：

- 每次保存回答生成 `AnswerCommit`。
- 修改旧节点不覆盖旧答案，生成新版本。
- 所有依赖该节点的下游节点标记为 `needs_review`。
- 旧答案可对照，但不进入当前有效路径输出。

Git 类比只放高级说明，不作为主流程词汇。

## A/B/C/D/E 规则

- A/B：二分主选项，保存后进入下一层。
- C 两者都有：拆成两条前提，本轮只选更关键一条进入主线，另一条进入 `laterQueue`。
- D 不确定：进入澄清态，不推进树，不生成下游节点。
- E 自己输入：必须符合当前节点 schema；前提类节点要求“如果___，那么___”。

## AI 接入

`/api/intervene` 是唯一 AI 入口。

Provider 支持：

- `minimax-direct`：MiniMax 官方 OpenAI-compatible API。
- `vercel-gateway`：Vercel AI Gateway。

默认模型：

- direct：`MiniMax-M2.7`
- gateway：`minimax/minimax-m2.7`

环境变量：

- `AI_PROVIDER=minimax-direct | vercel-gateway`
- `MINIMAX_API_KEY`
- `MINIMAX_BASE_URL=https://api.minimax.io/v1`
- `MINIMAX_MODEL=MiniMax-M2.7`
- `AI_GATEWAY_API_KEY`
- `AI_GATEWAY_BASE_URL=https://ai-gateway.vercel.sh/v1`
- `AI_GATEWAY_MODEL=minimax/minimax-m2.7`

约束：

- API key 只存在服务端。
- AI 返回结构化 JSON，不直接改历史节点。
- AI patch 必须走同一套 reducer。
- SUDS 8-10 或自伤/伤人风险触发 STOP-REFER。

## 页面

- `/`：直接进入当前探索工具，含路径、树、检查器。
- `/session/new`：新建并打开 seed session。
- `/history`：localStorage 历史、导入导出 JSON。
- `/session/[id]`：历史详情和 Markdown 导出。
- `/skill`：展示 `docs/skill.md`。

## 验收

自动门禁：

- `npm run test`
- `npm run lint`
- `npm run typecheck`
- `npm run build`

关键场景：

- 改 Q4 后 Q5-Q7 标记为需复核，旧答案保留。
- D 不确定只生成澄清，不推进树。
- E 自输入格式错误不能保存。
- STOP-REFER 禁用继续深挖，只允许保存、导出、退出。
- Markdown 导出只包含当前有效路径。
- 桌面端三栏完整，移动端无固定 1440px 横向页面。
