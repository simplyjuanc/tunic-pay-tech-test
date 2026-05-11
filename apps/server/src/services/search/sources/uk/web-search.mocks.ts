import type { WebSearchResult } from "@tunic/models";

export const STUB_WEB_SEARCH_CLEAN: WebSearchResult[] = [
  {
    url: "https://example.com/news/1",
    title: "Company files annual report on time",
    snippet: "The company submitted its annual compliance report ahead of schedule.",
  },
];

export const STUB_WEB_SEARCH_BY_REG: Record<string, WebSearchResult[]> = {
  // TUNIC PAY LTD — positive press, no adverse signals → score 0 (low)
  "14582362": [
    {
      url: "https://example.com/news/tunic-1",
      title: "Company files annual report on time",
      snippet: "The company submitted its annual compliance report ahead of schedule.",
    },
    {
      url: "https://example.com/news/tunic-2",
      title: "Local business recognised for community contribution",
      snippet: "The business received recognition from the local chamber of commerce.",
    },
  ],

  // ACME CORP LTD — negative sentiment, no fraud → score 15 (medium)
  "15234567": [
    {
      url: "https://example.com/news/acme-1",
      title: "Regulator issues warning to Acme Corp over compliance failures",
      snippet:
        "The Financial Conduct Authority has issued a formal warning to Acme Corp Ltd over repeated compliance failures in its reporting obligations.",
    },
    {
      url: "https://example.com/news/acme-2",
      title: "Customers complain about Acme Corp billing practices",
      snippet:
        "A growing number of customers have lodged complaints regarding unexplained charges and poor dispute resolution at Acme Corp Ltd.",
    },
  ],

  // TECH INNOVATIONS PLC — fraud flags + adverse signals → score ≥60 (high)
  "16789012": [
    {
      url: "https://example.com/news/tech-1",
      title: "Tech Innovations PLC faces fraud investigation",
      snippet:
        "Authorities have opened a formal fraud investigation into Tech Innovations PLC following allegations of misappropriation of investor funds.",
    },
    {
      url: "https://example.com/news/tech-2",
      title: "Scam report filed against Tech Innovations PLC directors",
      snippet:
        "A scam report has been submitted to Action Fraud naming two directors of Tech Innovations PLC in connection with a £2.3m investment scheme.",
    },
  ],
};
