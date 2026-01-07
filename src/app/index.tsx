import React, { useState, useCallback } from 'react';
import { View, Text, Pressable, TextInput, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Redirect } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Plus, Settings, TrendingUp, Clock, ArrowUp, Terminal, Search, X, Users } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import { getThemeStyles, formatRelativeTime, formatNumber } from '@/lib/theme';
import { getPrompts, toggleUpvote, type DbPrompt } from '@/lib/supabase';

type SortMode = 'latest' | 'top' | 'following';

const PromptCard = React.memo(function PromptCard({
  prompt,
  onPress,
  theme,
  userId,
  onUpvote,
}: {
  prompt: DbPrompt;
  onPress: () => void;
  theme: ReturnType<typeof getThemeStyles>;
  userId: string | undefined;
  onUpvote: () => void;
}) {
  const hasUpvoted = prompt.user_has_upvoted || false;

  const handleUpvote = async () => {
    if (!userId) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onUpvote();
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
      <Pressable
        onPress={(e) => {
          e.stopPropagation();
        }}
        className="flex-row items-center mb-3"
      >
        <Image
          source={{ uri: prompt.author?.avatar }}
          style={{ width: 32, height: 32, borderRadius: 16 }}
          recyclingKey={prompt.author_id}
        />
        <View className="ml-3 flex-1">
          <Text style={{ color: theme.textPrimary, fontWeight: '600', fontSize: 14 }}>
            {prompt.author?.name || 'Unknown'}
          </Text>
          <Text style={{ color: theme.textMuted, fontSize: 12 }}>
            {formatRelativeTime(prompt.created_at)}
          </Text>
        </View>
      </Pressable>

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
            {formatNumber(prompt.upvotes_count || 0)}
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
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const user = useAuthStore((s) => s.user);
  const theme = getThemeStyles(themeSettings);

  const [sortMode, setSortMode] = useState<SortMode>('latest');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Fetch prompts from Supabase
  const {
    data: prompts = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['prompts', sortMode, searchQuery, user?.id],
    queryFn: () =>
      getPrompts({
        currentUserId: user?.id,
        sortBy: sortMode === 'following' ? 'latest' : sortMode,
        searchQuery: searchQuery.trim() || undefined,
        followingOnly: sortMode === 'following',
      }),
    enabled: isAuthenticated,
  });

  // Upvote mutation
  const upvoteMutation = useMutation({
    mutationFn: ({ promptId }: { promptId: string }) =>
      toggleUpvote(user?.id || '', promptId),
    onMutate: async ({ promptId }) => {
      // Optimistic update
      await queryClient.cancelQueries({ queryKey: ['prompts'] });
      const previousPrompts = queryClient.getQueryData(['prompts', sortMode, searchQuery, user?.id]);

      queryClient.setQueryData(
        ['prompts', sortMode, searchQuery, user?.id],
        (old: DbPrompt[] | undefined) =>
          old?.map((p) =>
            p.id === promptId
              ? {
                  ...p,
                  upvotes_count: (p.upvotes_count || 0) + (p.user_has_upvoted ? -1 : 1),
                  user_has_upvoted: !p.user_has_upvoted,
                }
              : p
          )
      );

      return { previousPrompts };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousPrompts) {
        queryClient.setQueryData(
          ['prompts', sortMode, searchQuery, user?.id],
          context.previousPrompts
        );
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['prompts'] });
    },
  });

  const onRefresh = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    refetch();
  }, [refetch]);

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
            {(['latest', 'top', 'following'] as const).map((mode) => {
              const isActive = sortMode === mode;
              const Icon = mode === 'latest' ? Clock : mode === 'top' ? TrendingUp : Users;
              return (
                <Pressable
                  key={mode}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSortMode(mode);
                  }}
                  className="flex-row items-center mr-2 py-2 px-3 rounded-full"
                  style={{
                    backgroundColor: isActive ? theme.accentColor + '20' : 'transparent',
                  }}
                >
                  <Icon
                    size={14}
                    color={isActive ? theme.accentColor : theme.textMuted}
                  />
                  <Text
                    className="ml-1.5 font-medium capitalize"
                    style={{
                      color: isActive ? theme.accentColor : theme.textMuted,
                      fontSize: 13,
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
                  {prompts.length} result{prompts.length !== 1 ? 's' : ''}
                </Text>
              </View>
            )}
          </View>
        </Animated.View>

        {/* Feed */}
        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={theme.accentColor} />
            <Text style={{ color: theme.textMuted, marginTop: 12 }}>Loading prompts...</Text>
          </View>
        ) : (
          <FlashList
            data={prompts}
            renderItem={({ item }) => (
              <PromptCard
                prompt={item}
                onPress={() => router.push(`/prompt/${item.id}`)}
                theme={theme}
                userId={user?.id}
                onUpvote={() => upvoteMutation.mutate({ promptId: item.id })}
              />
            )}
            keyExtractor={(item) => item.id}
            estimatedItemSize={220}
            contentContainerStyle={{ paddingTop: 16, paddingBottom: 100 }}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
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
                      Try searching for different keywords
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
                ) : sortMode === 'following' ? (
                  <>
                    <Users size={48} color={theme.textMuted} />
                    <Text style={{ color: theme.textPrimary, fontSize: 18, fontWeight: '600', marginTop: 16, textAlign: 'center' }}>
                      No prompts from people you follow
                    </Text>
                    <Text style={{ color: theme.textMuted, fontSize: 14, marginTop: 8, textAlign: 'center' }}>
                      Follow some creators to see their prompts here
                    </Text>
                  </>
                ) : (
                  <>
                    <Terminal size={48} color={theme.textMuted} />
                    <Text style={{ color: theme.textPrimary, fontSize: 18, fontWeight: '600', marginTop: 16 }}>
                      No prompts yet
                    </Text>
                    <Text style={{ color: theme.textMuted, fontSize: 14, marginTop: 8, textAlign: 'center' }}>
                      Be the first to share a prompt!
                    </Text>
                    <Pressable
                      onPress={handleNewPrompt}
                      className="mt-4 px-6 py-3 rounded-full active:opacity-70"
                      style={{ backgroundColor: theme.accentColor }}
                    >
                      <Text style={{ color: '#000', fontWeight: '600' }}>
                        Create Prompt
                      </Text>
                    </Pressable>
                  </>
                )}
              </Animated.View>
            }
          />
        )}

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
