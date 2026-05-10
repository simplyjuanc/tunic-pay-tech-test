import type { DataSource } from "@tunic/models";

export const insolvencySource: DataSource = {
  name: "insolvency_register",
  role: "insolvency",
  timeoutMs: 5000,
  run: async (company) => {
    // Registration number "99999999" is the test handle for insolvency risk scoring
    const hasCase = company.registration_number === "99999999";
    return {
      source: "insolvency_register",
      status: "ok",
      raw: {
        has_insolvency_history: hasCase,
        cases: hasCase
          ? [
              {
                type: "creditors-voluntary-liquidation",
                date: "2022-03-01",
                practitioners: ["John Practitioner"],
              },
            ]
          : [],
      },
    };
  },
};
