import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DocumentsPage from "./page";
import { signIn } from "@/lib/auth";
import { getDocument, listDocuments } from "@/lib/documents-api";
import { fetchRenderedDoc } from "@/lib/catalog-api";

const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/documents/",
}));

vi.mock("@/lib/documents-api", () => ({
  listDocuments: vi.fn(),
  getDocument: vi.fn(),
}));

vi.mock("@/lib/catalog-api", () => ({
  fetchRenderedDoc: vi.fn(),
}));

vi.mock("@/lib/auth-api", () => ({
  logoutRequest: vi.fn(),
}));

const listMock = vi.mocked(listDocuments);
const getMock = vi.mocked(getDocument);
const renderMock = vi.mocked(fetchRenderedDoc);

const renderedDoc = {
  title: "AI Addendum",
  cover: { groups: {}, signatories: [] },
  sections: [],
  attribution: "",
  disclaimer: "DRAFT - subject to legal review.",
};

describe("DocumentsPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    replace.mockClear();
    listMock.mockReset();
    getMock.mockReset();
    renderMock.mockReset();
    signIn("tok-123");
  });

  it("redirects to login when signed out", () => {
    window.localStorage.clear();
    render(<DocumentsPage />);
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("shows an empty state when there are no documents", async () => {
    listMock.mockResolvedValue([]);
    render(<DocumentsPage />);
    expect(
      await screen.findByText(/have not saved any documents yet/i)
    ).toBeInTheDocument();
  });

  it("lists saved documents and opens a read-only preview on click", async () => {
    listMock.mockResolvedValue([
      { id: 5, title: "My NDA", document_type: "mutual-nda", created_at: 1_700_000_000 },
    ]);
    getMock.mockResolvedValue({
      id: 5,
      title: "My NDA",
      document_type: "mutual-nda",
      created_at: 1_700_000_000,
      form_data: {},
    });
    renderMock.mockResolvedValue(renderedDoc);

    const user = userEvent.setup();
    render(<DocumentsPage />);

    const row = await screen.findByRole("button", { name: /My NDA/ });
    await user.click(row);

    await waitFor(() => expect(getMock).toHaveBeenCalledWith(5));
    expect(renderMock).toHaveBeenCalledWith("mutual-nda", {});
    expect(
      await screen.findByRole("button", { name: /back to list/i })
    ).toBeInTheDocument();
    expect(screen.getByText("DRAFT - subject to legal review.")).toBeInTheDocument();
  });
});
