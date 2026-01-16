import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, SafeAreaView, Image, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Save, Camera, User } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { StorageService } from '../services/storage';

interface Props { onBack: () => void; currentImageUri?: string | null; }

export default function UserProfile({ onBack, currentImageUri }: Props) {
  const [name, setName] = useState("");
  const [about, setAbout] = useState("");
  const [context, setContext] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(currentImageUri || null);
  const [loading, setLoading] = useState(true);

  // YOUR SAVED IP
  const BASE_URL = "http://192.168.254.93:8000";

  useEffect(() => {
    const fetchData = async () => {
      try {
        // "user" is the key we used in profiles.json for you
        const response = await fetch(`${BASE_URL}/get_profile/user`);
        const data = await response.json();
        
        if (data) {
          setName(data.name || "");
          setAbout(data.about_me || "");
          setContext(data.relationship_context || "");
        }
      } catch (e) {
        console.log("Could not load user data.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) { Alert.alert("Permission Required", "Need photo access."); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.5,
    });
    if (!result.canceled) {
      const newUri = result.assets[0].uri;
      setImageUri(newUri);
      await StorageService.saveImage("User", newUri);
    }
  };

  const handleSave = async () => {
    try {
      await fetch(`${BASE_URL}/update_user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, about_me: about, relationship_context: context })
      });
      Alert.alert("Saved", "Identity updated.");
    } catch (e) { Alert.alert("Error", "Check Connection URL."); }
  };

  const renderAvatarBig = () => {
    if (imageUri) return <Image source={{ uri: imageUri }} style={styles.avatar} />;
    return <View style={[styles.avatar, styles.placeholderAvatar]}><User color="#aaa" size={40} /></View>;
  };

  return (
    <LinearGradient colors={['#1a1a1a', '#000']} style={styles.container}>
      <SafeAreaView style={{flex: 1}}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack}><ArrowLeft color="white" size={24} /></TouchableOpacity>
          <Text style={styles.title}>My Profile</Text>
        </View>

        {loading ? (
             <ActivityIndicator size="large" color="#007AFF" style={{marginTop: 50}} />
        ) : (
            <View style={styles.form}>
            <View style={{alignItems: 'center', marginBottom: 20}}>
                <TouchableOpacity onPress={pickImage} style={{position: 'relative'}}>
                    {renderAvatarBig()}
                    <View style={styles.cameraBadge}><Camera color="white" size={14} /></View>
                </TouchableOpacity>
                <Text style={{color:'#888', marginTop: 5}}>Tap to change photo</Text>
            </View>

            <Text style={styles.label}>My Name</Text>
            <TextInput style={styles.input} placeholder="Asher" placeholderTextColor="#666" value={name} onChangeText={setName} />
            
            <Text style={styles.label}>About Me</Text>
            <TextInput style={styles.input} placeholder="Job, Age, etc..." placeholderTextColor="#666" value={about} onChangeText={setAbout} multiline />
            
            <Text style={styles.label}>Relationship Context</Text>
            <TextInput style={styles.input} placeholder="I am their son/brother..." placeholderTextColor="#666" value={context} onChangeText={setContext} multiline />

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveText}>Save Identity</Text>
                <Save color="white" size={20} style={{marginLeft: 10}}/>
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
  title: { color: 'white', fontSize: 22, fontWeight: 'bold', marginLeft: 15 },
  form: { padding: 20 },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 2, borderColor: '#007AFF' },
  placeholderAvatar: { backgroundColor: '#333', justifyContent: 'center', alignItems: 'center', borderColor: '#555' },
  cameraBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#007AFF', padding: 5, borderRadius: 12 },
  label: { color: '#888', marginTop: 15, marginBottom: 5 },
  input: { backgroundColor: '#222', color: 'white', padding: 15, borderRadius: 10, fontSize: 16 },
  saveBtn: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10, marginTop: 30, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  saveText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});