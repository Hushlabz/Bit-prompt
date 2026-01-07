import React, { useState, useCallback } from 'react';
import { View, Text, Pressable, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Redirect } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { Plus, Settings, TrendingUp, Clock, ArrowUp, Terminal } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useAuthStore, usePromptsStore, type Prompt } from '@/lib/store';
import { getThemeStyles, formatRelativeTime, formatNumber } from '@/lib/theme';
import { cn } from '@/lib/cn';

type SortMode = 'latest' | 'top';

function PromptCard({ prompt, onPress }: { prompt: Prompt; onPress: () => void }) {
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const user = useAuthStore((s) => s.user);
  const upvotePrompt = usePromptsStore((s) => s.upvotePrompt);
  const theme = getThemeStyles(themeSettings);

  const hasUpvoted = user ? prompt.upvotedBy.includes(user.id) : false;

  const handleUpvote = async () => {
    if (!user) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    upvotePrompt(prompt.id, user.id);
  };

  return (
    <Animated.View
      entering={FadeInDown.springify()}
      layout={LinearTransition.springify()}
    >
      <Pressable
        onPress={onPress}
        className="active:opacity-90"
        style={{
          backgroundColor: theme.surfaceColor,
          borderRadius: 16,
          marginHorizontal: 16,
          marginBottom: 12,
          padding: 16,
          borderWidth: 1,
          borderColor: theme.borderColor,
        }}
      >
        {/* Author Row */}
        <View className="flex-row items-center mb-3">
          <Image
            source={{ uri: prompt.authorAvatar }}
            style={{ width: 32, height: 32, borderRadius: 16 }}
          />
          <View className="ml-3 flex-1">
            <Text style={{ color: theme.textPrimary, fontWeight: '600', fontSize: 14 }}>
              {prompt.authorName}
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 12 }}>
              {formatRelativeTime(prompt.createdAt)}
            </Text>
          </View>
        </View>

        {/* Title */}
        <Text
          style={{
            color: theme.textPrimary,
            fontSize: theme.textSizes.title,
            fontWeight: '700',
            marginBottom: 8,
            lineHeight: theme.textSizes.title * theme.lineHeight,
          }}
        >
          {prompt.title}
        </Text>

        {/* Preview */}
        <Text
          numberOfLines={3}
          style={{
            color: theme.textSecondary,
            fontSize: theme.textSizes.body,
            lineHeight: theme.textSizes.body * theme.lineHeight,
            marginBottom: 12,
          }}
        >
          {prompt.content}
        </Text>

        {/* Tags */}
        <View className="flex-row flex-wrap mb-3">
          {prompt.tags.slice(0, 3).map((tag) => (
            <View
              key={tag}
              className="mr-2 mb-1 px-3 py-1 rounded-full"
              style={{ backgroundColor: theme.accentColor + '20' }}
            >
              <Text style={{ color: theme.accentColor, fontSize: 12, fontWeight: '500' }}>
                #{tag}
              </Text>
            </View>
          ))}
        </View>

        {/* Footer */}
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={handleUpvote}
            className="flex-row items-center active:scale-95"
            style={{
              backgroundColor: hasUpvoted ? theme.accentColor + '20' : 'transparent',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: hasUpvoted ? theme.accentColor : theme.borderColor,
            }}
          >
            <ArrowUp
              size={16}
              color={hasUpvoted ? theme.accentColor : theme.textSecondary}
              strokeWidth={2.5}
            />
            <Text
              className="ml-1 font-semibold"
              style={{ color: hasUpvoted ? theme.accentColor : theme.textSecondary, fontSize: 14 }}
            >
              {formatNumber(prompt.upvotes)}
            </Text>
          </Pressable>

          <Text style={{ color: theme.textMuted, fontSize: 12 }}>
            Tap to view full prompt
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function FeedScreen() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const user = useAuthStore((s) => s.user);
  const prompts = usePromptsStore((s) => s.prompts);
  const theme = getThemeStyles(themeSettings);

  const [sortMode, setSortMode] = useState<SortMode>('latest');
  const [refreshing, setRefreshing] = useState(false);

  const sortedPrompts = [...prompts].sort((a, b) => {
    if (sortMode === 'top') {
      return b.upvotes - a.upvotes;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Simulate refresh
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  const handleNewPrompt = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/new-prompt');
  };

  const handleSettings = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/settings');
  };

  const handleProfile = async () => {
    if (!user) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/profile/${user.id}`);
  };

  if (!isAuthenticated) {
    return <Redirect href="/auth" />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.backgroundColor }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        {/* Header */}
        <Animated.View
          entering={FadeIn.delay(100)}
          className="px-4 pb-4"
          style={{ borderBottomWidth: 1, borderBottomColor: theme.borderColor }}
        >
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <Terminal size={24} color={theme.accentColor} strokeWidth={1.5} />
              <Text
                className="text-2xl font-bold ml-2"
                style={{ color: theme.textPrimary }}
              >
                PromptLab
              </Text>
            </View>

            <View className="flex-row items-center">
              <Pressable
                onPress={handleSettings}
                className="w-10 h-10 rounded-full items-center justify-center mr-2 active:opacity-70"
                style={{ backgroundColor: theme.surfaceColor }}
              >
                <Settings size={20} color={theme.textSecondary} />
              </Pressable>

              <Pressable onPress={handleProfile} className="active:opacity-70">
                <Image
                  source={{ uri: user?.avatar }}
                  style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: theme.accentColor }}
                />
              </Pressable>
            </View>
          </View>

          {/* Sort Tabs */}
          <View className="flex-row">
            {(['latest', 'top'] as const).map((mode) => {
              const isActive = sortMode === mode;
              const Icon = mode === 'latest' ? Clock : TrendingUp;
              return (
                <Pressable
                  key={mode}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSortMode(mode);
                  }}
                  className="flex-row items-center mr-4 py-2 px-4 rounded-full"
                  style={{
                    backgroundColor: isActive ? theme.accentColor + '20' : 'transparent',
                  }}
                >
                  <Icon
                    size={16}
                    color={isActive ? theme.accentColor : theme.textMuted}
                  />
                  <Text
                    className="ml-2 font-medium capitalize"
                    style={{
                      color: isActive ? theme.accentColor : theme.textMuted,
                      fontSize: 14,
                    }}
                  >
                    {mode}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>

        {/* Feed */}
        <FlashList
          data={sortedPrompts}
          renderItem={({ item }) => (
            <PromptCard
              prompt={item}
              onPress={() => router.push(`/prompt/${item.id}`)}
            />
          )}
          estimatedItemSize={200}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.accentColor}
            />
          }
          ListEmptyComponent={
            <View className="items-center justify-center py-20">
              <Text style={{ color: theme.textMuted, fontSize: 16 }}>
                No prompts yet. Be the first!
              </Text>
            </View>
          }
        />

        {/* FAB */}
        <Animated.View
          entering={FadeInDown.delay(400).springify()}
          style={{
            position: 'absolute',
            bottom: 24,
            right: 20,
          }}
        >
          <Pressable
            onPress={handleNewPrompt}
            className="active:scale-95"
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: theme.accentColor,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: theme.accentColor,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.4,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            <Plus size={28} color="#000" strokeWidth={2.5} />
          </Pressable>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}
