import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Linking,
  Platform,
  Image,
} from 'react-native';
import {
  MessageCircle,
  Phone,
  Mail,
  HelpCircle,
  FileText,
  Clock,
} from 'lucide-react-native';
import { scaleHeight, scaleWidth, scaleFont, getTabBarBottomPadding } from '@/lib/responsive';
import { colors, spacing, typography, radii, shadows } from '@/lib/theme';
import BlurSurface from '@/components/BlurSurface';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import NotificationIcon from '@/components/NotificationIcon';
export default function CustomerServiceScreen() {
  const insets = useSafeAreaInsets();
  const tabBarBottomPadding = getTabBarBottomPadding(insets.bottom);
  const [message, setMessage] = useState('');
  const [subject, setSubject] = useState('');

  const phoneNumber = '+225 01 73 87 37 21';
  const emailContact = 'info@next.ci';
  const phoneNumberRaw = '+2250173873721';

  const handleCall = () => {
    Linking.openURL(`tel:${phoneNumberRaw}`).catch(() => {
      Alert.alert('Erreur', 'Impossible d\'ouvrir l\'application téléphone');
    });
  };

  const handleEmail = () => {
    const emailUrl = `mailto:${emailContact}?subject=${encodeURIComponent(subject || 'Demande de support')}&body=${encodeURIComponent(message || '')}`;
    Linking.openURL(emailUrl).catch(() => {
      Alert.alert('Erreur', 'Impossible d\'ouvrir l\'application email');
    });
  };

  const handleWhatsApp = () => {
    const whatsappUrl = `https://wa.me/${phoneNumberRaw.replace(/[^0-9]/g, '')}`;
    Linking.openURL(whatsappUrl).catch(() => {
      Alert.alert('Erreur', 'Impossible d\'ouvrir WhatsApp');
    });
  };

  const handleSubmitSupport = () => {
    if (!subject.trim() || !message.trim()) {
      Alert.alert('Information manquante', 'Veuillez remplir tous les champs');
      return;
    }
    handleEmail();
    Alert.alert('Succès', 'Votre demande a été envoyée. Nous vous répondrons dans les plus brefs délais.');
    setSubject('');
    setMessage('');
  };

  const supportOptions = [
    {
      id: 'phone',
      title: 'Appeler',
      description: 'Parler directement avec notre équipe',
      icon: Phone,
      color: '#0D5D2E',
      onPress: handleCall,
    },
    {
      id: 'whatsapp',
      title: 'WhatsApp',
      description: 'Chat instantané',
      icon: MessageCircle,
      color: '#25D366',
      onPress: handleWhatsApp,
    },
    {
      id: 'email',
      title: 'Email',
      description: emailContact,
      icon: Mail,
      color: '#0D5D2E',
      onPress: handleEmail,
    },
  ];

  const faqItems = [
    {
      question: 'Comment réserver un véhicule ?',
      answer: 'Sélectionnez votre point de départ et destination, puis choisissez un véhicule disponible.',
    },
    {
      question: 'Quels sont les modes de paiement acceptés ?',
      answer: 'Nous acceptons les paiements en espèces, par carte bancaire et mobile money.',
    },
    {
      question: 'Puis-je annuler une réservation ?',
      answer: 'Oui, vous pouvez annuler votre réservation jusqu\'à 24h avant le début de la location.',
    },
    {
      question: 'Que faire en cas de problème avec le véhicule ?',
      answer: `Contactez immédiatement notre service client au ${phoneNumber}.`,
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <BlurSurface
        intensity={80}
        tint="light"
        style={styles.headerBlur}
        androidBackground={colors.background}
      >
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerRight}>
              <NotificationIcon size={24} />
            </View>
          </View>
          <Image
            source={require('@/assets/images/next.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <Text style={styles.headerTitle}>Service Client</Text>
          <Text style={styles.headerSubtitle}>Nous sommes là pour vous aider</Text>
        </View>
      </BlurSurface>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarBottomPadding + scaleHeight(40) }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contactez-nous</Text>
          <View style={styles.contactOptions}>
            {supportOptions.map((option) => {
              const Icon = option.icon;
              return (
                <TouchableOpacity
                  key={option.id}
                  style={styles.contactOption}
                  onPress={option.onPress}
                  activeOpacity={0.7}
                >
                  <BlurSurface
                    intensity={80}
                    tint="light"
                    style={styles.contactOptionBlur}
                    androidBackground={colors.primary}
                  >
                    <View style={styles.contactIconContainer}>
                      <Icon size={24} color={colors.white} strokeWidth={2} />
                    </View>
                    <Text style={styles.contactOptionTitle}>{option.title}</Text>
                    <Text style={styles.contactOptionDescription}>{option.description}</Text>
                  </BlurSurface>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Envoyer un message</Text>
          <BlurSurface
            intensity={80}
            tint="light"
            style={styles.formCardBlur}
            androidBackground={colors.primary}
          >
            <View style={styles.formCardContent}>
              <View style={styles.inputGroup}>
                <Text style={styles.formCardLabel}>Sujet</Text>
                <TextInput
                  style={styles.formCardInput}
                  placeholder="Ex: Problème avec ma réservation"
                  placeholderTextColor={colors.textSecondary}
                  value={subject}
                  onChangeText={setSubject}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.formCardLabel}>Message</Text>
                <TextInput
                  style={[styles.formCardInput, styles.textArea]}
                  placeholder="Décrivez votre demande..."
                  placeholderTextColor={colors.textSecondary}
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  numberOfLines={5}
                  textAlignVertical="top"
                />
              </View>
              <TouchableOpacity
                style={styles.sendButton}
                onPress={handleSubmitSupport}
                activeOpacity={0.8}
              >
                <Text style={styles.sendButtonText}>Envoyer</Text>
              </TouchableOpacity>
            </View>
          </BlurSurface>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <HelpCircle size={20} color={colors.primary} strokeWidth={2} />
            <Text style={styles.sectionTitle}>Questions fréquentes</Text>
          </View>
          {faqItems.map((item, index) => (
            <BlurSurface
              key={index}
              intensity={60}
              tint="light"
              style={styles.faqItemBlur}
              androidBackground={colors.primary}
            >
              <View style={styles.faqItemContent}>
                <View style={styles.faqQuestion}>
                  <FileText size={16} color={colors.white} strokeWidth={2} />
                  <Text style={styles.faqQuestionText}>{item.question}</Text>
                </View>
                <Text style={styles.faqAnswer}>{item.answer}</Text>
              </View>
            </BlurSurface>
          ))}
        </View>

        <View style={styles.section}>
          <BlurSurface
            intensity={80}
            tint="light"
            style={styles.hoursCardBlur}
            androidBackground={colors.primary}
          >
            <View style={styles.hoursCardContent}>
              <View style={styles.hoursHeader}>
                <Clock size={20} color={colors.white} strokeWidth={2} />
                <Text style={styles.hoursTitle}>Horaires d'ouverture</Text>
              </View>
              <View style={styles.hoursContent}>
                <View style={styles.hoursRow}>
                  <Text style={styles.hoursDay}>Lundi - Vendredi</Text>
                  <Text style={styles.hoursTime}>8h00 - 20h00</Text>
                </View>
                <View style={styles.hoursRow}>
                  <Text style={styles.hoursDay}>Samedi</Text>
                  <Text style={styles.hoursTime}>9h00 - 18h00</Text>
                </View>
                <View style={styles.hoursRow}>
                  <Text style={styles.hoursDay}>Dimanche</Text>
                  <Text style={styles.hoursTime}>10h00 - 16h00</Text>
                </View>
              </View>
            </View>
          </BlurSurface>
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
  headerBlur: {
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(16),
    paddingBottom: scaleHeight(8),
  },
  headerAndroid: {
    backgroundColor: colors.background,
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(16),
    paddingBottom: scaleHeight(16),
  },
  header: {
    alignItems: 'center',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: scaleHeight(0),
  },
  headerRight: {
    marginTop: scaleHeight(0),
  },
  headerLogo: {
    width: scaleWidth(120),
    height: scaleWidth(120),
    marginBottom: scaleHeight(-9),
    alignSelf: 'center',
  },
  headerTitle: {
    fontSize: typography.titleLarge,
    fontWeight: '700',
    color: colors.text,
    marginBottom: scaleHeight(0),
    marginTop: scaleHeight(-5),
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '500',
    marginTop: scaleHeight(2),
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(20),
    paddingBottom: scaleHeight(20),
  },
  section: {
    marginBottom: scaleHeight(24),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(8),
    marginBottom: scaleHeight(16),
  },
  sectionTitle: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.text,
    marginBottom: scaleHeight(16),
  },
  contactOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
    gap: scaleWidth(12),
    marginBottom: scaleHeight(8),
  },
  contactOption: {
    flex: 1,
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: Platform.OS === 'ios' ? 'transparent' : colors.primary,
    minHeight: scaleHeight(120),
    justifyContent: 'center',
    ...shadows.subtle,
  },
  contactOptionBlur: {
    padding: scaleWidth(16),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.xl,
    minHeight: scaleHeight(120),
    flex: 1,
    ...shadows.subtle,
  },
  contactOptionContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: scaleWidth(16),
    minHeight: scaleHeight(120),
  },
  contactIconContainer: {
    width: scaleWidth(48),
    height: scaleWidth(48),
    borderRadius: scaleWidth(24),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: scaleHeight(8),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    ...shadows.subtle,
  },
  contactOptionTitle: {
    fontSize: typography.bodySmall,
    fontWeight: '700',
    color: colors.white,
    marginBottom: scaleHeight(4),
    textAlign: 'center',
  },
  contactOptionDescription: {
    fontSize: typography.captionSmall,
    color: colors.white,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    padding: scaleWidth(20),
    ...shadows.card,
  },
  formCardBlur: {
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    overflow: 'hidden',
    ...shadows.card,
  },
  formCardContent: {
    padding: scaleWidth(20),
  },
  inputGroup: {
    marginBottom: scaleHeight(16),
  },
  formCardLabel: {
    fontSize: typography.bodySmall,
    fontWeight: '600',
    color: colors.white,
    marginBottom: scaleHeight(8),
  },
  formCardInput: {
    backgroundColor: colors.backgroundCard,
    borderRadius: radii.sm,
    paddingHorizontal: scaleWidth(16),
    paddingVertical: scaleHeight(12),
    fontSize: typography.body,
    color: colors.text,
    ...shadows.subtle,
  },
  label: {
    fontSize: typography.bodySmall,
    fontWeight: '600',
    color: colors.text,
    marginBottom: scaleHeight(8),
  },
  input: {
    backgroundColor: colors.backgroundCardAlt,
    borderRadius: radii.sm,
    paddingHorizontal: scaleWidth(16),
    paddingVertical: scaleHeight(12),
    fontSize: typography.body,
    color: colors.text,
    ...shadows.subtle,
  },
  textArea: {
    minHeight: scaleHeight(120),
    paddingTop: scaleHeight(12),
  },
  sendButton: {
    backgroundColor: colors.backgroundCardAlt,
    borderRadius: radii.sm,
    paddingVertical: scaleHeight(16),
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  sendButtonText: {
    fontSize: typography.body,
    fontWeight: '600',
    color: colors.primary,
  },
  faqItem: {
    backgroundColor: colors.primary,
    borderRadius: radii.sm,
    padding: scaleWidth(16),
    marginBottom: scaleHeight(12),
    ...shadows.card,
  },
  faqItemBlur: {
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    marginBottom: scaleHeight(12),
    overflow: 'hidden',
    ...shadows.card,
  },
  faqItemContent: {
    padding: scaleWidth(16),
  },
  faqQuestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(8),
    marginBottom: scaleHeight(8),
  },
  faqQuestionText: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.white,
    flex: 1,
  },
  faqAnswer: {
    fontSize: typography.bodySmall,
    color: colors.white,
    lineHeight: scaleHeight(20),
  },
  hoursCard: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    padding: scaleWidth(20),
    ...shadows.card,
  },
  hoursCardBlur: {
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    overflow: 'hidden',
    ...shadows.card,
  },
  hoursCardContent: {
    padding: scaleWidth(20),
  },
  hoursHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(8),
    marginBottom: scaleHeight(16),
  },
  hoursTitle: {
    fontSize: typography.titleSmall,
    fontWeight: '700',
    color: colors.white,
  },
  hoursContent: {
    gap: scaleHeight(12),
  },
  hoursRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hoursDay: {
    fontSize: typography.bodySmall,
    fontWeight: '600',
    color: colors.white,
  },
  hoursTime: {
    fontSize: typography.bodySmall,
    color: colors.white,
    fontWeight: '600',
  },
});
