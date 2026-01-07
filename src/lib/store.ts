import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

// User types
export interface User {
  id: string;
  email: string;
  name: string;
  avatar: string;
  joinedAt: string;
}

// Theme settings
export interface ThemeSettings {
  backgroundColor: string;
  accentColor: string;
  textSize: 'small' | 'medium' | 'large';
  lineSpacing: 'compact' | 'comfortable' | 'relaxed';
}

// Prompt types
export interface Prompt {
  id: string;
  title: string;
  content: string;
  tags: string[];
  authorId: string;
  authorName: string;
  authorAvatar: string;
  createdAt: string;
  upvotes: number;
  upvotedBy: string[];
}

// Auth store
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  themeSettings: ThemeSettings;
  setUser: (user: User | null) => void;
  logout: () => void;
  updateThemeSettings: (settings: Partial<ThemeSettings>) => void;
  loadPersistedData: () => Promise<void>;
}

const DEFAULT_THEME: ThemeSettings = {
  backgroundColor: '#0a0a0f',
  accentColor: '#00d4aa',
  textSize: 'medium',
  lineSpacing: 'comfortable',
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  themeSettings: DEFAULT_THEME,

  setUser: (user) => {
    set({ user, isAuthenticated: !!user });
    if (user) {
      AsyncStorage.setItem('user', JSON.stringify(user));
    }
  },

  logout: () => {
    set({ user: null, isAuthenticated: false });
    AsyncStorage.removeItem('user');
  },

  updateThemeSettings: (settings) => {
    const newSettings = { ...get().themeSettings, ...settings };
    set({ themeSettings: newSettings });
    AsyncStorage.setItem('themeSettings', JSON.stringify(newSettings));
  },

  loadPersistedData: async () => {
    try {
      const [userJson, themeJson] = await Promise.all([
        AsyncStorage.getItem('user'),
        AsyncStorage.getItem('themeSettings'),
      ]);

      if (userJson) {
        const user = JSON.parse(userJson) as User;
        set({ user, isAuthenticated: true });
      }

      if (themeJson) {
        const themeSettings = JSON.parse(themeJson) as ThemeSettings;
        set({ themeSettings });
      }
    } catch (error) {
      console.error('Failed to load persisted data:', error);
    }
  },
}));

// Prompts store
interface PromptsState {
  prompts: Prompt[];
  addPrompt: (prompt: Omit<Prompt, 'id' | 'createdAt' | 'upvotes' | 'upvotedBy'>) => void;
  upvotePrompt: (promptId: string, userId: string) => void;
  getPromptById: (id: string) => Prompt | undefined;
  getPromptsByUser: (userId: string) => Prompt[];
}

export const usePromptsStore = create<PromptsState>((set, get) => ({
  prompts: [],

  addPrompt: (promptData) => {
    const newPrompt: Prompt = {
      ...promptData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      upvotes: 0,
      upvotedBy: [],
    };
    set((state) => ({ prompts: [newPrompt, ...state.prompts] }));
  },

  upvotePrompt: (promptId, userId) => {
    set((state) => ({
      prompts: state.prompts.map((prompt) => {
        if (prompt.id !== promptId) return prompt;

        const hasUpvoted = prompt.upvotedBy.includes(userId);
        if (hasUpvoted) {
          return {
            ...prompt,
            upvotes: prompt.upvotes - 1,
            upvotedBy: prompt.upvotedBy.filter((id) => id !== userId),
          };
        } else {
          return {
            ...prompt,
            upvotes: prompt.upvotes + 1,
            upvotedBy: [...prompt.upvotedBy, userId],
          };
        }
      }),
    }));
  },

  getPromptById: (id) => get().prompts.find((p) => p.id === id),

  getPromptsByUser: (userId) => get().prompts.filter((p) => p.authorId === userId),
}));
