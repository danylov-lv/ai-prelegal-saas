import { describe, it, expect } from "vitest";
import { NdaDocument } from "./NdaDocument";
import { buildNda, defaultFormData } from "@/lib/nda-content";
import type { NdaFormData } from "@/lib/types";
import type { ReactElement } from "react";

function collectText(node: unknown, out: string[]): void {
  if (node == null || typeof node === "boolean") return;
  if (typeof node === "string" || typeof node === "number") {
    out.push(String(node));
    return;
  }
  if (Array.isArray(node)) {
    for (const child of node) collectText(child, out);
    return;
  }
  const el = node as { props?: { children?: unknown } };
  if (el.props && "children" in el.props) {
    collectText(el.props.children, out);
  }
}

function textOf(element: ReactElement): string[] {
  const out: string[] = [];
  collectText(element, out);
  return out;
}

function countOccurrences(haystack: string[], needle: string): number {
  return haystack.filter((s) => s.includes(needle)).length;
}

const sampleForm: NdaFormData = {
  ...defaultFormData,
  effectiveDate: "2024-06-15",
  parties: [
    {
      companyName: "ACME_UNIQUE_CO",
      signatoryName: "ALICE_UNIQUE_NAME",
      title: "ALICE_UNIQUE_TITLE",
      noticeAddress: "alice@acme.test",
    },
    {
      companyName: "BETA_UNIQUE_CO",
      signatoryName: "BOB_UNIQUE_NAME",
      title: "BOB_UNIQUE_TITLE",
      noticeAddress: "bob@beta.test",
    },
  ],
};

describe("NdaDocument", () => {
  it("renders each party's signatory name exactly once (no duplicated signature header)", () => {
    const nda = buildNda(sampleForm);
    const text = textOf(NdaDocument({ nda }) as ReactElement);

    expect(countOccurrences(text, "ALICE_UNIQUE_NAME")).toBe(1);
    expect(countOccurrences(text, "BOB_UNIQUE_NAME")).toBe(1);
  });

  it("renders each signature-block value exactly once per party", () => {
    const nda = buildNda(sampleForm);
    const text = textOf(NdaDocument({ nda }) as ReactElement);

    expect(countOccurrences(text, "ALICE_UNIQUE_TITLE")).toBe(1);
    expect(countOccurrences(text, "BOB_UNIQUE_TITLE")).toBe(1);
    expect(countOccurrences(text, "ACME_UNIQUE_CO")).toBe(1);
    expect(countOccurrences(text, "BETA_UNIQUE_CO")).toBe(1);
    expect(countOccurrences(text, "alice@acme.test")).toBe(1);
    expect(countOccurrences(text, "bob@beta.test")).toBe(1);
  });

  it("renders each signature-row label exactly twice (one per party column)", () => {
    const nda = buildNda(sampleForm);
    const text = textOf(NdaDocument({ nda }) as ReactElement);

    for (const label of ["Signature", "Print Name", "Title", "Company", "Notice Address", "Date"]) {
      const exact = text.filter((s) => s === label).length;
      expect(exact, `label "${label}" should appear exactly twice`).toBe(2);
    }
  });

  it("renders the PARTY 1 / PARTY 2 table header once", () => {
    const nda = buildNda(sampleForm);
    const text = textOf(NdaDocument({ nda }) as ReactElement);

    expect(text.filter((s) => s === "PARTY 1").length).toBe(1);
    expect(text.filter((s) => s === "PARTY 2").length).toBe(1);
  });

  it("renders all standard-terms sections with their numbers and titles", () => {
    const nda = buildNda(sampleForm);
    const text = textOf(NdaDocument({ nda }) as ReactElement);
    const joined = text.join("\n");

    expect(joined).toContain("Standard Terms");
    expect(nda.standardTerms).toHaveLength(11);
    for (const section of nda.standardTerms) {
      expect(text).toContain(String(section.n));
      expect(joined).toContain(section.title);
    }
  });

  it("includes cover-page fields", () => {
    const nda = buildNda(sampleForm);
    const joined = textOf(NdaDocument({ nda }) as ReactElement).join("\n");

    expect(joined).toContain(nda.coverFields.purpose);
    expect(joined).toContain(nda.coverFields.governingLaw);
    expect(joined).toContain(nda.coverFields.jurisdiction);
  });

  it("omits the MNDA Modifications block when modifications are empty", () => {
    const nda = buildNda({ ...sampleForm, modifications: "" });
    const joined = textOf(NdaDocument({ nda }) as ReactElement).join("\n");
    expect(joined).not.toContain("MNDA Modifications:");
  });

  it("shows the MNDA Modifications block when modifications are provided", () => {
    const nda = buildNda({ ...sampleForm, modifications: "NO_NONCOMPETE_UNIQUE" });
    const joined = textOf(NdaDocument({ nda }) as ReactElement).join("\n");
    expect(joined).toContain("MNDA Modifications:");
    expect(joined).toContain("NO_NONCOMPETE_UNIQUE");
  });
});
