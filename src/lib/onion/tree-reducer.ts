import type {
  AnswerCommit,
  AnswerKey,
  AnswerNodeInput,
  BranchOption,
  NodeStage,
  NodeStatus,
  OnionSession,
  QuestionNode,
  SessionVersion,
} from "./types";

const NOW = "2026-05-14T00:00:00.000Z";

const option = (
  key: AnswerKey,
  label: string,
  body: string,
  behavior: BranchOption["behavior"],
): BranchOption => ({ key, label, body, behavior });

const baseOptions: BranchOption[] = [
  option("A", "事实约束", "我不会漂浮/踩水，安全能力不足。", "branch"),
  option("B", "恐惧前提", "我会保命泳姿，但身体默认“慢 = 危险”。", "branch"),
  option("C", "两者都有", "拆成两条前提，本轮只处理更关键的一条。", "split"),
  option("D", "不确定", "不推进树，只生成澄清问题。", "clarify"),
  option("E", "自己输入", "用户改写当前前提：如果我 ___，那么 ___。", "custom"),
];

const createNode = (
  id: string,
  order: number,
  stage: NodeStage,
  question: string,
  summary: string,
  status: NodeStatus,
  parentId: string | undefined,
  dependsOn: string[],
  options: BranchOption[] = [],
): QuestionNode => ({
  id,
  order,
  stage,
  question,
  summary,
  status,
  parentId,
  dependsOn,
  options,
});

export const createSeedSession = (): OnionSession => {
  const nodes: Record<string, QuestionNode> = {
    q1: createNode("q1", 1, "S0", "现象是什么？", "自由泳紧张 / 不走水 / 低效", "valid", undefined, []),
    q2: createNode("q2", 2, "GROUND", "身体还是动作？", "身体紧张 -> 动作变形", "valid", "q1", ["q1"]),
    q2b: createNode("q2b", 2, "S0", "未选分支", "纯外部条件", "future", "q1", ["q1"]),
    q3a: createNode("q3a", 3, "S1", "未选分支", "趋近目标", "future", "q2", ["q2"]),
    q3: createNode("q3", 3, "S1", "趋近还是回避？", "回避威胁：怕淹", "valid", "q2", ["q2"]),
    q4: createNode(
      "q4",
      4,
      "S2A",
      "“慢下来会淹”是真的，还是身体把风险放大了？",
      "不会漂浮/踩水，先补技能",
      "current",
      "q3",
      ["q3"],
      baseOptions,
    ),
    q4b: createNode("q4b", 4, "S2A", "恐惧前提？", "会保命泳姿，但身体误报危险", "future", "q3", ["q3"]),
    q5: createNode("q5", 5, "S3_LOGIC", "逻辑检验", "需复核：依赖 Q4", "valid", "q4", ["q4"]),
    q6: createNode("q6", 6, "CLASSIFY", "双轴分类", "旧答案保留", "valid", "q5", ["q4", "q5"]),
    q7: createNode("q7", 7, "ACTION", "行动实验", "等待重算", "valid", "q5", ["q4", "q5"]),
  };
  const commits: AnswerCommit[] = [
    {
      id: "c1",
      nodeId: "q1",
      answerKey: "A",
      answerText: nodes.q1.summary,
      createdAt: NOW,
      version: 1,
    },
    {
      id: "c2",
      nodeId: "q2",
      parentCommitId: "c1",
      answerKey: "A",
      answerText: nodes.q2.summary,
      createdAt: NOW,
      version: 1,
    },
    {
      id: "c3",
      nodeId: "q3",
      parentCommitId: "c2",
      answerKey: "B",
      answerText: nodes.q3.summary,
      createdAt: NOW,
      version: 1,
    },
  ];
  const versions: SessionVersion[] = [
    {
      id: "v1",
      activeCommitId: "c3",
      activeNodeId: "q4",
      activeNodePath: ["q1", "q2", "q3", "q4", "q5", "q6", "q7"],
      staleNodeIds: [],
    },
  ];

  return {
    id: "seed-freestyle",
    title: "自由泳紧张、不走水、效率低",
    status: "draft",
    createdAt: NOW,
    updatedAt: NOW,
    nodes,
    commits,
    versions,
    currentVersionId: "v1",
    currentNodeId: "q4",
    laterQueue: [],
    guardsTriggered: [],
  };
};

export const previewImpact = (session: OnionSession, nodeId: string): string[] =>
  Object.values(session.nodes)
    .filter((node) => node.id !== nodeId && node.dependsOn.includes(nodeId) && node.status !== "future")
    .sort((a, b) => a.order - b.order)
    .map((node) => node.id);

