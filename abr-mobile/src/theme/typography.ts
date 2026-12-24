// Weights come from the font files themselves. Setting fontWeight as well makes
// Android look for a bold variant of a custom font and can drop to a system font.
export const typography = {
  headlineXl: { fontFamily: 'NotoNastaliqUrdu_700Bold', fontSize: 40, lineHeight: 80 },
  headlineLg: { fontFamily: 'NotoNastaliqUrdu_700Bold', fontSize: 32, lineHeight: 64 },
  headlineMd: { fontFamily: 'NotoNastaliqUrdu_600SemiBold', fontSize: 24, lineHeight: 48 },
  bodyLg: { fontFamily: 'NotoNastaliqUrdu_400Regular', fontSize: 20, lineHeight: 40 },
  bodyMd: { fontFamily: 'NotoNastaliqUrdu_400Regular', fontSize: 18, lineHeight: 36 },
  // Short Urdu text: buttons, card titles, badges. Inter has no Urdu letters.
  urduMd: { fontFamily: 'NotoNastaliqUrdu_500Medium', fontSize: 16, lineHeight: 34 },
  urduSm: { fontFamily: 'NotoNastaliqUrdu_400Regular', fontSize: 13, lineHeight: 28 },
  // Latin text and numbers only.
  labelMd: { fontFamily: 'Inter_500Medium', fontSize: 14, lineHeight: 20, letterSpacing: 0.28 },
  labelSm: { fontFamily: 'Inter_600SemiBold', fontSize: 12, lineHeight: 16, letterSpacing: 0.6 },
}
