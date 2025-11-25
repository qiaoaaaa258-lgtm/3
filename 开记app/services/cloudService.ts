import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Task, JournalEntry } from '../types';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY_URL = 'lifeflow-supabase-url';
const STORAGE_KEY_KEY = 'lifeflow-supabase-key';
const STORAGE_KEY_USER_ID = 'lifeflow-user-id';

export interface CloudConfig {
  url: string;
  key: string;
}

// Ensure we have a consistent user ID for this browser
export const getUserId = (): string => {
  let id = localStorage.getItem(STORAGE_KEY_USER_ID);
  if (!id) {
    id = uuidv4();
    localStorage.setItem(STORAGE_KEY_USER_ID, id);
  }
  return id;
};

// Allow manually setting the user ID from another browser
export const setUserId = (id: string): void => {
    localStorage.setItem(STORAGE_KEY_USER_ID, id);
};

// Get stored config
export const getCloudConfig = (): CloudConfig | null => {
  const url = localStorage.getItem(STORAGE_KEY_URL);
  const key = localStorage.getItem(STORAGE_KEY_KEY);
  if (url && key) return { url, key };
  return null;
};

// Save config
export const saveCloudConfig = (config: CloudConfig) => {
  localStorage.setItem(STORAGE_KEY_URL, config.url);
  localStorage.setItem(STORAGE_KEY_KEY, config.key);
};

// Initialize Client
const getClient = (): SupabaseClient | null => {
  const config = getCloudConfig();
  if (!config) return null;
  return createClient(config.url, config.key);
};

// --- Test Connection Method ---
export const checkConnection = async (url: string, key: string) => {
  if (!url || !key) return { success: false, error: 'URL 或 API Key 为空' };
  
  try {
    const client = createClient(url, key);
    // Select 1 row. This checks:
    // 1. Connection valid
    // 2. Table exists
    // 3. Read permissions (RLS)
    const { error } = await client.from('user_data').select('id').limit(1);

    if (error) {
       console.error("Connection Check Error:", error);
       return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || '未知连接错误' };
  }
};

// --- API Methods ---

// Sync Data (Save)
export const syncDataToCloud = async (tasks: Task[], entries: JournalEntry[]) => {
  const client = getClient();
  if (!client) return { success: false, error: '未配置云端连接' };

  const userId = getUserId();

  try {
    const { error } = await client
      .from('user_data')
      .upsert({ 
        id: userId, 
        tasks: tasks, 
        entries: entries,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' });

    if (error) throw error;
    console.log("Cloud Sync Successful at", new Date().toLocaleTimeString());
    return { success: true };
  } catch (err: any) {
    console.error('Cloud Sync Error:', err);
    return { success: false, error: err.message };
  }
};

// Pull Data (Load)
export const pullDataFromCloud = async () => {
  const client = getClient();
  if (!client) return { success: false, data: null };

  const userId = getUserId();

  try {
    const { data, error } = await client
      .from('user_data')
      .select('tasks, entries')
      .eq('id', userId)
      .single();

    if (error) {
       // If code is PGRST116, it means no rows found (new user), which is fine.
       if (error.code === 'PSTGREST116') return { success: true, data: null }; // Corrected Supabase error code
       throw error;
    }

    console.log("Cloud Pull Successful:", data);
    return { success: true, data: { tasks: data.tasks, entries: data.entries } };
  } catch (err: any) {
    console.error('Cloud Pull Error:', err);
    return { success: false, error: err.message };
  }
};