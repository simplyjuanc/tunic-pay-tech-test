import type { DataSource } from "@tunic/models";
import { STUB_WEB_SEARCH_BY_REG, STUB_WEB_SEARCH_CLEAN } from "./web-search.mocks.js";

export const webSearchSource: DataSource = {
  name: "web_search",
  role: "web_search",
  timeoutMs: 8000,
  run: async (company) => {
    const raw = STUB_WEB_SEARCH_BY_REG[company.registration_number] ?? STUB_WEB_SEARCH_CLEAN;
    return { source: "web_search", status: "ok", raw };
  },
};
