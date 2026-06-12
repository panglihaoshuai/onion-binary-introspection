"use client";

import type { OnionSession, QuestionNode } from "@/lib/onion/types";

type Props = {
  session: OnionSession;
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
};

type LayoutNode = QuestionNode & { x: number; y: number };

const canvasWidth = 860;
const canvasHeight = 820;
const nodeWidth = 178;
const nodeHeight = 66;

const orderOffsets: Record<number, Record<string, number>> = {
  1: { q1: 0 },
  2: { q2: -160, q2b: 160 },
  3: { q3a: -240, q3: 0 },
  4: { q4: -130, q4b: 130 },
  5: { q5: -130 },
  6: { q6: -230, q7: 30 },
};

const yByOrder: Record<number, number> = {
  1: 58,
  2: 196,
  3: 334,
  4: 472,
  5: 640,
  6: 728,
  7: 728,
};

const layoutNodes = (session: OnionSession): LayoutNode[] =>
  Object.values(session.nodes)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
    .map((node) => {
      const offset = orderOffsets[node.order]?.[node.id] ?? 0;
      return {
        ...node,
        x: canvasWidth / 2 - nodeWidth / 2 + offset,
        y: yByOrder[node.order] ?? 80 + node.order * 120,
      };
    });

const lineClass = (parent: LayoutNode, child: LayoutNode) => {
  if (child.status === "needs_review") {
    return "tree-line review";
  }
  if (parent.status === "future" || child.status === "future") {
    return "tree-line future";
  }
  return "tree-line active";
};

export function BinaryTreeCanvas({ session, selectedNodeId, onSelectNode }: Props) {
  const nodes = layoutNodes(session);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const edges = nodes.flatMap((node) => {
    if (!node.parentId) {
      return [];
    }
    const parent = byId.get(node.parentId);
    if (!parent) {
      return [];
    }
    return [{ parent, child: node }];
  });

  return (
    <section className="tree-panel panel">
      <header className="tree-head">
        <div>
          <h2>可编辑二分查找树</h2>
          <p className="hint">黑线是当前有效路径。虚线是未选分支。红色是上游修改后的复核区。</p>
        </div>
        <div className="legend" aria-label="图例">
          <span>黑粗线：有效路径</span>
          <span>蓝框：当前节点</span>
          <span>虚线：未选分支</span>
          <span>红框：需复核</span>
        </div>
      </header>
      <div className="canvas-scroll">
        <div className="canvas" style={{ width: canvasWidth, height: canvasHeight }}>
          <div className="level" style={{ top: 34 }}>第 1 问</div>
          <div className="level" style={{ top: 172 }}>第 2 问</div>
          <div className="level" style={{ top: 310 }}>第 3 问</div>
          <div className="level" style={{ top: 448 }}>第 4 问</div>
          <div className="level" style={{ top: 646 }}>下游</div>
          <svg viewBox={`0 0 ${canvasWidth} ${canvasHeight}`} aria-hidden>
            {edges.map(({ parent, child }) => (
              <line
                key={`${parent.id}-${child.id}`}
                className={lineClass(parent, child)}
                x1={parent.x + nodeWidth / 2}
                y1={parent.y + nodeHeight}
                x2={child.x + nodeWidth / 2}
                y2={child.y}
              />
            ))}
          </svg>
          {nodes.map((node) => (
            <button
              type="button"
              key={node.id}
              className={`qnode ${node.status} ${selectedNodeId === node.id ? "selected" : ""}`}
              style={{ left: node.x, top: node.y }}
              onClick={() => onSelectNode(node.id)}
            >
              {node.status !== "future" ? <span className="edit-mark">改</span> : null}
              <strong>Q{node.order} {node.question}</strong>
              <span>{node.summary}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
