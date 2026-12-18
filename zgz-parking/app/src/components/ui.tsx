import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTheme } from './theme';

type Variant = 'primary' | 'dark' | 'ghost' | 'orange';

export function Button({ title, onPress, variant = 'primary', disabled, loading, style }: {
  title: string; onPress: () => void; variant?: Variant; disabled?: boolean; loading?: boolean; style?: ViewStyle;
}) {
  const t = useTheme();
  const bg = { primary: t.blue, dark: t.ink, ghost: t.bg, orange: t.orange }[variant];
  const fg = variant === 'ghost' ? t.ink : variant === 'dark' ? t.card : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress(); }}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 }, style]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnTxt, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[s.chip, { borderColor: selected ? t.ink : t.line, backgroundColor: selected ? t.ink : 'transparent' }]}
    >
      <Text style={{ color: selected ? t.card : t.ink, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <View style={[s.seg, { backgroundColor: t.bg }]}>
      {options.map((o) => (
        <Pressable
          key={o.value}
          accessibilityRole="button"
          accessibilityState={{ selected: o.value === value }}
          onPress={() => onChange(o.value)}
          style={[s.segBtn, o.value === value && { backgroundColor: t.card }]}
        >
          <Text style={{ color: t.ink, fontWeight: '600', textAlign: 'center' }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Tag({ label, color, bg }: { label: string; color: string; bg: string }) {
  return <Text style={[s.tag, { color, backgroundColor: bg }]}>{label}</Text>;
}

export function Plate({ plate }: { plate: string }) {
  const t = useTheme();
  return <Text style={[s.plate, { borderColor: t.ink, color: t.ink }]}>{plate || 'SIN MATRÍCULA'}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[s.card, { backgroundColor: t.card, borderColor: t.line }, style]}>{children}</View>;
}

export const s = StyleSheet.create({
  btn: { minHeight: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  btnTxt: { fontSize: 17, fontWeight: '700' },
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 99, borderWidth: 1, justifyContent: 'center' },
  seg: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  segBtn: { flex: 1, minHeight: 44, borderRadius: 11, justifyContent: 'center', paddingHorizontal: 6 },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99, fontSize: 13, fontWeight: '600', overflow: 'hidden' },
  plate: { borderWidth: 2, borderLeftWidth: 8, borderLeftColor: '#1546e8', borderRadius: 6, paddingHorizontal: 6, fontWeight: '800', letterSpacing: 1, fontSize: 13, alignSelf: 'flex-start' },
  card: { borderRadius: 18, borderWidth: 1, padding: 14 },
});
