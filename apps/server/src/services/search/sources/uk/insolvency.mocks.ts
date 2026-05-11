export interface InsolvencyRaw {
  has_insolvency_history: boolean;
  cases: {
    type: string;
    date: string;
    practitioners: string[];
  }[];
}

export const STUB_INSOLVENCY_CLEAN: InsolvencyRaw = {
  has_insolvency_history: false,
  cases: [],
};

export const STUB_INSOLVENCY_BY_REG: Record<string, InsolvencyRaw> = {
  // TUNIC PAY LTD — clean record
  "14582362": {
    has_insolvency_history: false,
    cases: [],
  },

  // ACME CORP LTD — clean record
  "15234567": {
    has_insolvency_history: false,
    cases: [],
  },

  // TECH INNOVATIONS PLC — insolvency history (creditors-voluntary-liquidation)
  "16789012": {
    has_insolvency_history: true,
    cases: [
      {
        type: "creditors-voluntary-liquidation",
        date: "2022-03-01",
        practitioners: ["John Practitioner"],
      },
    ],
  },
};
