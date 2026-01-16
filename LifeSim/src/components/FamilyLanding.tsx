import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, Alert, Image, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, MessageCircle, Camera, User, Users } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { StorageService } from '../services/storage';

interface Props {
  agentId: string;
  currentImageUri?: string | null;
  onBack: () => void;
  onEnterChat: () => void;
}

export default function FamilyLanding({ agentId, currentImageUri, onBack, onEnterChat }: Props) {
  const [activity, setActivity] = useState("");
  const [traits, setTraits] = useState("");
  const [style, setStyle] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(currentImageUri || null);
  const [loading, setLoading] = useState(true);

  // YOUR SAVED IP
  const BASE_URL = "http://192.168.254.93:8000"; 

  // --- NEW: FETCH EXISTING DATA ON LOAD ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`${BASE_URL}/get_profile/${agentId}`);
        const data = await response.json();
        
        if (data) {
          setActivity(data.current_activity || "");
          setTraits(data.traits || "");
          setStyle(data.style || "");
        }
      } catch (e) {
        console.log("Could not load existing profile data.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [agentId]);

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "Allow access to photos to change avatar.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1], 
      quality: 0.5,   
    });
    if (!result.canceled) {
      const newUri = result.assets[0].uri;
      setImageUri(newUri); 
      await StorageService.saveImage(agentId, newUri); 
    }
  };

  const handleUpdate = async () => {
    try {
      await fetch(`${BASE_URL}/update_profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent_id: agentId, current_activity: activity, traits: traits, style: style })
      });
      onEnterChat();
    } catch (e) { Alert.alert("Error", "Check Connection."); }
  };

  const renderAvatarBig = () => {
    if (imageUri) return <Image source={{ uri: imageUri }} style={styles.avatar} />;
    return (
      <View style={[styles.avatar, styles.placeholderAvatar]}>
         {agentId === 'Group' ? <Users color="#aaa" size={40} /> : <User color="#aaa" size={40} />}
      </View>
    );
  };

  return (
    <LinearGradient colors={['#2c3e50', '#000']} style={styles.container}>
      <SafeAreaView style={{flex: 1}}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <ArrowLeft color="white" size={24} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Context</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#4ECDC4" style={{marginTop: 50}} />
        ) : (
          <View style={styles.card}>
            <View style={styles.imageSection}>
              <TouchableOpacity onPress={pickImage} style={styles.imageWrapper}>
                {renderAvatarBig()}
                <View style={styles.cameraBadge}><Camera color="black" size={16} /></View>
              </TouchableOpacity>
              <Text style={styles.agentNameTitle}>{agentId}</Text>
              <Text style={styles.info}>Tap photo to change.</Text>
            </View>
            
            <Text style={styles.label}>What are they doing?</Text>
            <TextInput style={styles.input} placeholder="Cooking..." placeholderTextColor="#888" value={activity} onChangeText={setActivity} />

            <Text style={styles.label}>Current Mood</Text>
            <TextInput style={styles.input} placeholder="Happy..." placeholderTextColor="#888" value={traits} onChangeText={setTraits} />

            <Text style={styles.label}>Typing Style</Text>
            <TextInput style={styles.input} placeholder="Normal..." placeholderTextColor="#888" value={style} onChangeText={setStyle} />

            <TouchableOpacity style={styles.enterBtn} onPress={handleUpdate}>
              <Text style={styles.enterText}>UPDATE & CHAT</Text>
              <MessageCircle color="black" size={20} style={{marginLeft: 10}}/>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 20, flexDirection: 'row', alignItems: 'center' },
  backBtn: { marginRight: 15 },
  headerTitle: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  card: { padding: 20, alignItems: 'center' },
  imageSection: { alignItems: 'center', marginBottom: 20 },
  imageWrapper: { position: 'relative' },
  avatar: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: '#4ECDC4' },
  placeholderAvatar: { backgroundColor: '#333', justifyContent: 'center', alignItems: 'center', borderColor: '#555' },
  cameraBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#4ECDC4', padding: 6, borderRadius: 15 },
  agentNameTitle: { color: 'white', fontSize: 28, fontWeight: 'bold', marginTop: 10 },
  info: { color: '#ccc', marginBottom: 20, fontSize: 14 },
  label: { color: '#4ECDC4', marginTop: 15, marginBottom: 5, fontWeight: 'bold', alignSelf: 'flex-start' },
  input: { backgroundColor: 'rgba(255,255,255,0.1)', color: 'white', padding: 15, borderRadius: 10, fontSize: 16, borderWidth: 1, borderColor: '#444', width: '100%' },
  enterBtn: { backgroundColor: '#4ECDC4', padding: 20, borderRadius: 15, marginTop: 30, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', width: '100%' },
  enterText: { color: 'black', fontWeight: 'bold', fontSize: 18, letterSpacing: 1 }
});