import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Platform,
  Animated,
  useWindowDimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import {
  CheckCircle,
  Calendar,
  MapPin,
  Clock,
  Users,
  X,
  Ticket,
} from 'lucide-react-native';
import { Booking } from '@/services/bookingService';
import { scaleWidth, scaleHeight, scaleFont } from '@/lib/responsive';

interface BookingConfirmationModalProps {
  visible: boolean;
  onClose: () => void;
  booking: Booking | null;
  onViewBookings?: () => void;
  onGoHome?: () => void;
}

export default function BookingConfirmationModal({
  visible,
  onClose,
  booking,
  onViewBookings,
  onGoHome,
}: BookingConfirmationModalProps) {
  const { height: windowHeight } = useWindowDimensions();
  const modalHeight = windowHeight * 0.88;
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(50)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
    }
  }, [visible]);

  function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function extractPrice(price: any): number {
    if (typeof price === 'number') {
      return price;
    }
    if (typeof price === 'object' && price !== null) {
      return price.total || price.final || price.base || price.subtotal || price.value || 0;
    }
    return Number(price || 0);
  }

  if (!booking) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View
        style={[
          styles.overlay,
          {
            opacity: fadeAnim,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.overlayTouchable}
          activeOpacity={1}
          onPress={onClose}
        />
        <Animated.View
          style={[
            styles.modalContainer,
            { height: modalHeight, transform: [{ translateY: slideAnim }] },
          ]}
        >
          {Platform.OS === 'ios' ? (
            <BlurView intensity={80} tint="light" style={styles.modalBlur}>
              <View style={styles.content}>
                <ScrollView
                  style={styles.scrollArea}
                  contentContainerStyle={styles.scrollContent}
                  showsVerticalScrollIndicator={true}
                  bounces={false}
                >
                  {/* Header avec icône de succès */}
                  <View style={styles.header}>
                    <View style={styles.successIconContainer}>
                      <CheckCircle size={scaleFont(48)} color="#0D5D2E" strokeWidth={2} />
                    </View>
                    <Text style={styles.successTitle}>Réservation confirmée !</Text>
                    <Text style={styles.successSubtitle}>
                      Votre réservation a été créée avec succès
                    </Text>
                  </View>

                  {/* Ticket design avec effet de perforation */}
                  <View style={styles.ticketContainer}>
                    <View style={styles.ticketTop}>
                      <View style={styles.ticketHeader}>
                        <Ticket size={scaleFont(22)} color="#0D5D2E" />
                        <Text style={styles.ticketTitle}>Ticket de réservation</Text>
                      </View>
                      <View style={styles.referenceContainer}>
                        <Text style={styles.referenceLabel}>Référence</Text>
                        <Text style={styles.referenceValue}>
                          #{booking.id.substring(0, 8).toUpperCase()}
                        </Text>
                      </View>
                      {booking.booking_type === 'navette' && (
                        <View style={styles.referenceContainer}>
                          <Text style={styles.referenceLabel}>Type de réservation</Text>
                          <Text style={styles.navetteTypeValue}>NAVETTE</Text>
                        </View>
                      )}
                      <View style={styles.statusContainer}>
                        <View style={styles.statusBadge}>
                          <Text style={styles.statusText}>En attente de confirmation</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.perforationLine}>
                      {Array.from({ length: 20 }).map((_, i) => (
                        <View key={i} style={styles.perforationDot} />
                      ))}
                    </View>

                    <View style={styles.ticketBottom}>
                      <View style={styles.ticketContent}>
                        {booking.vehicles && (
                          <View style={styles.infoSection}>
                            <Text style={styles.sectionTitle}>Véhicule</Text>
                            <Text style={styles.infoValue}>
                              {booking.vehicles.make} {booking.vehicles.model}
                            </Text>
                            {booking.vehicles.license_plate && (
                              <Text style={styles.infoSubValue}>
                                Plaque: {booking.vehicles.license_plate}
                              </Text>
                            )}
                          </View>
                        )}

                        <View style={styles.infoSection}>
                          <Text style={styles.sectionTitle}>Détails</Text>
                          <View style={styles.detailRow}>
                            <Calendar size={18} color="#8E8E93" />
                            <View style={styles.detailContent}>
                              <Text style={styles.detailLabel}>Date et heure</Text>
                              <Text style={styles.detailValue}>
                                {formatDate(booking.booking_date)}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.detailRow}>
                            <Clock size={18} color="#8E8E93" />
                            <View style={styles.detailContent}>
                              <Text style={styles.detailLabel}>Durée</Text>
                              <Text style={styles.detailValue}>
                                {booking.duration_hours}h
                                {booking.rental_mode === 'period' ? ' (Journalier)' : ' (Forfait)'}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.detailRow}>
                            <Users size={18} color="#8E8E93" />
                            <View style={styles.detailContent}>
                              <Text style={styles.detailLabel}>Passagers</Text>
                              <Text style={styles.detailValue}>
                                {booking.passenger_count} passager{booking.passenger_count > 1 ? 's' : ''}
                              </Text>
                            </View>
                          </View>
                        </View>

                        <View style={styles.infoSection}>
                          <Text style={styles.sectionTitle}>Localisation</Text>
                          <View style={styles.detailRow}>
                            <MapPin size={18} color="#8E8E93" />
                            <View style={styles.detailContent}>
                              <Text style={styles.detailLabel}>Point de départ</Text>
                              <Text style={styles.detailValue} numberOfLines={3}>
                                {booking.pickup_location}
                              </Text>
                            </View>
                          </View>
                          {booking.dropoff_location && (
                            <View style={styles.detailRow}>
                              <MapPin size={18} color="#8E8E93" />
                              <View style={styles.detailContent}>
                                <Text style={styles.detailLabel}>Destination</Text>
                                <Text style={styles.detailValue} numberOfLines={3}>
                                  {booking.dropoff_location}
                                </Text>
                              </View>
                            </View>
                          )}
                        </View>

                        <View style={styles.priceSection}>
                          <View style={styles.priceRow}>
                            <Text style={styles.priceLabel}>Prix de base</Text>
                            <Text style={styles.priceValue}>
                              {extractPrice(booking.base_price).toLocaleString()} XOF
                            </Text>
                          </View>
                          {(() => {
                            const discount = extractPrice(booking.discount);
                            const basePrice = extractPrice(booking.base_price);
                            return discount > 0 && basePrice > 0 && (
                              <View style={styles.priceRow}>
                                <Text style={styles.priceLabel}>Réduction</Text>
                                <Text style={[styles.priceValue, styles.priceDiscount]}>
                                  -{((discount * 100) / basePrice).toFixed(0)}%
                                </Text>
                              </View>
                            );
                          })()}
                          <View style={[styles.priceRow, styles.priceRowTotal]}>
                            <Text style={styles.priceLabelTotal}>Total</Text>
                            <Text style={styles.priceValueTotal}>
                              {extractPrice(booking.final_price).toLocaleString()} XOF
                            </Text>
                          </View>
                        </View>

                        <View style={styles.messageContainer}>
                          <Text style={styles.messageText}>
                            L'administrateur va attribuer un chauffeur et confirmer votre réservation.
                            Vous recevrez une notification une fois la réservation confirmée.
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </ScrollView>

                <View style={styles.actionsContainer}>
                  {onViewBookings && (
                    <TouchableOpacity
                      style={styles.primaryButton}
                      onPress={onViewBookings}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.primaryButtonText}>Voir mes réservations</Text>
                    </TouchableOpacity>
                  )}
                  {onGoHome && (
                    <TouchableOpacity
                      style={styles.secondaryButton}
                      onPress={onGoHome}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.secondaryButtonText}>Retour à l'accueil</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={onClose}
                    activeOpacity={0.8}
                  >
                    <X size={20} color="#8E8E93" />
                  </TouchableOpacity>
                </View>
              </View>
            </BlurView>
          ) : (
            <View style={styles.modalAndroid}>
              <View style={styles.content}>
                <ScrollView
                  style={styles.scrollArea}
                  contentContainerStyle={styles.scrollContent}
                  showsVerticalScrollIndicator={true}
                  bounces={false}
                >
                  <View style={styles.header}>
                    <View style={styles.successIconContainer}>
                      <CheckCircle size={scaleFont(48)} color="#0D5D2E" strokeWidth={2} />
                    </View>
                    <Text style={styles.successTitle}>Réservation confirmée !</Text>
                    <Text style={styles.successSubtitle}>
                      Votre réservation a été créée avec succès
                    </Text>
                  </View>

                  <View style={styles.ticketContainer}>
                    <View style={styles.ticketTop}>
                      <View style={styles.ticketHeader}>
                        <Ticket size={scaleFont(22)} color="#0D5D2E" />
                        <Text style={styles.ticketTitle}>Ticket de réservation</Text>
                      </View>
                      <View style={styles.referenceContainer}>
                        <Text style={styles.referenceLabel}>Référence</Text>
                        <Text style={styles.referenceValue}>
                          #{booking.id.substring(0, 8).toUpperCase()}
                        </Text>
                      </View>
                      {booking.booking_type === 'navette' && (
                        <View style={styles.referenceContainer}>
                          <Text style={styles.referenceLabel}>Type de réservation</Text>
                          <Text style={styles.navetteTypeValue}>NAVETTE</Text>
                        </View>
                      )}
                      <View style={styles.statusContainer}>
                        <View style={styles.statusBadge}>
                          <Text style={styles.statusText}>En attente de confirmation</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.perforationLine}>
                      {Array.from({ length: 20 }).map((_, i) => (
                        <View key={i} style={styles.perforationDot} />
                      ))}
                    </View>

                    <View style={styles.ticketBottom}>
                      <View style={styles.ticketContent}>
                        {booking.vehicles && (
                          <View style={styles.infoSection}>
                            <Text style={styles.sectionTitle}>Véhicule</Text>
                            <Text style={styles.infoValue}>
                              {booking.vehicles.make} {booking.vehicles.model}
                            </Text>
                            {booking.vehicles.license_plate && (
                              <Text style={styles.infoSubValue}>
                                Plaque: {booking.vehicles.license_plate}
                              </Text>
                            )}
                          </View>
                        )}

                        <View style={styles.infoSection}>
                          <Text style={styles.sectionTitle}>Détails</Text>
                          <View style={styles.detailRow}>
                            <Calendar size={18} color="#8E8E93" />
                            <View style={styles.detailContent}>
                              <Text style={styles.detailLabel}>Date et heure</Text>
                              <Text style={styles.detailValue}>
                                {formatDate(booking.booking_date)}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.detailRow}>
                            <Clock size={18} color="#8E8E93" />
                            <View style={styles.detailContent}>
                              <Text style={styles.detailLabel}>Durée</Text>
                              <Text style={styles.detailValue}>
                                {booking.duration_hours}h
                                {booking.rental_mode === 'period' ? ' (Journalier)' : ' (Forfait)'}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.detailRow}>
                            <Users size={18} color="#8E8E93" />
                            <View style={styles.detailContent}>
                              <Text style={styles.detailLabel}>Passagers</Text>
                              <Text style={styles.detailValue}>
                                {booking.passenger_count} passager{booking.passenger_count > 1 ? 's' : ''}
                              </Text>
                            </View>
                          </View>
                        </View>

                        <View style={styles.infoSection}>
                          <Text style={styles.sectionTitle}>Localisation</Text>
                          <View style={styles.detailRow}>
                            <MapPin size={18} color="#8E8E93" />
                            <View style={styles.detailContent}>
                              <Text style={styles.detailLabel}>Point de départ</Text>
                              <Text style={styles.detailValue} numberOfLines={3}>
                                {booking.pickup_location}
                              </Text>
                            </View>
                          </View>
                          {booking.dropoff_location && (
                            <View style={styles.detailRow}>
                              <MapPin size={18} color="#8E8E93" />
                              <View style={styles.detailContent}>
                                <Text style={styles.detailLabel}>Destination</Text>
                                <Text style={styles.detailValue} numberOfLines={3}>
                                  {booking.dropoff_location}
                                </Text>
                              </View>
                            </View>
                          )}
                        </View>

                        <View style={styles.priceSection}>
                          <View style={styles.priceRow}>
                            <Text style={styles.priceLabel}>Prix de base</Text>
                            <Text style={styles.priceValue}>
                              {extractPrice(booking.base_price).toLocaleString()} XOF
                            </Text>
                          </View>
                          {(() => {
                            const discount = extractPrice(booking.discount);
                            const basePrice = extractPrice(booking.base_price);
                            return discount > 0 && basePrice > 0 && (
                              <View style={styles.priceRow}>
                                <Text style={styles.priceLabel}>Réduction</Text>
                                <Text style={[styles.priceValue, styles.priceDiscount]}>
                                  -{((discount * 100) / basePrice).toFixed(0)}%
                                </Text>
                              </View>
                            );
                          })()}
                          <View style={[styles.priceRow, styles.priceRowTotal]}>
                            <Text style={styles.priceLabelTotal}>Total</Text>
                            <Text style={styles.priceValueTotal}>
                              {extractPrice(booking.final_price).toLocaleString()} XOF
                            </Text>
                          </View>
                        </View>

                        <View style={styles.messageContainer}>
                          <Text style={styles.messageText}>
                            L'administrateur va attribuer un chauffeur et confirmer votre réservation.
                            Vous recevrez une notification une fois la réservation confirmée.
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </ScrollView>

                <View style={styles.actionsContainer}>
                  {onViewBookings && (
                    <TouchableOpacity
                      style={styles.primaryButton}
                      onPress={onViewBookings}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.primaryButtonText}>Voir mes réservations</Text>
                    </TouchableOpacity>
                  )}
                  {onGoHome && (
                    <TouchableOpacity
                      style={styles.secondaryButton}
                      onPress={onGoHome}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.secondaryButtonText}>Retour à l'accueil</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={onClose}
                    activeOpacity={0.8}
                  >
                    <X size={20} color="#8E8E93" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContainer: {
    width: '90%',
    maxWidth: scaleWidth(500),
  },
  modalBlur: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  modalAndroid: {
    flex: 1,
    width: '90%',
    maxWidth: scaleWidth(500),
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  content: {
    flex: 1,
    minHeight: 0,
    padding: scaleWidth(16),
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: scaleHeight(12),
    flexGrow: 1,
  },
  header: {
    alignItems: 'center',
    marginBottom: scaleHeight(16), // Réduit de 24 à 16
  },
  successIconContainer: {
    marginBottom: scaleHeight(12), // Réduit de 16 à 12
  },
  successTitle: {
    fontSize: scaleFont(20), // Réduit de 24 à 20
    fontWeight: '700',
    color: '#030303',
    marginBottom: scaleHeight(6), // Réduit de 8 à 6
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: scaleFont(13), // Réduit de 14 à 13
    color: '#8E8E93',
    textAlign: 'center',
  },
  ticketContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: scaleHeight(16), // Réduit de 24 à 16
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
  ticketTop: {
    padding: scaleWidth(16), // Réduit de 20 à 16
    backgroundColor: '#fafef2',
    borderBottomWidth: 0,
  },
  ticketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(8),
    marginBottom: scaleHeight(12), // Réduit de 16 à 12
  },
  ticketTitle: {
    fontSize: scaleFont(16), // Réduit de 18 à 16
    fontWeight: '700',
    color: '#0D5D2E',
  },
  referenceContainer: {
    alignItems: 'center',
    marginBottom: scaleHeight(8), // Réduit de 12 à 8
  },
  referenceLabel: {
    fontSize: scaleFont(11), // Réduit de 12 à 11
    color: '#8E8E93',
    marginBottom: scaleHeight(3), // Réduit de 4 à 3
  },
  referenceValue: {
    fontSize: scaleFont(18), // Réduit de 20 à 18
    fontWeight: '700',
    color: '#030303',
    letterSpacing: 1,
  },
  navetteTypeValue: {
    fontSize: scaleFont(16),
    fontWeight: '700',
    color: '#0D5D2E',
    letterSpacing: 1,
  },
  statusContainer: {
    alignItems: 'center',
  },
  statusBadge: {
    backgroundColor: '#F8CC11',
    paddingHorizontal: scaleWidth(12), // Réduit de 16 à 12
    paddingVertical: scaleHeight(6), // Réduit de 8 à 6
    borderRadius: 20,
  },
  statusText: {
    fontSize: scaleFont(12),
    fontWeight: '600',
    color: '#030303',
  },
  perforationLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(8),
    height: scaleHeight(2),
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },
  perforationDot: {
    width: scaleWidth(8),
    height: scaleWidth(8),
    borderRadius: scaleWidth(4),
    backgroundColor: '#E5E5E5',
  },
  ticketBottom: {},
  ticketContent: {
    padding: scaleWidth(16),
  },
  infoSection: {
    marginBottom: scaleHeight(14), // Réduit de 20 à 14
  },
  sectionTitle: {
    fontSize: scaleFont(15), // Réduit de 16 à 15
    fontWeight: '700',
    color: '#030303',
    marginBottom: scaleHeight(8), // Réduit de 12 à 8
  },
  infoValue: {
    fontSize: scaleFont(15), // Réduit de 16 à 15
    fontWeight: '600',
    color: '#030303',
    marginBottom: scaleHeight(3), // Réduit de 4 à 3
  },
  infoSubValue: {
    fontSize: scaleFont(13), // Réduit de 14 à 13
    color: '#8E8E93',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: scaleWidth(10), // Réduit de 12 à 10
    marginBottom: scaleHeight(10), // Réduit de 12 à 10
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: scaleFont(12),
    color: '#8E8E93',
    marginBottom: scaleHeight(4),
  },
  detailValue: {
    fontSize: scaleFont(14),
    color: '#030303',
    fontWeight: '500',
  },
  priceSection: {
    backgroundColor: '#fafef2',
    borderRadius: 12,
    padding: scaleWidth(12), // Réduit de 16 à 12
    marginBottom: scaleHeight(14), // Réduit de 20 à 14
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scaleHeight(6), // Réduit de 8 à 6
  },
  priceLabel: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
  },
  priceValue: {
    fontSize: scaleFont(14),
    color: '#030303',
    fontWeight: '500',
  },
  priceDiscount: {
    color: '#0D5D2E',
    fontWeight: '600',
  },
  priceRowTotal: {
    paddingTop: scaleHeight(8), // Réduit de 12 à 8
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    marginTop: scaleHeight(3), // Réduit de 4 à 3
    marginBottom: 0,
  },
  priceLabelTotal: {
    fontSize: scaleFont(16), // Réduit de 18 à 16
    fontWeight: '700',
    color: '#030303',
  },
  priceValueTotal: {
    fontSize: scaleFont(18), // Réduit de 20 à 18
    fontWeight: '700',
    color: '#0D5D2E',
  },
  messageContainer: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: scaleWidth(12), // Réduit de 16 à 12
    marginTop: scaleHeight(6), // Réduit de 8 à 6
  },
  messageText: {
    fontSize: scaleFont(12), // Réduit de 13 à 12
    color: '#030303',
    lineHeight: scaleHeight(18), // Réduit de 20 à 18
    textAlign: 'center',
  },
  actionsContainer: {
    paddingTop: scaleHeight(10),
    gap: scaleHeight(10),
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#0D5D2E',
    borderRadius: 12,
    paddingVertical: scaleHeight(14), // Réduit de 16 à 14
    paddingHorizontal: scaleWidth(24),
    width: '100%',
    alignItems: 'center',
    shadowColor: '#0D5D2E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryButtonText: {
    fontSize: scaleFont(15), // Réduit de 16 à 15
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    paddingVertical: scaleHeight(14), // Réduit de 16 à 14
    paddingHorizontal: scaleWidth(24),
    width: '100%',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#0D5D2E',
  },
  secondaryButtonText: {
    fontSize: scaleFont(15), // Réduit de 16 à 15
    fontWeight: '600',
    color: '#0D5D2E',
  },
  closeButton: {
    width: scaleWidth(36), // Réduit de 40 à 36
    height: scaleWidth(36), // Réduit de 40 à 36
    borderRadius: 18, // Réduit de 20 à 18
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: scaleHeight(6), // Réduit de 8 à 6
  },
});