const validateAnswer = (answerKey: AnswerKey, answerText: string) => {
  if (answerKey === "E" && !/如果.+那么/.test(answerText)) {
    throw new Error("自己输入必须包含“如果...那么...”结构。");
  }
};

const buildPathUntilStale = (session: OnionSession, staleNodeIds: string[]) => {
  const currentVersion = getCurrentVersion(session);
  return currentVersion.activeNodePath.filter((id) => !staleNodeIds.includes(id));
};

const getCurrentVersion = (session: OnionSession) => {
  const version = session.versions.find((item) => item.id === session.currentVersionId);
  if (!version) {
    throw new Error("当前版本不存在。");
  }
  return version;
};

export const answerNode = (session: OnionSession, input: AnswerNodeInput): OnionSession => {
  if (session.status === "stopped") {
    throw new Error("探索已经停止，不能继续深挖。");
  }
  validateAnswer(input.answerKey, input.answerText);

  const node = session.nodes[input.nodeId];
  if (!node) {
    throw new Error(`节点不存在：${input.nodeId}`);
  }

  if (input.answerKey === "D") {
    return clarifyNode(session, input.nodeId, input.answerText);
  }

  const impacted = previewImpact(session, input.nodeId);
  const nextNodes = { ...session.nodes };
  nextNodes[input.nodeId] = {
    ...node,
    summary: input.answerText,
    status: "current",
  };
  for (const staleId of impacted) {
    nextNodes[staleId] = {
      ...nextNodes[staleId],
      status: "needs_review",
    };
  }

  const parentCommitId = getCurrentVersion(session).activeCommitId;
  const nextCommit: AnswerCommit = {
    id: `c${session.commits.length + 1}`,
    nodeId: input.nodeId,
    parentCommitId,
    answerKey: input.answerKey,
    answerText: input.answerText,
    createdAt: new Date().toISOString(),
    version: session.versions.length + 1,
  };
  const nextVersion: SessionVersion = {
    id: `v${session.versions.length + 1}`,
    activeCommitId: nextCommit.id,
    activeNodeId: input.nodeId,
    activeNodePath: buildPathUntilStale(session, impacted),
    staleNodeIds: impacted,
  };

  return {
    ...session,
    updatedAt: nextCommit.createdAt,
    nodes: nextNodes,
    commits: [...session.commits, nextCommit],
    versions: [...session.versions, nextVersion],
    currentVersionId: nextVersion.id,
    currentNodeId: input.nodeId,
    laterQueue:
      input.answerKey === "C"
        ? [
            ...session.laterQueue,
            {
              id: `later-${session.laterQueue.length + 1}`,
              sourceNodeId: input.nodeId,
              text: input.answerText,
            },
          ]
        : session.laterQueue,
  };
};

export const clarifyNode = (session: OnionSession, nodeId: string, reason: string): OnionSession => {
  const node = session.nodes[nodeId];
  if (!node) {
    throw new Error(`节点不存在：${nodeId}`);
  }
  return {
    ...session,
    updatedAt: new Date().toISOString(),
    nodes: {
      ...session.nodes,
      [nodeId]: {
        ...node,
        status: "clarification",
        summary: reason,
      },
    },
    guardsTriggered: [
      ...session.guardsTriggered,
      {
        guard: "CLARIFY",
        at: new Date().toISOString(),
        reason,
      },
    ],
  };
};

export const stopSession = (session: OnionSession, reason: string): OnionSession => {
  const current = session.nodes[session.currentNodeId];
  return {
    ...session,
    status: "stopped",
    updatedAt: new Date().toISOString(),
    nodes: {
      ...session.nodes,
      [session.currentNodeId]: {
        ...current,
        status: "stopped",
      },
    },
    guardsTriggered: [
      ...session.guardsTriggered,
      {
        guard: "STOP_REFER",
        at: new Date().toISOString(),
        reason,
      },
    ],
  };
};

export const exportSessionMarkdown = (session: OnionSession): string => {
  const version = getCurrentVersion(session);
  const lines = [
    "## 剥洋葱探索记录",
    "",
    `- 标题：${session.title}`,
    `- 状态：${session.status}`,
    "",
    "### 当前有效路径",
  ];

  for (const nodeId of version.activeNodePath) {
    const node = session.nodes[nodeId];
    if (!node || node.status === "future" || node.status === "needs_review") {
      continue;
    }
    lines.push(`- Q${node.order} ${node.question}：${node.summary}`);
  }

  if (version.staleNodeIds.length > 0) {
    lines.push("", `### 需复核节点：${version.staleNodeIds.join(", ")}`);
  }

  return lines.join("\n");
};
