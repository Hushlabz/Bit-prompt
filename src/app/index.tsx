import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, Pressable, TextInput, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Redirect } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import Animated, { FadeIn, FadeInDown, FadeInUp, LinearTransition } from 'react-native-reanimated';
import { Plus, Settings, TrendingUp, Clock, ArrowUp, Terminal, Search, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useAuthStore, usePromptsStore, type Prompt } from '@/lib/store';
import { getThemeStyles, formatRelativeTime, formatNumber } from '@/lib/theme';

type SortMode = 'latest' | 'top';

const PromptCard = React.memo(function PromptCard({
  prompt,
  onPress,
  theme,
  userId,
}: {
  prompt: Prompt;
  onPress: () => void;
  theme: ReturnType<typeof getThemeStyles>;
  userId: string | undefined;
}) {
  const upvotePrompt = usePromptsStore((s) => s.upvotePrompt);
  const hasUpvoted = userId ? prompt.upvotedBy.includes(userId) : false;

  const handleUpvote = async () => {
    if (!userId) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    upvotePrompt(prompt.id, userId);
  };

  return (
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
          recyclingKey={prompt.authorId}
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
        numberOfLines={2}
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
          Tap to view
        </Text>
      </View>
    </Pressable>
  );
});

export default function FeedScreen() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const user = useAuthStore((s) => s.user);
  const prompts = usePromptsStore((s) => s.prompts);
  const theme = getThemeStyles(themeSettings);

  const [sortMode, setSortMode] = useState<SortMode>('latest');
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Filter and sort prompts with memoization for performance
  const filteredAndSortedPrompts = useMemo(() => {
    let result = prompts;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = prompts.filter((prompt) => {
        // Search in title
        if (prompt.title.toLowerCase().includes(query)) return true;
        // Search in content
        if (prompt.content.toLowerCase().includes(query)) return true;
        // Search in tags
        if (prompt.tags.some((tag) => tag.toLowerCase().includes(query))) return true;
        // Search in author name
        if (prompt.authorName.toLowerCase().includes(query)) return true;
        return false;
      });
    }

    // Sort
    return [...result].sort((a, b) => {
      if (sortMode === 'top') {
        return b.upvotes - a.upvotes;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [prompts, searchQuery, sortMode]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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

  const clearSearch = () => {
    Haptics.selectionAsync();
    setSearchQuery('');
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
          className="px-4 pb-3"
          style={{ borderBottomWidth: 1, borderBottomColor: theme.borderColor }}
        >
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center">
              <Terminal size={24} color={theme.accentColor} strokeWidth={1.5} />
              <Text
                className="text-2xl font-bold ml-2"
                style={{ color: theme.textPrimary }}
              >
                Bit Prompt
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

          {/* Search Bar */}
          <View
            className="flex-row items-center mb-3"
            style={{
              backgroundColor: theme.surfaceColor,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: isSearchFocused ? theme.accentColor : theme.borderColor,
            }}
          >
            <Search size={18} color={theme.textMuted} style={{ marginLeft: 14 }} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              placeholder="Search prompts, tags, or authors..."
              placeholderTextColor={theme.textMuted}
              style={{
                flex: 1,
                paddingVertical: 12,
                paddingHorizontal: 10,
                fontSize: 15,
                color: theme.textPrimary,
              }}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <Pressable
                onPress={clearSearch}
                className="p-2 mr-1 active:opacity-70"
              >
                <X size={18} color={theme.textMuted} />
              </Pressable>
            )}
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
                  className="flex-row items-center mr-3 py-2 px-4 rounded-full"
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

            {/* Results count when searching */}
            {searchQuery.trim() && (
              <View className="flex-1 items-end justify-center">
                <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                  {filteredAndSortedPrompts.length} result{filteredAndSortedPrompts.length !== 1 ? 's' : ''}
                </Text>
              </View>
            )}
          </View>
        </Animated.View>

        {/* Feed */}
        <FlashList
          data={filteredAndSortedPrompts}
          renderItem={({ item }) => (
            <PromptCard
              prompt={item}
              onPress={() => router.push(`/prompt/${item.id}`)}
              theme={theme}
              userId={user?.id}
            />
          )}
          keyExtractor={(item) => item.id}
          estimatedItemSize={220}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.accentColor}
            />
          }
          ListEmptyComponent={
            <Animated.View
              entering={FadeInUp.delay(200).springify()}
              className="items-center justify-center py-20 px-8"
            >
              {searchQuery.trim() ? (
                <>
                  <Search size={48} color={theme.textMuted} />
                  <Text style={{ color: theme.textPrimary, fontSize: 18, fontWeight: '600', marginTop: 16, textAlign: 'center' }}>
                    No prompts found
                  </Text>
                  <Text style={{ color: theme.textMuted, fontSize: 14, marginTop: 8, textAlign: 'center' }}>
                    Try searching for different keywords, tags, or author names
                  </Text>
                  <Pressable
                    onPress={clearSearch}
                    className="mt-4 px-6 py-3 rounded-full active:opacity-70"
                    style={{ backgroundColor: theme.accentColor + '20' }}
                  >
                    <Text style={{ color: theme.accentColor, fontWeight: '600' }}>
                      Clear search
                    </Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Terminal size={48} color={theme.textMuted} />
                  <Text style={{ color: theme.textMuted, fontSize: 16, marginTop: 12 }}>
                    No prompts yet. Be the first!
                  </Text>
                </>
              )}
            </Animated.View>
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
