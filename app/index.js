import { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Animated,
  Easing,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import ViewShot, { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import ResultCard from "./ResultCard";
import { addEntry } from "./storage";

// --- Just-for-fun "analysis" -------------------------------------------------
// IMPORTANT: A face cannot reveal anything about a person's character or loyalty.
// This verdict is a deterministic hash of the photo bytes — a party-game random
// number dressed up to look official. It detects nothing real.

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

const TRAITOR_EVIDENCE = [
  "Suspicious eyebrow asymmetry detected.",
  "Smug micro-smirk flagged by the loyalty engine.",
  "Eyes shifted left at 0.4s — classic tell.",
  "Detected lingering thoughts about the rival founder town.",
  "Posture analysis: 87% 'plotting'.",
];

const INNOCENT_EVIDENCE = [
  "Warm, town-loving aura confirmed.",
  "Trustworthy jawline within safe parameters.",
  "Zero scheming detected in the cheek region.",
  "Eyes radiate pure FounderTown spirit.",
  "Loyalty glands operating at full capacity.",
];

const SCAN_LINES = [
  "Calibrating loyalty sensors...",
  "Mapping 482 facial vibe-points...",
  "Cross-checking the town ledger...",
  "Measuring scheme density...",
  "Compiling defence report...",
];

function analyze(seed) {
  const h = hashString(seed || "no-face");
  const isTraitor = h % 100 < 42; // innocent a bit more common
  const confidence = 74 + (h % 26); // 74–99%
  const pool = isTraitor ? TRAITOR_EVIDENCE : INNOCENT_EVIDENCE;
  const evidence = pool[h % pool.length];
  return { isTraitor, confidence, evidence };
}

// --- Screen ------------------------------------------------------------------

export default function Index() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);
  const cardRef = useRef(null);
  const [phase, setPhase] = useState("camera"); // camera | scanning | result
  const [scanLine, setScanLine] = useState(0);
  const [result, setResult] = useState(null);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const pulse = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1100, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1100, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  useEffect(() => {
    if (phase !== "scanning") return;
    sweep.setValue(0);
    Animated.loop(
      Animated.timing(sweep, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setScanLine((s) => Math.min(s + 1, SCAN_LINES.length - 1));
      Haptics.selectionAsync().catch(() => {});
    }, 700);
    return () => clearInterval(id);
  }, [phase, sweep]);

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#5eead4" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.title}>FOUNDERTOWN</Text>
        <Text style={styles.subtitle}>DEFENCE PLAN</Text>
        <Text style={styles.permText}>
          This party game needs the camera to scan a face. It's just for laughs.
        </Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission}>
          <Text style={styles.primaryBtnText}>Allow camera</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  async function runScan() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setScanLine(0);
    setName("");
    setSaved(false);
    setPhase("scanning");

    let seed = String(Date.now());
    try {
      const photo = await cameraRef.current?.takePictureAsync({
        base64: true,
        quality: 0.2,
        skipProcessing: true,
      });
      if (photo?.base64) seed = photo.base64.slice(0, 4000);
    } catch (e) {
      // fall back to time-based seed
    }

    const verdict = analyze(seed);
    setTimeout(() => {
      setResult(verdict);
      setPhase("result");
      Haptics.notificationAsync(
        verdict.isTraitor
          ? Haptics.NotificationFeedbackType.Error
          : Haptics.NotificationFeedbackType.Success
      ).catch(() => {});
    }, 3600);
  }

  function reset() {
    setResult(null);
    setName("");
    setSaved(false);
    setPhase("camera");
  }

  async function saveToScoreboard() {
    const clean = name.trim();
    if (!clean || !result || saving) return;
    setSaving(true);
    try {
      await addEntry({
        name: clean,
        isTraitor: result.isTraitor,
        confidence: result.confidence,
        evidence: result.evidence,
      });
      setSaved(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert("Couldn't save", "No connection to the scoreboard. Try again in a sec.");
    } finally {
      setSaving(false);
    }
  }

  async function shareCard() {
    try {
      const uri = await captureRef(cardRef, { format: "png", quality: 1 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      }
    } catch (e) {
      // sharing not available / cancelled — ignore
    }
  }

  // ---- Result screen ----
  if (phase === "result" && result) {
    const canSave = name.trim().length > 0 && !saved && !saving;
    return (
      <LinearGradient
        colors={result.isTraitor ? ["#2a0a0f", "#0b0f1a"] : ["#062a1f", "#0b0f1a"]}
        style={styles.flex}
      >
        <SafeAreaView style={styles.flex}>
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView contentContainerStyle={styles.resultScroll} keyboardShouldPersistTaps="handled">
              <Text style={styles.kicker}>DEFENCE REPORT</Text>

              <ViewShot ref={cardRef}>
                <ResultCard
                  name={name.trim()}
                  isTraitor={result.isTraitor}
                  confidence={result.confidence}
                  evidence={result.evidence}
                />
              </ViewShot>

              <Text style={styles.nameLabel}>Who did we just scan?</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter their name"
                placeholderTextColor="#64748b"
                value={name}
                onChangeText={(t) => {
                  setName(t);
                  if (saved) setSaved(false);
                }}
                returnKeyType="done"
                maxLength={28}
              />

              <TouchableOpacity
                style={[styles.primaryBtn, styles.fullBtn, !canSave && styles.btnDisabled]}
                onPress={saveToScoreboard}
                disabled={!canSave}
              >
                <Text style={styles.primaryBtnText}>
                  {saved ? "Saved to scoreboard ✓" : saving ? "Saving…" : "Save to scoreboard"}
                </Text>
              </TouchableOpacity>

              <View style={styles.btnRow}>
                <TouchableOpacity style={[styles.ghostBtn, styles.flexBtn]} onPress={shareCard}>
                  <Text style={styles.ghostBtnText}>Share card</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.ghostBtn, styles.flexBtn]} onPress={reset}>
                  <Text style={styles.ghostBtnText}>Scan again</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity onPress={() => router.push("/scoreboard")} style={styles.linkBtn}>
                <Text style={styles.linkText}>View scoreboard ›</Text>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  // ---- Camera + scanning ----
  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });
  const sweepY = sweep.interpolate({ inputRange: [0, 1], outputRange: [-130, 130] });

  return (
    <View style={styles.flex}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />
      <LinearGradient
        colors={["rgba(11,15,26,0.85)", "transparent", "rgba(11,15,26,0.92)"]}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.overlay}>
        <View style={styles.header}>
          <View style={{ flex: 1 }} />
          <View style={styles.headerCenter}>
            <Text style={styles.title}>FOUNDERTOWN</Text>
            <Text style={styles.subtitle}>DEFENCE PLAN</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={() => router.push("/scoreboard")} hitSlop={12}>
              <Text style={styles.boardLink}>Board</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.reticleWrap}>
          <Animated.View style={[styles.reticle, { transform: [{ scale: ringScale }] }]}>
            {phase === "scanning" && (
              <Animated.View
                style={[styles.scanBar, { transform: [{ translateY: sweepY }] }]}
              />
            )}
          </Animated.View>
        </View>

        <View style={styles.footer}>
          {phase === "scanning" ? (
            <Text style={styles.scanStatus}>{SCAN_LINES[scanLine]}</Text>
          ) : (
            <Text style={styles.hint}>
              Line up a face in the ring. It's a joke — nobody's actually a traitor.
            </Text>
          )}
          <TouchableOpacity
            style={[styles.scanBtn, phase === "scanning" && styles.scanBtnBusy]}
            onPress={runScan}
            disabled={phase === "scanning"}
          >
            {phase === "scanning" ? (
              <ActivityIndicator color="#0b0f1a" />
            ) : (
              <Text style={styles.scanBtnText}>SCAN FACE</Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#0b0f1a" },
  center: {
    flex: 1,
    backgroundColor: "#0b0f1a",
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  overlay: { flex: 1, justifyContent: "space-between", padding: 24 },
  header: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  headerCenter: { alignItems: "center" },
  headerRight: { flex: 1, alignItems: "flex-end" },
  boardLink: { color: "#5eead4", fontSize: 14, fontWeight: "700" },
  title: { color: "#f8fafc", fontSize: 26, fontWeight: "900", letterSpacing: 4 },
  subtitle: {
    color: "#5eead4",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 8,
    marginTop: 2,
  },
  reticleWrap: { alignItems: "center", justifyContent: "center" },
  reticle: {
    width: 240,
    height: 280,
    borderRadius: 130,
    borderWidth: 2,
    borderColor: "rgba(94,234,212,0.7)",
    overflow: "hidden",
  },
  scanBar: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: "#5eead4",
    shadowColor: "#5eead4",
    shadowOpacity: 0.9,
    shadowRadius: 8,
    top: "50%",
  },
  footer: { gap: 16 },
  hint: { color: "#94a3b8", textAlign: "center", fontSize: 13, lineHeight: 18 },
  scanStatus: {
    color: "#5eead4",
    textAlign: "center",
    fontSize: 15,
    fontWeight: "600",
  },
  scanBtn: {
    backgroundColor: "#5eead4",
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
  },
  scanBtnBusy: { backgroundColor: "#3f6e66" },
  scanBtnText: { color: "#0b0f1a", fontWeight: "900", fontSize: 16, letterSpacing: 2 },

  // result
  resultScroll: { alignItems: "center", padding: 24, paddingBottom: 40, gap: 16 },
  kicker: { color: "#94a3b8", letterSpacing: 6, fontSize: 12, fontWeight: "700" },
  nameLabel: { color: "#cbd5e1", fontSize: 14, fontWeight: "600", alignSelf: "flex-start", marginLeft: 4 },
  input: {
    width: "100%",
    backgroundColor: "rgba(148,163,184,0.12)",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: "#f8fafc",
    fontSize: 17,
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.2)",
  },
  fullBtn: { width: "100%", alignItems: "center" },
  btnDisabled: { opacity: 0.4 },
  btnRow: { flexDirection: "row", gap: 12, width: "100%" },
  flexBtn: { flex: 1 },
  ghostBtn: {
    borderWidth: 1.5,
    borderColor: "#5eead4",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  ghostBtnText: { color: "#5eead4", fontWeight: "700", fontSize: 15 },
  linkBtn: { paddingVertical: 6 },
  linkText: { color: "#94a3b8", fontSize: 14, fontWeight: "600" },

  permText: {
    color: "#94a3b8",
    textAlign: "center",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 24,
    marginBottom: 20,
  },
  primaryBtn: {
    backgroundColor: "#5eead4",
    paddingVertical: 16,
    paddingHorizontal: 28,
    borderRadius: 14,
    marginTop: 8,
  },
  primaryBtnText: { color: "#0b0f1a", fontWeight: "800", fontSize: 15 },
});
