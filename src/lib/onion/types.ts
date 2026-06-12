export type NodeStage =
  | "GROUND"
  | "S0"
  | "S1"
  | "S2A"
  | "S2B"
  | "S3_LOGIC"
  | "CLASSIFY"
  | "ACTION"
  | "STOP_REFER";

export type NodeStatus =
  | "valid"
  | "current"
  | "future"
  | "needs_review"
  | "clarification"
  | "stopped";

export type AnswerKey = "A" | "B" | "C" | "D" | "E";

export type BranchOption = {
  key: AnswerKey;
  label: string;
  body: string;
  behavior: "branch" | "split" | "clarify" | "custom";
};

export type QuestionNode = {
  id: string;
  order: number;
  stage: NodeStage;
  question: string;
  summary: string;
  status: NodeStatus;
  parentId?: string;
  dependsOn: string[];
  options: BranchOption[];
  x?: number;
  y?: number;
};

export type AnswerCommit = {
  id: string;
  nodeId: string;
  parentCommitId?: string;
  answerKey: AnswerKey;
  answerText: string;
  createdAt: string;
  version: number;
};

export type SessionVersion = {
  id: string;
  activeCommitId: string;
  activeNodeId: string;
  activeNodePath: string[];
  staleNodeIds: string[];
};

export type LaterPremise = {
  id: string;
  sourceNodeId: string;
  text: string;
};

export type GuardTriggered = {
  guard: string;
  at: string;
  reason: string;
};

export type OnionSession = {
  id: string;
  title: string;
  status: "draft" | "completed" | "stopped";
  createdAt: string;
  updatedAt: string;
  nodes: Record<string, QuestionNode>;
  commits: AnswerCommit[];
  versions: SessionVersion[];
  currentVersionId: string;
  currentNodeId: string;
  laterQueue: LaterPremise[];
  guardsTriggered: GuardTriggered[];
};

export type AnswerNodeInput = {
  nodeId: string;
  answerKey: AnswerKey;
  answerText: string;
};
