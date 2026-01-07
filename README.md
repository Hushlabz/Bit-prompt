# Bit Prompt

A sleek, futuristic Reddit-style app for developers to share AI prompts as part of a build-in-public culture.

## Features

- **Google Authentication** - Real Google OAuth sign-in (requires setup) with demo mode fallback
- **Search** - Search prompts by title, content, tags, or author name
- **Prompt Feed** - Browse latest and top prompts from the community
- **Upvoting** - Upvote prompts you find useful
- **Prompt Details** - View full prompts with copy functionality
- **Create Prompts** - Share your own AI prompts with title, content, and tags
- **User Profiles** - View your prompts and stats
- **Customization** - Personalize background color, accent color, text size, and line spacing

## Tech Stack

- Expo SDK 53 with React Native
- Expo Router for navigation
- Zustand for state management
- React Native Reanimated for animations
- NativeWind (Tailwind) for styling
- FlashList for performant lists
- expo-auth-session for Google OAuth

## Setting Up Google Sign-In

To enable real Google authentication:

1. Go to the **ENV** tab in Vibecode
2. Add these environment variables with your Google Cloud Console credentials:
   - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`

Without these credentials, the app runs in demo mode.

## App Structure

```
src/
  app/
    _layout.tsx      - Root layout with providers
    index.tsx        - Main feed screen with search
    auth.tsx         - Google sign-in screen
    new-prompt.tsx   - Create new prompt screen
    settings.tsx     - Customization screen
    prompt/[id].tsx  - Prompt detail screen
    profile/[id].tsx - User profile screen
  lib/
    store.ts         - Zustand stores (auth, prompts)
    theme.ts         - Theme utilities and constants
    cn.ts            - className merge utility
```

## Customization Options

Users can personalize their reading experience:
- **Accent Colors**: Mint, Electric Blue, Purple, Coral, Gold, Pink
- **Background Colors**: Deep Space, Midnight, Charcoal, Dark Slate, Obsidian
- **Text Sizes**: Small, Medium, Large
- **Line Spacing**: Compact, Comfortable, Relaxed

All settings are saved per user in AsyncStorage.
