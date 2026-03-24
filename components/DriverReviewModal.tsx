import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { X } from 'lucide-react-native';
import StarRating from './StarRating';
import { scaleWidth, scaleHeight, scaleFont } from '@/lib/responsive';
import { supabase } from '@/lib/supabaseClient';

interface DriverReviewModalProps {
  visible: boolean;
  onClose: () => void;
  bookingId: string;
  driverId: string;
  driverName: string;
  onReviewSubmitted?: () => void;
}

export default function DriverReviewModal({
  visible,
  onClose,
  bookingId,
  driverId,
  driverName,
  onReviewSubmitted,
}: DriverReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert('Erreur', 'Veuillez sélectionner une note');
      return;
    }

    try {
      setSubmitting(true);

      // Récupérer l'utilisateur actuel
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert('Erreur', 'Vous devez être connecté pour noter un chauffeur');
        return;
      }

      // Insérer ou mettre à jour l'avis
      const payload = {
          booking_id: bookingId,
          driver_id: driverId,
          user_id: user.id,
          rating,
          comment: comment.trim() || null,
        };
        const { error } = await (supabase as any)
          .from('driver_reviews')
          .upsert(payload, { onConflict: 'booking_id,user_id' });

      if (error) {
        throw error;
      }

      Alert.alert('Succès', 'Votre avis a été enregistré avec succès', [
        {
          text: 'OK',
          onPress: () => {
            setRating(0);
            setComment('');
            onClose();
            if (onReviewSubmitted) {
              onReviewSubmitted();
            }
          },
        },
      ]);
    } catch (error: any) {
      console.error('Erreur lors de l\'enregistrement de l\'avis:', error);
      Alert.alert('Erreur', error.message || 'Impossible d\'enregistrer votre avis');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) {
      setRating(0);
      setComment('');
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={80} tint="light" style={styles.modalContainerBlur}>
            <View style={styles.modalContainer}>
              {/* Header */}
              <View style={styles.header}>
                <Text style={styles.title}>Noter le chauffeur</Text>
                <TouchableOpacity
                  onPress={handleClose}
                  disabled={submitting}
                  style={styles.closeButton}
                >
                  <X size={24} color="#030303" />
                </TouchableOpacity>
              </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Driver Info */}
            <View style={styles.driverInfo}>
              <Text style={styles.driverName}>{driverName}</Text>
              <Text style={styles.subtitle}>Comment avez-vous trouvé cette prestation ?</Text>
            </View>

            {/* Rating Section */}
            <View style={styles.ratingSection}>
              <Text style={styles.ratingLabel}>Note</Text>
              <View style={styles.starContainer}>
                <StarRating
                  rating={rating}
                  onRatingChange={setRating}
                  size={40}
                  readonly={false}
                />
              </View>
              {rating > 0 && (
                <Text style={styles.ratingText}>
                  {rating} étoile{rating > 1 ? 's' : ''} sur 5
                </Text>
              )}
            </View>

            {/* Comment Section */}
            <View style={styles.commentSection}>
              <Text style={styles.commentLabel}>Commentaire (optionnel)</Text>
              <TextInput
                style={styles.commentInput}
                placeholder="Décrivez votre expérience avec ce chauffeur..."
                placeholderTextColor="#8E8E93"
                multiline
                numberOfLines={5}
                value={comment}
                onChangeText={setComment}
                maxLength={500}
                editable={!submitting}
              />
              <Text style={styles.charCount}>
                {comment.length}/500 caractères
              </Text>
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.cancelButton, submitting && styles.buttonDisabled]}
              onPress={handleClose}
              disabled={submitting}
            >
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.submitButton,
                (rating === 0 || submitting) && styles.buttonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={rating === 0 || submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>Envoyer</Text>
              )}
            </TouchableOpacity>
          </View>
            </View>
          </BlurView>
        ) : (
          <View style={styles.modalContainer}>
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>Noter le chauffeur</Text>
              <TouchableOpacity
                onPress={handleClose}
                disabled={submitting}
                style={styles.closeButton}
              >
                <X size={24} color="#030303" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
              {/* Driver Info */}
              <View style={styles.driverInfo}>
                <Text style={styles.driverName}>{driverName}</Text>
                <Text style={styles.subtitle}>Comment avez-vous trouvé cette prestation ?</Text>
              </View>

              {/* Rating Section */}
              <View style={styles.ratingSection}>
                <Text style={styles.ratingLabel}>Note</Text>
                <View style={styles.starContainer}>
                  <StarRating
                    rating={rating}
                    onRatingChange={setRating}
                    size={40}
                    readonly={false}
                  />
                </View>
                {rating > 0 && (
                  <Text style={styles.ratingText}>
                    {rating} étoile{rating > 1 ? 's' : ''} sur 5
                  </Text>
                )}
              </View>

              {/* Comment Section */}
              <View style={styles.commentSection}>
                <Text style={styles.commentLabel}>Commentaire (optionnel)</Text>
                <TextInput
                  style={styles.commentInput}
                  placeholder="Décrivez votre expérience avec ce chauffeur..."
                  placeholderTextColor="#8E8E93"
                  multiline
                  numberOfLines={5}
                  textAlignVertical="top"
                  value={comment}
                  onChangeText={setComment}
                  maxLength={500}
                  editable={!submitting}
                />
                <Text style={styles.charCount}>
                  {comment.length}/500 caractères
                </Text>
              </View>
            </ScrollView>

            {/* Footer */}
            <View style={styles.footer}>
              <TouchableOpacity
                style={[styles.cancelButton, submitting && styles.buttonDisabled]}
                onPress={handleClose}
                disabled={submitting}
              >
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.submitButton,
                  (rating === 0 || submitting) && styles.buttonDisabled,
                ]}
                onPress={handleSubmit}
                disabled={rating === 0 || submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>Envoyer</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: Platform.OS === 'ios' ? 'transparent' : '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    minHeight: '60%',
    paddingBottom: Platform.OS === 'ios' ? scaleHeight(34) : scaleHeight(20),
  },
  modalContainerBlur: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    maxHeight: '90%',
    minHeight: '60%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(20),
    paddingBottom: scaleHeight(16),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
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
    paddingHorizontal: scaleWidth(20),
  },
  driverInfo: {
    paddingVertical: scaleHeight(20),
    alignItems: 'center',
  },
  driverName: {
    fontSize: scaleFont(18),
    fontWeight: '700',
    color: '#030303',
    marginBottom: scaleHeight(8),
  },
  subtitle: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
    textAlign: 'center',
  },
  ratingSection: {
    alignItems: 'center',
    paddingVertical: scaleHeight(20),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  ratingLabel: {
    fontSize: scaleFont(16),
    fontWeight: '600',
    color: '#030303',
    marginBottom: scaleHeight(16),
  },
  starContainer: {
    marginBottom: scaleHeight(12),
  },
  ratingText: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
  },
  commentSection: {
    paddingVertical: scaleHeight(20),
  },
  commentLabel: {
    fontSize: scaleFont(16),
    fontWeight: '600',
    color: '#030303',
    marginBottom: scaleHeight(12),
  },
  commentInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    padding: scaleWidth(16),
    fontSize: scaleFont(14),
    color: '#030303',
    minHeight: scaleHeight(120),
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: scaleFont(12),
    color: '#8E8E93',
    textAlign: 'right',
    marginTop: scaleHeight(8),
  },
  footer: {
    flexDirection: 'row',
    gap: scaleWidth(12),
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(16),
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: scaleHeight(14),
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: scaleFont(16),
    fontWeight: '600',
    color: '#030303',
  },
  submitButton: {
    flex: 1,
    paddingVertical: scaleHeight(14),
    borderRadius: 12,
    backgroundColor: '#0D5D2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    fontSize: scaleFont(16),
    fontWeight: '600',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
