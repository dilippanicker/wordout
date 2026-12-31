import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from 'expo-router';

interface Props {
  options: { label: string; run: () => void }[];
  visible: boolean;
  onClose: () => void;
}

// Long-press ↺ menu in Practice. A Modal because Android's Alert holds only three buttons.
export function PracticeResetMenu({ options, visible, onClose }: Props) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <View style={[styles.box, { backgroundColor: colors.card }]}>
          {options.map(({ label, run }, i) => (
            <Pressable
              key={label}
              style={[styles.option, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }]}
              onPress={() => { onClose(); run(); }}
            >
              <Text style={[styles.label, { color: label === 'Cancel' ? '#878a8c' : colors.text }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' },
  box: { width: '80%', maxWidth: 320, borderRadius: 12 },
  option: { paddingVertical: 16, alignItems: 'center' },
  label: { fontSize: 15, fontWeight: '600' },
});
