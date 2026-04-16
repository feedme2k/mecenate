/** Декоративная заглушка для пустых/ошибочных состояний (без внешних ассетов). */
import { StyleSheet, View } from "react-native";
import { colors, radius } from "../theme/tokens";

type Props = {
  /** «Грустный» вариант для ошибок; нейтральный — для пустого списка */
  mood?: "sad" | "neutral";
};

/**
 * Упрощённая фиолетовая иллюстрация в духе UI Kit (маскот на пустых/ошибочных экранах).
 */
export function MascotIllustration({ mood = "neutral" }: Props) {
  const sad = mood === "sad";
  return (
    <View style={styles.root} accessibilityLabel="Иллюстрация состояния">
      <View style={[styles.body, sad && styles.bodySad]}>
        <View style={styles.gillLeft} />
        <View style={styles.gillLeftInner} />
        <View style={styles.gillRight} />
        <View style={styles.gillRightInner} />
        <View style={styles.face}>
          <View style={styles.eyes}>
            <View style={styles.eye}>
              <View style={[styles.pupil, sad && styles.pupilSad]} />
            </View>
            <View style={styles.eye}>
              <View style={[styles.pupil, sad && styles.pupilSad]} />
            </View>
          </View>
          <View style={[styles.mouth, sad ? styles.mouthSad : styles.mouthHappy]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  body: {
    width: 132,
    height: 112,
    borderRadius: 56,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  bodySad: {
    opacity: 0.92,
  },
  gillLeft: {
    position: "absolute",
    left: -6,
    top: 38,
    width: 18,
    height: 28,
    borderRadius: radius.md,
    backgroundColor: "#7C4DFF",
    transform: [{ rotate: "-8deg" }],
  },
  gillLeftInner: {
    position: "absolute",
    left: -4,
    top: 52,
    width: 14,
    height: 22,
    borderRadius: radius.sm,
    backgroundColor: "#9575FF",
    transform: [{ rotate: "-6deg" }],
  },
  gillRight: {
    position: "absolute",
    right: -6,
    top: 38,
    width: 18,
    height: 28,
    borderRadius: radius.md,
    backgroundColor: "#7C4DFF",
    transform: [{ rotate: "8deg" }],
  },
  gillRightInner: {
    position: "absolute",
    right: -4,
    top: 52,
    width: 14,
    height: 22,
    borderRadius: radius.sm,
    backgroundColor: "#9575FF",
    transform: [{ rotate: "6deg" }],
  },
  face: {
    alignItems: "center",
    gap: 10,
  },
  eyes: {
    flexDirection: "row",
    gap: 18,
  },
  eye: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  pupil: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textPrimary,
  },
  pupilSad: {
    marginTop: 3,
  },
  mouth: {
    backgroundColor: colors.surface,
  },
  mouthHappy: {
    width: 28,
    height: 8,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
  },
  mouthSad: {
    width: 28,
    height: 6,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    marginTop: 2,
  },
});
