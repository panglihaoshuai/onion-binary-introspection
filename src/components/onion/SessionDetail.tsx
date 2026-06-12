"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { exportSessionMarkdown } from "@/lib/onion/tree-reducer";
import { downloadText, loadSessions } from "@/lib/onion/storage";
import type { OnionSession } from "@/lib/onion/types";

export function SessionDetail({ id }: { id: string }) {
  const [session, setSession] = useState<OnionSession | null>(null);

  useEffect(() => {
    setSession(loadSessions().find((item) => item.id === id) ?? null);
  }, [id]);

  if (!session) {
    return (
      <main className="doc-page">
        <Link href="/" className="text-link">返回工具</Link>
        <h1>没有找到这次探索</h1>
      </main>
    );
  }

  const markdown = exportSessionMarkdown(session);

  return (
    <main className="doc-page">
      <Link href="/" className="text-link">返回工具</Link>
      <h1>{session.title}</h1>
      <button type="button" onClick={() => downloadText(`${session.id}.md`, markdown, "text/markdown")}>
        导出 Markdown
      </button>
      <pre>{markdown}</pre>
    </main>
  );
}
