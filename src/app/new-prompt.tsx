import React, { useState } from 'react';
import { View, Text, Pressable, TextInput, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { X, Send, Hash } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/store';
import { getThemeStyles } from '@/lib/theme';
import { createPrompt } from '@/lib/supabase';

const SUGGESTED_TAGS = [
  'code-review',
  'debugging',
  'documentation',
  'learning',
  'productivity',
  'interview',
  'system-design',
  'writing',
  'automation',
  'ai-assistant',
];

export default function NewPromptScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const themeSettings = useAuthStore((s) => s.themeSettings);
  const user = useAuthStore((s) => s.user);
  const theme = getThemeStyles(themeSettings);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  const canSubmit = title.trim().length > 0 && content.trim().length > 0;

  // Create prompt mutation
  const createMutation = useMutation({
    mutationFn: () =>
      createPrompt({
        title: title.trim(),
        content: content.trim(),
        tags,
        author_id: user?.id || '',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prompts'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    },
    onError: (error) => {
      console.error('Failed to create prompt:', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const handleClose = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleAddTag = (tag: string) => {
    const normalizedTag = tag.toLowerCase().trim().replace(/[^a-z0-9-]/g, '');
    if (normalizedTag && !tags.includes(normalizedTag) && tags.length < 5) {
      Haptics.selectionAsync();
      setTags([...tags, normalizedTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    Haptics.selectionAsync();
    setTags(tags.filter((t) => t !== tag));
  };

  const handleSubmit = async () => {
    if (!canSubmit || !user || createMutation.isPending) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    createMutation.mutate();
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
            New Prompt
          </Text>

          <Pressable
            onPress={handleSubmit}
            disabled={!canSubmit || createMutation.isPending}
            className="flex-row items-center active:scale-95"
            style={{
              backgroundColor: canSubmit ? theme.accentColor : theme.surfaceColor,
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
              opacity: canSubmit && !createMutation.isPending ? 1 : 0.5,
            }}
          >
            {createMutation.isPending ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              <>
                <Send size={16} color={canSubmit ? '#000' : theme.textMuted} />
                <Text
                  className="ml-2 font-semibold"
                  style={{ color: canSubmit ? '#000' : theme.textMuted }}
                >
                  Post
                </Text>
              </>
            )}
          </Pressable>
        </Animated.View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={{ padding: 20 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Title Input */}
            <Animated.View entering={FadeInDown.delay(100).springify()} className="mb-4">
              <Text
                className="mb-2 font-medium"
                style={{ color: theme.textSecondary, fontSize: 14 }}
              >
                Title
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Give your prompt a descriptive title..."
                placeholderTextColor={theme.textMuted}
                style={{
                  backgroundColor: theme.surfaceColor,
                  borderRadius: 12,
                  padding: 16,
                  fontSize: theme.textSizes.body,
                  color: theme.textPrimary,
                  borderWidth: 1,
                  borderColor: theme.borderColor,
                }}
                maxLength={100}
              />
              <Text
                className="mt-1 text-right"
                style={{ color: theme.textMuted, fontSize: 12 }}
              >
                {title.length}/100
              </Text>
            </Animated.View>

            {/* Content Input */}
            <Animated.View entering={FadeInDown.delay(150).springify()} className="mb-4">
              <Text
                className="mb-2 font-medium"
                style={{ color: theme.textSecondary, fontSize: 14 }}
              >
                Prompt
              </Text>
              <TextInput
                value={content}
                onChangeText={setContent}
                placeholder="Write your full prompt here. Be detailed and specific..."
                placeholderTextColor={theme.textMuted}
                multiline
                textAlignVertical="top"
                style={{
                  backgroundColor: theme.surfaceColor,
                  borderRadius: 12,
                  padding: 16,
                  fontSize: theme.textSizes.body,
                  color: theme.textPrimary,
                  borderWidth: 1,
                  borderColor: theme.borderColor,
                  minHeight: 200,
                  fontFamily: 'monospace',
                  lineHeight: theme.textSizes.body * theme.lineHeight,
                }}
              />
            </Animated.View>

            {/* Tags */}
            <Animated.View entering={FadeInDown.delay(200).springify()}>
              <Text
                className="mb-2 font-medium"
                style={{ color: theme.textSecondary, fontSize: 14 }}
              >
                Tags (max 5)
              </Text>

              {/* Selected Tags */}
              {tags.length > 0 && (
                <View className="flex-row flex-wrap mb-3">
                  {tags.map((tag) => (
                    <Pressable
                      key={tag}
                      onPress={() => handleRemoveTag(tag)}
                      className="flex-row items-center mr-2 mb-2 px-3 py-2 rounded-full active:opacity-70"
                      style={{ backgroundColor: theme.accentColor + '20' }}
                    >
                      <Text style={{ color: theme.accentColor, fontSize: 13, fontWeight: '500' }}>
                        #{tag}
                      </Text>
                      <X size={14} color={theme.accentColor} style={{ marginLeft: 6 }} />
                    </Pressable>
                  ))}
                </View>
              )}

              {/* Tag Input */}
              <View
                className="flex-row items-center mb-4"
                style={{
                  backgroundColor: theme.surfaceColor,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: theme.borderColor,
                }}
              >
                <Hash size={18} color={theme.textMuted} style={{ marginLeft: 14 }} />
                <TextInput
                  value={tagInput}
                  onChangeText={setTagInput}
                  onSubmitEditing={() => handleAddTag(tagInput)}
                  placeholder="Add a tag..."
                  placeholderTextColor={theme.textMuted}
                  style={{
                    flex: 1,
                    padding: 14,
                    fontSize: 15,
                    color: theme.textPrimary,
                  }}
                  autoCapitalize="none"
                  returnKeyType="done"
                />
              </View>

              {/* Suggested Tags */}
              <Text
                className="mb-2"
                style={{ color: theme.textMuted, fontSize: 13 }}
              >
                Suggested tags:
              </Text>
              <View className="flex-row flex-wrap">
                {SUGGESTED_TAGS.filter((t) => !tags.includes(t)).map((tag) => (
                  <Pressable
                    key={tag}
                    onPress={() => handleAddTag(tag)}
                    className="mr-2 mb-2 px-3 py-2 rounded-full active:opacity-70"
                    style={{
                      backgroundColor: theme.surfaceColor,
                      borderWidth: 1,
                      borderColor: theme.borderColor,
                    }}
                  >
                    <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                      #{tag}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Animated.View>

            {/* Error message */}
            {createMutation.isError && (
              <Animated.View entering={FadeInDown} className="mt-4">
                <Text style={{ color: '#ff6b6b', textAlign: 'center' }}>
                  Failed to create prompt. Please try again.
                </Text>
              </Animated.View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
