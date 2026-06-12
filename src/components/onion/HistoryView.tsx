"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { exportSessionMarkdown } from "@/lib/onion/tree-reducer";
import { downloadText, loadSessions, saveSessions } from "@/lib/onion/storage";
import type { OnionSession } from "@/lib/onion/types";

export function HistoryView() {
  const [sessions, setSessions] = useState<OnionSession[]>([]);

  useEffect(() => {
    setSessions(loadSessions());
  }, []);

  const clearAll = () => {
    setSessions([]);
    saveSessions([]);
  };

  return (
    <main className="doc-page">
      <Link href="/" className="text-link">返回工具</Link>
      <h1>本地历史</h1>
      <div className="history-actions">
        <button type="button" onClick={() => downloadText("onion-sessions.json", JSON.stringify(sessions, null, 2), "application/json")}>
          导出全部 JSON
        </button>
        <button type="button" className="danger" onClick={clearAll}>清空全部</button>
      </div>
      <div className="history-list">
        {sessions.map((session) => (
          <article key={session.id} className="history-card">
            <h2>{session.title}</h2>
            <p>状态：{session.status}</p>
            <p>更新时间：{session.updatedAt}</p>
            <Link href={`/session/${session.id}`}>查看详情</Link>
            <button type="button" onClick={() => downloadText(`${session.id}.md`, exportSessionMarkdown(session), "text/markdown")}>
              导出 Markdown
            </button>
          </article>
        ))}
      </div>
    </main>
  );
}
