import type { DataSource } from "@tunic/models";

export const webSearchSource: DataSource = {
  name: "web_search",
  timeoutMs: 8000,
  run: async (_company) => {
    return {
      source: "web_search",
      status: "ok",
      raw: {
        mentions: [],
        overall_sentiment: "neutral",
        has_adverse_signals: false,
      },
    };
  },
};
