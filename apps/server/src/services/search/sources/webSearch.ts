import type { DataSource, WebSearchResult } from "@tunic/models";
import { structureAdverseMedia } from "../../../llm/structurers/adverse-media.js";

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
  timeoutMs: 8000,
  run: async (company) => {
    try {
      const adverseMedia = await structureAdverseMedia(MOCK_RESULTS, company);
      return { source: "web_search", status: "ok", raw: adverseMedia };
    } catch {
      return { source: "web_search", status: "error", raw: null };
    }
  },
};
