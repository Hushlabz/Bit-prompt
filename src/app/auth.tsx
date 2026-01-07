import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Terminal, Sparkles, ArrowRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useAuthStore } from '@/lib/store';
import { getThemeStyles } from '@/lib/theme';

export default function AuthScreen() {
  const router = useRouter();
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const setUser = useAuthStore((s) => s.setUser);
  const theme = getThemeStyles(themeSettings);

  const handleGoogleSignIn = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Mock Google sign-in - creates a demo user
    // In production, this would use expo-auth-session with Google OAuth
    const mockUser = {
      id: 'current_user',
      email: 'developer@gmail.com',
      name: 'Alex Developer',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop',
      joinedAt: new Date().toISOString(),
    };

    setUser(mockUser);
    router.replace('/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.backgroundColor }}>
      <LinearGradient
        colors={[theme.accentColor + '20', 'transparent', theme.backgroundColor]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 400 }}
      />

      <SafeAreaView style={{ flex: 1 }}>
        <View className="flex-1 px-6 justify-center">
          {/* Logo and Title */}
          <Animated.View
            entering={FadeInUp.delay(100).springify()}
            className="items-center mb-12"
          >
            <View
              className="w-20 h-20 rounded-2xl items-center justify-center mb-6"
              style={{ backgroundColor: theme.accentColor + '20' }}
            >
              <Terminal size={40} color={theme.accentColor} strokeWidth={1.5} />
            </View>

            <Text
              className="text-4xl font-bold tracking-tight mb-3"
              style={{ color: theme.textPrimary }}
            >
              PromptLab
            </Text>

            <Text
              className="text-lg text-center max-w-xs"
              style={{ color: theme.textSecondary, lineHeight: 26 }}
            >
              Share your AI prompts. Build in public. Learn from the community.
            </Text>
          </Animated.View>

          {/* Features */}
          <Animated.View
            entering={FadeInDown.delay(200).springify()}
            className="mb-12"
          >
            {[
              'Discover prompts from top developers',
              'Build your prompt library in public',
              'Customize your reading experience',
            ].map((feature, index) => (
              <View key={index} className="flex-row items-center mb-4">
                <View
                  className="w-8 h-8 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: theme.surfaceColor }}
                >
                  <Sparkles size={14} color={theme.accentColor} />
                </View>
                <Text style={{ color: theme.textSecondary, fontSize: 15 }}>
                  {feature}
                </Text>
              </View>
            ))}
          </Animated.View>

          {/* Sign In Button */}
          <Animated.View entering={FadeInDown.delay(300).springify()}>
            <Pressable
              onPress={handleGoogleSignIn}
              className="active:scale-[0.98]"
            >
              <LinearGradient
                colors={[theme.accentColor, theme.accentColor + 'dd']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  borderRadius: 16,
                  padding: 18,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View className="w-6 h-6 bg-white rounded mr-3 items-center justify-center">
                  <Text className="font-bold text-lg" style={{ color: '#4285F4' }}>G</Text>
                </View>
                <Text className="text-lg font-semibold" style={{ color: '#000' }}>
                  Continue with Google
                </Text>
                <ArrowRight size={20} color="#000" className="ml-2" style={{ marginLeft: 8 }} />
              </LinearGradient>
            </Pressable>

            <Text
              className="text-center mt-6 text-sm"
              style={{ color: theme.textMuted }}
            >
              By continuing, you agree to our Terms of Service
            </Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}
