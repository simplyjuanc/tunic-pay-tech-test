import type { DataSource, WebSearchResult } from "@tunic/models";

const MOCK_RESULTS: WebSearchResult[] = [
  {
    url: "https://example.com/news/1",
    title: "Company files annual report on time",
    snippet: "The company submitted its annual compliance report ahead of schedule.",
  },
  {
    url: "https://example.com/news/2",
    title: "Local business recognised for community contribution",
    snippet: "The business received recognition from the local chamber of commerce.",
  },
];

export const webSearchSource: DataSource = {
  name: "web_search",
  role: "web_search",
  timeoutMs: 8000,
  run: async (_company) => {
    return { source: "web_search", status: "ok", raw: MOCK_RESULTS };
  },
};
