
// CompaniesHouse API response schemas have been mocked
// They were generated 1:1 from the API documentation directly:
// https://developer-specs.company-information.service.gov.uk/api.ch.gov.uk-specifications/swagger-2.0/spec/swagger.json

import z from "zod";

const CHAddressSchema = z.object({
  address_line_1: z.string().optional(),
  locality: z.string().optional(),
  postal_code: z.string().optional(),
});

export const CHSearchItemSchema = z.object({
  title: z.string(), // CH uses "title" for company name in search results, not "company_name"
  company_number: z.string(),
  company_status: z.string().default("unknown"),
  company_type: z.string().optional(),
  date_of_creation: z.string().optional(),
  address: CHAddressSchema.optional(),
  links: z.object({ self: z.string() }).optional(),
});

export const CHCompanyProfileSchema = z.object({
  company_name: z.string(),
  company_number: z.string(),
  company_status: z.string().default("unknown"),
  company_type: z.string().optional(),
  jurisdiction: z.string().optional(),
  date_of_creation: z.string().optional(),
  registered_office_address: CHAddressSchema.optional(),
});

export type CHSearchItem = z.infer<typeof CHSearchItemSchema>;
export type CHCompanyProfile = z.infer<typeof CHCompanyProfileSchema>;


export const STUB_SEARCH_RESPONSE: { items: CHSearchItem[]; total_results: number; } = {
  items: [
    {
      title: "TUNIC PAY LTD",
      company_number: "14582362",
      company_status: "active",
      company_type: "ltd",
      date_of_creation: "2023-01-15",
      address: {
        address_line_1: "2nd Floor, 1 London Wall",
        locality: "London",
        postal_code: "EC2V 7JX",
      },
      links: { self: "/company/14582362" },
    },
    {
      title: "ACME CORP LTD",
      company_number: "15234567",
      company_status: "active",
      company_type: "ltd",
      date_of_creation: "2022-06-20",
      address: {
        address_line_1: "10 Downing Street",
        locality: "London",
        postal_code: "SW1A 2AA",
      },
      links: { self: "/company/15234567" },
    },
    {
      title: "TECH INNOVATIONS PLC",
      company_number: "16789012",
      company_status: "active",
      company_type: "plc",
      date_of_creation: "2021-03-10",
      address: {
        address_line_1: "Silicon Valley House, 123 Tech Road",
        locality: "Manchester",
        postal_code: "M1 1AD",
      },
      links: { self: "/company/16789012" },
    },
  ],
  total_results: 3,
};

export const STUB_COMPANY_PROFILE: CHCompanyProfile = {
  company_name: "TUNIC PAY LTD",
  company_number: "14582362",
  company_status: "active",
  company_type: "ltd",
  jurisdiction: "england-wales",
  date_of_creation: "2023-01-15",
  registered_office_address: {
    address_line_1: "2nd Floor, 1 London Wall",
    locality: "London",
    postal_code: "EC2V 7JX",
  },
};

export const STUB_COMPANY_PROFILES: Record<string, CHCompanyProfile> = {
  "14582362": STUB_COMPANY_PROFILE,
  "15234567": {
    company_name: "ACME CORP LTD",
    company_number: "15234567",
    company_status: "active",
    company_type: "ltd",
    jurisdiction: "england-wales",
    date_of_creation: "2022-06-20",
    registered_office_address: {
      address_line_1: "10 Downing Street",
      locality: "London",
      postal_code: "SW1A 2AA",
    },
  },
  "16789012": {
    company_name: "TECH INNOVATIONS PLC",
    company_number: "16789012",
    company_status: "active",
    company_type: "plc",
    jurisdiction: "england-wales",
    date_of_creation: "2021-03-10",
    registered_office_address: {
      address_line_1: "Silicon Valley House, 123 Tech Road",
      locality: "Manchester",
      postal_code: "M1 1AD",
    },
  },
};

export const KNOWN_STATUSES = ["active", "dissolved", "liquidation"] as const;

export const STUB_OFFICERS = {
  items: [
    {
      name: "SMITH, James Edward",
      officer_role: "director",
      appointed_on: "2023-01-15",
      nationality: "British",
      occupation: "Chief Executive Officer",
      address: { locality: "London", postal_code: "EC2V 7JX" },
    },
  ],
  total_results: 1,
  active_count: 1,
  resigned_count: 0,
};

export const STUB_FILINGS = {
  items: [
    {
      category: "incorporation",
      date: "2023-01-15",
      description: "incorporation-company",
      type: "IN01",
      transaction_id: "AbCdEfGhIjKlMnOp",
    },
    {
      category: "accounts",
      date: "2024-01-20",
      description: "accounts-with-accounts-type-micro-entity",
      type: "AA",
      transaction_id: "XyZwVuTsRqPoNmLk",
    },
  ],
  total_count: 2,
};
