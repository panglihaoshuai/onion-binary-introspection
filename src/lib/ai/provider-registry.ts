import { z } from "zod";

export type ProviderId = "minimax-direct" | "vercel-gateway";

export type ProviderEnv = Partial<Record<string, string>>;

export type ProviderConfig = {
  id: ProviderId;
  baseUrl: string;
  apiKey: string;
  model: string;
  publicSafe: {
    id: ProviderId;
    baseUrl: string;
    model: string;
  };
};

const InterventionPayloadSchema = z.object({
  message: z.string().min(1),
  patch: z
    .object({
      nodeId: z.string(),
      status: z.string().optional(),
      summary: z.string().optional(),
      nextQuestion: z.string().optional(),
    })
    .optional(),
  stop: z.boolean().optional().default(false),
  guardTriggered: z.string().optional(),
});

export type InterventionPayload = z.infer<typeof InterventionPayloadSchema>;

export const createProviderConfig = (env: ProviderEnv = process.env): ProviderConfig => {
  const id = (env.AI_PROVIDER ?? "minimax-direct") as ProviderId;

  if (id === "vercel-gateway") {
    const apiKey = env.AI_GATEWAY_API_KEY;
    if (!apiKey) {
      throw new Error("缺少 AI_GATEWAY_API_KEY。");
    }
    const baseUrl = env.AI_GATEWAY_BASE_URL ?? "https://ai-gateway.vercel.sh/v1";
    const model = env.AI_GATEWAY_MODEL ?? "minimax/minimax-m2.7";
    return {
      id,
      baseUrl,
      apiKey,
      model,
      publicSafe: { id, baseUrl, model },
    };
  }

  if (id !== "minimax-direct") {
    throw new Error(`不支持的 AI_PROVIDER：${id}`);
  }

  const apiKey = env.MINIMAX_API_KEY;
  if (!apiKey) {
    throw new Error("缺少 MINIMAX_API_KEY。");
  }
  const baseUrl = env.MINIMAX_BASE_URL ?? "https://api.minimax.io/v1";
  const model = env.MINIMAX_MODEL ?? "MiniMax-M2.7";

  return {
    id,
    baseUrl,
    apiKey,
    model,
    publicSafe: { id, baseUrl, model },
  };
};

export const parseInterventionPayload = (input: unknown): InterventionPayload =>
  InterventionPayloadSchema.parse(input);

export const buildInterventionFallback = (trigger: string): InterventionPayload => {
  if (trigger === "STOP_REFER") {
    return {
      message:
        "我们需要在这里暂停。这个强度可能超过了适合独自探索的范围。请保存内容，并考虑找专业支持一起处理。",
      stop: true,
      guardTriggered: "STOP_REFER",
    };
  }
  if (trigger === "CLARIFY") {
    return {
      message: "先不推进树。只确认一件事：你现在最不确定的是事实、感受，还是下一步怎么选？",
      stop: false,
      guardTriggered: "CLARIFY",
    };
  }
  return {
    message: "如果只能先选一个更关键的方向，你更不愿意承认的是哪一个？",
    stop: false,
    guardTriggered: trigger,
  };
};
