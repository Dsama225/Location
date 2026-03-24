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
import { Mail, Lock, Eye, EyeOff } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { signIn } from '@/lib/auth';
import Button from '@/components/Button';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    try {
      setLoading(true);

      // Connexion via la fonction d'authentification
      // Le profil existe déjà (créé par le trigger lors de l'inscription)
      const { session, error } = await signIn({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        // Log détaillé pour le débogage
        console.error('[Login] Erreur de connexion:', {
          message: error.message,
          code: error.code,
          status: error.status,
          name: error.name,
        });
        
        // Gestion des erreurs avec messages utilisateur appropriés
        let errorMessage = 'Une erreur est survenue lors de la connexion';
        
        // Erreur réseau (status 0 ou Network request failed)
        if (error.status === 0 || 
            error.message?.includes('Network request failed') || 
            error.message?.includes('Failed to fetch') || 
            error.message?.includes('ERR_NAME_NOT_RESOLVED')) {
          errorMessage = 
            'Erreur de connexion réseau.\n\n' +
            'Vérifiez :\n' +
            '• Votre connexion internet\n' +
            '• Que l\'application a été redémarrée après modification du .env\n' +
            '• L\'URL Supabase dans le fichier .env\n\n' +
            `URL configurée: ${process.env.EXPO_PUBLIC_SUPABASE_URL || 'Non définie'}`;
        } else if (String(error?.code) === '403' || error?.status === 403) {
          errorMessage = 'Accès refusé. Vérifiez vos permissions ou contactez le support.';
        } else if (error.message === 'Invalid login credentials' || error.message?.includes('Invalid')) {
          errorMessage = 'Email ou mot de passe incorrect';
        } else if (error.message) {
          errorMessage = error.message;
        }

        Alert.alert('Erreur de connexion', errorMessage);
        return;
      }

      // Si la connexion réussit, rediriger vers l'application
      if (session) {
        router.replace('/(tabs)');
      }
    } catch (error: any) {
      console.error('Erreur inattendue lors de la connexion:', error);
      Alert.alert(
        'Erreur de connexion',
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
            <Text style={styles.subtitle}>Bienvenue ! Connectez-vous</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <Mail size={20} color="#8E8E93" strokeWidth={2} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                placeholderTextColor="#8E8E93"
              />
            </View>

            <View style={styles.inputContainer}>
              <Lock size={20} color="#8E8E93" strokeWidth={2} />
              <TextInput
                style={styles.input}
                placeholder="Mot de passe"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="password"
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

            <TouchableOpacity
              style={styles.forgotPassword}
              onPress={() => router.push('/auth/forgot-password')}
              activeOpacity={0.7}>
              <Text style={styles.forgotPasswordText}>Mot de passe oublié ?</Text>
            </TouchableOpacity>

            <Button
              title="Se connecter"
              onPress={handleLogin}
              loading={loading}
              disabled={loading}
              fullWidth
            />

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OU</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.signupContainer}>
              <Text style={styles.signupText}>Pas encore de compte ?</Text>
              <TouchableOpacity
                onPress={() => router.push('/auth/register')}
                activeOpacity={0.7}>
                <Text style={styles.signupLink}>S'inscrire</Text>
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
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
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
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#178d44',
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 32,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E5E5',
  },
  dividerText: {
    fontSize: 14,
    color: '#8E8E93',
    marginHorizontal: 16,
  },
  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  signupText: {
    fontSize: 14,
    color: '#8E8E93',
  },
  signupLink: {
    fontSize: 14,
    color: '#178d44',
    fontWeight: '600',
  },
});

