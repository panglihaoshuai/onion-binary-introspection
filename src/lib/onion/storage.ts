import { createSeedSession } from "./tree-reducer";
import type { OnionSession } from "./types";

const STORAGE_KEY = "onion-binary-sessions-v1";

export const loadSessions = (): OnionSession[] => {
  if (typeof window === "undefined") {
    return [createSeedSession()];
  }
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [createSeedSession()];
  }
  try {
    const parsed = JSON.parse(raw) as OnionSession[];
    return parsed.length > 0 ? parsed : [createSeedSession()];
  } catch {
    return [createSeedSession()];
  }
};

export const saveSessions = (sessions: OnionSession[]) => {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
};

export const downloadText = (filename: string, content: string, mime = "text/plain") => {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};
