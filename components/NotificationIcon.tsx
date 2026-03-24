import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Bell } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useNotificationsCount } from '@/contexts/NotificationsCountContext';
import { useAuth } from '@/hooks/useAuth';
import { scaleFont, scaleHeight, scaleWidth } from '@/lib/responsive';

// Couleur verte de la charte
const NOTIFICATION_ICON_COLOR = '#0D5D2E';
const BADGE_BG_GREEN = '#0D5D2E';
const BADGE_TEXT_WHITE = '#FFFFFF';

interface NotificationIconProps {
  size?: number;
  showBadge?: boolean;
  /** Couleur de l'icône (défaut: vert charte). Ex: '#FFFFFF' pour la page d'accueil */
  color?: string;
}

export default function NotificationIcon({ size = 24, showBadge = true, color: colorProp }: NotificationIconProps) {
  const iconColor = colorProp ?? NOTIFICATION_ICON_COLOR;
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { unreadCount, loading, error } = useNotificationsCount();

  const handlePress = () => {
    if (!isAuthenticated) return;
    try {
      router.push('/notifications' as any);
    } catch (e) {
      console.warn('[NotificationIcon] Navigation error:', e);
    }
  };

  const badgeSize = scaleHeight(14, 12, 16);
  const badgeMinWidth = scaleWidth(14, 12, 16);
  const badgeTop = -scaleHeight(4, 3, 5);
  const badgeRight = -scaleWidth(6, 5, 8);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={styles.container}
      activeOpacity={0.7}
      accessibilityLabel="Notifications"
      accessibilityRole="button"
    >
      <View style={styles.iconContainer}>
        <Bell size={size} color={iconColor} fill={iconColor} strokeWidth={2} />
        {showBadge && (
          <>
            {loading && unreadCount === 0 && !error && (
              <View style={[styles.badge, styles.badgeLoader, { top: badgeTop, right: badgeRight, width: badgeSize, height: badgeSize, borderRadius: badgeSize / 2 }]}>
                <ActivityIndicator size="small" color={BADGE_TEXT_WHITE} />
              </View>
            )}
            {!loading && unreadCount > 0 && (
              <View
                style={[
                  styles.badge,
                  {
                    top: badgeTop,
                    right: badgeRight,
                    minWidth: badgeMinWidth,
                    height: badgeSize,
                    borderRadius: badgeSize / 2,
                  },
                ]}
              >
                <Text style={styles.badgeText} numberOfLines={1}>
                  {unreadCount > 99 ? '99+' : String(unreadCount)}
                </Text>
              </View>
            )}
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: scaleWidth(8),
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    backgroundColor: BADGE_BG_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeLoader: {
    paddingHorizontal: 0,
  },
  badgeText: {
    color: BADGE_TEXT_WHITE,
    fontSize: scaleFont(10, 9, 11),
    fontWeight: '700',
  },
});
