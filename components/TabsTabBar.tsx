import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Calendar, Headphones, User } from 'lucide-react-native';
import { scaleHeight, scaleWidth, scaleFont } from '@/lib/responsive';
import { useBookingsCount } from '@/contexts/BookingsCountContext';

// Style glassmorphism : aligné sur (tabs)/_layout.tsx
const TAB_ACTIVE_BG = 'rgba(0, 0, 0, 0.06)';
const TAB_ICON_COLOR = '#1C1C1E';
const BADGE_BG = '#34C759';
const BADGE_TEXT = '#FFFFFF';

interface TabItem {
  name: string;
  label: string;
  icon: React.ComponentType<{ size: number; color: string; fill?: string; strokeWidth?: number }>;
  route: string;
}

const tabs: TabItem[] = [
  { name: 'index', label: 'Accueil', icon: Home, route: '/(tabs)' },
  { name: 'bookings', label: 'Réservations', icon: Calendar, route: '/(tabs)/bookings' },
  { name: 'customer-service', label: 'Service Client', icon: Headphones, route: '/(tabs)/customer-service' },
  { name: 'profile', label: 'Profil', icon: User, route: '/(tabs)/profile' },
];

export default function TabsTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const { confirmedCount } = useBookingsCount();

  const baseTabBarHeight = scaleHeight(56, 52, 60);
  const tabBarHeight = baseTabBarHeight + insets.bottom;
  const tabBarPaddingVertical = scaleHeight(6, 5, 8);
  const tabBarPaddingHorizontal = scaleWidth(10, 8, 12);
  const tabBarItemPaddingVertical = scaleHeight(4, 3, 6);
  const tabBarItemPaddingHorizontal = scaleWidth(4, 3, 6);
  const iconSize = 28;
  const badgeSize = scaleHeight(14, 12, 16);
  const badgeMinWidth = scaleWidth(14, 12, 16);

  const tabBarRadius = tabBarHeight / 2;
  const tabBarMarginBottom = scaleHeight(8, 6, 10);
  const tabBarWidthPx = screenWidth * 0.8;
  const horizontalMarginPx = screenWidth * 0.1;

  const getActiveTab = () => {
    if (!pathname) return null;
    const normalizedPath = pathname.toLowerCase();
    if (normalizedPath.includes('/bookings')) return 'bookings';
    if (normalizedPath.includes('/customer-service')) return 'customer-service';
    if (normalizedPath.includes('/profile')) return 'profile';
    if (
      normalizedPath === '/(tabs)' ||
      normalizedPath === '/(tabs)/' ||
      normalizedPath.endsWith('/index') ||
      normalizedPath.endsWith('/index/') ||
      normalizedPath.includes('/(tabs)/index') ||
      normalizedPath.includes('/(tabs)')
    ) {
      return 'index';
    }
    return null;
  };

  const activeTab = getActiveTab();

  const handleTabPress = (route: string) => {
    router.push(route as any);
  };

  const blurContainerStyle = {
    ...StyleSheet.absoluteFillObject,
    borderRadius: tabBarRadius,
    overflow: 'hidden' as const,
  };

  const tabBarBackground =
    Platform.OS === 'ios' ? (
      <View style={blurContainerStyle}>
        <BlurView
          intensity={90}
          tint="light"
          style={{ ...StyleSheet.absoluteFillObject, borderRadius: tabBarRadius }}
        />
      </View>
    ) : (
      <View style={[blurContainerStyle, { backgroundColor: 'rgba(255, 255, 255, 0.92)' }]} />
    );

  return (
    <View
      style={[
        styles.wrapper,
        {
          bottom: tabBarMarginBottom,
          paddingHorizontal: horizontalMarginPx,
        },
      ]}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.container,
          {
            width: tabBarWidthPx,
            height: tabBarHeight,
            paddingTop: tabBarPaddingVertical,
            paddingBottom: tabBarPaddingVertical + Math.min(insets.bottom * 0.6, 16),
            paddingHorizontal: tabBarPaddingHorizontal,
            borderRadius: tabBarRadius,
          },
        ]}
      >
        {tabBarBackground}
        <View style={styles.tabsRow}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.name;
            const showBadge = tab.name === 'bookings' && confirmedCount > 0;

            return (
              <TouchableOpacity
                key={tab.name}
                style={styles.tabItem}
                onPress={() => handleTabPress(tab.route)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.tabItemContent,
                    {
                      paddingVertical: tabBarItemPaddingVertical,
                      paddingHorizontal: tabBarItemPaddingHorizontal,
                      borderRadius: tabBarRadius,
                    },
                    isActive && { backgroundColor: TAB_ACTIVE_BG },
                  ]}
                >
                  <View style={{ position: 'relative' }}>
                    <Icon
                      size={iconSize}
                      color={TAB_ICON_COLOR}
                      fill={isActive ? TAB_ICON_COLOR : 'transparent'}
                      strokeWidth={2}
                    />
                    {showBadge && (
                      <View
                        style={[
                          styles.badge,
                          {
                            minWidth: badgeMinWidth,
                            height: badgeSize,
                            borderRadius: badgeSize / 2,
                          },
                        ]}
                      >
                        <Text style={styles.badgeText} numberOfLines={1}>
                          {confirmedCount > 99 ? '99+' : String(confirmedCount)}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={[styles.tabLabel, { fontSize: scaleFont(10, 9, 11) }]}
                    numberOfLines={1}
                  >
                    {tab.label}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    zIndex: 1000,
  },
  container: {
    position: 'relative',
    backgroundColor: 'transparent',
    justifyContent: 'center',
    overflow: 'hidden',
    elevation: 0,
    shadowOpacity: 0,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    flex: 1,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: scaleWidth(1, 0, 2),
  },
  tabItemContent: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  tabLabel: {
    fontWeight: '500',
    color: TAB_ICON_COLOR,
    marginTop: 2,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -6,
    backgroundColor: BADGE_BG,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: BADGE_TEXT,
    fontSize: scaleFont(9, 8, 10),
    fontWeight: '700',
  },
});
