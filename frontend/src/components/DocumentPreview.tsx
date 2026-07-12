import type { RenderedBlock, RenderedDoc, RenderedRun } from "@/lib/types";

interface Props {
  doc: RenderedDoc;
}

function Run({ run }: { run: RenderedRun }) {
  if (run.empty) {
    return (
      <span className="rounded bg-yellow-100 px-1 text-gray-500 italic">
        [{run.text}]
      </span>
    );
  }
  return <span className={run.bold ? "font-semibold" : undefined}>{run.text}</span>;
}

function Block({ block }: { block: RenderedBlock }) {
  const isHeader = block.style === "header2" || block.style === "header3";
  return (
    <p
      className={`mb-2 ${isHeader ? "font-semibold" : ""}`}
      style={{ marginLeft: block.depth * 20 }}
    >
      {block.marker && <span className="mr-1">{block.marker}</span>}
      {block.runs.map((run, idx) => (
        <Run key={idx} run={run} />
      ))}
    </p>
  );
}

export default function DocumentPreview({ doc }: Props) {
  const { title, cover, sections, attribution, disclaimer } = doc;

  return (
    <div className="bg-white text-gray-900 p-8 font-sans text-sm leading-relaxed max-w-3xl mx-auto">
      <h1 className="text-xl font-bold text-center mb-6">{title}</h1>

      {disclaimer && (
        <p className="mb-4 rounded border border-brand-yellow bg-yellow-50 px-3 py-2 text-xs text-gray-700">
          {disclaimer}
        </p>
      )}

      {Object.entries(cover.groups).map(([group, fields]) => (
        <div key={group} className="mb-4">
          {fields.map((field) => (
            <div key={field.label} className="flex gap-2">
              <span className="font-medium">{field.label}:</span>
              {field.value ? (
                <span>{field.value}</span>
              ) : (
                <span className="text-gray-400 italic">not provided</span>
              )}
            </div>
          ))}
        </div>
      ))}

      {cover.signatories.length > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-4 border-t border-gray-200 pt-4">
          {cover.signatories.map((party) => (
            <div key={party.label}>
              <p className="text-xs text-gray-500 uppercase">{party.label}</p>
              <p className="font-medium">{party.value || "—"}</p>
              <div className="mt-6 border-t border-gray-400" />
              <p className="text-xs text-gray-500 mt-1">Signature / Date</p>
            </div>
          ))}
        </div>
      )}

      <div className="border-t border-gray-200 pt-4">
        {sections.map((block, idx) => (
          <Block key={idx} block={block} />
        ))}
      </div>

      {attribution && (
        <p className="text-xs text-gray-500 text-center mt-6 border-t border-gray-200 pt-4">
          {attribution}
        </p>
      )}
    </div>
  );
}
