export interface PartyInfo {
  companyName: string;
  signatoryName: string;
  title: string;
  noticeAddress: string;
}

export type MndaTermType = "expires" | "untilTerminated";
export type ConfidentialityTermType = "years" | "perpetuity";

export interface NdaFormData {
  purpose: string;
  effectiveDate: string;
  mndaTermType: MndaTermType;
  mndaTermYears: number;
  confidentialityTermType: ConfidentialityTermType;
  confidentialityTermYears: number;
  governingLaw: string;
  jurisdiction: string;
  modifications: string;
  parties: [PartyInfo, PartyInfo];
}

export interface NdaSection {
  n: number;
  title: string;
  body: string;
}

export interface NdaDocument {
  effectiveDateFormatted: string;
  mndaTermDescription: string;
  confidentialityTermDescription: string;
  coverFields: {
    purpose: string;
    effectiveDate: string;
    mndaTerm: string;
    termOfConfidentiality: string;
    governingLaw: string;
    jurisdiction: string;
    modifications: string;
  };
  parties: [PartyInfo, PartyInfo];
  standardTerms: NdaSection[];
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  form_data: NdaFormData;
}

export interface ChatResponse {
  reply: string;
  form_data: NdaFormData;
  is_complete: boolean;
  missing_fields: string[];
}
