import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { ArrowLeft, Calendar, FileText, ArrowUp, LogOut } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useAuthStore, usePromptsStore, type Prompt } from '@/lib/store';
import { getThemeStyles, formatRelativeTime, formatNumber } from '@/lib/theme';

function ProfilePromptCard({
  prompt,
  onPress,
  theme,
}: {
  prompt: Prompt;
  onPress: () => void;
  theme: ReturnType<typeof getThemeStyles>;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="active:opacity-90"
      style={{
        backgroundColor: theme.surfaceColor,
        borderRadius: 12,
        marginBottom: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: theme.borderColor,
      }}
    >
      <Text
        style={{
          color: theme.textPrimary,
          fontSize: theme.textSizes.body,
          fontWeight: '600',
          marginBottom: 8,
        }}
        numberOfLines={2}
      >
        {prompt.title}
      </Text>

      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <ArrowUp size={14} color={theme.textMuted} />
          <Text style={{ color: theme.textMuted, fontSize: 13, marginLeft: 4 }}>
            {formatNumber(prompt.upvotes)}
          </Text>
        </View>

        <Text style={{ color: theme.textMuted, fontSize: 12 }}>
          {formatRelativeTime(prompt.createdAt)}
        </Text>
      </View>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const currentUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const prompts = usePromptsStore((s) => s.prompts);
  const theme = getThemeStyles(themeSettings);

  const isOwnProfile = currentUser?.id === id;

  // Get user info from prompts or current user
  const userPrompts = prompts.filter((p) => p.authorId === id);
  const profileUser = isOwnProfile
    ? currentUser
    : userPrompts.length > 0
      ? { name: userPrompts[0].authorName, avatar: userPrompts[0].authorAvatar }
      : null;

  const totalUpvotes = userPrompts.reduce((sum, p) => sum + p.upvotes, 0);

  const handleBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleLogout = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    logout();
    router.replace('/auth');
  };

  if (!profileUser) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.backgroundColor,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: theme.textMuted }}>User not found</Text>
      </View>
    );
  }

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
            onPress={handleBack}
            className="w-10 h-10 rounded-full items-center justify-center active:opacity-70"
            style={{ backgroundColor: theme.surfaceColor }}
          >
            <ArrowLeft size={20} color={theme.textPrimary} />
          </Pressable>

          <Text style={{ color: theme.textPrimary, fontSize: 17, fontWeight: '600' }}>
            Profile
          </Text>

          {isOwnProfile ? (
            <Pressable
              onPress={handleLogout}
              className="w-10 h-10 rounded-full items-center justify-center active:opacity-70"
              style={{ backgroundColor: theme.surfaceColor }}
            >
              <LogOut size={18} color="#ff6b6b" />
            </Pressable>
          ) : (
            <View style={{ width: 40 }} />
          )}
        </Animated.View>

        <ScrollView
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Header */}
          <Animated.View
            entering={FadeInDown.delay(100).springify()}
            className="items-center py-8 px-6"
          >
            <Image
              source={{ uri: profileUser.avatar }}
              style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                borderWidth: 3,
                borderColor: theme.accentColor,
              }}
            />

            <Text
              style={{
                color: theme.textPrimary,
                fontSize: 24,
                fontWeight: '700',
                marginTop: 16,
              }}
            >
              {profileUser.name}
            </Text>

            {isOwnProfile && currentUser?.email && (
              <Text
                style={{
                  color: theme.textMuted,
                  fontSize: 14,
                  marginTop: 4,
                }}
              >
                {currentUser.email}
              </Text>
            )}

            {/* Stats */}
            <View className="flex-row mt-6">
              <View className="items-center mx-6">
                <View className="flex-row items-center">
                  <FileText size={16} color={theme.accentColor} />
                  <Text
                    style={{
                      color: theme.textPrimary,
                      fontSize: 20,
                      fontWeight: '700',
                      marginLeft: 6,
                    }}
                  >
                    {userPrompts.length}
                  </Text>
                </View>
                <Text style={{ color: theme.textMuted, fontSize: 13, marginTop: 2 }}>
                  Prompts
                </Text>
              </View>

              <View className="items-center mx-6">
                <View className="flex-row items-center">
                  <ArrowUp size={16} color={theme.accentColor} />
                  <Text
                    style={{
                      color: theme.textPrimary,
                      fontSize: 20,
                      fontWeight: '700',
                      marginLeft: 6,
                    }}
                  >
                    {formatNumber(totalUpvotes)}
                  </Text>
                </View>
                <Text style={{ color: theme.textMuted, fontSize: 13, marginTop: 2 }}>
                  Upvotes
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* Prompts Section */}
          <Animated.View entering={FadeInDown.delay(200).springify()} className="px-4">
            <Text
              style={{
                color: theme.textSecondary,
                fontSize: 14,
                fontWeight: '600',
                marginBottom: 16,
                textTransform: 'uppercase',
                letterSpacing: 1,
              }}
            >
              {isOwnProfile ? 'Your Prompts' : 'Prompts'}
            </Text>

            {userPrompts.length === 0 ? (
              <View
                className="items-center py-12"
                style={{
                  backgroundColor: theme.surfaceColor,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: theme.borderColor,
                }}
              >
                <FileText size={40} color={theme.textMuted} />
                <Text style={{ color: theme.textMuted, fontSize: 15, marginTop: 12 }}>
                  {isOwnProfile ? 'No prompts yet. Share your first!' : 'No prompts yet.'}
                </Text>
              </View>
            ) : (
              userPrompts.map((prompt) => (
                <ProfilePromptCard
                  key={prompt.id}
                  prompt={prompt}
                  onPress={() => router.push(`/prompt/${prompt.id}`)}
                  theme={theme}
                />
              ))
            )}
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
