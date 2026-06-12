"use client";

import { startTransition, useEffect, useState } from "react";
import { BinaryTreeCanvas } from "./BinaryTreeCanvas";
import { QuestionInspector } from "./QuestionInspector";
import { SessionRail } from "./SessionRail";
import { answerNode, clarifyNode, createSeedSession, exportSessionMarkdown, previewImpact, stopSession } from "@/lib/onion/tree-reducer";
import { downloadText, loadSessions, saveSessions } from "@/lib/onion/storage";
import type { AnswerKey, OnionSession } from "@/lib/onion/types";

type Props = {
  resetOnMount?: boolean;
};

const getAnswerText = (session: OnionSession, nodeId: string, key: AnswerKey, customAnswer: string) => {
  if (key === "E") {
    return customAnswer;
  }
  const option = session.nodes[nodeId].options.find((item) => item.key === key);
  return option?.body ?? "";
};

export function SessionApp({ resetOnMount = false }: Props) {
  const [sessions, setSessions] = useState<OnionSession[]>([]);
  const [session, setSession] = useState<OnionSession>(() => createSeedSession());
  const [selectedNodeId, setSelectedNodeId] = useState("q4");
  const [selectedAnswer, setSelectedAnswer] = useState<AnswerKey | null>("A");
  const [customAnswer, setCustomAnswer] = useState("");
  const [impact, setImpact] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [aiMessage, setAiMessage] = useState("");

  useEffect(() => {
    const stored = resetOnMount ? [createSeedSession()] : loadSessions();
    setSessions(stored);
    setSession(stored[0]);
    setSelectedNodeId(stored[0].currentNodeId);
  }, [resetOnMount]);

  useEffect(() => {
    if (sessions.length === 0) {
      return;
    }
    saveSessions(sessions);
  }, [sessions]);

  const persistSession = (nextSession: OnionSession) => {
    setSession(nextSession);
    setSessions((current) => {
      const rest = current.filter((item) => item.id !== nextSession.id);
      return [nextSession, ...rest];
    });
  };

  const chooseNode = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    setImpact([]);
    setError("");
    setAiMessage("");
    const options = session.nodes[nodeId].options;
    setSelectedAnswer(options[0]?.key ?? null);
  };

  const saveAnswer = () => {
    if (!selectedAnswer) {
      setError("请选择一个答案。");
      return;
    }
    const answerText = getAnswerText(session, selectedNodeId, selectedAnswer, customAnswer);
    try {
      const nextSession = answerNode(session, {
        nodeId: selectedNodeId,
        answerKey: selectedAnswer,
        answerText,
      });
      startTransition(() => {
        persistSession(nextSession);
        setImpact(previewImpact(nextSession, selectedNodeId));
        setError("");
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "保存失败。");
    }
  };

  const preview = () => {
    setImpact(previewImpact(session, selectedNodeId));
  };

  const continueFromHere = () => {
    setImpact(previewImpact(session, selectedNodeId));
    setError("已定位到此节点。修改并保存后，会从这里开启新版本。");
  };

  const askAi = async () => {
    const node = session.nodes[selectedNodeId];
    const answer = selectedAnswer ? getAnswerText(session, selectedNodeId, selectedAnswer, customAnswer) : "";
    const response = await fetch("/api/intervene", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        trigger: selectedAnswer === "D" ? "CLARIFY" : "NEXT_QUESTION",
        nodeId: selectedNodeId,
        stage: node.stage,
        question: node.question,
        answer,
        sessionSummary: exportSessionMarkdown(session),
      }),
    });
    const data = (await response.json()) as { message?: string; stop?: boolean };
    setAiMessage(data.message ?? "AI 没有返回可用问题。");
    if (data.stop) {
      persistSession(stopSession(session, "AI 触发 STOP-REFER"));
    }
  };

  const goBack = () => {
    const previous = Object.values(session.nodes)
      .filter((node) => node.order < session.nodes[selectedNodeId].order && node.status !== "future")
      .sort((a, b) => b.order - a.order)[0];
    if (previous) {
      chooseNode(previous.id);
    }
  };

  const stop = () => {
    persistSession(stopSession(session, "用户主动停止探索"));
  };

  const exportMarkdown = () => {
    downloadText(`${session.id}.md`, exportSessionMarkdown(session), "text/markdown");
  };

  const exportJson = () => {
    downloadText(`${session.id}.json`, JSON.stringify(session, null, 2), "application/json");
  };

  const clarifyCurrent = () => {
    persistSession(clarifyNode(session, selectedNodeId, "用户选择不确定，需要先澄清。"));
  };

  return (
    <main className="app-shell">
      <SessionRail
        session={session}
        selectedNodeId={selectedNodeId}
        onSelectNode={chooseNode}
        onBack={goBack}
        onStop={stop}
        onExportMarkdown={exportMarkdown}
        onExportJson={exportJson}
      />
      <BinaryTreeCanvas session={session} selectedNodeId={selectedNodeId} onSelectNode={chooseNode} />
      <QuestionInspector
        session={session}
        selectedNodeId={selectedNodeId}
        selectedAnswer={selectedAnswer}
        customAnswer={customAnswer}
        impact={impact}
        error={error}
        aiMessage={aiMessage}
        onSelectAnswer={(key) => {
          setSelectedAnswer(key);
          setError("");
          if (key === "D") {
            clarifyCurrent();
          }
        }}
        onCustomAnswer={setCustomAnswer}
        onSave={saveAnswer}
        onPreview={preview}
        onContinueFromHere={continueFromHere}
        onAskAi={askAi}
      />
    </main>
  );
}
