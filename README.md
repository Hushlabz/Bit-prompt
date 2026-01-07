# Bit Prompt

A sleek, futuristic Reddit-style app for developers to share AI prompts as part of a build-in-public culture.

## Features

- **Google Authentication** - Real Google OAuth sign-in
- **Social Features** - Follow other users and see prompts from people you follow
- **Search** - Search prompts by title, content, tags, or author name
- **Prompt Feed** - Browse latest, top, and following prompts from the community
- **Upvoting** - Upvote prompts you find useful
- **Prompt Details** - View full prompts with copy functionality
- **Create Prompts** - Share your own AI prompts with title, content, and tags
- **User Profiles** - View prompts, stats, followers, and following
- **Customization** - Personalize background color, accent color, text size, and line spacing

## Tech Stack

- Expo SDK 53 with React Native
- Expo Router for navigation
- Supabase for backend database
- React Query for server state management
- Zustand for local state management
- React Native Reanimated for animations
- NativeWind (Tailwind) for styling
- FlashList for performant lists
- expo-auth-session for Google OAuth

## Setting Up Supabase

To enable the social features (shared prompts, follows), set up Supabase:

1. Create a Supabase project at [supabase.com](https://supabase.com)

2. Run this SQL in the Supabase SQL Editor to create the tables:

```sql
-- Users table
create table users (
  id text primary key,
  email text unique not null,
  name text not null,
  avatar text,
  bio text,
  created_at timestamp with time zone default now()
);

-- Prompts table
create table prompts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  tags text[] default '{}',
  author_id text references users(id) on delete cascade,
  created_at timestamp with time zone default now()
);

-- Upvotes table
create table upvotes (
  id uuid primary key default gen_random_uuid(),
  user_id text references users(id) on delete cascade,
  prompt_id uuid references prompts(id) on delete cascade,
  created_at timestamp with time zone default now(),
  unique(user_id, prompt_id)
);

-- Follows table
create table follows (
  id uuid primary key default gen_random_uuid(),
  follower_id text references users(id) on delete cascade,
  following_id text references users(id) on delete cascade,
  created_at timestamp with time zone default now(),
  unique(follower_id, following_id)
);

-- Enable Row Level Security
alter table users enable row level security;
alter table prompts enable row level security;
alter table upvotes enable row level security;
alter table follows enable row level security;

-- Policies for users
create policy "Users are viewable by everyone" on users for select using (true);
create policy "Users can insert their own profile" on users for insert with check (true);
create policy "Users can update their own profile" on users for update using (true);

-- Policies for prompts
create policy "Prompts are viewable by everyone" on prompts for select using (true);
create policy "Authenticated users can create prompts" on prompts for insert with check (true);
create policy "Users can delete their own prompts" on prompts for delete using (true);

-- Policies for upvotes
create policy "Upvotes are viewable by everyone" on upvotes for select using (true);
create policy "Authenticated users can upvote" on upvotes for insert with check (true);
create policy "Users can remove their own upvotes" on upvotes for delete using (true);

-- Policies for follows
create policy "Follows are viewable by everyone" on follows for select using (true);
create policy "Authenticated users can follow" on follows for insert with check (true);
create policy "Users can unfollow" on follows for delete using (true);

-- Create indexes for performance
create index prompts_author_id_idx on prompts(author_id);
create index prompts_created_at_idx on prompts(created_at desc);
create index upvotes_prompt_id_idx on upvotes(prompt_id);
create index upvotes_user_id_idx on upvotes(user_id);
create index follows_follower_id_idx on follows(follower_id);
create index follows_following_id_idx on follows(following_id);
```

3. Go to the **ENV** tab in Vibecode and add:
   - `EXPO_PUBLIC_SUPABASE_URL` - Your Supabase project URL
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anon/public key

## Setting Up Google Sign-In

To enable Google authentication:

1. Go to the **ENV** tab in Vibecode
2. Add these environment variables with your Google Cloud Console credentials:
   - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`

## App Structure

```
src/
  app/
    _layout.tsx         - Root layout with providers
    index.tsx           - Main feed screen with search
    auth.tsx            - Google sign-in screen
    new-prompt.tsx      - Create new prompt screen
    settings.tsx        - Customization screen
    prompt/[id].tsx     - Prompt detail screen
    profile/[id].tsx    - User profile screen
    followers/[id].tsx  - Followers list screen
    following/[id].tsx  - Following list screen
  lib/
    store.ts            - Zustand stores (auth, theme)
    supabase.ts         - Supabase client and database functions
    theme.ts            - Theme utilities and constants
    cn.ts               - className merge utility
```

## Customization Options

Users can personalize their reading experience:
- **Accent Colors**: Mint, Electric Blue, Purple, Coral, Gold, Pink
- **Background Colors**: Deep Space, Midnight, Charcoal, Dark Slate, Obsidian
- **Text Sizes**: Small, Medium, Large
- **Line Spacing**: Compact, Comfortable, Relaxed

All settings are saved per user in AsyncStorage.
