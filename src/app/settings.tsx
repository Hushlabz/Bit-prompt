import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { X, Check, Type, AlignLeft, Palette, Paintbrush } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useAuthStore, type ThemeSettings } from '@/lib/store';
import {
  getThemeStyles,
  ACCENT_COLORS,
  BACKGROUND_COLORS,
  TEXT_SIZES,
  LINE_SPACING,
} from '@/lib/theme';

function SettingSection({
  title,
  children,
  theme,
}: {
  title: string;
  children: React.ReactNode;
  theme: ReturnType<typeof getThemeStyles>;
}) {
  return (
    <View className="mb-6">
      <Text
        className="mb-3 font-semibold uppercase tracking-wider"
        style={{ color: theme.textMuted, fontSize: 12 }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

function ColorOption({
  color,
  isSelected,
  onPress,
  theme,
  size = 44,
}: {
  color: string;
  isSelected: boolean;
  onPress: () => void;
  theme: ReturnType<typeof getThemeStyles>;
  size?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="mr-3 items-center justify-center active:scale-95"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        borderWidth: isSelected ? 3 : 0,
        borderColor: theme.textPrimary,
      }}
    >
      {isSelected && <Check size={18} color={theme.textPrimary} strokeWidth={3} />}
    </Pressable>
  );
}

function OptionButton({
  label,
  isSelected,
  onPress,
  theme,
}: {
  label: string;
  isSelected: boolean;
  onPress: () => void;
  theme: ReturnType<typeof getThemeStyles>;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="mr-2 mb-2 active:scale-95"
      style={{
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: isSelected ? theme.accentColor + '20' : theme.surfaceColor,
        borderWidth: 1,
        borderColor: isSelected ? theme.accentColor : theme.borderColor,
      }}
    >
      <Text
        style={{
          color: isSelected ? theme.accentColor : theme.textSecondary,
          fontWeight: isSelected ? '600' : '400',
          fontSize: 14,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const updateThemeSettings = useAuthStore((s) => s.updateThemeSettings);
  const theme = getThemeStyles(themeSettings);

  const handleClose = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleUpdateSetting = <K extends keyof ThemeSettings>(
    key: K,
    value: ThemeSettings[K]
  ) => {
    Haptics.selectionAsync();
    updateThemeSettings({ [key]: value });
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.backgroundColor }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        {/* Header */}
        <Animated.View
          entering={FadeIn}
          className="flex-row items-center justify-between px-4 py-3"
          style={{ borderBottomWidth: 1, borderBottomColor: theme.borderColor }}
        >
          <Pressable
            onPress={handleClose}
            className="w-10 h-10 rounded-full items-center justify-center active:opacity-70"
            style={{ backgroundColor: theme.surfaceColor }}
          >
            <X size={20} color={theme.textSecondary} />
          </Pressable>

          <Text style={{ color: theme.textPrimary, fontSize: 17, fontWeight: '600' }}>
            Customize
          </Text>

          <View style={{ width: 40 }} />
        </Animated.View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Accent Color */}
          <Animated.View entering={FadeInDown.delay(100).springify()}>
            <SettingSection title="Accent Color" theme={theme}>
              <View className="flex-row flex-wrap">
                {ACCENT_COLORS.map((color) => (
                  <View key={color.value} className="items-center mb-3">
                    <ColorOption
                      color={color.value}
                      isSelected={themeSettings.accentColor === color.value}
                      onPress={() => handleUpdateSetting('accentColor', color.value)}
                      theme={theme}
                    />
                    <Text
                      style={{ color: theme.textMuted, fontSize: 10, marginTop: 4 }}
                    >
                      {color.name}
                    </Text>
                  </View>
                ))}
              </View>
            </SettingSection>
          </Animated.View>

          {/* Background Color */}
          <Animated.View entering={FadeInDown.delay(150).springify()}>
            <SettingSection title="Background" theme={theme}>
              <View className="flex-row flex-wrap">
                {BACKGROUND_COLORS.map((color) => (
                  <View key={color.value} className="items-center mb-3">
                    <ColorOption
                      color={color.value}
                      isSelected={themeSettings.backgroundColor === color.value}
                      onPress={() => handleUpdateSetting('backgroundColor', color.value)}
                      theme={theme}
                      size={40}
                    />
                    <Text
                      style={{ color: theme.textMuted, fontSize: 10, marginTop: 4 }}
                    >
                      {color.name}
                    </Text>
                  </View>
                ))}
              </View>
            </SettingSection>
          </Animated.View>

          {/* Text Size */}
          <Animated.View entering={FadeInDown.delay(200).springify()}>
            <SettingSection title="Text Size" theme={theme}>
              <View className="flex-row flex-wrap">
                {(['small', 'medium', 'large'] as const).map((size) => (
                  <OptionButton
                    key={size}
                    label={size.charAt(0).toUpperCase() + size.slice(1)}
                    isSelected={themeSettings.textSize === size}
                    onPress={() => handleUpdateSetting('textSize', size)}
                    theme={theme}
                  />
                ))}
              </View>
            </SettingSection>
          </Animated.View>

          {/* Line Spacing */}
          <Animated.View entering={FadeInDown.delay(250).springify()}>
            <SettingSection title="Line Spacing" theme={theme}>
              <View className="flex-row flex-wrap">
                {(['compact', 'comfortable', 'relaxed'] as const).map((spacing) => (
                  <OptionButton
                    key={spacing}
                    label={spacing.charAt(0).toUpperCase() + spacing.slice(1)}
                    isSelected={themeSettings.lineSpacing === spacing}
                    onPress={() => handleUpdateSetting('lineSpacing', spacing)}
                    theme={theme}
                  />
                ))}
              </View>
            </SettingSection>
          </Animated.View>

          {/* Preview */}
          <Animated.View entering={FadeInDown.delay(300).springify()}>
            <SettingSection title="Preview" theme={theme}>
              <View
                style={{
                  backgroundColor: theme.surfaceColor,
                  borderRadius: 16,
                  padding: 20,
                  borderWidth: 1,
                  borderColor: theme.borderColor,
                }}
              >
                <Text
                  style={{
                    color: theme.textPrimary,
                    fontSize: theme.textSizes.title,
                    fontWeight: '700',
                    marginBottom: 8,
                    lineHeight: theme.textSizes.title * theme.lineHeight,
                  }}
                >
                  Sample Prompt Title
                </Text>
                <Text
                  style={{
                    color: theme.textSecondary,
                    fontSize: theme.textSizes.body,
                    lineHeight: theme.textSizes.body * theme.lineHeight,
                    marginBottom: 12,
                  }}
                >
                  This is how your prompts will appear with your current settings.
                  The text size and spacing affect readability.
                </Text>
                <View className="flex-row">
                  <View
                    className="px-3 py-1 rounded-full mr-2"
                    style={{ backgroundColor: theme.accentColor + '20' }}
                  >
                    <Text style={{ color: theme.accentColor, fontSize: 12 }}>
                      #sample-tag
                    </Text>
                  </View>
                </View>
              </View>
            </SettingSection>
          </Animated.View>

          {/* Reset */}
          <Animated.View entering={FadeInDown.delay(350).springify()}>
            <Pressable
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                updateThemeSettings({
                  backgroundColor: '#0a0a0f',
                  accentColor: '#00d4aa',
                  textSize: 'medium',
                  lineSpacing: 'comfortable',
                });
              }}
              className="active:opacity-70"
              style={{
                backgroundColor: theme.surfaceColor,
                borderRadius: 12,
                padding: 16,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: theme.borderColor,
              }}
            >
              <Text style={{ color: theme.textSecondary, fontSize: 15, fontWeight: '500' }}>
                Reset to Defaults
              </Text>
            </Pressable>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
