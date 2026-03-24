import { Tabs } from 'expo-router';
import { BottomTabBar } from '@react-navigation/bottom-tabs';
import { User, Home, Calendar, Headphones } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  View,
  Text,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { scaleHeight, scaleWidth, scaleFont, getTabBarHeight } from '@/lib/responsive';
import { colors } from '@/lib/theme';
import { useBookingsCount } from '@/contexts/BookingsCountContext';

const TAB_ACTIVE_BG = colors.tabActiveBg;
const TAB_ICON_COLOR = colors.tabIcon;
const BADGE_BG = colors.successBadge;
const BADGE_TEXT = colors.white;

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const { confirmedCount } = useBookingsCount();

  // Dimensions tab bar : contenu centré verticalement, icônes plus grandes
  const baseTabBarHeight = scaleHeight(56, 52, 60);
  const tabBarHeight = baseTabBarHeight + insets.bottom;
  const tabBarPaddingVertical = scaleHeight(6, 5, 8);
  const tabBarPaddingHorizontal = scaleWidth(10, 8, 12);
  const tabBarItemPaddingVertical = scaleHeight(4, 3, 6);
  const tabBarItemPaddingHorizontal = scaleWidth(4, 3, 6);
  const iconSize = 28;
  const badgeSize = scaleHeight(14, 12, 16);
  const badgeMinWidth = scaleWidth(14, 12, 16);

  // Forme "pilule" : 80% largeur écran, 10% marge gauche/droite, centrée, flottante
  const tabBarRadius = tabBarHeight / 2;
  const tabBarMarginBottom = scaleHeight(8, 6, 10);
  const tabBarWidthPx = screenWidth * 0.8;
  const horizontalMarginPx = screenWidth * 0.1;

  const tabBarStyleBase = {
    position: 'relative' as const,
    width: tabBarWidthPx,
    backgroundColor: 'transparent',
    height: tabBarHeight,
    paddingTop: tabBarPaddingVertical,
    paddingBottom: tabBarPaddingVertical + Math.min(insets.bottom * 0.6, 16),
    paddingHorizontal: tabBarPaddingHorizontal,
    justifyContent: 'center' as const,
    marginHorizontal: 0,
    marginBottom: 0,
    borderTopWidth: 0,
    borderRadius: tabBarRadius,
    overflow: 'hidden' as const,
    elevation: 0,
    shadowOpacity: 0,
  };

  const blurContainerStyle = {
    ...StyleSheet.absoluteFillObject,
    borderRadius: tabBarRadius,
    overflow: 'hidden' as const,
  };

  const tabBarBackground = () =>
    Platform.OS === 'ios' ? (
      <View style={blurContainerStyle}>
        <BlurView
          intensity={90}
          tint="light"
          style={{
            ...StyleSheet.absoluteFillObject,
            borderRadius: tabBarRadius,
          }}
        />
      </View>
    ) : (
      <View
        style={[
          blurContainerStyle,
          { backgroundColor: 'rgba(255, 255, 255, 0.92)' },
        ]}
      />
    );

  // Android : marge minimale pour que la tab bar ne soit pas cachée par la barre de navigation système
  const tabBarBottomOffset = Platform.OS === 'android'
    ? Math.max(tabBarMarginBottom, scaleHeight(28, 24, 32))
    : tabBarMarginBottom;

  const CustomTabBar = (props: any) => {
    const isIndex = props.state?.routes[props.state?.index]?.name === 'index';
    if (isIndex) return null;
    return (
      <View
        style={{
          position: 'absolute',
          bottom: tabBarBottomOffset,
          left: 0,
          right: 0,
          flexDirection: 'row',
          justifyContent: 'center',
          paddingHorizontal: horizontalMarginPx,
        }}
        pointerEvents="box-none"
      >
        <View style={{ width: tabBarWidthPx }}>
          <BottomTabBar {...props} />
        </View>
      </View>
    );
  };

  return (
    <Tabs
      tabBar={CustomTabBar}
      screenOptions={({ route }) => ({
        headerShown: false,
        sceneStyle: { backgroundColor: 'transparent' },
        tabBarBackground: route.name === 'index' ? undefined : tabBarBackground,
        tabBarStyle: route.name === 'index'
          ? { ...tabBarStyleBase, display: 'none' as const }
          : tabBarStyleBase,
        tabBarActiveTintColor: TAB_ICON_COLOR,
        tabBarInactiveTintColor: TAB_ICON_COLOR,
        tabBarItemStyle: {
          flex: 1,
          paddingVertical: tabBarItemPaddingVertical,
          paddingHorizontal: tabBarItemPaddingHorizontal,
          borderRadius: tabBarRadius,
          marginHorizontal: scaleWidth(1, 0, 2),
          alignItems: 'center',
          justifyContent: 'center',
        },
        tabBarShowLabel: true,
        tabBarIconStyle: {
          marginBottom: 0,
          marginTop: 0,
        },
        tabBarLabelPosition: 'below-icon' as const,
        tabBarLabelStyle: {
          fontSize: scaleFont(10, 9, 11),
          fontWeight: '500',
          color: TAB_ICON_COLOR,
          marginTop: 2,
        },
        tabBarHideOnKeyboard: false,
        tabBarButton: (props) => (
          <TouchableOpacity
            {...(props as TouchableOpacityProps)}
            style={[
                props.style,
                {
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                },
              ]}
              activeOpacity={0.7}
            >
              <View
                style={[
                {
                  paddingVertical: tabBarItemPaddingVertical,
                  paddingHorizontal: tabBarItemPaddingHorizontal,
                  borderRadius: tabBarRadius,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flex: 1,
                  width: '100%',
                },
                props.accessibilityState?.selected && {
                  backgroundColor: TAB_ACTIVE_BG, // Légère surbrillance sur l'onglet actif
                },
              ]}
            >
              {props.children}
            </View>
          </TouchableOpacity>
        ),
      })}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarIcon: ({ focused }) => (
            <Home
              size={iconSize}
              color={TAB_ICON_COLOR}
              fill={focused ? TAB_ICON_COLOR : 'transparent'}
              strokeWidth={2}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: 'Réservations',
          tabBarIcon: ({ focused }) => (
            <View style={{ position: 'relative' }}>
              <Calendar
                size={iconSize}
                color={TAB_ICON_COLOR}
                fill={focused ? TAB_ICON_COLOR : 'transparent'}
                strokeWidth={2}
              />
              {confirmedCount > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -6,
                    minWidth: badgeMinWidth,
                    height: badgeSize,
                    borderRadius: badgeSize / 2,
                    backgroundColor: BADGE_BG,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                  }}
                >
                  <Text
                    style={{
                      color: BADGE_TEXT,
                      fontSize: scaleFont(9, 8, 10),
                      fontWeight: '700',
                    }}
                    numberOfLines={1}
                  >
                    {confirmedCount > 99 ? '99+' : String(confirmedCount)}
                  </Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="customer-service"
        options={{
          title: 'Service Client',
          tabBarIcon: ({ focused }) => (
            <Headphones
              size={iconSize}
              color={TAB_ICON_COLOR}
              fill={focused ? TAB_ICON_COLOR : 'transparent'}
              strokeWidth={2}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ focused }) => (
            <User
              size={iconSize}
              color={TAB_ICON_COLOR}
              fill={focused ? TAB_ICON_COLOR : 'transparent'}
              strokeWidth={2}
            />
          ),
        }}
      />
    </Tabs>
  );
}
