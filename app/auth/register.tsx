import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mail, Lock, User, Phone, Eye, EyeOff } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { signUp } from '@/lib/auth';
import Button from '@/components/Button';

export default function RegisterScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    if (!fullName || !email || !password || !confirmPassword) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires');
      return false;
    }

    if (password.length < 6) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 6 caractères');
      return false;
    }

    if (password !== confirmPassword) {
      Alert.alert('Erreur', 'Les mots de passe ne correspondent pas');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Erreur', 'Veuillez entrer une adresse email valide');
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    try {
      setLoading(true);

      // Inscription via la fonction d'authentification
      // Le profil est créé automatiquement par le trigger PostgreSQL
      const { user, session, error } = await signUp({
        email: email.trim().toLowerCase(),
        password,
        fullName: fullName.trim(),
        phone: phone?.trim() || undefined,
      });

      if (error) {
        // Gestion des erreurs avec messages utilisateur appropriés
        let errorMessage = 'Une erreur est survenue lors de l\'inscription';
        
        if (error.message?.includes('Failed to fetch') || error.message?.includes('ERR_NAME_NOT_RESOLVED')) {
          errorMessage = 
            'Impossible de se connecter au serveur.\n\n' +
            'Vérifiez :\n' +
            '• Votre connexion internet\n' +
            '• Le fichier .env est configuré\n' +
            '• L\'URL Supabase est correcte';
        } else if (String(error?.code) === '403' || error?.status === 403) {
          errorMessage = 'Accès refusé. Vérifiez vos permissions.';
        } else if (error.message?.includes('already registered') || error.message?.includes('already exists') || error.code === 'signup_disabled') {
          errorMessage = 'Cet email est déjà utilisé ou l\'inscription est désactivée';
        } else if (error.message?.includes('Invalid email') || error.code === 'invalid_email') {
          errorMessage = 'Veuillez entrer une adresse email valide';
        } else if (error.message?.includes('Password') || error.code === 'weak_password') {
          errorMessage = 'Le mot de passe est trop faible. Utilisez au moins 6 caractères.';
        } else if (error.message) {
          errorMessage = error.message;
        }

        Alert.alert('Erreur d\'inscription', errorMessage);
        return;
      }

      // Vérifier si l'utilisateur a été créé
      if (user) {
        // Le profil est créé automatiquement par le trigger PostgreSQL
        // Aucune action supplémentaire n'est nécessaire
        
        if (session) {
          // L'utilisateur est directement connecté (email confirmé ou confirmation désactivée)
          Alert.alert(
            'Inscription réussie',
            'Votre compte a été créé avec succès !',
            [
              {
                text: 'OK',
                onPress: () => router.replace('/(tabs)'),
              },
            ]
          );
        } else {
          // Un email de confirmation a été envoyé
          Alert.alert(
            'Inscription réussie',
            'Un email de confirmation a été envoyé à votre adresse. Veuillez vérifier votre boîte de réception et cliquer sur le lien pour activer votre compte.',
            [
              {
                text: 'OK',
                onPress: () => router.replace('/auth/login'),
              },
            ]
          );
        }
      }
    } catch (error: any) {
      console.error('Erreur inattendue lors de l\'inscription:', error);
      Alert.alert(
        'Erreur d\'inscription',
        'Une erreur inattendue est survenue. Veuillez réessayer.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Image 
              source={require('@/assets/images/next.png')} 
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.subtitle}>Créez votre compte</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <User size={20} color="#8E8E93" strokeWidth={2} />
              <TextInput
                style={styles.input}
                placeholder="Nom complet *"
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
                placeholderTextColor="#8E8E93"
              />
            </View>

            <View style={styles.inputContainer}>
              <Mail size={20} color="#8E8E93" strokeWidth={2} />
              <TextInput
                style={styles.input}
                placeholder="Email *"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                placeholderTextColor="#8E8E93"
              />
            </View>

            <View style={styles.inputContainer}>
              <Phone size={20} color="#8E8E93" strokeWidth={2} />
              <TextInput
                style={styles.input}
                placeholder="Téléphone (optionnel)"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholderTextColor="#8E8E93"
              />
            </View>

            <View style={styles.inputContainer}>
              <Lock size={20} color="#8E8E93" strokeWidth={2} />
              <TextInput
                style={styles.input}
                placeholder="Mot de passe *"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                placeholderTextColor="#8E8E93"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
                activeOpacity={0.7}>
                {showPassword ? (
                  <EyeOff size={20} color="#8E8E93" strokeWidth={2} />
                ) : (
                  <Eye size={20} color="#8E8E93" strokeWidth={2} />
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Lock size={20} color="#8E8E93" strokeWidth={2} />
              <TextInput
                style={styles.input}
                placeholder="Confirmer le mot de passe *"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                placeholderTextColor="#8E8E93"
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                style={styles.eyeIcon}
                activeOpacity={0.7}>
                {showConfirmPassword ? (
                  <EyeOff size={20} color="#8E8E93" strokeWidth={2} />
                ) : (
                  <Eye size={20} color="#8E8E93" strokeWidth={2} />
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.hint}>* Champs obligatoires</Text>

            <Button
              title="S'inscrire"
              onPress={handleRegister}
              loading={loading}
              disabled={loading}
              fullWidth
            />

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>Vous avez déjà un compte ?</Text>
              <TouchableOpacity
                onPress={() => router.back()}
                activeOpacity={0.7}>
                <Text style={styles.loginLink}>Se connecter</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 180,
    height: 60,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#8E8E93',
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1C1C1E',
    paddingVertical: 12,
    marginLeft: 12,
  },
  eyeIcon: {
    padding: 4,
  },
  hint: {
    fontSize: 12,
    color: '#8E8E93',
    marginBottom: 24,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
  },
  loginText: {
    fontSize: 14,
    color: '#8E8E93',
  },
  loginLink: {
    fontSize: 14,
    color: '#178d44',
    fontWeight: '600',
  },
});

