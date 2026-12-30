import { z } from "zod";

export type Action = "submit_offer" | "submit_counter_offer" | "accept_offer" | "request_review";
export type Context = {
  role: "PRODUCER_AGENT" | "BUYER_AGENT";
  round: number;
  quantity: number;
  unitPrice: number;
  landedCost?: number;
  counterPrice?: number;
  actions: Action[];
};

const call = z.object({ name: z.string(), args: z.object({}).strict() });
const gemini = z.object({ candidates: z.array(z.object({
  content: z.object({ parts: z.array(z.object({ functionCall: call.optional() })).min(1) }),
})).min(1) });
const groq = z.object({ choices: z.array(z.object({ message: z.object({
  tool_calls: z.array(z.object({ function: z.object({ name: z.string(), arguments: z.string() }) })).min(1),
}) })).min(1) });

const descriptions: Record<Action, string> = {
  submit_offer: "Submit the opening offer for this round",
  submit_counter_offer: "Submit a counter-offer within economic limits",
  accept_offer: "Agree to this viable offer and advance to Dual Human-in-the-Loop approval with inspection terms",
  request_review: "Halt automated negotiation and escalate to manual human review",
};

// Only public numeric facts and server-approved tools cross the provider boundary.
export function createAdvisor(keys: { gemini?: string; groq?: string }, send = fetch) {
  const disabled = new Set<string>();
  return async (context: Context) => {
    const prompt = "Act for the specified party. Choose one listed tool. Listed actions already satisfy server policy; choose accept_offer to advance a viable offer to Dual Human-in-the-Loop approval, or request_review only to halt and escalate. " + JSON.stringify(context);
    const declarations = context.actions.map(name => ({
      name, description: descriptions[name], parameters: { type: "object", properties: {} },
    }));
    const geminiModel = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
    const groqModel = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
    for (const provider of ["gemini", "groq"] as const) {
      const key = keys[provider];
      if (!key || disabled.has(provider)) continue;
      const google = provider === "gemini";
      try {
        const response = await send(google
          ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`
          : "https://api.groq.com/openai/v1/chat/completions", {
          method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
          headers: { "Content-Type": "application/json", ...(google ? { "x-goog-api-key": key } : { Authorization: "Bearer " + key }) },
          body: JSON.stringify(google ? {
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            tools: [{ functionDeclarations: declarations }],
            toolConfig: { functionCallingConfig: { mode: "ANY" } },
          } : {
            model: groqModel, messages: [{ role: "user", content: prompt }],
            tools: declarations.map(fn => ({ type: "function", function: fn })), tool_choice: "required",
          }),
        });
        if (!response.ok) throw new Error();
        const body = await response.json();
        const fn = google ? (() => {
          const part = gemini.parse(body).candidates[0].content.parts.find(item => item.functionCall);
          if (!part?.functionCall) throw new Error();
          return part.functionCall;
        })() : (() => {
          const tool = groq.parse(body).choices[0].message.tool_calls[0].function;
          const args = tool.arguments.trim() ? JSON.parse(tool.arguments) : {};
          return call.parse({ name: tool.name, args });
        })();
        const action = context.actions.find(item => item === fn.name);
        if (action) return { provider, action };
      } catch {
        // Never forward or persist provider errors or generated free text.
      }
      disabled.add(provider);
    }
    return { provider: "deterministic-demo" as const, action: context.actions[0] };
  };
}
