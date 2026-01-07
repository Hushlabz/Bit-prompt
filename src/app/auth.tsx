import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Terminal, Sparkles, ArrowRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { useAuthStore } from '@/lib/store';
import { getThemeStyles } from '@/lib/theme';
import { upsertUser } from '@/lib/supabase';

// Required for expo-auth-session to work properly
WebBrowser.maybeCompleteAuthSession();

export default function AuthScreen() {
  const router = useRouter();
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const setUser = useAuthStore((s) => s.setUser);
  const theme = getThemeStyles(themeSettings);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Google OAuth configuration
  const [request, response, promptAsync] = Google.useAuthRequest({
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      handleGoogleResponse(response.authentication?.accessToken);
    } else if (response?.type === 'error') {
      setIsLoading(false);
      setErrorMessage('Sign in failed. Please try again.');
      console.log('Auth error:', response.error);
    } else if (response?.type === 'dismiss' || response?.type === 'cancel') {
      setIsLoading(false);
    }
  }, [response]);

  const handleGoogleResponse = async (accessToken: string | undefined) => {
    if (!accessToken) {
      setIsLoading(false);
      return;
    }

    try {
      // Fetch user info from Google
      const userInfoResponse = await fetch(
        'https://www.googleapis.com/userinfo/v2/me',
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      if (userInfoResponse.ok) {
        const userInfo = await userInfoResponse.json();

        // Save user to Supabase
        try {
          await upsertUser({
            id: userInfo.id,
            email: userInfo.email,
            name: userInfo.name,
            avatar: userInfo.picture,
          });
        } catch (dbError) {
          console.log('Supabase not configured, continuing with local storage');
        }

        const user = {
          id: userInfo.id,
          email: userInfo.email,
          name: userInfo.name,
          avatar: userInfo.picture,
          joinedAt: new Date().toISOString(),
        };

        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setUser(user);
        router.replace('/');
      } else {
        throw new Error('Failed to fetch user info');
      }
    } catch (error) {
      console.error('Error fetching user info:', error);
      setErrorMessage('Something went wrong. Please try again.');
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);
    setErrorMessage(null);

    // Check if Google OAuth is configured
    if (!request) {
      setErrorMessage('Google sign-in is not configured. Please contact support.');
      setIsLoading(false);
      return;
    }

    // Trigger Google OAuth flow
    promptAsync();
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
              Bit Prompt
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
              'Follow creators you love',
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

          {/* Error Message */}
          {errorMessage && (
            <Animated.View entering={FadeInDown} className="mb-4">
              <Text
                className="text-center text-sm"
                style={{ color: '#ff6b6b' }}
              >
                {errorMessage}
              </Text>
            </Animated.View>
          )}

          {/* Sign In Button */}
          <Animated.View entering={FadeInDown.delay(300).springify()}>
            <Pressable
              onPress={handleGoogleSignIn}
              disabled={isLoading}
              className="active:scale-[0.98]"
              style={{ opacity: isLoading ? 0.7 : 1 }}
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
                {isLoading ? (
                  <ActivityIndicator color="#000" size="small" />
                ) : (
                  <>
                    <View className="w-6 h-6 bg-white rounded mr-3 items-center justify-center">
                      <Text className="font-bold text-lg" style={{ color: '#4285F4' }}>G</Text>
                    </View>
                    <Text className="text-lg font-semibold" style={{ color: '#000' }}>
                      Continue with Google
                    </Text>
                    <ArrowRight size={20} color="#000" style={{ marginLeft: 8 }} />
                  </>
                )}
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
