import { buildInterventionFallback, createProviderConfig, parseInterventionPayload } from "./provider-registry";

export type InterveneRequest = {
  trigger:
    | "GUARD_A"
    | "GUARD_B"
    | "GUARD_C"
    | "GUARD_D"
    | "STOP_REFER"
    | "CLARIFY"
    | "NEXT_QUESTION";
  nodeId: string;
  stage: string;
  question: string;
  answer?: string;
  sessionSummary: string;
};

const systemPrompt = `
你是剥洋葱二分溯源法的前端 AI 介入层。
规则：
1. 一次只问一个问题。
2. 不安慰，不诊断，不长篇建议。
3. 只返回 JSON：{"message":"...","patch":{...},"stop":false,"guardTriggered":"..."}。
4. 如果触发 STOP_REFER，stop 必须为 true。
5. 不直接改历史答案，只给当前 nodeId 的 patch 建议。
`;

export const runIntervention = async (input: InterveneRequest, env = process.env) => {
  let config;
  try {
    config = createProviderConfig(env);
  } catch {
    return buildInterventionFallback(input.trigger);
  }

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: JSON.stringify(input),
        },
      ],
      temperature: 0.4,
      n: 1,
    }),
  });

  if (!response.ok) {
    return buildInterventionFallback(input.trigger);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    return buildInterventionFallback(input.trigger);
  }

  try {
    return parseInterventionPayload(JSON.parse(content));
  } catch {
    return {
      message: content.slice(0, 180),
      guardTriggered: input.trigger,
    };
  }
};
