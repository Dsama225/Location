import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Bell, Car, Calendar, User, X, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { useNotifications } from '@/hooks/useNotifications';
import { useNotificationsCount } from '@/contexts/NotificationsCountContext';
import { Notification } from '@/services/notificationService';
import { scaleFont, scaleHeight, scaleWidth } from '@/lib/responsive';

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refresh,
  } = useNotifications();
  const { refresh: refreshCount } = useNotificationsCount();
  const [markingAsRead, setMarkingAsRead] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const notificationsPerPage = 5;

  useFocusEffect(
    useCallback(() => {
      refresh();
      refreshCount();
      setCurrentPage(1); // Réinitialiser à la première page
    }, [refresh, refreshCount])
  );

  // Calculer les notifications à afficher pour la page actuelle
  const totalPages = Math.ceil(notifications.length / notificationsPerPage);
  const startIndex = (currentPage - 1) * notificationsPerPage;
  const endIndex = startIndex + notificationsPerPage;
  const displayedNotifications = notifications.slice(startIndex, endIndex);

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      setMarkingAsRead(notificationId);
      await markAsRead(notificationId);
      await refreshCount();
    } catch (error: any) {
      console.error('Erreur lors de la mise à jour de la notification:', error);
      Alert.alert('Erreur', 'Impossible de marquer la notification comme lue');
    } finally {
      setMarkingAsRead(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
      await refreshCount();
      Alert.alert('Succès', 'Toutes les notifications ont été marquées comme lues');
    } catch (error: any) {
      console.error('Erreur lors de la mise à jour des notifications:', error);
      Alert.alert('Erreur', 'Impossible de marquer toutes les notifications comme lues');
    }
  };


  const handleDelete = async (notificationId: string) => {
    Alert.alert(
      'Supprimer la notification',
      'Êtes-vous sûr de vouloir supprimer cette notification ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(notificationId);
              await deleteNotification(notificationId);
              await refreshCount();
            } catch (error: any) {
              console.error('Erreur lors de la suppression de la notification:', error);
              Alert.alert('Erreur', 'Impossible de supprimer la notification');
            } finally {
              setDeleting(null);
            }
          },
        },
      ]
    );
  };

  const getNotificationIcon = (type: Notification['type']) => {
    let icon, bgColor, iconColor;
    switch (type) {
      case 'vehicle_added':
        icon = <Car size={24} color="#FFFFFF" />;
        bgColor = '#0D5D2E';
        break;
      case 'booking_status_changed':
      case 'booking_confirmed':
      case 'booking_completed':
      case 'booking_cancelled':
        icon = <Calendar size={24} color="#FFFFFF" />;
        bgColor = '#0D5D2E';
        break;
      case 'driver_assigned':
        icon = <User size={24} color="#FFFFFF" />;
        bgColor = '#0D5D2E';
        break;
      default:
        icon = <Bell size={24} color="#FFFFFF" />;
        bgColor = '#0D5D2E';
    }
    return (
      <View style={[styles.iconCircle, { backgroundColor: bgColor }]}>
        {icon}
      </View>
    );
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

      if (diffInHours < 1) {
        const diffInMinutes = Math.floor(diffInHours * 60);
        return `il y a ${diffInMinutes} min`;
      } else if (diffInHours < 24) {
        const hours = Math.floor(diffInHours);
        return `il y a ${hours} h`;
      } else if (diffInHours < 48) {
        return 'Hier';
      } else {
        const day = date.getDate();
        const month = date.getMonth() + 1;
        const year = date.getFullYear();
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        const monthNames = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
        return `${day} ${monthNames[month - 1]} ${year} à ${hours}:${minutes}`;
      }
    } catch (error) {
      return dateString;
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Light background matching app theme */}
      <View style={styles.background} />
      
      {/* Header with glassmorphism */}
      <SafeAreaView edges={['top']} style={styles.headerContainer}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <View style={styles.backButtonCircle}>
              <X size={20} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
          {unreadCount > 0 && (
            <TouchableOpacity
              onPress={handleMarkAllAsRead}
              style={styles.markAllButton}
            >
              <Text style={styles.markAllText}>Tout marquer lu</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>

      {/* Title */}
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Centre de notifications</Text>
      </View>

      {/* Content */}
      {loading && notifications.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0D5D2E" />
          <Text style={styles.loadingText}>Chargement des notifications...</Text>
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Bell size={64} color="#8E8E93" />
          <Text style={styles.emptyTitle}>Aucune notification</Text>
          <Text style={styles.emptyText}>
            Vous n'avez pas encore de notifications
          </Text>
        </View>
      ) : (
        <>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl 
                refreshing={loading} 
                onRefresh={refresh}
                tintColor="#0D5D2E"
                colors={['#0D5D2E']}
              />
            }
          >
            {displayedNotifications.map((notification) => (
            <TouchableOpacity
              key={notification.id}
              style={styles.notificationCardWrapper}
              onPress={() => {
                if (!notification.is_read) {
                  handleMarkAsRead(notification.id);
                }
                // Navigation vers la réservation si applicable
                if (notification.booking_id) {
                  // router.push(`/bookings/${notification.booking_id}`);
                }
              }}
              onLongPress={() => {
                Alert.alert(
                  'Actions',
                  'Que souhaitez-vous faire ?',
                  [
                    { text: 'Annuler', style: 'cancel' },
                    !notification.is_read && {
                      text: 'Marquer comme lu',
                      onPress: () => handleMarkAsRead(notification.id),
                    },
                    {
                      text: 'Supprimer',
                      style: 'destructive',
                      onPress: () => handleDelete(notification.id),
                    },
                  ].filter(Boolean) as any
                );
              }}
            >
              <BlurView 
                intensity={80} 
                tint="light" 
                style={[
                  styles.notificationCard,
                  !notification.is_read && styles.unreadCard,
                ]}
              >
                <View style={styles.notificationContent}>
                  {/* Icon */}
                  <View style={styles.iconContainer}>
                    {getNotificationIcon(notification.type)}
                  </View>
                  
                  {/* Text content */}
                  <View style={styles.textContainer}>
                    <Text style={styles.notificationTitle} numberOfLines={1}>
                      {notification.title}
                    </Text>
                    <Text style={styles.notificationMessage} numberOfLines={2}>
                      {notification.message}
                    </Text>
                  </View>
                  
                  {/* Timestamp */}
                  <View style={styles.timestampContainer}>
                    <Text style={styles.notificationDate}>
                      {formatDate(notification.created_at)}
                    </Text>
                    {!notification.is_read && (
                      <View style={styles.unreadIndicator} />
                    )}
                  </View>
                </View>
              </BlurView>
            </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Pagination */}
          {notifications.length > notificationsPerPage && (
            <View style={styles.paginationContainer}>
              <BlurView intensity={80} tint="light" style={styles.paginationBlur}>
                <TouchableOpacity
                  onPress={handlePreviousPage}
                  disabled={currentPage === 1}
                  style={[
                    styles.paginationButton,
                    currentPage === 1 && styles.paginationButtonDisabled,
                  ]}
                >
                  <ChevronLeft 
                    size={20} 
                    color={currentPage === 1 ? '#8E8E93' : '#0D5D2E'} 
                  />
                </TouchableOpacity>

                <Text style={styles.paginationText}>
                  Page {currentPage} / {totalPages}
                </Text>

                <TouchableOpacity
                  onPress={handleNextPage}
                  disabled={currentPage === totalPages}
                  style={[
                    styles.paginationButton,
                    currentPage === totalPages && styles.paginationButtonDisabled,
                  ]}
                >
                  <ChevronRight 
                    size={20} 
                    color={currentPage === totalPages ? '#8E8E93' : '#0D5D2E'} 
                  />
                </TouchableOpacity>
              </BlurView>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F2F2F7',
  },
  headerContainer: {
    zIndex: 10,
    paddingTop: scaleHeight(-5.775), // Monter de 15% au total (ajustement négatif)
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scaleWidth(16),
    paddingVertical: scaleHeight(6.12), // Réduit de 15% supplémentaire (7.2 * 0.85)
  },
  backButton: {
    padding: scaleWidth(8),
    paddingVertical: scaleHeight(4.08), // Réduit de 15% supplémentaire (4.8 * 0.85)
  },
  backButtonCircle: {
    width: scaleWidth(36),
    height: scaleWidth(36),
    borderRadius: scaleWidth(18),
    backgroundColor: '#0D5D2E',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0D5D2E',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  markAllButton: {
    padding: scaleWidth(8),
    paddingVertical: scaleHeight(4.08), // Réduit de 15% supplémentaire (4.8 * 0.85)
  },
  markAllText: {
    fontSize: scaleFont(14),
    color: '#0D5D2E',
    fontWeight: '600',
  },
  titleContainer: {
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(24),
    paddingBottom: scaleHeight(16),
  },
  title: {
    fontSize: scaleFont(32),
    fontWeight: '700',
    color: '#1C1C1E',
    letterSpacing: -0.5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: scaleHeight(16),
    fontSize: scaleFont(16),
    color: '#8E8E93',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(32),
  },
  emptyTitle: {
    fontSize: scaleFont(20),
    fontWeight: '600',
    color: '#1C1C1E',
    marginTop: scaleHeight(24),
    marginBottom: scaleHeight(8),
  },
  emptyText: {
    fontSize: scaleFont(16),
    color: '#8E8E93',
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: scaleWidth(16),
    paddingBottom: scaleHeight(24),
  },
  notificationCardWrapper: {
    marginBottom: scaleHeight(12),
  },
  notificationCard: {
    borderRadius: 20,
    padding: scaleWidth(16),
    borderWidth: 0,
    overflow: 'hidden',
    backgroundColor: 'rgba(13, 93, 46, 0.08)',
    shadowColor: '#0D5D2E',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  unreadCard: {
    borderWidth: 0,
    backgroundColor: 'rgba(13, 93, 46, 0.12)',
    shadowColor: '#0D5D2E',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconContainer: {
    marginRight: scaleWidth(14),
  },
  iconCircle: {
    width: scaleWidth(48),
    height: scaleWidth(48),
    borderRadius: scaleWidth(24),
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0D5D2E',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  textContainer: {
    flex: 1,
    marginRight: scaleWidth(8),
  },
  notificationTitle: {
    fontSize: scaleFont(16),
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: scaleHeight(6),
    lineHeight: scaleHeight(22),
  },
  notificationMessage: {
    fontSize: scaleFont(14),
    color: '#3A3A3C',
    lineHeight: scaleHeight(20),
  },
  timestampContainer: {
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    minWidth: scaleWidth(70),
  },
  notificationDate: {
    fontSize: scaleFont(12),
    color: '#8E8E93',
    marginBottom: scaleHeight(4),
  },
  unreadIndicator: {
    width: scaleWidth(6),
    height: scaleWidth(6),
    borderRadius: scaleWidth(3),
    backgroundColor: '#0D5D2E',
    marginTop: scaleHeight(4),
  },
  paginationContainer: {
    paddingHorizontal: scaleWidth(16),
    paddingBottom: scaleHeight(16),
    paddingTop: scaleHeight(8),
  },
  paginationBlur: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    paddingVertical: scaleHeight(12),
    paddingHorizontal: scaleWidth(16),
    backgroundColor: 'rgba(13, 93, 46, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(13, 93, 46, 0.1)',
  },
  paginationButton: {
    padding: scaleWidth(8),
    borderRadius: 8,
  },
  paginationButtonDisabled: {
    opacity: 0.4,
  },
  paginationText: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#1C1C1E',
    marginHorizontal: scaleWidth(16),
  },
});
