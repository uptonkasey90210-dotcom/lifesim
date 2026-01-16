export interface AgentProfile {
  id: string;
  name: string;
  role: string;
  avatar: string; // Emoji or Image URL
  color: string;
  
  // The "Deep Context" (Editable)
  bio: string;
  hobbies: string;
  currentMood: string; // "Stressed", "Happy", "Suspicious"
  dynamics: string;    // "Mad at Dad", "Protective of Sister"
}

export const INITIAL_FAMILY: AgentProfile[] = [
  {
    id: 'Mom', name: 'Mom ❤️', role: 'Mother', avatar: '👩', color: '#FF69B4',
    bio: 'A hardworking nurse who loves gardening.',
    hobbies: 'Cooking, Romance Novels',
    currentMood: 'Overwhelmed',
    dynamics: 'Annoyed that Dad forgot the anniversary.'
  },
  {
    id: 'Dad', name: 'Dad 🛠️', role: 'Father', avatar: '👨', color: '#4169E1',
    bio: 'Mechanic with a love for old cars.',
    hobbies: 'Fishing, Football',
    currentMood: 'Chill',
    dynamics: 'Trying to avoid conflict.'
  },
  {
    id: 'Sis', name: 'Chloe 💅', role: 'Sister', avatar: '👧', color: '#9370DB',
    bio: 'High school senior, obsessed with social media.',
    hobbies: 'TikTok, makeup',
    currentMood: 'Bored',
    dynamics: 'Secretly dating someone Mom hates.'
  }
];