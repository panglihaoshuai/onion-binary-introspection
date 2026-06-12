"use client";

import Link from "next/link";
import type { OnionSession } from "@/lib/onion/types";

type Props = {
  session: OnionSession;
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  onBack: () => void;
  onStop: () => void;
  onExportMarkdown: () => void;
  onExportJson: () => void;
};

export function SessionRail({
  session,
  selectedNodeId,
  onSelectNode,
  onBack,
  onStop,
  onExportMarkdown,
  onExportJson,
}: Props) {
  const nodes = Object.values(session.nodes)
    .filter((node) => node.status !== "future")
    .sort((a, b) => a.order - b.order);

  return (
    <aside className="panel rail">
      <h1>剥洋葱<br />二分树</h1>
      <p className="hint">每个问题都是可编辑节点。修改旧节点时，不覆盖旧答案，而是生成新版本。</p>
      <div className="steps">
        {nodes.map((node) => (
          <button
            type="button"
            key={node.id}
            className={`step ${node.id === selectedNodeId ? "active" : ""} ${node.status === "needs_review" ? "review" : ""}`}
            onClick={() => onSelectNode(node.id)}
          >
            <span>{String(node.order).padStart(2, "0")} {node.question.replace("？", "")}</span>
            <span>{node.status === "needs_review" ? "需复核" : node.id === selectedNodeId ? "编辑中" : "已保存"}</span>
          </button>
        ))}
      </div>
      <div className="controls">
        <button type="button" onClick={onBack}>回到上题</button>
        <Link className="button-link" href="/history">查看历史</Link>
        <Link className="button-link" href="/skill">查看 Skill</Link>
        <button type="button" onClick={onExportMarkdown}>导出 Markdown</button>
        <button type="button" onClick={onExportJson}>导出 JSON</button>
        <button type="button" className="danger" onClick={onStop}>停止探索</button>
      </div>
    </aside>
  );
}
