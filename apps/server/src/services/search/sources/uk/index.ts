import type { DataSource } from "@tunic/models";
import { companiesHouseSource } from "./companies-house.js";
import { insolvencySource } from "./insolvency.js";
import { webSearchSource } from "./web-search.js";

export const allSources: DataSource[] = [
  companiesHouseSource,
  insolvencySource,
  webSearchSource,
];
