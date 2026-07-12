import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import type { RenderedBlock, RenderedDoc } from "@/lib/types";

const styles = StyleSheet.create({
  page: {
    padding: 50,
    fontSize: 10,
    fontFamily: "Helvetica",
    lineHeight: 1.5,
    color: "#1a1a1a",
  },
  title: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    textAlign: "center",
    marginBottom: 16,
  },
  coverRow: { flexDirection: "row", marginBottom: 2 },
  coverLabel: { fontFamily: "Helvetica-Bold", marginRight: 4 },
  sigWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 16,
    borderTopWidth: 1,
    borderTopColor: "#cccccc",
    paddingTop: 8,
  },
  sigCell: { width: "50%", paddingRight: 10, marginBottom: 12 },
  sigLabel: { fontSize: 8, color: "#666666", textTransform: "uppercase" },
  sigValue: { fontFamily: "Helvetica-Bold" },
  sigLine: { marginTop: 20, borderTopWidth: 1, borderTopColor: "#888888" },
  divider: { borderTopWidth: 1, borderTopColor: "#cccccc", paddingTop: 8 },
  block: { marginBottom: 4 },
  header: { fontFamily: "Helvetica-Bold" },
  empty: { color: "#888888", fontFamily: "Helvetica-Oblique" },
  disclaimer: {
    marginBottom: 12,
    padding: 6,
    borderWidth: 1,
    borderColor: "#ecad0a",
    backgroundColor: "#fdf6e3",
    fontSize: 8,
    color: "#333333",
  },
  attribution: {
    marginTop: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#cccccc",
    fontSize: 8,
    color: "#888888",
    textAlign: "center",
  },
});

function BlockView({ block }: { block: RenderedBlock }) {
  const isHeader = block.style === "header2" || block.style === "header3";
  return (
    <View style={[styles.block, { marginLeft: block.depth * 16 }]}>
      <Text style={isHeader ? styles.header : undefined}>
        {block.marker ? `${block.marker} ` : ""}
        {block.runs.map((run, idx) => (
          <Text
            key={idx}
            style={
              run.empty
                ? styles.empty
                : run.bold
                  ? styles.header
                  : undefined
            }
          >
            {run.empty ? `[${run.text}]` : run.text}
          </Text>
        ))}
      </Text>
    </View>
  );
}

export function DocumentPdf({ doc }: { doc: RenderedDoc }) {
  const { title, cover, sections, attribution, disclaimer } = doc;
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{title}</Text>

        {disclaimer ? (
          <Text style={styles.disclaimer}>{disclaimer}</Text>
        ) : null}

        {Object.entries(cover.groups).map(([group, fields]) => (
          <View key={group} style={{ marginBottom: 8 }}>
            {fields.map((field) => (
              <View key={field.label} style={styles.coverRow}>
                <Text style={styles.coverLabel}>{field.label}:</Text>
                <Text>{field.value || "not provided"}</Text>
              </View>
            ))}
          </View>
        ))}

        {cover.signatories.length > 0 && (
          <View style={styles.sigWrap}>
            {cover.signatories.map((party) => (
              <View key={party.label} style={styles.sigCell}>
                <Text style={styles.sigLabel}>{party.label}</Text>
                <Text style={styles.sigValue}>{party.value || "—"}</Text>
                <View style={styles.sigLine} />
                <Text style={styles.sigLabel}>Signature / Date</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.divider}>
          {sections.map((block, idx) => (
            <BlockView key={idx} block={block} />
          ))}
        </View>

        {attribution ? (
          <Text style={styles.attribution}>{attribution}</Text>
        ) : null}
      </Page>
    </Document>
  );
}
