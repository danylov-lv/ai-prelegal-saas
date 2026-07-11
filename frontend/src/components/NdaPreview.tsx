import type { NdaDocument } from "@/lib/types";

interface Props {
  nda: NdaDocument;
}

function CoverLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-xs text-gray-500 italic">{children}</span>
  );
}

export default function NdaPreview({ nda }: Props) {
  const { coverFields, parties, standardTerms } = nda;

  return (
    <div className="bg-white text-gray-900 p-8 font-sans text-sm leading-relaxed max-w-3xl mx-auto">
      <h1 className="text-xl font-bold text-center mb-1">
        Mutual Non-Disclosure Agreement
      </h1>
      <h2 className="text-base font-semibold text-center text-gray-700 mb-6">
        Cover Page
      </h2>

      <div className="mb-6">
        <CoverLabel>How Confidential Information may be used</CoverLabel>
        <p className="mt-1">{coverFields.purpose}</p>
      </div>

      <div className="mb-4">
        <CoverLabel>Effective Date</CoverLabel>
        <p className="mt-1">{coverFields.effectiveDate}</p>
      </div>

      <div className="mb-4">
        <CoverLabel>The length of this MNDA</CoverLabel>
        <p className="mt-1">{coverFields.mndaTerm}</p>
      </div>

      <div className="mb-4">
        <CoverLabel>How long Confidential Information is protected</CoverLabel>
        <p className="mt-1">{coverFields.termOfConfidentiality}</p>
      </div>

      <div className="mb-4">
        <div className="mb-1">
          <span className="font-semibold">Governing Law: </span>
          {coverFields.governingLaw}
        </div>
        <div>
          <span className="font-semibold">Jurisdiction: </span>
          {coverFields.jurisdiction}
        </div>
      </div>

      {coverFields.modifications && (
        <div className="mb-4">
          <span className="font-semibold">MNDA Modifications: </span>
          {coverFields.modifications}
        </div>
      )}

      <p className="text-xs text-gray-600 mb-4">
        By signing this Cover Page, each party agrees to enter into this MNDA as
        of the Effective Date.
      </p>

      <table className="w-full border-collapse border border-gray-400 mb-8 text-xs">
        <thead>
          <tr className="bg-gray-100">
            <th className="border border-gray-400 px-3 py-2 text-left font-semibold w-1/2">
              PARTY 1
            </th>
            <th className="border border-gray-400 px-3 py-2 text-left font-semibold w-1/2">
              PARTY 2
            </th>
          </tr>
        </thead>
        <tbody>
          {(
            [
              ["Signature", ""],
              ["Print Name", ""],
              ["Title", ""],
              ["Company", ""],
              [
                "Notice Address",
                <CoverLabel key="notice">Use either email or postal address</CoverLabel>,
              ],
              ["Date", ""],
            ] as const
          ).map(([label, extra], rowIdx) => (
            <tr key={rowIdx}>
              <td className="border border-gray-400 px-3 py-2">
                <span className="text-gray-500">{label}</span>
                <div className="mt-1 min-h-[1.5rem] border-b border-gray-300">
                  {rowIdx === 1
                    ? parties[0].signatoryName
                    : rowIdx === 2
                    ? parties[0].title
                    : rowIdx === 3
                    ? parties[0].companyName
                    : rowIdx === 4
                    ? parties[0].noticeAddress
                    : null}
                </div>
              </td>
              <td className="border border-gray-400 px-3 py-2">
                <span className="text-gray-500">{label}</span>
                <div className="mt-1 min-h-[1.5rem] border-b border-gray-300">
                  {rowIdx === 1
                    ? parties[1].signatoryName
                    : rowIdx === 2
                    ? parties[1].title
                    : rowIdx === 3
                    ? parties[1].companyName
                    : rowIdx === 4
                    ? parties[1].noticeAddress
                    : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="border-t border-gray-300 pt-4">
        <h2 className="text-base font-bold mb-4 text-center">
          Standard Terms
        </h2>
        {standardTerms.map((section) => (
          <div key={section.n} className="mb-4">
            <p className="font-semibold">
              {section.n}. {section.title}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{section.body}</p>
          </div>
        ))}
      </div>

      <p className="text-xs text-gray-500 text-center mt-6 border-t border-gray-200 pt-4">
        Common Paper Mutual Non-Disclosure Agreement (Version 1.0) free to use
        under{" "}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          className="underline"
        >
          CC BY 4.0
        </a>
        .
      </p>
    </div>
  );
}
