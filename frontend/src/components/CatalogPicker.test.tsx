import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CatalogPicker from "./CatalogPicker";
import { fetchCatalog } from "@/lib/catalog-api";

vi.mock("@/lib/catalog-api", () => ({
  fetchCatalog: vi.fn(),
}));

const mockedFetchCatalog = vi.mocked(fetchCatalog);

describe("CatalogPicker", () => {
  beforeEach(() => {
    mockedFetchCatalog.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("lists documents and fires onSelect when one is clicked", async () => {
    const user = userEvent.setup();
    mockedFetchCatalog.mockResolvedValue([
      { slug: "mutual-nda", name: "Mutual NDA", description: "An NDA." },
      { slug: "csa", name: "Cloud Service Agreement", description: "A CSA." },
    ]);
    const onSelect = vi.fn();

    render(<CatalogPicker onSelect={onSelect} />);

    const button = await screen.findByRole("button", { name: /Cloud Service Agreement/i });
    await user.click(button);

    expect(onSelect).toHaveBeenCalledWith("csa");
  });

  it("shows an error when the catalog fails to load", async () => {
    mockedFetchCatalog.mockRejectedValue(new Error("boom"));

    render(<CatalogPicker onSelect={vi.fn()} />);

    expect(await screen.findByText("boom")).toBeInTheDocument();
  });
});
