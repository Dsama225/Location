import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { User, Mail, Phone, Edit2, Save, X, Bell } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabaseClient';
import { getUserProfile, signOut } from '@/lib/auth';
import Button from '@/components/Button';
import NotificationIcon from '@/components/NotificationIcon';
import BlurSurface from '@/components/BlurSurface';
import { colors, spacing, typography, radii, shadows } from '@/lib/theme';
import { getTabBarBottomPadding } from '@/lib/responsive';
import { Database } from '@/types/database';
import { useNotificationsCount } from '@/contexts/NotificationsCountContext';

type Profile = Database['public']['Tables']['profiles']['Row'];
type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState('');
  
  // États pour l'édition
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  
  // Notifications
  const { unreadCount } = useNotificationsCount();
  
  // Padding bottom pour éviter le chevauchement avec la TabBar
  const tabBarBottomPadding = getTabBarBottomPadding(insets.bottom);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);

      // Récupérer le profil utilisateur via la fonction d'authentification
      const { profile, error } = await getUserProfile();

      if (error) {
        // Si l'utilisateur n'est pas connecté, rediriger vers la connexion
        if (error.message?.includes('Aucun utilisateur connecté')) {
          router.replace('/auth/login');
          return;
        }
        
        console.error('Erreur lors du chargement du profil:', error);
        Alert.alert('Erreur', 'Impossible de charger le profil');
        return;
      }

      if (!profile) {
        Alert.alert('Erreur', 'Profil non trouvé');
        router.replace('/auth/login');
        return;
      }

      // Récupérer l'email depuis l'utilisateur authentifié
      const { data: { user } } = await supabase.auth.getUser();
      setEmail(user?.email || '');

      // Mettre à jour les états avec les données du profil
      setProfile(profile);
      setEditFullName(profile.full_name);
      setEditPhone(profile.phone || '');
    } catch (error) {
      console.error('Erreur inattendue lors du chargement du profil:', error);
      Alert.alert('Erreur', 'Une erreur inattendue est survenue');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!editFullName.trim()) {
      Alert.alert('Erreur', 'Le nom complet est obligatoire');
      return;
    }

    try {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) return;

      const { error } = await supabase
        .from('profiles')
        // @ts-ignore - Supabase type inference limitation with update method
        .update({
          full_name: editFullName.trim(),
          phone: editPhone.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) throw error;

      setProfile({
        ...profile!,
        full_name: editFullName.trim(),
        phone: editPhone.trim() || null,
      });
      
      setEditing(false);
      Alert.alert('Succès', 'Profil mis à jour avec succès');
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Erreur', 'Impossible de sauvegarder les modifications');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditFullName(profile?.full_name || '');
    setEditPhone(profile?.phone || '');
    setEditing(false);
  };

  const handleLogout = async () => {
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await signOut();
              if (error) {
                console.error('Erreur lors de la déconnexion:', error);
                Alert.alert('Erreur', 'Impossible de se déconnecter');
                return;
              }
              router.replace('/auth/login');
            } catch (error) {
              console.error('Erreur inattendue lors de la déconnexion:', error);
              Alert.alert('Erreur', 'Une erreur inattendue est survenue');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Chargement du profil...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, Platform.OS === 'android' && { paddingBottom: tabBarBottomPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <BlurSurface
          intensity={80}
          tint="light"
          style={styles.headerBlur}
          androidBackground={colors.background}
        >
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Mon Profil</Text>
            <View style={styles.headerActions}>
              <NotificationIcon size={24} />
              {!editing && (
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => setEditing(true)}
                  activeOpacity={0.7}
                >
                  <Edit2 size={20} color={colors.primary} strokeWidth={2} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </BlurSurface>

        <BlurSurface
          intensity={80}
          tint="light"
          style={styles.avatarContainerBlur}
          androidBackground={colors.background}
        >
          <View style={styles.avatarContainerContent}>
            <View style={styles.avatarCircle}>
              <User size={48} color={colors.white} strokeWidth={2} />
            </View>
            <Text style={styles.userName}>{profile?.full_name || 'Utilisateur'}</Text>
          </View>
        </BlurSurface>

        <BlurSurface
          intensity={80}
          tint="light"
          style={styles.cardBlur}
          androidBackground={colors.backgroundCard}
        >
          <View style={styles.cardContent}>
            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>Informations personnelles</Text>

              <View style={styles.infoItem}>
                <View style={styles.infoIconContainer}>
                  <User size={20} color={colors.primary} strokeWidth={2} />
                </View>
                {editing ? (
                  <View style={styles.editInputContainer}>
                    <Text style={styles.infoLabel}>Nom complet</Text>
                    <TextInput
                      style={styles.editInput}
                      value={editFullName}
                      onChangeText={setEditFullName}
                      placeholder="Entrez votre nom complet"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                ) : (
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Nom complet</Text>
                    <Text style={styles.infoValue}>{profile?.full_name}</Text>
                  </View>
                )}
              </View>

              <View style={styles.divider} />

              <View style={styles.infoItem}>
                <View style={styles.infoIconContainer}>
                  <Mail size={20} color={colors.primary} strokeWidth={2} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Email</Text>
                  <Text style={styles.infoValue}>{email}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.infoItem}>
                <View style={styles.infoIconContainer}>
                  <Phone size={20} color={colors.primary} strokeWidth={2} />
                </View>
                {editing ? (
                  <View style={styles.editInputContainer}>
                    <Text style={styles.infoLabel}>Téléphone</Text>
                    <TextInput
                      style={styles.editInput}
                      value={editPhone}
                      onChangeText={setEditPhone}
                      placeholder="Entrez votre numéro"
                      keyboardType="phone-pad"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                ) : (
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Téléphone</Text>
                    <Text style={styles.infoValue}>
                      {profile?.phone || 'Non renseigné'}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </BlurSurface>

        {editing && (
          <View style={styles.editActions}>
            <BlurSurface
              intensity={60}
              tint="light"
              style={styles.cancelButtonBlur}
              androidBackground="rgba(13, 93, 46, 0.05)"
            >
              <TouchableOpacity
                style={styles.cancelButtonTouchable}
                onPress={handleCancel}
                disabled={saving}
                activeOpacity={0.7}
              >
                <X size={20} color={colors.error} strokeWidth={2} />
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
            </BlurSurface>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.7}
            >
              {saving ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <>
                  <Save size={20} color={colors.white} strokeWidth={2} />
                  <Text style={styles.saveButtonText}>Sauvegarder</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.notificationsContainer}>
          <TouchableOpacity
            style={styles.notificationsButton}
            onPress={() => router.push('/notifications')}
            activeOpacity={0.7}
          >
            <View style={styles.notificationsButtonContent}>
              <Bell size={20} color={colors.primary} strokeWidth={2} />
              <Text style={styles.notificationsButtonText}>Notifications</Text>
              {unreadCount > 0 && (
                <View style={styles.notificationsBadge}>
                  <Text style={styles.notificationsBadgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.logoutContainer}>
          <View style={styles.logoutButtonWrapper}>
            <Button
              title="Se déconnecter"
              onPress={handleLogout}
              variant="outline"
              fullWidth
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {},
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gapLg,
  },
  loadingText: {
    fontSize: typography.body,
    color: colors.textSecondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.headerPaddingTop,
    paddingBottom: spacing.headerPaddingBottom,
  },
  headerBlur: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.headerPaddingTop,
    paddingBottom: spacing.headerPaddingBottom,
  },
  headerAndroid: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.headerPaddingTop,
    paddingBottom: spacing.headerPaddingBottom,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gapMd,
  },
  headerTitle: {
    fontSize: typography.titleLarge,
    fontWeight: '700',
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'sans-serif',
    }),
    color: colors.text,
    letterSpacing: -0.5,
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarContainer: {
    alignItems: 'center',
    paddingVertical: spacing.gapXl,
    backgroundColor: Platform.OS === 'ios' ? 'transparent' : colors.background,
    marginBottom: spacing.gapLg,
  },
  avatarContainerBlur: {
    backgroundColor: colors.background,
    marginBottom: spacing.gapLg,
    overflow: 'hidden',
  },
  avatarContainerContent: {
    alignItems: 'center',
    paddingVertical: spacing.gapXl,
  },
  avatarCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.gapLg,
  },
  userName: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.text,
  },
  card: {
    marginHorizontal: spacing.gapLg,
    backgroundColor: colors.backgroundCard,
    borderRadius: radii.md,
    padding: spacing.screenPadding,
    ...shadows.card,
  },
  cardBlur: {
    marginHorizontal: spacing.gapLg,
    borderRadius: radii.md,
    backgroundColor: colors.backgroundCard,
    overflow: 'hidden',
  },
  cardContent: {
    padding: spacing.screenPadding,
  },
  infoSection: {
    gap: 0,
  },
  sectionTitle: {
    fontSize: typography.titleSmall,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.screenPadding,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.gapMd,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.gapLg,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.gapXs,
  },
  infoValue: {
    fontSize: typography.body,
    color: colors.text,
    fontWeight: '500',
  },
  editInputContainer: {
    flex: 1,
  },
  editInput: {
    fontSize: typography.body,
    color: colors.text,
    fontWeight: '500',
    paddingVertical: spacing.gapXs,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.primary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.gapSm,
  },
  editActions: {
    flexDirection: 'row',
    gap: spacing.gapMd,
    marginTop: spacing.gapXl,
  },
  cancelButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gapSm,
    paddingVertical: 14,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(13, 93, 46, 0.05)',
  },
  cancelButtonBlur: {
    flex: 1,
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  cancelButtonTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gapSm,
    paddingVertical: 14,
  },
  cancelButtonText: {
    fontSize: typography.body,
    fontWeight: '600',
    color: colors.error,
  },
  saveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gapSm,
    paddingVertical: 14,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
  },
  saveButtonText: {
    fontSize: typography.body,
    fontWeight: '600',
    color: colors.white,
  },
  logoutButtonWrapper: {
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  logoutContainer: {
    marginTop: spacing.gapXl,
    marginHorizontal: spacing.gapLg,
  },
  notificationsContainer: {
    marginTop: spacing.gapXl,
    marginHorizontal: spacing.gapLg,
  },
  notificationsButton: {
    backgroundColor: colors.backgroundCard,
    borderRadius: radii.sm,
    padding: spacing.gapLg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  notificationsButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gapMd,
  },
  notificationsButtonText: {
    flex: 1,
    fontSize: typography.body,
    fontWeight: '500',
    color: colors.text,
  },
  notificationsBadge: {
    backgroundColor: colors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationsBadgeText: {
    color: colors.white,
    fontSize: typography.caption,
    fontWeight: '600',
  },
});
