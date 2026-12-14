import { useEffect, useState } from 'react';
import {
    Animated,
    StyleSheet,
    Text,
    useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ToastBannerProps = {
  message: string | null;
  durationMs?: number;
  onDismiss: () => void;
};

export function ToastBanner({
  message,
  durationMs = 2000,
  onDismiss,
}: ToastBannerProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWideWeb = width >= 768;

  const [opacity] = useState(() => new Animated.Value(0));
  const [translateOffset] = useState(() => new Animated.Value(12));

  useEffect(() => {
    if (!message) {
      opacity.setValue(0);
      translateOffset.setValue(12);
      return;
    }

    opacity.setValue(0);
    translateOffset.setValue(12);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(translateOffset, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(translateOffset, {
          toValue: 12,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          onDismiss();
        }
      });
    }, durationMs);

    return () => {
      clearTimeout(timer);
    };
  }, [message, durationMs, onDismiss, opacity, translateOffset]);

  if (!message) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        isWideWeb
          ? {
              top: Math.max(insets.top + 14, 20),
              right: 24,
              maxWidth: 320,
              opacity,
              transform: [{ translateY: translateOffset }],
            }
          : {
              bottom: Math.max(insets.bottom + 14, 20),
              left: 16,
              right: 16,
              maxWidth: 420,
              alignSelf: 'center',
              opacity,
              transform: [{ translateY: translateOffset }],
            },
      ]}
    >
      <Text style={styles.text} numberOfLines={2}>
        {message}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    zIndex: 999,
  },
  text: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});