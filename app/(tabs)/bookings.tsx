import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { 
  Calendar,
  MapPin,
  Clock,
  Users,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader,
  UserCircle,
  ChevronRight,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { bookingService, Booking } from '@/services/bookingService';
import { scaleHeight, scaleWidth, scaleFont, getTabBarBottomPadding } from '@/lib/responsive';
import { colors, spacing, typography, radii, shadows } from '@/lib/theme';
import BlurSurface from '@/components/BlurSurface';
import { useAuth } from '@/hooks/useAuth';
import { useBookingsCount } from '@/contexts/BookingsCountContext';
import BookingDetailsModal from '@/components/BookingDetailsModal';
import DriverReviewModal from '@/components/DriverReviewModal';
import VehicleGallery from '@/components/VehicleGallery';
import NotificationIcon from '@/components/NotificationIcon';

type BookingStatus = 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';

export default function BookingsScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { refresh } = useBookingsCount();
  const insets = useSafeAreaInsets();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<BookingStatus | 'all'>('all');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [selectedBookingForReview, setSelectedBookingForReview] = useState<Booking | null>(null);
  const [isOpeningModal, setIsOpeningModal] = useState(false);
  
  // Padding bottom pour éviter le chevauchement avec la TabBar
  const tabBarBottomPadding = getTabBarBottomPadding(insets.bottom);

  // Charger les réservations au montage et quand l'écran est focus
  useFocusEffect(
    React.useCallback(() => {
      if (isAuthenticated) {
        loadBookings();
      } else {
        setError('Vous devez être connecté pour voir vos réservations');
        setLoading(false);
      }
    }, [isAuthenticated])
  );

  async function loadBookings() {
    try {
      setError(null);
      const allBookings = await bookingService.getAll();
      setBookings(allBookings);
      refresh(allBookings); // Met à jour le badge sans refaire un GET /api/bookings
      // Si aucune réservation et que c'est une erreur réseau silencieuse, ne pas afficher d'erreur
      if (allBookings.length === 0 && !isAuthenticated) {
        setError('Vous devez être connecté pour voir vos réservations');
      }
    } catch (err: any) {
      // Ne logger que les erreurs non-réseau pour éviter le spam
      if (err.code !== 'NETWORK_ERROR' && !err.message?.includes('Network request failed')) {
        console.error('[BookingsScreen] Erreur lors du chargement des réservations:', err);
      }
      // Ne pas afficher d'erreur si c'est juste que le backend n'est pas démarré
      if (err.code !== 'NETWORK_ERROR') {
        setError(err.message || 'Impossible de charger vos réservations');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadBookings();
  }

  // Filtrer les réservations par statut
  const filteredBookings = bookings.filter(booking => {
    if (selectedStatus === 'all') return true;
    return booking.status === selectedStatus;
  });

  // Obtenir les statistiques
  const stats = {
    total: bookings.length,
    pending: bookings.filter(b => b.status === 'pending').length,
    confirmed: bookings.filter(b => b.status === 'confirmed').length,
    in_progress: bookings.filter(b => b.status === 'in_progress').length,
    completed: bookings.filter(b => b.status === 'completed').length,
    cancelled: bookings.filter(b => b.status === 'cancelled').length,
  };

  // Formater la date
  function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  // Annuler une réservation (pending ou confirmed)
  async function handleCancelBooking(booking: Booking) {
    if (booking.status !== 'pending' && booking.status !== 'confirmed') return;
    Alert.alert(
      'Annuler la réservation',
      'Êtes-vous sûr de vouloir annuler cette réservation ?',
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Oui, annuler',
          style: 'destructive',
          onPress: async () => {
            try {
              await bookingService.cancel(booking.id);
              setDetailsModalVisible(false);
              setSelectedBooking(null);
              await loadBookings();
            } catch (err: any) {
              Alert.alert('Erreur', err.message || 'Impossible d\'annuler la réservation.');
            }
          },
        },
      ]
    );
  }

  // Naviguer vers le formulaire de modification (réservation en attente uniquement)
  function handleModifyBooking(booking: Booking) {
    if (booking.status !== 'pending') return;
    const d = new Date(booking.booking_date);
    const startDate = d.toISOString().slice(0, 10);
    const startTime = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    const params: Record<string, string> = {
      bookingId: booking.id,
      departure: booking.pickup_location || '',
      destination: booking.dropoff_location || '',
      start_date: startDate,
      start_time: startTime,
      duration_hours: String(booking.duration_hours),
      passengers: String(booking.passenger_count),
      rental_mode: booking.rental_mode || 'period',
    };
    if (booking.pickup_lat != null && booking.pickup_lng != null) {
      params.departureLat = String(booking.pickup_lat);
      params.departureLng = String(booking.pickup_lng);
    }
    if (booking.dropoff_lat != null && booking.dropoff_lng != null) {
      params.destinationLat = String(booking.dropoff_lat);
      params.destinationLng = String(booking.dropoff_lng);
    }
    if (booking.booking_type === 'navette') {
      setDetailsModalVisible(false);
      setSelectedBooking(null);
      router.push({ pathname: '/shuttle-form', params });
    } else {
      setDetailsModalVisible(false);
      setSelectedBooking(null);
      router.push({ pathname: '/rental-form', params });
    }
  }

  // Obtenir la couleur du statut
  function getStatusColor(status: BookingStatus): string {
    switch (status) {
      case 'pending':
        return colors.warning;
      case 'confirmed':
      case 'completed':
        return colors.success;
      case 'in_progress':
        return colors.info;
      case 'cancelled':
        return colors.error;
      default:
        return colors.textSecondary;
    }
  }

  // Obtenir le label du statut
  function getStatusLabel(status: BookingStatus): string {
    switch (status) {
      case 'pending':
        return 'En attente';
      case 'confirmed':
        return 'Confirmée';
      case 'in_progress':
        return 'En cours';
      case 'completed':
        return 'Terminée';
      case 'cancelled':
        return 'Annulée';
      default:
        return status;
    }
  }

  // Obtenir l'icône du statut
  function getStatusIcon(status: BookingStatus) {
    switch (status) {
      case 'pending':
        return <AlertCircle size={16} color={getStatusColor(status)} />;
      case 'confirmed':
        return <CheckCircle size={16} color={getStatusColor(status)} />;
      case 'in_progress':
        return <Loader size={16} color={getStatusColor(status)} />;
      case 'completed':
        return <CheckCircle size={16} color={getStatusColor(status)} />;
      case 'cancelled':
        return <XCircle size={16} color={getStatusColor(status)} />;
      default:
        return null;
    }
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>Mes Réservations</Text>
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            Vous devez être connecté pour voir vos réservations
          </Text>
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => router.push('/auth/login')}
          >
            <Text style={styles.loginButtonText}>Se connecter</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <BlurSurface
        intensity={80}
        tint="light"
        style={Platform.OS === 'ios' ? styles.headerBlur : styles.headerAndroid}
        androidBackground={colors.background}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>Mes Réservations</Text>
            {stats.total > 0 && (
              <Text style={styles.subtitle}>{stats.total} réservation{stats.total > 1 ? 's' : ''}</Text>
            )}
          </View>
          <View style={styles.headerRight}>
            <NotificationIcon size={24} />
          </View>
        </View>
      </BlurSurface>

      {/* Filtres par statut */}
      {bookings.length > 0 && (
        <View style={styles.filtersWrapper}>
          <BlurSurface
            intensity={60}
            tint="light"
            style={Platform.OS === 'ios' ? styles.filtersBlur : styles.filtersAndroid}
            androidBackground={colors.background}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filtersContainer}
              contentContainerStyle={styles.filtersContent}
            >
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  selectedStatus === 'all' && styles.filterButtonActive
                ]}
                onPress={() => setSelectedStatus('all')}
              >
                <Text
                  style={[
                    styles.filterText,
                    selectedStatus === 'all' && styles.filterTextActive
                  ]}
                >
                  Toutes ({stats.total})
                </Text>
              </TouchableOpacity>

              {stats.pending > 0 && (
                <TouchableOpacity
                  style={[
                    styles.filterButton,
                    selectedStatus === 'pending' && styles.filterButtonActive
                  ]}
                  onPress={() => setSelectedStatus('pending')}
                >
                  <Text
                    style={[
                      styles.filterText,
                      selectedStatus === 'pending' && styles.filterTextActive
                    ]}
                  >
                    En attente ({stats.pending})
                  </Text>
                </TouchableOpacity>
              )}

              {stats.confirmed > 0 && (
                <TouchableOpacity
                  style={[
                    styles.filterButton,
                    selectedStatus === 'confirmed' && styles.filterButtonActive
                  ]}
                  onPress={() => setSelectedStatus('confirmed')}
                >
                  <Text
                    style={[
                      styles.filterText,
                      selectedStatus === 'confirmed' && styles.filterTextActive
                    ]}
                  >
                    Confirmées ({stats.confirmed})
                  </Text>
                </TouchableOpacity>
              )}

              {stats.in_progress > 0 && (
                <TouchableOpacity
                  style={[
                    styles.filterButton,
                    selectedStatus === 'in_progress' && styles.filterButtonActive
                  ]}
                  onPress={() => setSelectedStatus('in_progress')}
                >
                  <Text
                    style={[
                      styles.filterText,
                      selectedStatus === 'in_progress' && styles.filterTextActive
                    ]}
                  >
                    En cours ({stats.in_progress})
                  </Text>
                </TouchableOpacity>
              )}

              {stats.completed > 0 && (
                <TouchableOpacity
                  style={[
                    styles.filterButton,
                    selectedStatus === 'completed' && styles.filterButtonActive
                  ]}
                  onPress={() => setSelectedStatus('completed')}
                >
                  <Text
                    style={[
                      styles.filterText,
                      selectedStatus === 'completed' && styles.filterTextActive
                    ]}
                  >
                    Terminées ({stats.completed})
                  </Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </BlurSurface>
        </View>
      )}

      {/* Liste des réservations */}
      <ScrollView
        style={styles.bookingsList}
        contentContainerStyle={{ paddingBottom: tabBarBottomPadding }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Chargement des réservations...</Text>
          </View>
        )}

        {error && !loading && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={loadBookings}
            >
              <Text style={styles.retryButtonText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && !error && filteredBookings.length === 0 && (
          <View style={styles.emptyContainer}>
            <Calendar size={64} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>
              {selectedStatus === 'all' 
                ? 'Aucune réservation' 
                : `Aucune réservation ${getStatusLabel(selectedStatus as BookingStatus).toLowerCase()}`}
            </Text>
            <Text style={styles.emptyText}>
              {selectedStatus === 'all'
                ? 'Vous n\'avez pas encore de réservations'
                : 'Aucune réservation ne correspond à ce filtre'}
            </Text>
          </View>
        )}

        {!loading && !error && filteredBookings.map((booking) => (
          <View
            key={booking.id}
            style={styles.bookingCard}
          >
            <BlurSurface
              intensity={80}
              tint="light"
              style={styles.bookingCardBlur}
              androidBackground={colors.backgroundCardAlt}
            >
                {/* Galerie véhicule (photo_url + extra_photo_urls) */}
                {booking.vehicles && (
                  <View style={styles.vehicleImageContainer}>
                    <VehicleGallery
                      vehicle={booking.vehicles}
                      height={scaleHeight(320)}
                    />
                    <View style={[styles.statusBadgeOverlay, { backgroundColor: `${getStatusColor(booking.status)}20` }]}>
                      {getStatusIcon(booking.status)}
                      <Text style={[styles.statusTextOverlay, { color: getStatusColor(booking.status) }]}>
                        {getStatusLabel(booking.status)}
                      </Text>
                    </View>
                    <View style={styles.referenceBadgeOverlay}>
                      <Text style={styles.referenceBadgeText}>
                        #{booking.id.substring(0, 8).toUpperCase()}
                      </Text>
                    </View>
                  </View>
                )}

                {booking.vehicles && (
                  <View style={styles.vehicleInfoSection}>
                    <View style={styles.vehicleNameRow}>
                      <Text style={styles.vehicleName}>
                        {booking.vehicles.make} {booking.vehicles.model}
                      </Text>
                      <Text style={styles.vehiclePrice}>
                        {booking.final_price.toLocaleString()} XOF
                      </Text>
                    </View>
                    {booking.vehicles.license_plate && (
                      <Text style={styles.vehiclePlate}>
                        {booking.vehicles.license_plate}
                      </Text>
                    )}
                  </View>
                )}

                <View style={styles.bookingDetails}>
                  {booking.booking_type === 'navette' && (
                    <View style={styles.bookingDetailItem}>
                      <Text style={styles.navetteTypeLabel}>Type de réservation : NAVETTE</Text>
                    </View>
                  )}
                  <View style={styles.bookingDetailItem}>
                    <Calendar size={16} color={colors.textSecondary} />
                    <Text style={styles.bookingDetailText}>
                      {formatDate(booking.booking_date)}
                    </Text>
                  </View>
                  <View style={styles.bookingDetailItem}>
                    <Clock size={16} color={colors.textSecondary} />
                    <Text style={styles.bookingDetailText}>
                      {booking.duration_hours}h
                      {booking.rental_mode === 'period' ? ' (Journalier)' : ' (Forfait)'}
                    </Text>
                  </View>
                  <View style={styles.bookingDetailItem}>
                    <MapPin size={16} color={colors.textSecondary} />
                    <Text style={styles.bookingDetailText} numberOfLines={1}>
                      {booking.pickup_location}
                    </Text>
                  </View>
                  {booking.dropoff_location && (
                    <View style={styles.bookingDetailItem}>
                      <MapPin size={16} color={colors.textSecondary} />
                      <Text style={styles.bookingDetailText} numberOfLines={1}>
                        {booking.dropoff_location}
                      </Text>
                    </View>
                  )}
                  <View style={styles.bookingDetailItem}>
                    <Users size={16} color={colors.textSecondary} />
                    <Text style={styles.bookingDetailText}>
                      {booking.passenger_count} passager{booking.passenger_count > 1 ? 's' : ''}
                    </Text>
                  </View>
                  {booking.drivers && (
                    <View style={styles.bookingDetailItem}>
                      <UserCircle size={16} color={colors.primary} />
                      <Text style={styles.bookingDetailText}>
                        {booking.drivers.full_name}
                      </Text>
                    </View>
                  )}
                </View>

                {booking.status === 'pending' && (
                  <TouchableOpacity
                    style={styles.modifyButton}
                    onPress={(e) => {
                      e.stopPropagation();
                      handleModifyBooking(booking);
                    }}
                    activeOpacity={0.7}
                  >
                    <Pencil size={18} color={colors.primary} />
                    <Text style={styles.modifyButtonText}>Modifier ma réservation</Text>
                  </TouchableOpacity>
                )}
                <View style={styles.cardActionsRow}>
                  <TouchableOpacity
                    style={styles.modifyButton}
                    onPress={(e) => {
                      e.stopPropagation();
                      if (isOpeningModal) return;
                      setIsOpeningModal(true);
                      setSelectedBooking(booking);
                      setDetailsModalVisible(true);
                      setTimeout(() => setIsOpeningModal(false), 500);
                    }}
                    activeOpacity={0.7}
                    disabled={isOpeningModal}
                  >
                    <Text style={styles.modifyButtonText}>Voir les détails</Text>
                    <ChevronRight size={18} color={colors.primary} />
                  </TouchableOpacity>
                  {(String(booking.status).toLowerCase() === 'pending' || String(booking.status).toLowerCase() === 'confirmed') && (
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleCancelBooking(booking);
                      }}
                      activeOpacity={0.7}
                    >
                      <Trash2 size={18} color={colors.error} />
                      <Text style={styles.cancelButtonText}>Annuler</Text>
                    </TouchableOpacity>
                  )}
                </View>
            </BlurSurface>
          </View>
        ))}
      </ScrollView>

      {/* Modal de détails de réservation */}
      <BookingDetailsModal
        visible={detailsModalVisible}
        onClose={() => {
          setDetailsModalVisible(false);
          setSelectedBooking(null);
          setIsOpeningModal(false);
        }}
        booking={selectedBooking}
        onReviewSubmitted={loadBookings}
        onRateDriver={(booking) => {
          console.log('Bouton noter le chauffeur cliqué', booking);
          setSelectedBookingForReview(booking);
          setReviewModalVisible(true);
        }}
        onModifyBooking={handleModifyBooking}
        onCancelBooking={handleCancelBooking}
      />

      {/* Modal de notation du chauffeur */}
      <DriverReviewModal
        visible={reviewModalVisible && !!selectedBookingForReview && !!selectedBookingForReview.driver_id}
        onClose={() => {
          setReviewModalVisible(false);
          setSelectedBookingForReview(null);
          loadBookings();
        }}
        bookingId={selectedBookingForReview?.id || ''}
        driverId={selectedBookingForReview?.driver_id || ''}
        driverName={selectedBookingForReview?.drivers?.full_name || 'Chauffeur'}
        onReviewSubmitted={() => {
          setReviewModalVisible(false);
          setSelectedBookingForReview(null);
          loadBookings();
        }}
      />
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
    paddingBottom: scaleHeight(16),
  },
  headerAndroid: {
    backgroundColor: colors.background,
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(16),
    paddingBottom: scaleHeight(16),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    marginLeft: scaleWidth(16),
  },
  title: {
    fontSize: scaleFont(28),
    fontWeight: '700',
    color: colors.textDark,
    marginBottom: scaleHeight(4),
  },
  subtitle: {
    fontSize: scaleFont(14),
    color: colors.textSecondary,
  },
  filtersWrapper: {
    height: scaleHeight(48),
    marginBottom: scaleHeight(16) * 0.7,
  },
  filtersBlur: {
    height: '100%',
    paddingHorizontal: scaleWidth(20),
  },
  filtersAndroid: {
    height: '100%',
    backgroundColor: colors.background,
    paddingHorizontal: scaleWidth(20),
  },
  filtersContainer: {
    height: '100%',
  },
  filtersContent: {
    paddingHorizontal: 0,
    gap: scaleWidth(12) * 0.7,
    alignItems: 'center',
  },
  filterButton: {
    paddingHorizontal: scaleWidth(16) * 0.7,
    paddingVertical: scaleHeight(8) * 0.7,
    borderRadius: 20 * 0.7,
    backgroundColor: Platform.OS === 'ios' ? colors.background : colors.backgroundCard,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.195,
    shadowRadius: 5,
    elevation: 4,
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    fontSize: scaleFont(14) * 0.7,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  filterTextActive: {
    color: colors.white,
    fontWeight: '700',
    fontSize: scaleFont(14) * 0.7,
  },
  bookingsList: {
    flex: 1,
    paddingHorizontal: scaleWidth(20),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: scaleHeight(40),
  },
  loadingText: {
    marginTop: scaleHeight(12),
    fontSize: scaleFont(14),
    color: colors.textSecondary,
  },
  errorContainer: {
    paddingVertical: scaleHeight(40),
    alignItems: 'center',
  },
  errorText: {
    fontSize: scaleFont(14),
    color: colors.error,
    marginBottom: scaleHeight(16),
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: scaleWidth(24),
    paddingVertical: scaleHeight(12),
    backgroundColor: colors.primary,
    borderRadius: 8,
    ...shadows.button,
  },
  retryButtonText: {
    color: colors.white,
    fontSize: scaleFont(14),
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: scaleHeight(60),
  },
  emptyTitle: {
    fontSize: scaleFont(20),
    fontWeight: '700',
    color: colors.textDark,
    marginTop: scaleHeight(16),
    marginBottom: scaleHeight(8),
  },
  emptyText: {
    fontSize: scaleFont(14),
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: scaleWidth(40),
  },
  loginButton: {
    marginTop: scaleHeight(24),
    paddingHorizontal: scaleWidth(24),
    paddingVertical: scaleHeight(12),
    backgroundColor: colors.primary,
    borderRadius: 8,
    ...shadows.button,
  },
  loginButtonText: {
    color: colors.white,
    fontSize: scaleFont(14),
    fontWeight: '600',
  },
  bookingCard: {
    backgroundColor: Platform.OS === 'ios' ? 'transparent' : colors.backgroundCardAlt,
    borderRadius: 16,
    paddingHorizontal: scaleWidth(8),
    paddingVertical: scaleHeight(8),
    marginBottom: scaleHeight(16),
    overflow: 'visible',
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  bookingCardBlur: {
    borderRadius: 16,
    backgroundColor: colors.backgroundCardAlt,
    overflow: 'visible',
    paddingHorizontal: scaleWidth(8),
    paddingVertical: scaleHeight(8),
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  vehicleImageContainer: {
    position: 'relative',
    width: '100%',
    marginBottom: 0,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  vehicleImage: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.backgroundCard,
  },
  vehicleImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.backgroundCard,
    justifyContent: 'center',
    alignItems: 'center',
  },
  vehicleImagePlaceholderText: {
    fontSize: scaleFont(14),
    color: colors.textSecondary,
    marginTop: scaleHeight(8),
  },
  statusBadgeOverlay: {
    position: 'absolute',
    top: scaleHeight(12),
    left: scaleWidth(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(6),
    paddingHorizontal: scaleWidth(12),
    paddingVertical: scaleHeight(6),
    borderRadius: 12,
    backgroundColor: colors.background,
    ...shadows.cardStrong,
  },
  statusTextOverlay: {
    fontSize: scaleFont(12),
    fontWeight: '700',
  },
  referenceBadgeOverlay: {
    position: 'absolute',
    bottom: scaleHeight(12),
    left: scaleWidth(12),
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: scaleWidth(12),
    paddingVertical: scaleHeight(6),
    borderRadius: 8,
    ...shadows.cardStrong,
  },
  referenceBadgeText: {
    color: colors.white,
    fontSize: scaleFont(11),
    fontWeight: '700',
    letterSpacing: 1,
  },
  vehicleInfoSection: {
    padding: scaleWidth(16),
    paddingTop: scaleHeight(12),
    borderTopWidth: 0,
  },
  vehicleNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scaleHeight(4),
  },
  vehicleName: {
    fontSize: scaleFont(20),
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: colors.textDark,
    flex: 1,
  },
  vehiclePrice: {
    fontSize: scaleFont(20),
    fontWeight: '700',
    color: colors.primary,
    marginLeft: scaleWidth(12),
  },
  vehiclePlate: {
    fontSize: scaleFont(14),
    color: colors.textSecondary,
    fontWeight: '500',
  },
  bookingDetails: {
    gap: scaleHeight(8),
    paddingHorizontal: scaleWidth(16),
    paddingBottom: scaleHeight(12),
  },
  bookingDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(8),
  },
  bookingDetailText: {
    fontSize: scaleFont(14),
    color: colors.textDark,
    flex: 1,
  },
  navetteTypeLabel: {
    fontSize: scaleFont(13),
    fontWeight: '600',
    color: colors.primary,
  },
  modifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scaleWidth(8),
    paddingVertical: scaleHeight(10),
    paddingHorizontal: scaleWidth(16),
    backgroundColor: colors.primaryLight,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    flex: 1,
  },
  modifyButtonText: {
    fontSize: scaleFont(15),
    fontWeight: '600',
    color: colors.primary,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: scaleWidth(12),
    marginTop: scaleHeight(12),
    paddingHorizontal: scaleWidth(16),
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scaleWidth(6),
    paddingVertical: scaleHeight(10),
    paddingHorizontal: scaleWidth(16),
    backgroundColor: `${colors.error}18`,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: `${colors.error}50`,
    minWidth: scaleWidth(120),
  },
  cancelButtonText: {
    fontSize: scaleFont(15),
    fontWeight: '600',
    color: colors.error,
  },
});
