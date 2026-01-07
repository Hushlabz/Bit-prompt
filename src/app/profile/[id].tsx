import React from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { ArrowLeft, ArrowUp, FileText, LogOut, UserPlus, UserMinus, Users } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import { getThemeStyles, formatRelativeTime, formatNumber } from '@/lib/theme';
import {
  getUser,
  getPrompts,
  getFollowCounts,
  isFollowing,
  followUser,
  unfollowUser,
  type DbPrompt,
} from '@/lib/supabase';

function ProfilePromptCard({
  prompt,
  onPress,
  theme,
}: {
  prompt: DbPrompt;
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
            {formatNumber(prompt.upvotes_count || 0)}
          </Text>
        </View>

        <Text style={{ color: theme.textMuted, fontSize: 12 }}>
          {formatRelativeTime(prompt.created_at)}
        </Text>
      </View>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const currentUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const theme = getThemeStyles(themeSettings);

  const isOwnProfile = currentUser?.id === id;

  // Fetch user data
  const { data: profileUser, isLoading: isLoadingUser } = useQuery({
    queryKey: ['user', id],
    queryFn: () => getUser(id || ''),
    enabled: !!id,
  });

  // Fetch user's prompts
  const { data: userPrompts = [], isLoading: isLoadingPrompts } = useQuery({
    queryKey: ['prompts', 'user', id, currentUser?.id],
    queryFn: () => getPrompts({ authorId: id, currentUserId: currentUser?.id }),
    enabled: !!id,
  });

  // Fetch follow counts
  const { data: followCounts } = useQuery({
    queryKey: ['followCounts', id],
    queryFn: () => getFollowCounts(id || ''),
    enabled: !!id,
  });

  // Check if current user follows this profile
  const { data: isFollowingUser } = useQuery({
    queryKey: ['isFollowing', currentUser?.id, id],
    queryFn: () => isFollowing(currentUser?.id || '', id || ''),
    enabled: !!currentUser?.id && !!id && !isOwnProfile,
  });

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: () => followUser(currentUser?.id || '', id || ''),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['isFollowing', currentUser?.id, id] });
      queryClient.setQueryData(['isFollowing', currentUser?.id, id], true);
      queryClient.setQueryData(['followCounts', id], (old: { followers: number; following: number } | undefined) =>
        old ? { ...old, followers: old.followers + 1 } : old
      );
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: ['isFollowing', currentUser?.id, id] });
      queryClient.invalidateQueries({ queryKey: ['followCounts', id] });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['isFollowing'] });
      queryClient.invalidateQueries({ queryKey: ['followCounts'] });
    },
  });

  // Unfollow mutation
  const unfollowMutation = useMutation({
    mutationFn: () => unfollowUser(currentUser?.id || '', id || ''),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['isFollowing', currentUser?.id, id] });
      queryClient.setQueryData(['isFollowing', currentUser?.id, id], false);
      queryClient.setQueryData(['followCounts', id], (old: { followers: number; following: number } | undefined) =>
        old ? { ...old, followers: Math.max(0, old.followers - 1) } : old
      );
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: ['isFollowing', currentUser?.id, id] });
      queryClient.invalidateQueries({ queryKey: ['followCounts', id] });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['isFollowing'] });
      queryClient.invalidateQueries({ queryKey: ['followCounts'] });
    },
  });

  const totalUpvotes = userPrompts.reduce((sum, p) => sum + (p.upvotes_count || 0), 0);

  const handleBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleLogout = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    logout();
    router.replace('/auth');
  };

  const handleFollow = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isFollowingUser) {
      unfollowMutation.mutate();
    } else {
      followMutation.mutate();
    }
  };

  const handleFollowers = () => {
    Haptics.selectionAsync();
    router.push(`/followers/${id}`);
  };

  const handleFollowing = () => {
    Haptics.selectionAsync();
    router.push(`/following/${id}`);
  };

  if (isLoadingUser) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.backgroundColor, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={theme.accentColor} />
      </View>
    );
  }

  // Use current user data for own profile, or fetched data for others
  const displayUser = isOwnProfile ? currentUser : profileUser;

  if (!displayUser) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.backgroundColor, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: theme.textMuted }}>User not found</Text>
        <Pressable
          onPress={handleBack}
          className="mt-4 px-6 py-3 rounded-full"
          style={{ backgroundColor: theme.surfaceColor }}
        >
          <Text style={{ color: theme.textPrimary }}>Go back</Text>
        </Pressable>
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
              source={{ uri: displayUser.avatar }}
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
              {displayUser.name}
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

            {/* Follow Button (for other profiles) */}
            {!isOwnProfile && (
              <Pressable
                onPress={handleFollow}
                disabled={followMutation.isPending || unfollowMutation.isPending}
                className="flex-row items-center mt-4 px-6 py-3 rounded-full active:scale-95"
                style={{
                  backgroundColor: isFollowingUser ? theme.surfaceColor : theme.accentColor,
                  borderWidth: 1,
                  borderColor: isFollowingUser ? theme.borderColor : theme.accentColor,
                  opacity: followMutation.isPending || unfollowMutation.isPending ? 0.7 : 1,
                }}
              >
                {isFollowingUser ? (
                  <>
                    <UserMinus size={18} color={theme.textSecondary} />
                    <Text style={{ color: theme.textSecondary, fontWeight: '600', marginLeft: 8 }}>
                      Following
                    </Text>
                  </>
                ) : (
                  <>
                    <UserPlus size={18} color="#000" />
                    <Text style={{ color: '#000', fontWeight: '600', marginLeft: 8 }}>
                      Follow
                    </Text>
                  </>
                )}
              </Pressable>
            )}

            {/* Stats */}
            <View className="flex-row mt-6">
              <Pressable onPress={handleFollowers} className="items-center mx-4 active:opacity-70">
                <View className="flex-row items-center">
                  <Users size={16} color={theme.accentColor} />
                  <Text
                    style={{
                      color: theme.textPrimary,
                      fontSize: 20,
                      fontWeight: '700',
                      marginLeft: 6,
                    }}
                  >
                    {formatNumber(followCounts?.followers || 0)}
                  </Text>
                </View>
                <Text style={{ color: theme.textMuted, fontSize: 13, marginTop: 2 }}>
                  Followers
                </Text>
              </Pressable>

              <Pressable onPress={handleFollowing} className="items-center mx-4 active:opacity-70">
                <View className="flex-row items-center">
                  <Users size={16} color={theme.accentColor} />
                  <Text
                    style={{
                      color: theme.textPrimary,
                      fontSize: 20,
                      fontWeight: '700',
                      marginLeft: 6,
                    }}
                  >
                    {formatNumber(followCounts?.following || 0)}
                  </Text>
                </View>
                <Text style={{ color: theme.textMuted, fontSize: 13, marginTop: 2 }}>
                  Following
                </Text>
              </Pressable>

              <View className="items-center mx-4">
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

              <View className="items-center mx-4">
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

            {isLoadingPrompts ? (
              <View className="items-center py-12">
                <ActivityIndicator color={theme.accentColor} />
              </View>
            ) : userPrompts.length === 0 ? (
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
