import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing, typography } from "../theme/tokens";
import { MascotIllustration } from "./MascotIllustration";

type Props = {
  title: string;
  description?: string;
  buttonLabel: string;
  onButtonPress: () => void;
  mascotMood?: "sad" | "neutral";
};

/**
 * Центрированный блок из UI Kit: маскот, заголовок, опционально подзаголовок, полноширинная кнопка.
 */
export function LoadStatePanel({
  title,
  description,
  buttonLabel,
  onButtonPress,
  mascotMood = "sad",
}: Props) {
  return (
    <View style={styles.wrap}>
      <MascotIllustration mood={mascotMood} />
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      <Pressable style={styles.button} onPress={onButtonPress} accessibilityRole="button">
        <Text style={styles.buttonLabel}>{buttonLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  title: {
    ...typography.heroTitle,
    fontSize: 18,
    lineHeight: 24,
    textAlign: "center",
    color: colors.textPrimary,
  },
  description: {
    ...typography.body,
    textAlign: "center",
    color: colors.textSecondary,
  },
  button: {
    alignSelf: "stretch",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  buttonLabel: {
    ...typography.bodyStrong,
    color: colors.onAccent,
    fontSize: 16,
  },
});
