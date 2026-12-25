import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Language, Strings, STRINGS } from './strings';

const STORAGE_KEY = 'abr_language';

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  isRTL: boolean;
  s: Strings;
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'ur',
  setLanguage: () => {},
  isRTL: true,
  s: STRINGS.ur,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(
      (saved) => setLanguageState(saved === 'en' ? 'en' : 'ur'),
      () => setLanguageState('ur')
    );
  }, []);

  // Wait, so that the app never flashes up in the wrong language and direction
  if (!language) return null;

  const setLanguage = (next: Language) => {
    setLanguageState(next);
    AsyncStorage.setItem(STORAGE_KEY, next);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, isRTL: language === 'ur', s: STRINGS[language] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
