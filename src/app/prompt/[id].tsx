import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { ArrowLeft, ArrowUp, Copy, Check, Calendar, User } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { useState } from 'react';
import { useAuthStore, usePromptsStore } from '@/lib/store';
import { getThemeStyles, formatRelativeTime, formatNumber } from '@/lib/theme';

export default function PromptDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const user = useAuthStore((s) => s.user);
  const getPromptById = usePromptsStore((s) => s.getPromptById);
  const upvotePrompt = usePromptsStore((s) => s.upvotePrompt);
  const theme = getThemeStyles(themeSettings);

  const [copied, setCopied] = useState(false);

  const prompt = getPromptById(id ?? '');

  if (!prompt) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.backgroundColor, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: theme.textMuted }}>Prompt not found</Text>
      </View>
    );
  }

  const hasUpvoted = user ? prompt.upvotedBy.includes(user.id) : false;

  const handleCopy = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await Clipboard.setStringAsync(prompt.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUpvote = async () => {
    if (!user) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    upvotePrompt(prompt.id, user.id);
  };

  const handleBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleAuthorPress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/profile/${prompt.authorId}`);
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
            onPress={handleBack}
            className="w-10 h-10 rounded-full items-center justify-center active:opacity-70"
            style={{ backgroundColor: theme.surfaceColor }}
          >
            <ArrowLeft size={20} color={theme.textPrimary} />
          </Pressable>

          <View className="flex-row items-center">
            <Pressable
              onPress={handleUpvote}
              className="flex-row items-center mr-3 active:scale-95"
              style={{
                backgroundColor: hasUpvoted ? theme.accentColor + '20' : theme.surfaceColor,
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: hasUpvoted ? theme.accentColor : theme.borderColor,
              }}
            >
              <ArrowUp
                size={18}
                color={hasUpvoted ? theme.accentColor : theme.textSecondary}
                strokeWidth={2.5}
              />
              <Text
                className="ml-1 font-semibold"
                style={{ color: hasUpvoted ? theme.accentColor : theme.textSecondary }}
              >
                {formatNumber(prompt.upvotes)}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleCopy}
              className="flex-row items-center active:scale-95"
              style={{
                backgroundColor: copied ? theme.accentColor : theme.surfaceColor,
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 20,
              }}
            >
              {copied ? (
                <>
                  <Check size={18} color="#000" />
                  <Text className="ml-1 font-semibold" style={{ color: '#000' }}>
                    Copied
                  </Text>
                </>
              ) : (
                <>
                  <Copy size={18} color={theme.textSecondary} />
                  <Text
                    className="ml-1 font-semibold"
                    style={{ color: theme.textSecondary }}
                  >
                    Copy
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </Animated.View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Title */}
          <Animated.Text
            entering={FadeInUp.delay(100).springify()}
            style={{
              color: theme.textPrimary,
              fontSize: theme.textSizes.heading,
              fontWeight: '700',
              marginBottom: 16,
              lineHeight: theme.textSizes.heading * 1.2,
            }}
          >
            {prompt.title}
          </Animated.Text>

          {/* Author */}
          <Animated.View entering={FadeInUp.delay(150).springify()}>
            <Pressable
              onPress={handleAuthorPress}
              className="flex-row items-center mb-6 active:opacity-70"
            >
              <Image
                source={{ uri: prompt.authorAvatar }}
                style={{ width: 40, height: 40, borderRadius: 20 }}
              />
              <View className="ml-3">
                <Text style={{ color: theme.textPrimary, fontWeight: '600', fontSize: 15 }}>
                  {prompt.authorName}
                </Text>
                <View className="flex-row items-center mt-1">
                  <Calendar size={12} color={theme.textMuted} />
                  <Text style={{ color: theme.textMuted, fontSize: 12, marginLeft: 4 }}>
                    {formatRelativeTime(prompt.createdAt)}
                  </Text>
                </View>
              </View>
            </Pressable>
          </Animated.View>

          {/* Tags */}
          <Animated.View
            entering={FadeInUp.delay(200).springify()}
            className="flex-row flex-wrap mb-6"
          >
            {prompt.tags.map((tag) => (
              <View
                key={tag}
                className="mr-2 mb-2 px-4 py-2 rounded-full"
                style={{ backgroundColor: theme.accentColor + '15' }}
              >
                <Text style={{ color: theme.accentColor, fontSize: 13, fontWeight: '500' }}>
                  #{tag}
                </Text>
              </View>
            ))}
          </Animated.View>

          {/* Content */}
          <Animated.View
            entering={FadeInDown.delay(250).springify()}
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
                fontSize: theme.textSizes.body,
                lineHeight: theme.textSizes.body * theme.lineHeight,
                fontFamily: 'monospace',
              }}
              selectable
            >
              {prompt.content}
            </Text>
          </Animated.View>

          {/* Copy Button at Bottom */}
          <Animated.View entering={FadeInDown.delay(300).springify()} className="mt-6">
            <Pressable
              onPress={handleCopy}
              className="active:scale-[0.98]"
              style={{
                backgroundColor: copied ? theme.accentColor : theme.surfaceColor,
                borderRadius: 14,
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: copied ? theme.accentColor : theme.borderColor,
              }}
            >
              {copied ? (
                <>
                  <Check size={20} color="#000" />
                  <Text className="ml-2 font-semibold text-base" style={{ color: '#000' }}>
                    Copied to Clipboard
                  </Text>
                </>
              ) : (
                <>
                  <Copy size={20} color={theme.textPrimary} />
                  <Text
                    className="ml-2 font-semibold text-base"
                    style={{ color: theme.textPrimary }}
                  >
                    Copy Full Prompt
                  </Text>
                </>
              )}
            </Pressable>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
