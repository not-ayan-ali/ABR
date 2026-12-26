import { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Languages, LucideIcon, Palette } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Logo } from '../src/brand/Logo';
import { Button } from '../src/components/Button';
import { Choices } from '../src/components/Choices';
import { T } from '../src/components/T';
import { useLanguage } from '../src/i18n/LanguageProvider';
import { getName, MAX_NAME_LENGTH, saveName, setOnboarded } from '../src/lib/profile';
import { radius } from '../src/theme/layout';
import { useTheme } from '../src/theme/ThemeProvider';
import { inputFont, isUrduText } from '../src/theme/typography';

const STEPS = ['name', 'language', 'theme'] as const;

export default function Onboarding() {
  const [stepIndex, setStepIndex] = useState(0);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const { theme, themeMode, setThemeMode } = useTheme();
  const { language, setLanguage, isRTL, s } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;
  const trimmedName = name.trim();

  // Readers from before onboarding existed already have a name
  useEffect(() => {
    getName().then((saved) => saved && setName(saved));
  }, []);

  useEffect(() => {
    if (stepIndex === 0) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setStepIndex(stepIndex - 1);
      return true;
    });
    return () => subscription.remove();
  }, [stepIndex]);

  const handleNext = async () => {
    if (!isLast) {
      setStepIndex(stepIndex + 1);
      return;
    }
    setFailed(false);
    setSaving(true);
    try {
      await saveName(trimmedName);
      await setOnboarded();
      router.replace('/(tabs)');
    } catch {
      setFailed(true);
      setSaving(false);
    }
  };

  const headings: Record<(typeof STEPS)[number], { icon: LucideIcon | null; title: string; hint: string }> = {
    name: { icon: null, title: s.onboarding.nameTitle, hint: s.onboarding.nameHint }, // shows the logo instead
    language: { icon: Languages, title: s.onboarding.languageTitle, hint: s.onboarding.languageHint },
    theme: { icon: Palette, title: s.onboarding.themeTitle, hint: s.onboarding.themeHint },
  };
  const { icon: Icon, title, hint } = headings[step];

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={styles.progress}>
        {STEPS.map((id, index) => (
          <Animated.View
            key={id}
            layout={LinearTransition.duration(250)}
            style={[
              styles.bar,
              { flex: index === stepIndex ? 2 : 1 },
              { backgroundColor: index <= stepIndex ? theme.secondary : theme.surfaceContainerHigh },
            ]}
          />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Animated.View key={step} entering={FadeInDown.duration(400)}>
          {Icon ? (
            <View style={[styles.icon, { backgroundColor: theme.accentSoft }]}>
              <Icon size={34} color={theme.accentText} strokeWidth={1.5} />
            </View>
          ) : (
            <View style={styles.logo}>
              <Logo width={190} />
            </View>
          )}
          <T variant="title" align="center">
            {title}
          </T>
          {/* The language has not been asked yet, so greet in both */}
          {step === 'name' && language === 'ur' && (
            <T align="center" color="accentText" style={styles.secondLanguage}>
              What is your name?
            </T>
          )}
          <T align="center" color="onSurfaceVariant" style={styles.hint}>
            {hint}
          </T>

          {step === 'name' && (
            <TextInput
              style={[
                inputFont(name ? isUrduText(name) : isRTL),
                styles.input,
                {
                  color: theme.onSurface,
                  borderColor: trimmedName ? theme.secondary : theme.outlineVariant,
                  backgroundColor: theme.surfaceContainer,
                },
              ]}
              placeholder={s.onboarding.namePlaceholder}
              placeholderTextColor={theme.outline}
              value={name}
              onChangeText={setName}
              maxLength={MAX_NAME_LENGTH}
              returnKeyType="next"
              onSubmitEditing={() => trimmedName && handleNext()}
            />
          )}
          {step === 'language' && (
            <Choices
              options={[
                { value: 'ur', label: 'اردو' },
                { value: 'en', label: 'English' },
              ]}
              selected={language}
              onSelect={setLanguage}
            />
          )}
          {step === 'theme' && (
            <Choices
              options={[
                { value: 'system', label: s.common.systemTheme },
                { value: 'dark', label: s.common.dark },
                { value: 'light', label: s.common.light },
              ]}
              selected={themeMode}
              onSelect={setThemeMode}
            />
          )}
          {failed && (
            <T align="center" color="error" style={styles.error}>
              {s.common.saveFailed}
            </T>
          )}
        </Animated.View>
      </ScrollView>

      <Animated.View entering={FadeIn} style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <Button
          label={saving ? s.common.saving : isLast ? s.onboarding.start : s.onboarding.next}
          onPress={handleNext}
          disabled={saving || !trimmedName}
        />
        <T variant="caption" align="center" color="onSurfaceVariant" style={styles.policy}>
          {s.onboarding.policyBefore}{' '}
          <T
            variant="caption"
            color="accentText"
            style={styles.link}
            accessibilityRole="link"
            onPress={() => router.push('/privacy')}
          >
            {s.onboarding.policyLink}
          </T>{' '}
          {s.onboarding.policyAfter}
        </T>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 8, paddingHorizontal: 24, paddingTop: 16 },
  bar: { height: 4, borderRadius: radius.pill },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  icon: {
    width: 84,
    height: 84,
    borderRadius: radius.pill,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  logo: { alignItems: 'center', marginBottom: 28 },
  secondLanguage: { marginTop: 4 },
  hint: { marginTop: 8, marginBottom: 28 },
  input: { minHeight: 64, paddingHorizontal: 18, paddingVertical: 0, borderRadius: radius.md, borderWidth: 1, textAlign: 'center' },
  error: { marginTop: 16 },
  footer: { paddingHorizontal: 24, paddingTop: 12 },
  policy: { marginTop: 14 },
  link: { textDecorationLine: 'underline' },
});
