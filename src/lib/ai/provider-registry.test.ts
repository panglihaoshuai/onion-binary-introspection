import { describe, expect, it } from "vitest";
import { createProviderConfig, parseInterventionPayload } from "./provider-registry";

describe("provider registry", () => {
  it("builds MiniMax direct provider config without exposing the key", () => {
    const config = createProviderConfig({
      AI_PROVIDER: "minimax-direct",
      MINIMAX_API_KEY: "secret-key",
    });

    expect(config.id).toBe("minimax-direct");
    expect(config.model).toBe("MiniMax-M2.7");
    expect(config.baseUrl).toBe("https://api.minimax.io/v1");
    expect(JSON.stringify(config.publicSafe)).not.toContain("secret-key");
  });

  it("builds Vercel Gateway provider config", () => {
    const config = createProviderConfig({
      AI_PROVIDER: "vercel-gateway",
      AI_GATEWAY_API_KEY: "gateway-key",
    });

    expect(config.id).toBe("vercel-gateway");
    expect(config.model).toBe("minimax/minimax-m2.7");
    expect(config.baseUrl).toBe("https://ai-gateway.vercel.sh/v1");
  });

  it("parses concise structured intervention payloads", () => {
    const payload = parseInterventionPayload({
      message: "如果只能先确认一件事：你现在会漂浮或踩水吗？",
      patch: {
        nodeId: "q4",
        status: "clarification",
      },
      guardTriggered: "CLARIFY",
    });

    expect(payload.message).toMatch(/漂浮/);
    expect(payload.patch?.nodeId).toBe("q4");
    expect(payload.stop).toBe(false);
  });
});
