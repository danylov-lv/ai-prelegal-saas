import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import NdaForm from "./NdaForm";
import { defaultFormData } from "@/lib/nda-content";
import type { NdaFormData } from "@/lib/types";

function ControlledForm({
  initial = defaultFormData,
  onData,
}: {
  initial?: NdaFormData;
  onData?: (data: NdaFormData) => void;
}) {
  const [data, setData] = useState<NdaFormData>(initial);
  return (
    <NdaForm
      data={data}
      onChange={(next) => {
        setData(next);
        onData?.(next);
      }}
    />
  );
}

function renderControlled(initial: NdaFormData = defaultFormData) {
  const onData = vi.fn();
  render(<ControlledForm initial={initial} onData={onData} />);
  return { onData };
}

function renderStatic(data: NdaFormData = defaultFormData) {
  const onChange = vi.fn();
  render(<NdaForm data={data} onChange={onChange} />);
  return { onChange };
}

describe("NdaForm", () => {
  it("renders all form section headers", () => {
    renderStatic();
    const headers = screen
      .getAllByRole("heading")
      .map((h) => h.textContent);
    expect(headers).toEqual(
      expect.arrayContaining([
        "Mutual NDA Details",
        "Business Purpose",
        "Effective Date",
        "MNDA Term",
        "Term of Confidentiality",
        "Governing Law & Jurisdiction",
        "MNDA Modifications",
        "Party 1",
        "Party 2",
      ])
    );
  });

  it("accumulates typed text into the purpose textarea", async () => {
    const { onData } = renderControlled();
    const user = userEvent.setup();
    const textarea = screen.getByPlaceholderText(
      "How Confidential Information may be used"
    );
    await user.clear(textarea);
    await user.type(textarea, "New purpose");
    expect(onData).toHaveBeenLastCalledWith(
      expect.objectContaining({ purpose: "New purpose" })
    );
    expect(textarea).toHaveValue("New purpose");
  });

  it("updates the effective date input", async () => {
    const { onData } = renderControlled();
    const user = userEvent.setup();
    const dateInput = document.querySelector<HTMLInputElement>(
      'input[type="date"]'
    )!;
    await user.clear(dateInput);
    await user.type(dateInput, "2025-01-15");
    expect(onData).toHaveBeenLastCalledWith(
      expect.objectContaining({ effectiveDate: "2025-01-15" })
    );
  });

  it("switches mndaTermType to untilTerminated", async () => {
    const { onData } = renderControlled();
    const user = userEvent.setup();
    const radio = screen.getByRole("radio", {
      name: /continues until terminated/i,
    });
    await user.click(radio);
    expect(onData).toHaveBeenLastCalledWith(
      expect.objectContaining({ mndaTermType: "untilTerminated" })
    );
  });

  it("disables mnda years input when untilTerminated is selected", () => {
    const data: NdaFormData = {
      ...defaultFormData,
      mndaTermType: "untilTerminated",
    };
    renderStatic(data);
    const [mndaYears] = screen.getAllByRole("spinbutton");
    expect(mndaYears).toBeDisabled();
  });

  it("enables mnda years input when expires is selected", () => {
    renderStatic();
    const [mndaYears] = screen.getAllByRole("spinbutton");
    expect(mndaYears).not.toBeDisabled();
  });

  it("switches confidentialityTermType to perpetuity", async () => {
    const { onData } = renderControlled();
    const user = userEvent.setup();
    const radio = screen.getByRole("radio", { name: /in perpetuity/i });
    await user.click(radio);
    expect(onData).toHaveBeenLastCalledWith(
      expect.objectContaining({ confidentialityTermType: "perpetuity" })
    );
  });

  it("accumulates typed text into party 1 company name", async () => {
    const { onData } = renderControlled();
    const user = userEvent.setup();
    const inputs = screen.getAllByPlaceholderText("Company name");
    await user.clear(inputs[0]);
    await user.type(inputs[0], "Acme Corp");
    expect(onData).toHaveBeenLastCalledWith(
      expect.objectContaining({
        parties: expect.arrayContaining([
          expect.objectContaining({ companyName: "Acme Corp" }),
        ]),
      })
    );
    expect(inputs[0]).toHaveValue("Acme Corp");
  });

  it("updates party 2 signatory name without touching party 1", async () => {
    const { onData } = renderControlled();
    const user = userEvent.setup();
    const inputs = screen.getAllByPlaceholderText("Full name");
    await user.clear(inputs[1]);
    await user.type(inputs[1], "Bob Jones");
    const last = onData.mock.calls.at(-1)![0] as NdaFormData;
    expect(last.parties[1].signatoryName).toBe("Bob Jones");
    expect(last.parties[0].signatoryName).toBe(defaultFormData.parties[0].signatoryName);
  });

  it("calls onChange when governingLaw select changes", async () => {
    const { onData } = renderControlled();
    const user = userEvent.setup();
    const select = screen.getByRole("combobox");
    await user.selectOptions(select, "California");
    expect(onData).toHaveBeenLastCalledWith(
      expect.objectContaining({ governingLaw: "California" })
    );
  });
});
