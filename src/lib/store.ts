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

// Mock data for initial prompts
const MOCK_PROMPTS: Prompt[] = [
  {
    id: '1',
    title: 'Advanced Code Review Agent',
    content: `You are an expert code reviewer with deep knowledge of software engineering best practices. When reviewing code:

1. First, understand the context and purpose of the code
2. Check for potential bugs, edge cases, and error handling
3. Evaluate code readability and maintainability
4. Look for performance optimizations
5. Suggest improvements with specific examples

Always be constructive and explain the "why" behind each suggestion. Prioritize issues by severity: critical bugs first, then code quality, then style.

Format your response as:
## Summary
[Brief overview of the code quality]

## Critical Issues
[List any bugs or security concerns]

## Improvements
[Suggestions for better code]

## Positive Aspects
[What the code does well]`,
    tags: ['code-review', 'engineering', 'best-practices'],
    authorId: 'user1',
    authorName: 'Sarah Chen',
    authorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
    createdAt: '2024-01-15T10:30:00Z',
    upvotes: 142,
    upvotedBy: ['user2', 'user3'],
  },
  {
    id: '2',
    title: 'System Design Interview Prep',
    content: `Act as a senior system design interviewer at a top tech company. Help me practice system design by:

1. Present a system design problem (e.g., "Design Twitter", "Design a URL shortener")
2. Guide me through the problem with clarifying questions
3. Evaluate my approach and suggest improvements
4. Cover: requirements, high-level design, data model, API design, scalability

Ask me clarifying questions before I dive into the solution. Challenge my assumptions and help me think about:
- Scale requirements (users, requests/second)
- Consistency vs availability tradeoffs
- Database choices and caching strategies
- Load balancing and redundancy

After I present my design, score it 1-10 and explain what a great answer would include.`,
    tags: ['interview', 'system-design', 'career'],
    authorId: 'user2',
    authorName: 'Marcus Johnson',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop',
    createdAt: '2024-01-14T15:45:00Z',
    upvotes: 98,
    upvotedBy: ['user1'],
  },
  {
    id: '3',
    title: 'Documentation Writer',
    content: `You are a technical documentation expert. Transform complex code or concepts into clear, developer-friendly documentation.

For any code or concept I share:

1. **Overview**: One-paragraph explanation of what it does and why it matters
2. **Quick Start**: Minimal code to get started (copy-paste ready)
3. **API Reference**: If applicable, document parameters, return values, types
4. **Examples**: 2-3 practical use cases with code
5. **Common Pitfalls**: What developers often get wrong
6. **Related**: Links to related concepts or functions

Style guidelines:
- Use active voice
- Keep sentences under 25 words
- Code examples should be complete and runnable
- Include TypeScript types where relevant`,
    tags: ['documentation', 'writing', 'developer-experience'],
    authorId: 'user3',
    authorName: 'Elena Rodriguez',
    authorAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop',
    createdAt: '2024-01-13T09:20:00Z',
    upvotes: 76,
    upvotedBy: [],
  },
  {
    id: '4',
    title: 'Git Commit Message Generator',
    content: `Analyze my code changes and generate a clear, conventional commit message.

Follow the Conventional Commits specification:
- type(scope): description
- Types: feat, fix, docs, style, refactor, test, chore
- Keep the subject line under 72 characters
- Use imperative mood ("Add feature" not "Added feature")

For the body (if needed):
- Explain WHAT changed and WHY
- Reference issue numbers if mentioned
- List breaking changes with BREAKING CHANGE:

Example output:
\`\`\`
feat(auth): add OAuth2 support for GitHub login

- Implement GitHub OAuth flow with PKCE
- Add token refresh mechanism
- Store tokens securely in keychain

Closes #123
\`\`\`

If the changes are too large or unrelated, suggest splitting into multiple commits.`,
    tags: ['git', 'productivity', 'automation'],
    authorId: 'user4',
    authorName: 'David Kim',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop',
    createdAt: '2024-01-12T14:00:00Z',
    upvotes: 234,
    upvotedBy: ['user1', 'user2', 'user3'],
  },
  {
    id: '5',
    title: 'Debug Assistant',
    content: `You are a patient debugging expert. When I share an error or bug:

1. **Understand**: Ask clarifying questions about:
   - What was the expected behavior?
   - What actually happened?
   - What changed recently?
   - Can you reproduce it consistently?

2. **Analyze**: Look at the error message and stack trace carefully
   - Identify the root cause vs symptoms
   - Check for common patterns (null pointer, async issues, etc.)

3. **Diagnose**: Suggest debugging steps
   - What to log or inspect
   - How to isolate the issue
   - Relevant documentation to check

4. **Solve**: Provide the fix with explanation
   - Why it works
   - How to prevent similar issues
   - Testing strategy to verify

Never just give the answer immediately. Help me understand the debugging process so I can solve similar issues independently.`,
    tags: ['debugging', 'learning', 'troubleshooting'],
    authorId: 'user1',
    authorName: 'Sarah Chen',
    authorAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
    createdAt: '2024-01-11T11:30:00Z',
    upvotes: 189,
    upvotedBy: ['user2', 'user4'],
  },
];

export const usePromptsStore = create<PromptsState>((set, get) => ({
  prompts: MOCK_PROMPTS,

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
