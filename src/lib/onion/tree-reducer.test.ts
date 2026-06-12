import { describe, expect, it } from "vitest";
import {
  answerNode,
  clarifyNode,
  createSeedSession,
  exportSessionMarkdown,
  previewImpact,
  stopSession,
} from "./tree-reducer";

describe("onion tree reducer", () => {
  it("marks Q5-Q7 as needs_review when Q4 is edited", () => {
    const session = createSeedSession();

    const impact = previewImpact(session, "q4");
    expect(impact).toEqual(["q5", "q6", "q7"]);

    const edited = answerNode(session, {
      nodeId: "q4",
      answerKey: "B",
      answerText: "我会保命泳姿，但身体默认慢下来就是危险。",
    });

    expect(edited.nodes.q4.summary).toContain("保命泳姿");
    expect(edited.nodes.q5.status).toBe("needs_review");
    expect(edited.nodes.q6.status).toBe("needs_review");
    expect(edited.nodes.q7.status).toBe("needs_review");
    expect(edited.commits).toHaveLength(session.commits.length + 1);
    expect(edited.versions).toHaveLength(session.versions.length + 1);
  });

  it("keeps D clarification on the same node without creating downstream commits", () => {
    const session = createSeedSession();
    const clarified = clarifyNode(session, "q4", "我还不能判断自己会不会踩水。");

    expect(clarified.nodes.q4.status).toBe("clarification");
    expect(clarified.currentVersionId).toBe(session.currentVersionId);
    expect(clarified.commits).toHaveLength(session.commits.length);
  });

  it("rejects invalid E premise answers", () => {
    const session = createSeedSession();

    expect(() =>
      answerNode(session, {
        nodeId: "q4",
        answerKey: "E",
        answerText: "慢一点也许没事",
      }),
    ).toThrow(/如果.*那么/);
  });

  it("stops exploration and blocks further answers", () => {
    const stopped = stopSession(createSeedSession(), "SUDS 9");

    expect(stopped.status).toBe("stopped");
    expect(stopped.nodes.q4.status).toBe("stopped");
    expect(() =>
      answerNode(stopped, {
        nodeId: "q4",
        answerKey: "A",
        answerText: "我不会漂浮/踩水，安全能力不足。",
      }),
    ).toThrow(/停止/);
  });

  it("exports only the current valid path in markdown", () => {
    const session = answerNode(createSeedSession(), {
      nodeId: "q4",
      answerKey: "B",
      answerText: "我会保命泳姿，但身体默认慢下来就是危险。",
    });

    const markdown = exportSessionMarkdown(session);

    expect(markdown).toContain("Q4");
    expect(markdown).toContain("保命泳姿");
    expect(markdown).not.toContain("Q6 双轴分类");
    expect(markdown).not.toContain("旧答案保留");
  });
});
