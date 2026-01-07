import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { ArrowLeft, UserMinus, UserPlus, Users } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import { getThemeStyles } from '@/lib/theme';
import {
  getFollowing,
  isFollowing,
  followUser,
  unfollowUser,
  type DbUser,
} from '@/lib/supabase';

function UserListItem({
  user,
  currentUserId,
  theme,
  onPress,
}: {
  user: DbUser;
  currentUserId: string | undefined;
  theme: ReturnType<typeof getThemeStyles>;
  onPress: () => void;
}) {
  const queryClient = useQueryClient();
  const isOwnProfile = currentUserId === user.id;

  // Check if current user follows this user
  const { data: isFollowingUser } = useQuery({
    queryKey: ['isFollowing', currentUserId, user.id],
    queryFn: () => isFollowing(currentUserId || '', user.id),
    enabled: !!currentUserId && !isOwnProfile,
  });

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: () => followUser(currentUserId || '', user.id),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['isFollowing', currentUserId, user.id] });
      queryClient.setQueryData(['isFollowing', currentUserId, user.id], true);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['isFollowing'] });
      queryClient.invalidateQueries({ queryKey: ['followCounts'] });
    },
  });

  // Unfollow mutation
  const unfollowMutation = useMutation({
    mutationFn: () => unfollowUser(currentUserId || '', user.id),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['isFollowing', currentUserId, user.id] });
      queryClient.setQueryData(['isFollowing', currentUserId, user.id], false);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['isFollowing'] });
      queryClient.invalidateQueries({ queryKey: ['followCounts'] });
    },
  });

  const handleFollow = async () => {
    if (!currentUserId) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isFollowingUser) {
      unfollowMutation.mutate();
    } else {
      followMutation.mutate();
    }
  };

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center px-4 py-3 active:opacity-80"
      style={{
        backgroundColor: theme.surfaceColor,
        marginHorizontal: 16,
        marginBottom: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: theme.borderColor,
      }}
    >
      <Image
        source={{ uri: user.avatar }}
        style={{ width: 48, height: 48, borderRadius: 24 }}
      />
      <View className="flex-1 ml-3">
        <Text style={{ color: theme.textPrimary, fontWeight: '600', fontSize: 16 }}>
          {user.name}
        </Text>
        {user.bio && (
          <Text
            style={{ color: theme.textMuted, fontSize: 13, marginTop: 2 }}
            numberOfLines={1}
          >
            {user.bio}
          </Text>
        )}
      </View>

      {!isOwnProfile && currentUserId && (
        <Pressable
          onPress={handleFollow}
          disabled={followMutation.isPending || unfollowMutation.isPending}
          className="px-4 py-2 rounded-full active:scale-95"
          style={{
            backgroundColor: isFollowingUser ? theme.surfaceColor : theme.accentColor,
            borderWidth: 1,
            borderColor: isFollowingUser ? theme.borderColor : theme.accentColor,
            opacity: followMutation.isPending || unfollowMutation.isPending ? 0.7 : 1,
          }}
        >
          {isFollowingUser ? (
            <UserMinus size={16} color={theme.textSecondary} />
          ) : (
            <UserPlus size={16} color="#000" />
          )}
        </Pressable>
      )}
    </Pressable>
  );
}

export default function FollowingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const currentUser = useAuthStore((s) => s.user);
  const theme = getThemeStyles(themeSettings);

  // Fetch following
  const { data: following = [], isLoading } = useQuery({
    queryKey: ['following', id],
    queryFn: () => getFollowing(id || ''),
    enabled: !!id,
  });

  const handleBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleUserPress = (userId: string) => {
    Haptics.selectionAsync();
    router.push(`/profile/${userId}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.backgroundColor }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        {/* Header */}
        <Animated.View
          entering={FadeIn}
          className="flex-row items-center px-4 py-3"
          style={{ borderBottomWidth: 1, borderBottomColor: theme.borderColor }}
        >
          <Pressable
            onPress={handleBack}
            className="w-10 h-10 rounded-full items-center justify-center active:opacity-70"
            style={{ backgroundColor: theme.surfaceColor }}
          >
            <ArrowLeft size={20} color={theme.textPrimary} />
          </Pressable>

          <Text
            className="flex-1 text-center"
            style={{ color: theme.textPrimary, fontSize: 17, fontWeight: '600' }}
          >
            Following
          </Text>

          <View style={{ width: 40 }} />
        </Animated.View>

        {/* List */}
        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={theme.accentColor} />
          </View>
        ) : (
          <FlashList
            data={following}
            renderItem={({ item }) => (
              <UserListItem
                user={item}
                currentUserId={currentUser?.id}
                theme={theme}
                onPress={() => handleUserPress(item.id)}
              />
            )}
            keyExtractor={(item) => item.id}
            estimatedItemSize={72}
            contentContainerStyle={{ paddingTop: 16, paddingBottom: 40 }}
            ListEmptyComponent={
              <Animated.View
                entering={FadeInDown.delay(200).springify()}
                className="items-center justify-center py-20 px-8"
              >
                <Users size={48} color={theme.textMuted} />
                <Text
                  style={{
                    color: theme.textPrimary,
                    fontSize: 18,
                    fontWeight: '600',
                    marginTop: 16,
                    textAlign: 'center',
                  }}
                >
                  Not following anyone
                </Text>
                <Text
                  style={{
                    color: theme.textMuted,
                    fontSize: 14,
                    marginTop: 8,
                    textAlign: 'center',
                  }}
                >
                  When this account follows people, they'll appear here.
                </Text>
              </Animated.View>
            }
          />
        )}
      </SafeAreaView>
    </View>
  );
}
