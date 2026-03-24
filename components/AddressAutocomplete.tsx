import { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Text,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { MapPin } from 'lucide-react-native';

interface Location {
  address: string;
  latitude: number;
  longitude: number;
}

interface AddressAutocompleteProps {
  placeholder: string;
  value: string;
  onLocationSelect: (location: Location) => void;
  onChangeText?: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  /** Style du conteneur du champ (ex: fond blanc sur carte verte) */
  inputContainerStyle?: object;
  /** À passer à true quand le champ est dans un @gorhom/bottom-sheet pour que le sheet remonte avec le clavier */
  useBottomSheetInput?: boolean;
}

interface PlaceSuggestion {
  display_name: string;
  lat: string;
  lon: string;
  place_id: string;
}

export default function AddressAutocomplete({
  placeholder,
  value,
  onLocationSelect,
  onChangeText,
  onFocus,
  onBlur,
  inputContainerStyle,
  useBottomSheetInput = false,
}: AddressAutocompleteProps) {
  const InputComponent = useBottomSheetInput ? BottomSheetTextInput : TextInput;
  const [inputValue, setInputValue] = useState(value);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputValue.length > 2) {
        searchPlaces(inputValue);
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 500); // Debounce de 500ms

    return () => clearTimeout(timer);
  }, [inputValue]);

  const searchPlaces = async (query: string) => {
    try {
      setLoading(true);
      // Utilisation de l'API Nominatim (OpenStreetMap) - gratuite
      // Focus sur la France et les pays d'Afrique de l'Ouest
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?` +
        `format=json&q=${encodeURIComponent(query)}&` +
        `countrycodes=fr,ci,sn,ml,bf,bj,tg,ne,gn,mr&` +
        `limit=5&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'fr',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setSuggestions(data);
        setShowSuggestions(data.length > 0);
      }
    } catch (error) {
      console.error('Error searching places:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSuggestion = (suggestion: PlaceSuggestion) => {
    const location: Location = {
      address: suggestion.display_name,
      latitude: parseFloat(suggestion.lat),
      longitude: parseFloat(suggestion.lon),
    };
    setInputValue(suggestion.display_name);
    setSuggestions([]);
    setShowSuggestions(false);
    if (typeof onLocationSelect === 'function') {
      onLocationSelect(location);
    } else {
      console.warn('AddressAutocomplete: onLocationSelect is required but was not provided.');
    }
  };

  const handleChangeText = (text: string) => {
    setInputValue(text);
    if (onChangeText) {
      onChangeText(text);
    }
  };

  const handleClear = () => {
    setInputValue('');
    setSuggestions([]);
    setShowSuggestions(false);
    if (onChangeText) {
      onChangeText('');
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.inputWrapper, inputContainerStyle]}>
        <View style={styles.iconContainer}>
          <MapPin size={18} color="#178d44" strokeWidth={2} />
        </View>
        <InputComponent
          style={styles.input}
          value={inputValue}
          onChangeText={handleChangeText}
          placeholder={placeholder}
          placeholderTextColor="#8E8E93"
          onFocus={() => {
            onFocus?.();
            if (suggestions.length > 0) {
              setShowSuggestions(true);
            }
          }}
          onBlur={() => {
            onBlur?.();
          }}
        />
        {loading && (
          <ActivityIndicator size="small" color="#178d44" style={styles.loader} />
        )}
        {inputValue.length > 0 && !loading && (
          <TouchableOpacity
            onPress={handleClear}
            style={styles.clearButton}
            activeOpacity={0.7}>
            <Text style={styles.clearButtonText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {showSuggestions && suggestions.length > 0 && (
        <View style={styles.suggestionsContainer}>
          <ScrollView 
            style={styles.suggestionsList}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled={true}>
            {suggestions.map((item) => (
              <TouchableOpacity
                key={item.place_id}
                style={styles.suggestionItem}
                onPress={() => handleSelectSuggestion(item)}
                activeOpacity={0.7}>
                <MapPin size={16} color="#8E8E93" strokeWidth={2} />
                <Text style={styles.suggestionText} numberOfLines={2}>
                  {item.display_name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    zIndex: 1000,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  iconContainer: {
    marginRight: 10,
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#1C1C1E',
    padding: 0,
  },
  loader: {
    marginLeft: 8,
  },
  clearButton: {
    padding: 4,
    marginLeft: 8,
  },
  clearButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#8E8E93',
  },
  suggestionsContainer: {
    marginTop: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    maxHeight: 250,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 32,
    elevation: 8,
  },
  suggestionsList: {
    borderRadius: 12,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
    gap: 10,
  },
  suggestionText: {
    flex: 1,
    fontSize: 14,
    color: '#1C1C1E',
  },
});

