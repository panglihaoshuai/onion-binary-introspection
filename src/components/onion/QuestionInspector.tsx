"use client";

import type { AnswerKey, OnionSession } from "@/lib/onion/types";

type Props = {
  session: OnionSession;
  selectedNodeId: string;
  selectedAnswer: AnswerKey | null;
  customAnswer: string;
  impact: string[];
  error: string;
  aiMessage: string;
  onSelectAnswer: (key: AnswerKey) => void;
  onCustomAnswer: (value: string) => void;
  onSave: () => void;
  onPreview: () => void;
  onContinueFromHere: () => void;
  onAskAi: () => void;
};

export function QuestionInspector({
  session,
  selectedNodeId,
  selectedAnswer,
  customAnswer,
  impact,
  error,
  aiMessage,
  onSelectAnswer,
  onCustomAnswer,
  onSave,
  onPreview,
  onContinueFromHere,
  onAskAi,
}: Props) {
  const node = session.nodes[selectedNodeId];
  const version = session.versions.find((item) => item.id === session.currentVersionId);
  const isStopped = session.status === "stopped";

  return (
    <aside className="panel inspector">
      <h2>当前节点：Q{node.order}</h2>
      <div className="question">{node.question}</div>
      <div className="answers" role="radiogroup" aria-label="回答选项">
        {node.options.map((option) => (
          <button
            type="button"
            key={option.key}
            className={`answer ${option.behavior !== "branch" ? "action" : ""} ${
              selectedAnswer === option.key ? "chosen" : ""
            }`}
            onClick={() => onSelectAnswer(option.key)}
            disabled={isStopped}
          >
            <strong>{option.key} {option.label}</strong>
            <span>{option.body}</span>
          </button>
        ))}
      </div>
      {selectedAnswer === "E" ? (
        <label className="custom-answer">
          <span>自己输入</span>
          <textarea
            value={customAnswer}
            onChange={(event) => onCustomAnswer(event.target.value)}
            placeholder="如果我慢下来，那么我会淹到。"
          />
        </label>
      ) : null}
      <div className="commit-actions">
        <button type="button" className="primary" onClick={onSave} disabled={isStopped}>
          保存回答
        </button>
        <button type="button" onClick={onPreview}>
          预览影响
        </button>
        <button type="button" onClick={onContinueFromHere} disabled={isStopped}>
          从这里继续
        </button>
        <button type="button" onClick={onAskAi}>
          AI 澄清
        </button>
      </div>
      {impact.length > 0 ? (
        <div className="notice">改 Q{node.order} 后，{impact.map((id) => `Q${session.nodes[id].order}`).join("、")} 会标记为“需复核”。旧答案不会丢。</div>
      ) : null}
      {error ? <div className="notice">{error}</div> : null}
      {aiMessage ? <div className="ai-box">{aiMessage}</div> : null}
      <div className="simple">
        <b>普通人理解：</b>
        <br />
        改前面的答案，后面的结论可能不准。系统保留旧内容，但提醒你从这里往后重新检查。
        <br />
        <br />
        <b>高级说明：</b>
        <br />
        保存回答相当于一次 commit。修改旧节点会开新分支；旧路径不删除，但不再是当前有效结论。
      </div>
      <div className="version-box">
        <div className="version-row"><span>当前路径</span><strong>{version?.id ?? "v1"}</strong></div>
        <div className="version-row"><span>旧路径</span><span>{session.versions.length > 1 ? "可对照" : "暂无"}</span></div>
        <div className="version-row"><span>受影响</span><span>{impact.length > 0 ? impact.join(", ") : "无"}</span></div>
      </div>
    </aside>
  );
}
