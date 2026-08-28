import { Conversation, Project, UserSettings } from './types';

export const DEFAULT_SETTINGS: UserSettings = {
  apiKey: '',
  geminiApiKey: '',
  customBaseUrl: 'https://api.openai.com/v1',
  apiProvider: 'mock',
  defaultModel: 'instant',
  userName: 'Ahmad raza',
  userTier: 'Plus',
  theme: 'dark',
  customInstructions: {
    aboutUser: 'E-commerce founder & AI developer building web apps and automation workflows.',
    responseStyle: 'Direct, clear, actionable, with clean formatting and code examples where applicable.',
  },
  soundEffects: true,
  voicePitch: 1.0,
  voiceRate: 1.0,
};

export const INITIAL_PROJECTS: Project[] = [
  { id: 'proj-1', title: 'Indure Storefront', description: 'Liquid theme optimization & product merchandising', createdAt: Date.now() - 86400000 * 5 },
  { id: 'proj-2', title: 'FrontierX Automation', description: 'AI workflows and n8n pipelines', createdAt: Date.now() - 86400000 * 12 },
];

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-pinned-1',
    title: 'Optimize product conversions',
    pinned: true,
    createdAt: Date.now() - 3600000 * 12,
    updatedAt: Date.now() - 3600000 * 12,
    model: 'instant',
    messages: [
      {
        id: 'm1',
        role: 'user',
        content: 'How can I optimize product conversion rates on my tech accessories Shopify store?',
        timestamp: Date.now() - 3600000 * 12,
      },
      {
        id: 'm2',
        role: 'assistant',
        content: `Here are **5 high-impact levers** to boost your store's conversion rate:

### 1. Simplify the Above-the-Fold Value Proposition
* **Crystal-clear headline:** State the exact outcome your product delivers within 3 seconds.
* **Sticky Add-to-Cart bar:** Keep the purchase button accessible as users scroll through specs.

### 2. High-Trust Visual Proof
* Use 360° unboxing clips or high-resolution close-ups highlighting material quality.
* Place verified customer star ratings directly below the product title.

### 3. Frictionless Checkout Flow
\`\`\`javascript
// Example: Instant 1-Click Buy button optimization
const initQuickCheckout = (variantId) => {
  window.location.href = \`/cart/\${variantId}:1?checkout\`;
};
\`\`\`

### 4. Transparent Shipping & Delivery Timelines
Display estimated delivery dates (e.g. *"Order within 2 hrs for delivery by Tuesday"*) rather than generic days.

---
Would you like me to audit your product page layout or generate high-converting copy for a specific product?`,
        timestamp: Date.now() - 3600000 * 12 + 2000,
        model: 'instant',
      },
    ],
  },
  {
    id: 'conv-recent-1',
    title: 'Shopify Store Cleanup',
    pinned: false,
    createdAt: Date.now() - 3600000 * 2,
    updatedAt: Date.now() - 3600000 * 2,
    model: 'instant',
    messages: [
      {
        id: 'm3',
        role: 'user',
        content: 'Help me outline a cleanup checklist for unused Liquid snippets and apps.',
        timestamp: Date.now() - 3600000 * 2,
      },
      {
        id: 'm4',
        role: 'assistant',
        content: `### 🧹 Shopify Theme & Asset Cleanup Plan:

1. **Backup Theme:** Always duplicate your current live theme before removing code.
2. **Audit \`theme.liquid\`:**
   * Look for leftover third-party JavaScript tags from uninstalled apps.
3. **Remove Zombie Snippets:** Delete \`snippets/*.liquid\` files associated with old review widgets or popup apps.
4. **Compress Media Assets:** Convert remaining \`.png\` banners to WebP format to reduce page load time by up to 40%.`,
        timestamp: Date.now() - 3600000 * 2 + 1500,
        model: 'instant',
      },
    ],
  },
  {
    id: 'conv-recent-2',
    title: 'Draft PayPro Reply',
    pinned: false,
    createdAt: Date.now() - 3600000 * 6,
    updatedAt: Date.now() - 3600000 * 6,
    model: 'instant',
    messages: [
      {
        id: 'm5',
        role: 'user',
        content: 'Draft a polite follow-up to PayPro regarding merchant onboarding verification.',
        timestamp: Date.now() - 3600000 * 6,
      },
      {
        id: 'm6',
        role: 'assistant',
        content: `**Subject:** Follow-up: Merchant Onboarding Verification for FrontierX Store

Dear PayPro Onboarding Team,

I hope this email finds you well.

I am following up on our merchant application submitted earlier this week for our e-commerce platform. All requested verification documents, CNIC details, and business bank statements have been uploaded.

Could you please provide a brief update on the approval status and let us know if any additional details are required from our end to finalize integration?

Thank you for your assistance.

Best regards,  
**Ahmad Raza**  
Founder & CEO | FrontierX`,
        timestamp: Date.now() - 3600000 * 6 + 1800,
        model: 'instant',
      },
    ],
  },
  {
    id: 'conv-recent-3',
    title: 'Edit Site Images',
    pinned: false,
    createdAt: Date.now() - 86400000 * 1,
    updatedAt: Date.now() - 86400000 * 1,
    model: 'instant',
    messages: [],
  },
  {
    id: 'conv-recent-4',
    title: 'Shopify st: Indure.store',
    pinned: false,
    createdAt: Date.now() - 86400000 * 2,
    updatedAt: Date.now() - 86400000 * 2,
    model: 'instant',
    messages: [],
  },
  {
    id: 'conv-recent-5',
    title: 'Refine Demo Follow-up',
    pinned: false,
    createdAt: Date.now() - 86400000 * 3,
    updatedAt: Date.now() - 86400000 * 3,
    model: 'instant',
    messages: [],
  },
  {
    id: 'conv-recent-6',
    title: 'Company Name Ideas',
    pinned: false,
    createdAt: Date.now() - 86400000 * 4,
    updatedAt: Date.now() - 86400000 * 4,
    model: 'instant',
    messages: [],
  },
  {
    id: 'conv-recent-7',
    title: 'Generate Engineered Prompts',
    pinned: false,
    createdAt: Date.now() - 86400000 * 5,
    updatedAt: Date.now() - 86400000 * 5,
    model: 'instant',
    messages: [],
  },
];

const STORAGE_KEYS = {
  CONVERSATIONS: 'chatgpt_conversations_v1',
  SETTINGS: 'chatgpt_settings_v1',
  PROJECTS: 'chatgpt_projects_v1',
  CURRENT_CONV_ID: 'chatgpt_active_conv_id_v1',
};

export const getSavedConversations = (): Conversation[] => {
  if (typeof window === 'undefined') return INITIAL_CONVERSATIONS;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(INITIAL_CONVERSATIONS));
      return INITIAL_CONVERSATIONS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_CONVERSATIONS;
  }
};

export const saveConversations = (conversations: Conversation[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(conversations));
  } catch (err) {
    console.error('Failed to save conversations to localStorage', err);
  }
};

export const getSavedSettings = (): UserSettings => {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = (settings: UserSettings): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save settings to localStorage', err);
  }
};

export const getSavedProjects = (): Project[] => {
  if (typeof window === 'undefined') return INITIAL_PROJECTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(INITIAL_PROJECTS));
      return INITIAL_PROJECTS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_PROJECTS;
  }
};

export const saveProjects = (projects: Project[]): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
  } catch (err) {
    console.error('Failed to save projects to localStorage', err);
  }
};
