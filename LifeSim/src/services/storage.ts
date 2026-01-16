import AsyncStorage from '@react-native-async-storage/async-storage';

// Keys for storage
const IMAGE_MAP_KEY = 'LIFESIM_IMAGE_MAP';

// The shape of our image data: { "Mom": "file://...", "Dad": null }
export type ImageMap = Record<string, string | null>;

export const StorageService = {
  // Load all saved images on startup
  async loadImages(): Promise<ImageMap> {
    try {
      const jsonValue = await AsyncStorage.getItem(IMAGE_MAP_KEY);
      return jsonValue != null ? JSON.parse(jsonValue) : {};
    } catch(e) {
      console.error("Failed to load images", e);
      return {};
    }
  },

  // Save a specific agent's image URI
  async saveImage(agentId: string, uri: string): Promise<void> {
    try {
      // 1. Get current map
      const currentMap = await this.loadImages();
      // 2. Update it
      currentMap[agentId] = uri;
      // 3. Save back to phone
      await AsyncStorage.setItem(IMAGE_MAP_KEY, JSON.stringify(currentMap));
    } catch (e) {
      console.error(`Failed to save image for ${agentId}`, e);
    }
  }
};