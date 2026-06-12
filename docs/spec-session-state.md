# Session State Spec

## Core Types

`QuestionNode` 表示一个问题节点：

- `id`：稳定节点 id。
- `stage`：Skill 阶段，例如 `S3_LOGIC`。
- `question`：当前只问一句。
- `summary`：节点答案摘要。
- `status`：`valid | current | future | needs_review | clarification | stopped`。
- `parentId`：父节点。
- `dependsOn`：此节点依赖的上游节点 id。
- `options`：A/B/C/D/E 选项。

`AnswerCommit` 表示一次保存：

- `id`
- `nodeId`
- `parentCommitId`
- `answerKey`
- `answerText`
- `createdAt`
- `version`

`SessionVersion` 表示当前有效路径：

- `id`
- `activeCommitId`
- `activeNodeId`
- `activeNodePath`
- `staleNodeIds`

`OnionSession` 表示一次探索：

- `id`
- `title`
- `status`
- `createdAt`
- `updatedAt`
- `nodes`
- `commits`
- `versions`
- `currentVersionId`
- `laterQueue`
- `guardsTriggered`

## Rules

- 保存 A/B 会生成 commit，并推进到下一节点。
- 保存 C 会记录 `laterQueue`，再要求用户选择本轮主线。
- 保存 D 会把当前节点设为 `clarification`，不创建下游节点。
- 保存 E 必须通过当前节点 validator。
- 编辑旧节点创建新 commit 和新 version，不覆盖旧 commit。
- 下游节点如果依赖被编辑节点，标记 `needs_review`。
- `stopped` session 不能继续生成探索节点。

## Export

Markdown 只输出 `activeNodePath` 上的有效节点。
`needs_review`、`future`、旧 version 节点只进入“旧分支摘要”，不进入当前结论。
