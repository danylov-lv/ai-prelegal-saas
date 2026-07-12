import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import DocumentPreview from "./DocumentPreview";
import type { RenderedDoc } from "@/lib/types";

const doc: RenderedDoc = {
  title: "AI Addendum",
  cover: {
    groups: {
      coverpage: [
        { label: "Customer", value: "Acme Corp" },
        { label: "Provider", value: "" },
      ],
    },
    signatories: [
      { label: "Customer", value: "Acme Corp" },
      { label: "Provider", value: "" },
    ],
  },
  sections: [
    {
      depth: 0,
      marker: "1.",
      style: "header2",
      runs: [{ text: "AI Services", empty: false, bold: true }],
    },
    {
      depth: 1,
      marker: "1.",
      style: "para",
      runs: [
        { text: "The customer ", empty: false, bold: false },
        { text: "Acme Corp", empty: false, bold: false },
        { text: " may use ", empty: false, bold: false },
        { text: "Training Purposes", empty: true, bold: false },
      ],
    },
  ],
  attribution: "Based on a Common Paper standard agreement, free to use under CC BY 4.0.",
  disclaimer: "DRAFT - This document is a draft and must be reviewed by a qualified legal professional before use.",
};

describe("DocumentPreview", () => {
  it("renders the title and filled values", () => {
    render(<DocumentPreview doc={doc} />);
    expect(screen.getByText("AI Addendum")).toBeInTheDocument();
    expect(screen.getAllByText("Acme Corp").length).toBeGreaterThan(0);
  });

  it("highlights empty placeholders with the field label", () => {
    render(<DocumentPreview doc={doc} />);
    expect(screen.getByText("[Training Purposes]")).toBeInTheDocument();
  });

  it("renders section markers and headers", () => {
    render(<DocumentPreview doc={doc} />);
    expect(screen.getByText("AI Services")).toBeInTheDocument();
  });

  it("shows the CC BY 4.0 attribution footer", () => {
    render(<DocumentPreview doc={doc} />);
    expect(screen.getByText(/CC BY 4.0/i)).toBeInTheDocument();
  });

  it("shows the draft legal disclaimer", () => {
    render(<DocumentPreview doc={doc} />);
    expect(screen.getByText(/must be reviewed by a qualified legal professional/i)).toBeInTheDocument();
  });
});
