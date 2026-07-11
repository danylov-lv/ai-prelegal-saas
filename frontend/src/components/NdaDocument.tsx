import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import type { NdaDocument } from "@/lib/types";

const styles = StyleSheet.create({
  page: {
    padding: 50,
    fontSize: 10,
    fontFamily: "Helvetica",
    lineHeight: 1.5,
    color: "#1a1a1a",
  },
  center: {
    textAlign: "center",
  },
  bold: {
    fontFamily: "Helvetica-Bold",
  },
  italic: {
    fontStyle: "italic",
  },
  muted: {
    color: "#6b7280",
  },
  small: {
    fontSize: 8,
  },
  title: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    marginTop: 12,
    marginBottom: 4,
  },
  label: {
    fontSize: 8,
    color: "#6b7280",
    fontStyle: "italic",
    marginBottom: 2,
  },
  paragraph: {
    marginBottom: 8,
    textAlign: "justify",
  },
  table: {
    marginTop: 8,
    marginBottom: 16,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f3f4f6",
    borderBottomWidth: 1,
    borderBottomColor: "#d1d5db",
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#d1d5db",
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  tableCell: {
    flex: 1,
    fontSize: 9,
    borderRightWidth: 1,
    borderRightColor: "#d1d5db",
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  tableCellLast: {
    flex: 1,
    fontSize: 9,
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  tableCellLabel: {
    fontSize: 7,
    color: "#6b7280",
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 50,
    right: 50,
    fontSize: 8,
    color: "#9ca3af",
    textAlign: "center",
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: "#d1d5db",
    marginVertical: 12,
  },
});

interface Props {
  nda: NdaDocument;
}

function CoverLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text style={styles.label}>{children}</Text>
  );
}

export function NdaDocument({ nda }: Props) {
  const { coverFields, parties, standardTerms } = nda;

  const partyCell = (p: typeof parties[0], isLast: boolean) => (
    <View
      style={isLast ? styles.tableCellLast : styles.tableCell}
      key={isLast ? "last" : "first"}
    >
      <Text style={styles.tableCellLabel}>Signature</Text>
      <View style={{ borderBottomWidth: 1, borderBottomColor: "#d1d5db", marginVertical: 8 }} />
      <Text style={styles.tableCellLabel}>Print Name</Text>
      <Text style={{ marginVertical: 2 }}>{p.signatoryName || ""}</Text>
      <Text style={styles.tableCellLabel}>Title</Text>
      <Text style={{ marginVertical: 2 }}>{p.title || ""}</Text>
      <Text style={styles.tableCellLabel}>Company</Text>
      <Text style={{ marginVertical: 2 }}>{p.companyName || ""}</Text>
      <Text style={styles.tableCellLabel}>Notice Address</Text>
      <Text style={{ marginVertical: 2, fontSize: 8 }}>{p.noticeAddress || ""}</Text>
      <Text style={styles.tableCellLabel}>Date</Text>
      <View style={{ borderBottomWidth: 1, borderBottomColor: "#d1d5db", marginVertical: 8 }} />
    </View>
  );

  const sigRows = [
    "Signature",
    "Print Name",
    "Title",
    "Company",
    "Notice Address",
    "Date",
  ];

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.center}>
          <Text style={styles.title}>Mutual Non-Disclosure Agreement</Text>
          <Text style={styles.subtitle}>Cover Page</Text>
        </View>

        <View style={{ marginBottom: 12 }}>
          <CoverLabel>How Confidential Information may be used</CoverLabel>
          <Text>{coverFields.purpose}</Text>
        </View>

        <View style={{ marginBottom: 8 }}>
          <CoverLabel>Effective Date</CoverLabel>
          <Text>{coverFields.effectiveDate}</Text>
        </View>

        <View style={{ marginBottom: 8 }}>
          <CoverLabel>The length of this MNDA</CoverLabel>
          <Text>{coverFields.mndaTerm}</Text>
        </View>

        <View style={{ marginBottom: 8 }}>
          <CoverLabel>How long Confidential Information is protected</CoverLabel>
          <Text>{coverFields.termOfConfidentiality}</Text>
        </View>

        <View style={{ marginBottom: 8 }}>
          <Text>
            <Text style={styles.bold}>Governing Law: </Text>
            <Text>{coverFields.governingLaw}</Text>
          </Text>
          <Text style={{ marginTop: 2 }}>
            <Text style={styles.bold}>Jurisdiction: </Text>
            <Text>{coverFields.jurisdiction}</Text>
          </Text>
        </View>

        {coverFields.modifications && (
          <View style={{ marginBottom: 8 }}>
            <Text style={styles.bold}>MNDA Modifications:</Text>
            <Text>{coverFields.modifications}</Text>
          </View>
        )}

        <Text style={[styles.small, styles.muted, { marginBottom: 8 }]}>
          By signing this Cover Page, each party agrees to enter into this MNDA as
          of the Effective Date.
        </Text>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableCell, styles.bold, { borderRightWidth: 1 }]}>
              PARTY 1
            </Text>
            <Text style={[styles.tableCellLast, styles.bold]}>PARTY 2</Text>
          </View>
          {sigRows.map((label) => (
            <View style={styles.tableRow} key={label}>
              {partyCell(parties[0], false)}
              {partyCell(parties[1], true)}
            </View>
          ))}
        </View>

        <Text style={styles.footer}>
          Common Paper Mutual Non-Disclosure Agreement (Version 1.0) — CC BY 4.0
        </Text>
      </Page>

      <Page size="LETTER" style={styles.page}>
        <View style={styles.center}>
          <Text style={styles.subtitle}>Standard Terms</Text>
        </View>

        {standardTerms.map((section) => (
          <View key={section.n} style={{ marginBottom: 10 }}>
            <Text style={styles.sectionTitle}>
              {section.n}. {section.title}
            </Text>
            <Text style={styles.paragraph}>{section.body}</Text>
          </View>
        ))}

        <View style={styles.divider} />
        <Text style={[styles.small, styles.muted, styles.center]}>
          Common Paper Mutual Non-Disclosure Agreement (Version 1.0) free to use
          under CC BY 4.0.
        </Text>

        <Text style={styles.footer}>
          Common Paper Mutual Non-Disclosure Agreement (Version 1.0) — CC BY 4.0
        </Text>
      </Page>
    </Document>
  );
}
