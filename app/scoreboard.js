import { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, router } from "expo-router";
import { getEntries, clearEntries } from "./storage";

export default function Scoreboard() {
  const [entries, setEntries] = useState([]);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    getEntries().then(({ entries, offline }) => {
      if (!active) return;
      setEntries(entries);
      setOffline(offline);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(load);

  const traitors = entries.filter((e) => e.isTraitor).length;
  const innocents = entries.length - traitors;

  function confirmClear() {
    Alert.alert("Clear scoreboard?", "This wipes every saved verdict for everyone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: async () => {
          try {
            await clearEntries();
            setEntries([]);
          } catch {
            Alert.alert("Couldn't clear", "No connection to the scoreboard. Try again.");
          }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.flex}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>SCOREBOARD</Text>
        <TouchableOpacity onPress={confirmClear} hitSlop={12} disabled={!entries.length}>
          <Text style={[styles.clear, !entries.length && styles.disabled]}>Clear</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.syncLine}>
        {loading ? "Syncing…" : offline ? "⚠ Offline — showing last synced board" : "● Live shared board"}
      </Text>

      <View style={styles.tallies}>
        <View style={styles.tally}>
          <Text style={[styles.tallyNum, { color: "#f87171" }]}>{traitors}</Text>
          <Text style={styles.tallyLabel}>TRAITORS</Text>
        </View>
        <View style={styles.tally}>
          <Text style={[styles.tallyNum, { color: "#5eead4" }]}>{innocents}</Text>
          <Text style={styles.tallyLabel}>INNOCENTS</Text>
        </View>
      </View>

      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        contentContainerStyle={entries.length ? styles.list : styles.emptyWrap}
        ListEmptyComponent={
          loading ? null : (
            <Text style={styles.empty}>
              No one's been scanned yet.{"\n"}Head back and scan someone.
            </Text>
          )
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={[styles.dot, { backgroundColor: item.isTraitor ? "#f87171" : "#5eead4" }]} />
            <Text style={styles.rowName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text
              style={[styles.rowVerdict, { color: item.isTraitor ? "#f87171" : "#5eead4" }]}
            >
              {item.isTraitor ? "TRAITOR" : "INNOCENT"}
            </Text>
            <Text style={styles.rowPct}>{item.confidence}%</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#0b0f1a" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  back: { color: "#5eead4", fontSize: 16, fontWeight: "600" },
  title: { color: "#f8fafc", fontSize: 18, fontWeight: "900", letterSpacing: 3 },
  clear: { color: "#f87171", fontSize: 15, fontWeight: "600" },
  disabled: { color: "#475569" },
  syncLine: { color: "#94a3b8", fontSize: 12, textAlign: "center", marginTop: 4 },
  tallies: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 48,
    paddingVertical: 18,
    marginBottom: 6,
  },
  tally: { alignItems: "center" },
  tallyNum: { fontSize: 40, fontWeight: "900" },
  tallyLabel: { color: "#94a3b8", fontSize: 12, fontWeight: "700", letterSpacing: 2, marginTop: 2 },
  list: { paddingHorizontal: 16, paddingBottom: 32 },
  emptyWrap: { flexGrow: 1, alignItems: "center", justifyContent: "center" },
  empty: { color: "#64748b", textAlign: "center", fontSize: 15, lineHeight: 22 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(148,163,184,0.08)",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 8,
    gap: 12,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rowName: { color: "#f1f5f9", fontSize: 16, fontWeight: "600", flex: 1 },
  rowVerdict: { fontSize: 12, fontWeight: "800", letterSpacing: 1 },
  rowPct: { color: "#94a3b8", fontSize: 13, fontWeight: "600", width: 42, textAlign: "right" },
});
