import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Database types
export interface DbUser {
  id: string;
  email: string;
  name: string;
  avatar: string;
  bio: string | null;
  created_at: string;
}

export interface DbPrompt {
  id: string;
  title: string;
  content: string;
  tags: string[];
  author_id: string;
  created_at: string;
  // Joined fields
  author?: DbUser;
  upvotes_count?: number;
  user_has_upvoted?: boolean;
}

export interface DbUpvote {
  id: string;
  user_id: string;
  prompt_id: string;
  created_at: string;
}

export interface DbFollow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
}

// Helper functions for database operations

// Users
export async function upsertUser(user: {
  id: string;
  email: string;
  name: string;
  avatar: string;
}) {
  const { data, error } = await supabase
    .from('users')
    .upsert({
      id: user.id,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
    })
    .select()
    .single();

  if (error) throw error;
  return data as DbUser;
}

export async function getUser(userId: string) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data as DbUser | null;
}

export async function updateUserBio(userId: string, bio: string) {
  const { data, error } = await supabase
    .from('users')
    .update({ bio })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data as DbUser;
}

// Prompts
export async function createPrompt(prompt: {
  title: string;
  content: string;
  tags: string[];
  author_id: string;
}) {
  const { data, error } = await supabase
    .from('prompts')
    .insert(prompt)
    .select(`
      *,
      author:users(*)
    `)
    .single();

  if (error) throw error;
  return data as DbPrompt;
}

interface PromptWithCount {
  id: string;
  title: string;
  content: string;
  tags: string[];
  author_id: string;
  created_at: string;
  author: DbUser;
  upvotes_count: { count: number }[];
}

export async function getPrompts(options: {
  currentUserId?: string;
  sortBy?: 'latest' | 'top';
  searchQuery?: string;
  authorId?: string;
  followingOnly?: boolean;
  limit?: number;
  offset?: number;
}) {
  const {
    currentUserId,
    sortBy = 'latest',
    searchQuery,
    authorId,
    followingOnly = false,
    limit = 50,
    offset = 0,
  } = options;

  let query = supabase
    .from('prompts')
    .select(`
      *,
      author:users(*),
      upvotes_count:upvotes(count)
    `)
    .range(offset, offset + limit - 1);

  // Filter by author
  if (authorId) {
    query = query.eq('author_id', authorId);
  }

  // Filter by following (requires subquery)
  if (followingOnly && currentUserId) {
    const { data: followingIds } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', currentUserId);

    const ids = followingIds?.map((f: { following_id: string }) => f.following_id) || [];
    if (ids.length > 0) {
      query = query.in('author_id', ids);
    } else {
      return []; // Not following anyone
    }
  }

  // Search
  if (searchQuery) {
    query = query.or(
      `title.ilike.%${searchQuery}%,content.ilike.%${searchQuery}%`
    );
  }

  // Sort
  if (sortBy === 'top') {
    query = query.order('created_at', { ascending: false });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  const { data, error } = await query;

  if (error) throw error;

  const prompts = (data || []) as PromptWithCount[];

  // Get upvote status for current user
  if (currentUserId && prompts.length > 0) {
    const promptIds = prompts.map((p) => p.id);
    const { data: userUpvotes } = await supabase
      .from('upvotes')
      .select('prompt_id')
      .eq('user_id', currentUserId)
      .in('prompt_id', promptIds);

    const upvotedSet = new Set(
      (userUpvotes || []).map((u: { prompt_id: string }) => u.prompt_id)
    );

    return prompts.map((prompt) => ({
      ...prompt,
      upvotes_count: prompt.upvotes_count?.[0]?.count || 0,
      user_has_upvoted: upvotedSet.has(prompt.id),
    })) as DbPrompt[];
  }

  return prompts.map((prompt) => ({
    ...prompt,
    upvotes_count: prompt.upvotes_count?.[0]?.count || 0,
    user_has_upvoted: false,
  })) as DbPrompt[];
}

export async function getPromptById(promptId: string, currentUserId?: string) {
  const { data, error } = await supabase
    .from('prompts')
    .select(`
      *,
      author:users(*),
      upvotes_count:upvotes(count)
    `)
    .eq('id', promptId)
    .single();

  if (error) throw error;

  let userHasUpvoted = false;
  if (currentUserId) {
    const { data: upvote } = await supabase
      .from('upvotes')
      .select('id')
      .eq('user_id', currentUserId)
      .eq('prompt_id', promptId)
      .single();

    userHasUpvoted = !!upvote;
  }

  const prompt = data as PromptWithCount;

  return {
    ...prompt,
    upvotes_count: prompt.upvotes_count?.[0]?.count || 0,
    user_has_upvoted: userHasUpvoted,
  } as DbPrompt;
}

export async function deletePrompt(promptId: string) {
  const { error } = await supabase.from('prompts').delete().eq('id', promptId);

  if (error) throw error;
}

// Upvotes
export async function toggleUpvote(userId: string, promptId: string) {
  // Check if already upvoted
  const { data: existing } = await supabase
    .from('upvotes')
    .select('id')
    .eq('user_id', userId)
    .eq('prompt_id', promptId)
    .single();

  if (existing) {
    // Remove upvote
    await supabase.from('upvotes').delete().eq('id', existing.id);
    return false;
  } else {
    // Add upvote
    await supabase.from('upvotes').insert({ user_id: userId, prompt_id: promptId });
    return true;
  }
}

// Follows
export async function followUser(followerId: string, followingId: string) {
  const { error } = await supabase
    .from('follows')
    .insert({ follower_id: followerId, following_id: followingId });

  if (error && error.code !== '23505') throw error; // Ignore duplicate
}

export async function unfollowUser(followerId: string, followingId: string) {
  const { error } = await supabase
    .from('follows')
    .delete()
    .eq('follower_id', followerId)
    .eq('following_id', followingId);

  if (error) throw error;
}

export async function isFollowing(followerId: string, followingId: string) {
  const { data } = await supabase
    .from('follows')
    .select('id')
    .eq('follower_id', followerId)
    .eq('following_id', followingId)
    .single();

  return !!data;
}

export async function getFollowCounts(userId: string) {
  const [{ count: followersCount }, { count: followingCount }] = await Promise.all([
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', userId),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', userId),
  ]);

  return {
    followers: followersCount || 0,
    following: followingCount || 0,
  };
}

export async function getFollowers(userId: string) {
  const { data, error } = await supabase
    .from('follows')
    .select('follower_id, users!follower_id(id, email, name, avatar, bio, created_at)')
    .eq('following_id', userId);

  if (error) throw error;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data || []).map((f: any) => f.users).filter(Boolean) as DbUser[];
}

export async function getFollowing(userId: string) {
  const { data, error } = await supabase
    .from('follows')
    .select('following_id, users!following_id(id, email, name, avatar, bio, created_at)')
    .eq('follower_id', userId);

  if (error) throw error;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data || []).map((f: any) => f.users).filter(Boolean) as DbUser[];
}
