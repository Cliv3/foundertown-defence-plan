import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

// Presentational verdict card. Rendered on the result screen and captured
// as an image when the user shares.
export default function ResultCard({ name, isTraitor, confidence, evidence }) {
  const accent = isTraitor ? "#f87171" : "#5eead4";
  return (
    <LinearGradient
      colors={isTraitor ? ["#2a0a0f", "#120608"] : ["#062a1f", "#06120e"]}
      style={styles.card}
    >
      <Text style={styles.brand}>FOUNDERTOWN · DEFENCE PLAN</Text>

      <Text style={styles.name} numberOfLines={1}>
        {name ? name : "Unnamed Suspect"}
      </Text>

      <View style={[styles.badge, { borderColor: accent }]}>
        <Text style={[styles.verdict, { color: accent }]}>
          {isTraitor ? "TRAITOR" : "INNOCENT"}
        </Text>
      </View>

      <Text style={styles.confidence}>
        {confidence}% certain <Text style={styles.muted}>(not really)</Text>
      </Text>

      <Text style={styles.evidence}>“{evidence}”</Text>

      <Text style={styles.footer}>🎭 A face can't reveal this. It's a party game.</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 320,
    borderRadius: 24,
    padding: 26,
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.25)",
  },
  brand: { color: "#94a3b8", fontSize: 11, fontWeight: "700", letterSpacing: 3 },
  name: { color: "#f8fafc", fontSize: 26, fontWeight: "900", maxWidth: 280, textAlign: "center" },
  badge: { borderWidth: 2, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 28 },
  verdict: { fontSize: 34, fontWeight: "900", letterSpacing: 3 },
  confidence: { color: "#cbd5e1", fontSize: 15, fontWeight: "600" },
  muted: { color: "#7c8aa0", fontWeight: "400" },
  evidence: {
    color: "#e2e8f0",
    fontSize: 15,
    fontStyle: "italic",
    textAlign: "center",
    lineHeight: 22,
  },
  footer: { color: "#7c8aa0", fontSize: 11, textAlign: "center", marginTop: 4 },
});
