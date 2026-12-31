import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { setDialogPresenter, type DialogRequest } from '@/utils/dialog';

import { Button } from './Button';

/** 창이 다 닫힌 뒤에 다음 일을 해야 iOS에서 화면 이동이 무시되지 않는다. */
const CLOSE_MS = 280;

/** notify()와 confirmDestructive()가 띄우는 창. 앱 맨 위에 하나만 둔다. */
export function DialogHost() {
  const { t } = useTranslation();
  const [queue, setQueue] = useState<DialogRequest[]>([]);
  const [visible, setVisible] = useState(true);
  const current = queue[0];

  useEffect(() => {
    setDialogPresenter((request) => setQueue((q) => [...q, request]));
    return () => setDialogPresenter(null);
  }, []);

  const close = (after?: () => void) => {
    if (!current || !visible) return;
    setVisible(false);
    setTimeout(() => {
      setQueue((q) => q.slice(1));
      setVisible(true);
      after?.();
    }, CLOSE_MS);
  };

  return (
    <Modal
      transparent
      statusBarTranslucent
      animationType="fade"
      visible={!!current && visible}
      onRequestClose={() => close()}
    >
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal style={styles.card}>
          {current && (
            <>
              <Text accessibilityRole="header" style={styles.title}>
                {current.title}
              </Text>
              {current.message && <Text style={styles.message}>{current.message}</Text>}
              <View style={styles.buttons}>
                {current.confirm ? (
                  <>
                    <Button label={current.confirm.label} onPress={() => close(current.confirm?.onConfirm)} />
                    <Button variant="secondary" label={current.confirm.cancelLabel} onPress={() => close()} />
                  </>
                ) : (
                  <Button label={t('common.ok')} onPress={() => close()} />
                )}
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: 'rgba(23,25,31,0.5)',
  },
  card: { width: '100%', maxWidth: 380, padding: 22, borderRadius: 24, backgroundColor: colors.background },
  title: { fontSize: 18, lineHeight: 26, fontWeight: '700', color: colors.text },
  message: { marginTop: 6, fontSize: 15, lineHeight: 22, color: colors.textMuted },
  buttons: { marginTop: 18, gap: 8 },
});
