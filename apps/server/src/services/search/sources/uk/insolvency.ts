import type { DataSource } from "@tunic/models";
import { STUB_INSOLVENCY_BY_REG, STUB_INSOLVENCY_CLEAN } from "./insolvency.mocks.js";

export const insolvencySource: DataSource = {
  name: "insolvency_register",
  role: "insolvency",
  timeoutMs: 5000,
  run: async (company) => {
    const raw = STUB_INSOLVENCY_BY_REG[company.registration_number] ?? STUB_INSOLVENCY_CLEAN;
    return { source: "insolvency_register", status: "ok", raw };
  },
};
