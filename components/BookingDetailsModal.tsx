import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { BlurView } from 'expo-blur';
import {
  X,
  Calendar,
  MapPin,
  Clock,
  Users,
  UserCircle,
  Phone,
  Star,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { Booking } from '@/services/bookingService';
import { scaleWidth, scaleHeight, scaleFont } from '@/lib/responsive';
import StarRating from './StarRating';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/hooks/useAuth';
import VehicleImageGrid from './VehicleImageGrid';
import VehicleGallery from './VehicleGallery';
import { vehicleService, Vehicle } from '@/services/vehicleService';
import { useRouter } from 'expo-router';

interface BookingDetailsModalProps {
  visible: boolean;
  onClose: () => void;
  booking: Booking | null;
  onReviewSubmitted?: () => void;
  onRateDriver?: (booking: Booking) => void;
  onModifyBooking?: (booking: Booking) => void;
  onCancelBooking?: (booking: Booking) => void;
}

export default function BookingDetailsModal({
  visible,
  onClose,
  booking,
  onReviewSubmitted,
  onRateDriver,
  onModifyBooking,
  onCancelBooking,
}: BookingDetailsModalProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [review, setReview] = useState<any>(null);
  const [loadingReview, setLoadingReview] = useState(false);
  const [similarVehicles, setSimilarVehicles] = useState<Vehicle[]>([]);
  const [loadingSimilarVehicles, setLoadingSimilarVehicles] = useState(false);

  // Charger l'avis existant
  useEffect(() => {
    if (visible && booking?.id && user?.id) {
      loadReview();
    }
  }, [visible, booking?.id, user?.id]);

  // Charger les véhicules similaires
  useEffect(() => {
    if (visible && booking?.vehicles) {
      loadSimilarVehicles();
    }
  }, [visible, booking?.vehicles?.id]);

  async function loadReview() {
    if (!booking?.id || !user?.id) return;

    try {
      setLoadingReview(true);
      const { data } = await supabase
        .from('driver_reviews')
        .select('id, rating, comment, created_at')
        .eq('booking_id', booking.id)
        .eq('user_id', user.id)
        .single();

      setReview(data || null);
    } catch (error) {
      // Pas d'avis trouvé, ce n'est pas une erreur
      setReview(null);
    } finally {
      setLoadingReview(false);
    }
  }

  async function loadSimilarVehicles() {
    if (!booking?.vehicles) return;

    try {
      setLoadingSimilarVehicles(true);
      // Charger les véhicules de la même catégorie, en excluant le véhicule actuel
      const category = booking.vehicles.category as 'economique' | 'standard' | 'confort' | 'luxe' | 'premium' | undefined;
      const vehicles = await vehicleService.getAvailableVtc({
        category,
      });
      
      // Filtrer pour exclure le véhicule actuel et limiter à 6 véhicules
      const filtered = vehicles
        .filter(v => v.id !== booking.vehicles?.id)
        .slice(0, 6);
      
      setSimilarVehicles(filtered);
    } catch (error) {
      console.error('[BookingDetailsModal] Erreur lors du chargement des véhicules similaires:', error);
      setSimilarVehicles([]);
    } finally {
      setLoadingSimilarVehicles(false);
    }
  }

  function handleVehiclePress(vehicleId: string) {
    // Fermer le modal et naviguer vers les détails du véhicule
    onClose();
    router.push({
      pathname: '/vehicle-details',
      params: { vehicleId },
    } as any);
  }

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

  function getStatusColor(status: string): string {
    switch (status) {
      case 'pending':
        return '#F8CC11';
      case 'confirmed':
        return '#0D5D2E';
      case 'in_progress':
        return '#007AFF';
      case 'completed':
        return '#0D5D2E';
      case 'cancelled':
        return '#FF3B30';
      default:
        return '#8E8E93';
    }
  }

  function getStatusLabel(status: string): string {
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

  function getStatusIcon(status: string) {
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

  function handleCallDriver(phone: string) {
    Linking.openURL(`tel:${phone}`);
  }

  // Fonction utilitaire pour extraire un nombre d'un prix (peut être un nombre ou un objet)
  function extractPrice(price: any): number {
    if (typeof price === 'number') {
      return price;
    }
    if (typeof price === 'object' && price !== null) {
      // Essayer différentes propriétés communes
      return price.total || price.final || price.base || price.subtotal || price.value || 0;
    }
    return Number(price || 0);
  }

  if (!booking) return null;

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          <TouchableOpacity 
            style={styles.overlayTouchable}
            activeOpacity={1}
            onPress={onClose}
          />
          {(Platform.OS as string) === 'ios' ? (
            <BlurView intensity={80} tint="light" style={styles.modalContainerBlur}>
              <View style={styles.modalContainer}>
                {/* Header */}
                {(Platform.OS as string) === 'ios' ? (
                  <BlurView intensity={80} tint="light" style={styles.headerBlur}>
                    <View style={styles.header}>
                      <Text style={styles.title}>Détails de la réservation</Text>
                      <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <X size={24} color="#030303" />
                      </TouchableOpacity>
                    </View>
                  </BlurView>
                ) : (
                  <View style={styles.header}>
                    <Text style={styles.title}>Détails de la réservation</Text>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                      <X size={24} color="#030303" />
                    </TouchableOpacity>
                  </View>
                )}

            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentContainer}
              showsVerticalScrollIndicator={true}
              bounces={true}
            >
              {/* Référence et Statut */}
              <View style={styles.section}>
                <View style={styles.referenceRow}>
                  <Text style={styles.reference}>
                    #{booking.id.substring(0, 8).toUpperCase()}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: `${getStatusColor(booking.status)}20` },
                    ]}
                  >
                    {getStatusIcon(booking.status)}
                    <Text
                      style={[
                        styles.statusText,
                        { color: getStatusColor(booking.status) },
                      ]}
                    >
                      {getStatusLabel(booking.status)}
                    </Text>
                  </View>
                </View>
                {booking.booking_type === 'navette' && (
                  <Text style={styles.navetteTypeText}>Type de réservation : NAVETTE</Text>
                )}
                  <Text style={styles.price}>
                    {extractPrice(booking.final_price).toLocaleString()} XOF
                  </Text>
                {/* Bouton Modifier ma réservation (tant que l'admin n'a pas confirmé) */}
                {booking.status === 'pending' && onModifyBooking && (
                  <TouchableOpacity
                    style={styles.modifyButton}
                    onPress={() => {
                      onModifyBooking(booking);
                      onClose();
                    }}
                    activeOpacity={0.7}
                  >
                    <Pencil size={18} color="#0D5D2E" />
                    <Text style={styles.modifyButtonText}>Modifier ma réservation</Text>
                  </TouchableOpacity>
                )}
                {(booking.status === 'pending' || booking.status === 'confirmed') && onCancelBooking && (
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => onCancelBooking(booking)}
                    activeOpacity={0.7}
                  >
                    <Trash2 size={18} color="#FF3B30" />
                    <Text style={styles.cancelButtonText}>Annuler la réservation</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Informations du véhicule */}
              {booking.vehicles && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Véhicule</Text>
                  
                  {/* Galerie véhicule (photo_url + extra_photo_urls) */}
                  <View style={styles.vehicleImageContainer}>
                    <VehicleGallery
                      vehicle={booking.vehicles}
                      height={scaleHeight(320)}
                    />
                  </View>

                  {/* Détails du véhicule */}
                  <View style={styles.vehicleDetails}>
                    <Text style={styles.vehicleName}>
                      {booking.vehicles.make} {booking.vehicles.model}
                    </Text>
                    {booking.vehicles.license_plate && (
                      <Text style={styles.vehiclePlate}>
                        {booking.vehicles.license_plate}
                      </Text>
                    )}
                    {booking.vehicles.category && (
                      <View style={[
                        styles.vehicleCategoryBadge,
                        booking.vehicles.category.toLowerCase() === 'confort' && styles.vehicleCategoryBadgeConfort
                      ]}>
                        <Text style={[
                          styles.vehicleCategory,
                          booking.vehicles.category.toLowerCase() === 'confort' && styles.vehicleCategoryConfort
                        ]}>
                          {booking.vehicles.category}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              )}

              {/* Informations du chauffeur */}
              {booking.drivers && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Chauffeur</Text>
                  <View style={styles.driverCard}>
                    <View style={styles.driverHeader}>
                      <UserCircle size={24} color="#0D5D2E" />
                      <Text style={styles.driverName}>
                        {booking.drivers.full_name}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.phoneRow}
                      onPress={() => handleCallDriver(booking.drivers!.phone)}
                    >
                      <Phone size={18} color="#0D5D2E" />
                      <Text style={styles.driverPhone}>
                        {booking.drivers.phone}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Section notation pour les réservations confirmées ou terminées */}
                  {(booking.status === 'completed' || booking.status === 'confirmed' || booking.status === 'in_progress') && booking.driver_id && (
                    <View style={styles.reviewSection}>
                      {loadingReview ? (
                        <ActivityIndicator size="small" color="#0D5D2E" />
                      ) : review ? (
                        <View style={styles.existingReview}>
                          <View style={styles.reviewHeader}>
                            <Text style={styles.reviewLabel}>Votre avis:</Text>
                            <StarRating
                              rating={review.rating}
                              readonly={true}
                              size={20}
                            />
                          </View>
                          {review.comment && (
                            <Text style={styles.reviewComment}>
                              {review.comment}
                            </Text>
                          )}
                          <TouchableOpacity
                            style={styles.editReviewButton}
                            onPress={() => {
                              if (onRateDriver) {
                                onRateDriver(booking);
                              }
                            }}
                          >
                            <Text style={styles.editReviewButtonText}>
                              Modifier l'avis
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        (Platform.OS as string) === 'ios' ? (
                          <BlurView intensity={60} tint="light" style={styles.rateButtonBlur}>
                            <TouchableOpacity
                              style={styles.rateButtonTouchable}
                              onPress={() => {
                                console.log('Bouton noter le chauffeur pressé', { 
                                  hasOnRateDriver: !!onRateDriver, 
                                  bookingId: booking?.id,
                                  driverId: booking?.driver_id 
                                });
                                if (onRateDriver) {
                                  onRateDriver(booking);
                                } else {
                                  console.warn('onRateDriver n\'est pas défini');
                                }
                              }}
                              activeOpacity={0.7}
                            >
                              <Star size={18} color="#0D5D2E" />
                              <Text style={styles.rateButtonText}>
                                Noter le chauffeur
                              </Text>
                            </TouchableOpacity>
                          </BlurView>
                        ) : (
                          <TouchableOpacity
                            style={styles.rateButton}
                            onPress={() => {
                              console.log('Bouton noter le chauffeur pressé', { 
                                hasOnRateDriver: !!onRateDriver, 
                                bookingId: booking?.id,
                                driverId: booking?.driver_id 
                              });
                              if (onRateDriver) {
                                onRateDriver(booking);
                              } else {
                                console.warn('onRateDriver n\'est pas défini');
                              }
                            }}
                            activeOpacity={0.7}
                          >
                            <Star size={18} color="#0D5D2E" />
                            <Text style={styles.rateButtonText}>
                              Noter le chauffeur
                            </Text>
                          </TouchableOpacity>
                        )
                      )}
                    </View>
                  )}
                </View>
              )}

              {/* Détails de la réservation */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Détails</Text>
                <View style={styles.detailsList}>
                  <View style={styles.detailItem}>
                    <Calendar size={18} color="#8E8E93" />
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Date et heure</Text>
                      <Text style={styles.detailValue}>
                        {formatDate(booking.booking_date)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailItem}>
                    <Clock size={18} color="#8E8E93" />
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Durée</Text>
                      <Text style={styles.detailValue}>
                        {booking.duration_hours}h
                        {booking.rental_mode === 'period'
                          ? ' (Journalier)'
                          : ' (Forfait)'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailItem}>
                    <Users size={18} color="#8E8E93" />
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Passagers</Text>
                      <Text style={styles.detailValue}>
                        {booking.passenger_count} passager
                        {booking.passenger_count > 1 ? 's' : ''}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailItem}>
                    <MapPin size={18} color="#8E8E93" />
                    <View style={styles.detailContent}>
                      <Text style={styles.detailLabel}>Point de départ</Text>
                      <Text style={styles.detailValue}>
                        {booking.pickup_location}
                      </Text>
                    </View>
                  </View>

                  {booking.dropoff_location && (
                    <View style={styles.detailItem}>
                      <MapPin size={18} color="#8E8E93" />
                      <View style={styles.detailContent}>
                        <Text style={styles.detailLabel}>Destination</Text>
                        <Text style={styles.detailValue}>
                          {booking.dropoff_location}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              </View>

              {/* Informations de tarification */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Tarification</Text>
                <View style={styles.pricingDetails}>
                    <View style={styles.pricingRow}>
                      <Text style={styles.pricingLabel}>Prix de base</Text>
                      <Text style={styles.pricingValue}>
                        {extractPrice(booking.base_price).toLocaleString()} XOF
                      </Text>
                    </View>
                    {(() => {
                      const discount = extractPrice(booking.discount);
                      const basePrice = extractPrice(booking.base_price);
                      return discount > 0 && basePrice > 0 && (
                        <View style={styles.pricingRow}>
                          <Text style={styles.pricingLabel}>Réduction</Text>
                          <Text style={styles.pricingValueDiscount}>
                            -{((discount * 100) / basePrice).toFixed(0)}%
                          </Text>
                        </View>
                      );
                    })()}
                    <View
                      style={[
                        styles.pricingRow,
                        styles.pricingRowTotal,
                      ]}
                    >
                      <Text style={styles.pricingLabelTotal}>Total</Text>
                      <Text style={styles.pricingValueTotal}>
                        {extractPrice(booking.final_price).toLocaleString()} XOF
                      </Text>
                    </View>
                </View>
              </View>

              {/* Véhicules similaires en grille */}
              {similarVehicles.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Véhicules similaires</Text>
                  <VehicleImageGrid
                    vehicles={similarVehicles}
                    onVehiclePress={handleVehiclePress}
                    loading={loadingSimilarVehicles}
                  />
                </View>
              )}
            </ScrollView>
              </View>
            </BlurView>
          ) : (
            <View style={styles.modalContainer}>
              {/* Header */}
              <View style={styles.header}>
                <Text style={styles.title}>Détails de la réservation</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <X size={24} color="#030303" />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.content}
                contentContainerStyle={styles.contentContainer}
                showsVerticalScrollIndicator={true}
                bounces={true}
              >
                {/* Référence et Statut */}
                <View style={styles.section}>
                  <View style={styles.referenceRow}>
                    <Text style={styles.reference}>
                      #{booking.id.substring(0, 8).toUpperCase()}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: `${getStatusColor(booking.status)}20` },
                      ]}
                    >
                      {getStatusIcon(booking.status)}
                      <Text
                        style={[
                          styles.statusText,
                          { color: getStatusColor(booking.status) },
                        ]}
                      >
                        {getStatusLabel(booking.status)}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.price}>
                    {extractPrice(booking.final_price).toLocaleString()} XOF
                  </Text>
                  {/* Bouton Modifier ma réservation (tant que l'admin n'a pas confirmé) */}
                  {booking.status === 'pending' && onModifyBooking && (
                    <TouchableOpacity
                      style={styles.modifyButton}
                      onPress={() => {
                        onModifyBooking(booking);
                        onClose();
                      }}
                      activeOpacity={0.7}
                    >
                      <Pencil size={18} color="#0D5D2E" />
                      <Text style={styles.modifyButtonText}>Modifier ma réservation</Text>
                    </TouchableOpacity>
                  )}
                  {(booking.status === 'pending' || booking.status === 'confirmed') && onCancelBooking && (
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => onCancelBooking(booking)}
                      activeOpacity={0.7}
                    >
                      <Trash2 size={18} color="#FF3B30" />
                      <Text style={styles.cancelButtonText}>Annuler la réservation</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Informations du véhicule */}
                {booking.vehicles && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Véhicule</Text>
                    
                    {/* Galerie véhicule (photo_url + extra_photo_urls) */}
                    <View style={styles.vehicleImageContainer}>
                      <VehicleGallery
                        vehicle={booking.vehicles}
                        height={scaleHeight(200)}
                      />
                    </View>

                    {/* Détails du véhicule */}
                    <View style={styles.vehicleDetails}>
                      <Text style={styles.vehicleName}>
                        {booking.vehicles.make} {booking.vehicles.model}
                      </Text>
                      {booking.vehicles.license_plate && (
                        <Text style={styles.vehiclePlate}>
                          {booking.vehicles.license_plate}
                        </Text>
                      )}
                      {booking.vehicles.category && (
                        <Text style={styles.vehicleCategory}>
                          {booking.vehicles.category}
                        </Text>
                      )}
                    </View>
                  </View>
                )}

                {/* Informations du chauffeur */}
                {booking.drivers && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Chauffeur</Text>
                    <View style={styles.driverCard}>
                      <View style={styles.driverHeader}>
                        <UserCircle size={24} color="#0D5D2E" />
                        <Text style={styles.driverName}>
                          {booking.drivers.full_name}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.phoneRow}
                        onPress={() => handleCallDriver(booking.drivers!.phone)}
                      >
                        <Phone size={18} color="#0D5D2E" />
                        <Text style={styles.driverPhone}>
                          {booking.drivers.phone}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Section notation pour les réservations confirmées ou terminées */}
                    {(booking.status === 'completed' || booking.status === 'confirmed' || booking.status === 'in_progress') && booking.driver_id && (
                      <View style={styles.reviewSection}>
                        {loadingReview ? (
                          <ActivityIndicator size="small" color="#0D5D2E" />
                        ) : review ? (
                          <View style={styles.existingReview}>
                            <View style={styles.reviewHeader}>
                              <Text style={styles.reviewLabel}>Votre avis:</Text>
                              <StarRating
                                rating={review.rating}
                                readonly={true}
                                size={20}
                              />
                            </View>
                            {review.comment && (
                              <Text style={styles.reviewComment}>
                                {review.comment}
                              </Text>
                            )}
                            <TouchableOpacity
                              style={styles.editReviewButton}
                              onPress={() => {
                                if (onRateDriver) {
                                  onRateDriver(booking);
                                }
                              }}
                            >
                              <Text style={styles.editReviewButtonText}>
                                Modifier l'avis
                              </Text>
                            </TouchableOpacity>
                          </View>
                        ) : (
                          (Platform.OS as string) === 'ios' ? (
                            <BlurView intensity={60} tint="light" style={styles.rateButtonBlur}>
                              <TouchableOpacity
                                style={styles.rateButtonTouchable}
                                onPress={() => {
                                  if (onRateDriver) {
                                    onRateDriver(booking);
                                  }
                                }}
                                activeOpacity={0.7}
                              >
                                <Star size={18} color="#0D5D2E" />
                                <Text style={styles.rateButtonText}>
                                  Noter le chauffeur
                                </Text>
                              </TouchableOpacity>
                            </BlurView>
                          ) : (
                            <TouchableOpacity
                              style={styles.rateButton}
                              onPress={() => {
                                if (onRateDriver) {
                                  onRateDriver(booking);
                                }
                              }}
                              activeOpacity={0.7}
                            >
                              <Star size={18} color="#0D5D2E" />
                              <Text style={styles.rateButtonText}>
                                Noter le chauffeur
                              </Text>
                            </TouchableOpacity>
                          )
                        )}
                      </View>
                    )}
                  </View>
                )}

                {/* Détails de la réservation */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Détails</Text>
                  <View style={styles.detailsList}>
                    <View style={styles.detailItem}>
                      <Calendar size={18} color="#8E8E93" />
                      <View style={styles.detailContent}>
                        <Text style={styles.detailLabel}>Date et heure</Text>
                        <Text style={styles.detailValue}>
                          {formatDate(booking.booking_date)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.detailItem}>
                      <Clock size={18} color="#8E8E93" />
                      <View style={styles.detailContent}>
                        <Text style={styles.detailLabel}>Durée</Text>
                        <Text style={styles.detailValue}>
                          {booking.duration_hours}h
                          {booking.rental_mode === 'period'
                            ? ' (Journalier)'
                            : ' (Forfait)'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.detailItem}>
                      <Users size={18} color="#8E8E93" />
                      <View style={styles.detailContent}>
                        <Text style={styles.detailLabel}>Passagers</Text>
                        <Text style={styles.detailValue}>
                          {booking.passenger_count} passager
                          {booking.passenger_count > 1 ? 's' : ''}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.detailItem}>
                      <MapPin size={18} color="#8E8E93" />
                      <View style={styles.detailContent}>
                        <Text style={styles.detailLabel}>Point de départ</Text>
                        <Text style={styles.detailValue}>
                          {booking.pickup_location}
                        </Text>
                      </View>
                    </View>

                    {booking.dropoff_location && (
                      <View style={styles.detailItem}>
                        <MapPin size={18} color="#8E8E93" />
                        <View style={styles.detailContent}>
                          <Text style={styles.detailLabel}>Destination</Text>
                          <Text style={styles.detailValue}>
                            {booking.dropoff_location}
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                </View>

                {/* Informations de tarification */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Tarification</Text>
                  <View style={styles.pricingDetails}>
                    <View style={styles.pricingRow}>
                      <Text style={styles.pricingLabel}>Prix de base</Text>
                      <Text style={styles.pricingValue}>
                        {extractPrice(booking.base_price).toLocaleString()} XOF
                      </Text>
                    </View>
                    {(() => {
                      const discount = extractPrice(booking.discount);
                      const basePrice = extractPrice(booking.base_price);
                      return discount > 0 && basePrice > 0 && (
                        <View style={styles.pricingRow}>
                          <Text style={styles.pricingLabel}>Réduction</Text>
                          <Text style={styles.pricingValueDiscount}>
                            -{((discount * 100) / basePrice).toFixed(0)}%
                          </Text>
                        </View>
                      );
                    })()}
                    <View
                      style={[
                        styles.pricingRow,
                        styles.pricingRowTotal,
                      ]}
                    >
                      <Text style={styles.pricingLabelTotal}>Total</Text>
                      <Text style={styles.pricingValueTotal}>
                        {extractPrice(booking.final_price).toLocaleString()} XOF
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Véhicules similaires en grille */}
                {similarVehicles.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Véhicules similaires</Text>
                    <VehicleImageGrid
                      vehicles={similarVehicles}
                      onVehiclePress={handleVehiclePress}
                      loading={loadingSimilarVehicles}
                    />
                  </View>
                )}
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: (Platform.OS as string) === 'ios' ? 'rgba(0, 0, 0, 0.5)' : 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  overlayTouchable: {
    flex: 1,
  },
  modalContainerBlur: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '100%',
    minHeight: '75%',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '100%',
    minHeight: '75%',
    flex: 1,
  },
  headerBlur: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(20),
    paddingBottom: scaleHeight(16),
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: scaleFont(20),
    fontWeight: '700',
    color: '#030303',
  },
  closeButton: {
    padding: scaleWidth(4),
  },
  content: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  contentContainer: {
    paddingHorizontal: scaleWidth(20),
    paddingBottom: (Platform.OS as string) === 'ios' ? scaleHeight(40) : scaleHeight(30),
    paddingTop: scaleHeight(8),
    backgroundColor: '#FFFFFF',
    flexGrow: 1,
  },
  section: {
    paddingVertical: scaleHeight(20),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
  },
  referenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scaleHeight(12),
  },
  reference: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#8E8E93',
  },
  navetteTypeText: {
    fontSize: scaleFont(13),
    fontWeight: '600',
    color: '#0D5D2E',
    marginTop: scaleHeight(6),
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(6),
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(4),
    borderRadius: 12,
  },
  statusText: {
    fontSize: scaleFont(12),
    fontWeight: '600',
  },
  price: {
    fontSize: scaleFont(24),
    fontWeight: '700',
    color: '#0D5D2E',
  },
  modifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scaleWidth(8),
    marginTop: scaleHeight(16),
    paddingVertical: scaleHeight(12),
    paddingHorizontal: scaleWidth(16),
    backgroundColor: 'rgba(13, 93, 46, 0.12)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(13, 93, 46, 0.35)',
  },
  modifyButtonText: {
    fontSize: scaleFont(15),
    fontWeight: '600',
    color: '#0D5D2E',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scaleWidth(8),
    marginTop: scaleHeight(8),
    marginHorizontal: scaleWidth(16),
    paddingVertical: scaleHeight(10),
    paddingHorizontal: scaleWidth(16),
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.35)',
  },
  cancelButtonText: {
    fontSize: scaleFont(15),
    fontWeight: '600',
    color: '#FF3B30',
  },
  sectionTitle: {
    fontSize: scaleFont(18),
    fontWeight: '700',
    color: '#030303',
    marginBottom: scaleHeight(16),
  },
  vehicleImageContainer: {
    width: '100%',
    marginBottom: scaleHeight(16),
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  vehicleImage: {
    width: '100%',
    height: scaleHeight(200),
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
  },
  vehicleImagePlaceholder: {
    width: '100%',
    height: scaleHeight(200),
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
    overflow: 'hidden',
  },
  vehicleImagePlaceholderText: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
    marginTop: scaleHeight(8),
  },
  vehicleDetails: {
    width: '100%',
  },
  vehicleName: {
    fontSize: scaleFont(18),
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: '#030303',
    marginBottom: scaleHeight(4),
  },
  vehiclePlate: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
    marginBottom: scaleHeight(4),
  },
  vehicleCategoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(4),
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    marginTop: scaleHeight(4),
  },
  vehicleCategoryBadgeConfort: {
    backgroundColor: '#0D5D2E',
  },
  vehicleCategory: {
    fontSize: scaleFont(12),
    color: '#0D5D2E',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  vehicleCategoryConfort: {
    color: '#FFFFFF',
  },
  driverCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    padding: scaleWidth(16),
    marginBottom: scaleHeight(12),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 32,
    elevation: 8,
  },
  driverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(12),
    marginBottom: scaleHeight(12),
  },
  driverName: {
    fontSize: scaleFont(16),
    fontWeight: '700',
    color: '#030303',
    flex: 1,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(8),
    paddingVertical: scaleHeight(8),
    paddingHorizontal: scaleWidth(12),
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
  },
  driverPhone: {
    fontSize: scaleFont(14),
    color: '#0D5D2E',
    fontWeight: '600',
    flex: 1,
  },
  reviewSection: {
    marginTop: scaleHeight(12),
  },
  rateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scaleWidth(8),
    paddingVertical: scaleHeight(12),
    paddingHorizontal: scaleWidth(16),
    backgroundColor: 'rgba(13, 93, 46, 0.08)', // #0D5D2E with reduced opacity for Android
    borderRadius: 8,
  },
  rateButtonBlur: {
    borderRadius: 8,
    backgroundColor: 'rgba(13, 93, 46, 0.08)', // #0D5D2E with reduced opacity
    overflow: 'hidden',
  },
  rateButtonTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scaleWidth(8),
    paddingVertical: scaleHeight(12),
    paddingHorizontal: scaleWidth(16),
  },
  rateButtonText: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#0D5D2E',
  },
  existingReview: {
    backgroundColor: (Platform.OS as string) === 'ios' ? 'rgba(255, 255, 255, 0.95)' : '#FFFFFF',
    borderRadius: 8,
    padding: scaleWidth(16),
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: scaleHeight(12),
  },
  reviewLabel: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#030303',
  },
  reviewComment: {
    fontSize: scaleFont(13),
    color: '#030303',
    marginTop: scaleHeight(8),
    lineHeight: scaleHeight(20),
  },
  editReviewButton: {
    marginTop: scaleHeight(12),
    paddingVertical: scaleHeight(8),
    alignItems: 'center',
  },
  editReviewButtonText: {
    fontSize: scaleFont(12),
    color: '#0D5D2E',
    fontWeight: '600',
  },
  detailsList: {
    gap: scaleHeight(16),
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: scaleWidth(12),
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
  pricingDetails: {
    gap: scaleHeight(12),
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pricingLabel: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
  },
  pricingValue: {
    fontSize: scaleFont(14),
    color: '#030303',
    fontWeight: '500',
  },
  pricingValueDiscount: {
    fontSize: scaleFont(14),
    color: '#0D5D2E',
    fontWeight: '600',
  },
  pricingRowTotal: {
    paddingTop: scaleHeight(12),
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    marginTop: scaleHeight(4),
  },
  pricingLabelTotal: {
    fontSize: scaleFont(16),
    fontWeight: '700',
    color: '#030303',
  },
  pricingValueTotal: {
    fontSize: scaleFont(18),
    fontWeight: '700',
    color: '#0D5D2E',
  },
});
