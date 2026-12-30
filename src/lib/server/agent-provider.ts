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
const gemini = z.object({ candidates: z.tuple([z.object({
  content: z.object({ parts: z.tuple([z.object({ functionCall: call })]) }),
})]) });
const groq = z.object({ choices: z.tuple([z.object({ message: z.object({
  tool_calls: z.tuple([z.object({ function: z.object({ name: z.string(), arguments: z.string() }) })]),
}) })]) });

// Only public numeric facts and server-approved tools cross the provider boundary.
export function createAdvisor(keys: { gemini?: string; groq?: string }, send = fetch) {
  const disabled = new Set<string>();
  return async (context: Context) => {
    const prompt = "Act for the specified party. Choose one listed tool. Prefer an economically viable deal with quality inspection. " + JSON.stringify(context);
    const declarations = context.actions.map(name => ({
      name, description: name.replaceAll("_", " "), parameters: { type: "object", properties: {} },
    }));
    for (const provider of ["gemini", "groq"] as const) {
      const key = keys[provider];
      if (!key || disabled.has(provider)) continue;
      const google = provider === "gemini";
      try {
        const response = await send(google
          ? "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
          : "https://api.groq.com/openai/v1/chat/completions", {
          method: "POST", redirect: "error", signal: AbortSignal.timeout(4500),
          headers: { "Content-Type": "application/json", ...(google ? { "x-goog-api-key": key } : { Authorization: "Bearer " + key }) },
          body: JSON.stringify(google ? {
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            tools: [{ functionDeclarations: declarations }],
            toolConfig: { functionCallingConfig: { mode: "ANY" } },
          } : {
            model: "llama-3.3-70b-versatile", messages: [{ role: "user", content: prompt }],
            tools: declarations.map(fn => ({ type: "function", function: fn })), tool_choice: "required",
          }),
        });
        if (!response.ok) throw new Error();
        const body = await response.json();
        const fn = google ? gemini.parse(body).candidates[0].content.parts[0].functionCall : (() => {
          const tool = groq.parse(body).choices[0].message.tool_calls[0].function;
          return call.parse({ name: tool.name, args: JSON.parse(tool.arguments) });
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
