"use client";

import type { NdaFormData } from "@/lib/types";
import { US_STATES } from "@/lib/nda-content";

interface Props {
  data: NdaFormData;
  onChange: (data: NdaFormData) => void;
}

function Field({
  label,
  children
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-600 uppercase tracking-wide">
        {label}
      </label>
      {children}
    </div>
  );
}

function Input({
  value,
  onChange,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      value={value}
      onChange={onChange}
      className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      {...props}
    />
  );
}

function Textarea({
  value,
  onChange,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      value={value}
      onChange={onChange}
      rows={3}
      className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
      {...props}
    />
  );
}

function Select({
  value,
  onChange,
  options,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  options: string[];
}) {
  return (
    <select
      value={value}
      onChange={onChange}
      className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      {...props}
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-sm font-semibold text-gray-800 border-b border-gray-200 pb-1 mt-6 first:mt-0">
      {children}
    </h3>
  );
}

export default function NdaForm({ data, onChange }: Props) {
  function set<K extends keyof NdaFormData>(key: K, value: NdaFormData[K]) {
    onChange({ ...data, [key]: value });
  }

  function setParty(
    idx: 0 | 1,
    field: keyof NdaFormData["parties"][number],
    value: string
  ) {
    const parties: NdaFormData["parties"] = [
      { ...data.parties[0] },
      { ...data.parties[1] },
    ];
    parties[idx] = { ...parties[idx], [field]: value };
    onChange({ ...data, parties });
  }

  const partyLabels = ["Party 1", "Party 2"] as const;

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-base font-semibold text-gray-900">
        Mutual NDA Details
      </h2>

      <SectionHeader>Business Purpose</SectionHeader>
      <Field label="Purpose">
        <Textarea
          value={data.purpose}
          onChange={(e) => set("purpose", e.target.value)}
          placeholder="How Confidential Information may be used"
        />
      </Field>

      <SectionHeader>Effective Date</SectionHeader>
      <Field label="Effective Date">
        <Input
          type="date"
          value={data.effectiveDate}
          onChange={(e) => set("effectiveDate", e.target.value)}
        />
      </Field>

      <SectionHeader>MNDA Term</SectionHeader>
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="mndaTermType"
            value="expires"
            checked={data.mndaTermType === "expires"}
            onChange={() => set("mndaTermType", "expires")}
          />
          Expires after
          <input
            type="number"
            min={1}
            max={99}
            value={data.mndaTermYears}
            disabled={data.mndaTermType !== "expires"}
            onChange={(e) =>
              set("mndaTermYears", Math.max(1, parseInt(e.target.value) || 1))
            }
            className="w-16 rounded border border-gray-300 px-2 py-1 text-sm disabled:bg-gray-100 focus:border-blue-500 focus:outline-none"
          />
          year(s) from Effective Date
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="mndaTermType"
            value="untilTerminated"
            checked={data.mndaTermType === "untilTerminated"}
            onChange={() => set("mndaTermType", "untilTerminated")}
          />
          Continues until terminated in accordance with the terms of the MNDA
        </label>
      </div>

      <SectionHeader>Term of Confidentiality</SectionHeader>
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="confidentialityTermType"
            value="years"
            checked={data.confidentialityTermType === "years"}
            onChange={() => set("confidentialityTermType", "years")}
          />
          For
          <input
            type="number"
            min={1}
            max={99}
            value={data.confidentialityTermYears}
            disabled={data.confidentialityTermType !== "years"}
            onChange={(e) =>
              set("confidentialityTermYears", Math.max(1, parseInt(e.target.value) || 1))
            }
            className="w-16 rounded border border-gray-300 px-2 py-1 text-sm disabled:bg-gray-100 focus:border-blue-500 focus:outline-none"
          />
          year(s) from Effective Date (trade secrets: until no longer trade secret)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="confidentialityTermType"
            value="perpetuity"
            checked={data.confidentialityTermType === "perpetuity"}
            onChange={() => set("confidentialityTermType", "perpetuity")}
          />
          In perpetuity
        </label>
      </div>

      <SectionHeader>Governing Law &amp; Jurisdiction</SectionHeader>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Governing Law (State)">
          <Select
            value={data.governingLaw}
            onChange={(e) => set("governingLaw", e.target.value)}
            options={US_STATES}
          />
        </Field>
        <Field label="Jurisdiction">
          <Input
            value={data.jurisdiction}
            onChange={(e) => set("jurisdiction", e.target.value)}
            placeholder="e.g. courts located in Wilmington, DE"
          />
        </Field>
      </div>

      <SectionHeader>MNDA Modifications</SectionHeader>
      <Field label="List any modifications to the MNDA">
        <Textarea
          value={data.modifications}
          onChange={(e) => set("modifications", e.target.value)}
          placeholder="Leave blank if no modifications"
        />
      </Field>

      {([0, 1] as const).map((idx) => (
        <div key={idx} className="border border-gray-200 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-gray-900 mb-3">
            {partyLabels[idx]}
          </h4>
          <div className="flex flex-col gap-3">
            <Field label="Company Name">
              <Input
                value={data.parties[idx].companyName}
                onChange={(e) => setParty(idx, "companyName", e.target.value)}
                placeholder="Company name"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Signatory Name">
                <Input
                  value={data.parties[idx].signatoryName}
                  onChange={(e) => setParty(idx, "signatoryName", e.target.value)}
                  placeholder="Full name"
                />
              </Field>
              <Field label="Title">
                <Input
                  value={data.parties[idx].title}
                  onChange={(e) => setParty(idx, "title", e.target.value)}
                  placeholder="e.g. CEO"
                />
              </Field>
            </div>
            <Field label="Notice Address (email or postal)">
              <Input
                value={data.parties[idx].noticeAddress}
                onChange={(e) => setParty(idx, "noticeAddress", e.target.value)}
                placeholder="email@example.com or 123 Main St, City, ST 00000"
              />
            </Field>
          </div>
        </div>
      ))}
    </div>
  );
}
