import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, StatusBar, Image } from 'react-native';
import ChatInterface from './src/components/ChatInterface';
import FamilyLanding from './src/components/FamilyLanding';
import UserProfile from './src/components/UserProfile';
import { LinearGradient } from 'expo-linear-gradient';
import { User, Settings, Users } from 'lucide-react-native';
import { StorageService, ImageMap } from './src/services/storage';
import { useFocusEffect } from '@react-navigation/native'; // If using react-navigation, otherwise useEffect is fine for simple state

export default function App() {
  const [screen, setScreen] = useState<"MENU" | "LANDING" | "CHAT" | "MY_PROFILE">("MENU");
  const [selectedAgent, setSelectedAgent] = useState("Mom");
  // State to hold all the saved profile images
  const [agentImages, setAgentImages] = useState<ImageMap>({});

  // Load images when app starts or returns to menu
  const loadImages = async () => {
      const images = await StorageService.loadImages();
      setAgentImages(images);
  };

  useEffect(() => {
    loadImages();
  }, [screen]); // Reload images whenever screen changes (e.g. returning from editing)


  // --- NAVIGATION ---
  // 1. Clicked the FACE -> Go to Landing/Edit Page (As requested)
  const openLanding = (agent: string) => {
    setSelectedAgent(agent);
    setScreen("LANDING");
  };

  // 2. Clicked the TEXT -> Go straight to Chat for speed
  const openChat = (agent: string) => {
    setSelectedAgent(agent);
    setScreen("CHAT");
  };

  const goBack = () => {
    setScreen("MENU");
  };

  // Helper to render either a saved image or a default placeholder
  const renderAvatar = (agentId: string, size: number, iconSize: number) => {
    const uri = agentImages[agentId];
    if (uri) {
      return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
    }
    // Default Blank Placeholder
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#555' }}>
        {agentId === 'Group' ? <Users color="#888" size={iconSize} /> : <User color="#888" size={iconSize} />}
      </View>
    );
  };

  // --- RENDER SCREEN ---
  if (screen === "CHAT") {
    return (
      <ChatInterface 
        agentId={selectedAgent} 
        agentName={selectedAgent} 
        // Pass the image or null if none exists
        avatarUrl={agentImages[selectedAgent] || undefined}
        onBack={goBack} 
      />
    );
  }

  if (screen === "LANDING") {
    return (
      <FamilyLanding 
        agentId={selectedAgent}
        // Pass current image uri
        currentImageUri={agentImages[selectedAgent]}
        onBack={goBack} 
        onEnterChat={() => setScreen("CHAT")} 
      />
    );
  }

  if (screen === "MY_PROFILE") {
    return <UserProfile onBack={goBack} currentImageUri={agentImages["User"]} />;
  }

  // --- MAIN MENU ---
  return (
    <LinearGradient colors={['#1a1a1a', '#000']} style={styles.container}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.menuContainer}>
        
        {/* Header */}
        <View style={styles.headerRow}>
          <Text style={styles.title}>LifeSim</Text>
          <TouchableOpacity onPress={() => setScreen("MY_PROFILE")} style={styles.profileBtn}>
            {renderAvatar("User", 34, 18)}
            <Text style={styles.profileBtnText}>Me</Text>
          </TouchableOpacity>
        </View>
        
        <Text style={styles.subtitle}>Tap face to edit. Tap name to chat.</Text>

        <View style={styles.grid}>
          {/* RENDER FAMILY CARDS */}
          {["Mom", "Dad", "Sibling", "Group"].map((agent) => (
            <View key={agent} style={styles.cardContainer}>
              
              {/* LEFT: AVATAR -> Opens Landing (Context Edit) Menu */}
              <TouchableOpacity style={styles.avatarSection} onPress={() => openLanding(agent)}>
                {renderAvatar(agent, 50, 24)}
                <View style={styles.editBadge}>
                  <Settings size={12} color="black" />
                </View>
              </TouchableOpacity>

              {/* RIGHT: TEXT -> Opens Chat directly */}
              <TouchableOpacity style={styles.textSection} onPress={() => openChat(agent)}>
                <Text style={styles.cardText}>{agent}</Text>
                <Text style={styles.cardSubtext}>Tap to message...</Text>
              </TouchableOpacity>

            </View>
          ))}
        </View>

      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  menuContainer: { flex: 1, padding: 20, justifyContent: 'center' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30, paddingHorizontal: 10 },
  title: { fontSize: 32, fontWeight: 'bold', color: 'white' },
  
  profileBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', padding: 4, paddingRight: 15, borderRadius: 30, borderWidth: 1, borderColor: '#333' },
  profileBtnText: { color: 'white', marginLeft: 8, fontWeight: '600' },
  
  subtitle: { fontSize: 14, color: '#666', marginBottom: 20, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 1 },
  grid: { gap: 15 },
  
  cardContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)'
  },
  avatarSection: {
    padding: 15,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.05)'
  },
  editBadge: { position: 'absolute', bottom: 10, right: 10, backgroundColor: 'white', borderRadius: 10, padding: 2 },
  
  textSection: { flex: 1, justifyContent: 'center', paddingLeft: 20 },
  cardText: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  cardSubtext: { color: '#888', fontSize: 14 }
});