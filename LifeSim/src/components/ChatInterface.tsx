import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, KeyboardAvoidingView, Platform, Image, Modal } from 'react-native';
import { ArrowLeft, Send, User, RefreshCw, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { socketService } from '../services/socket';

interface Message {
  role: 'user' | 'ai';
  text: string;
}

interface Props {
  agentId: string;
  agentName: string;
  avatarUrl?: string;
  onBack: () => void;
}

export default function ChatInterface({ agentId, agentName, avatarUrl, onBack }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  
  // REGENERATE STATE
  const [regenModalVisible, setRegenModalVisible] = useState(false);
  const [regenContext, setRegenContext] = useState("");

  const flatListRef = useRef<FlatList>(null);
  const streamingBuffer = useRef("");

  useEffect(() => {
    setMessages([]); 
    streamingBuffer.current = "";
    socketService.connect(agentId, (data) => {
      if (data.type === 'history_dump') {
        setMessages(data.data);
      } else if (data.type === 'text_stream') {
        streamingBuffer.current += data.text;
        setIsTyping(true);
      } else if (data.type === 'full_response') {
        setMessages(prev => [...prev, { role: 'ai', text: streamingBuffer.current }]);
        streamingBuffer.current = "";
        setIsTyping(false);
      }
    });
    return () => socketService.disconnect();
  }, [agentId]);

  useEffect(() => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    const textToSend = inputText;
    setInputText("");
    setMessages(prev => [...prev, { role: 'user', text: textToSend }]);
    socketService.sendMessage(textToSend);
  };

  const handleRegenerate = () => {
    // 1. Close Modal
    setRegenModalVisible(false);
    
    // 2. Clear last message from UI locally so it looks instant
    setMessages(prev => {
        if (prev.length > 0 && prev[prev.length - 1].role === 'ai') {
            return prev.slice(0, -1);
        }
        return prev;
    });

    // 3. Send Command
    socketService.sendRegenerate(regenContext);
    setRegenContext("");
  };

  const renderMessage = ({ item, index }: { item: Message, index: number }) => {
    const isUser = item.role === 'user';
    const isLastMessage = index === messages.length - 1;
    
    return (
      <View style={[styles.messageRow, isUser ? styles.rowRight : styles.rowLeft]}>
        {!isUser && (
          <View style={styles.avatarContainer}>
            {avatarUrl ? <Image source={{ uri: avatarUrl }} style={styles.avatar} /> : 
            <View style={styles.placeholderAvatar}><User size={16} color="#ccc" /></View>}
          </View>
        )}

        <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
          <Text style={styles.messageText}>{item.text}</Text>
        </View>

        {/* REGENERATE BUTTON (Only on last AI message) */}
        {!isUser && isLastMessage && !isTyping && (
             <TouchableOpacity onPress={() => setRegenModalVisible(true)} style={styles.regenBtn}>
                <RefreshCw size={14} color="#666" />
             </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <LinearGradient colors={['#1a1a1a', '#000']} style={styles.container}>
      <SafeAreaView style={{flex: 1}}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack}><ArrowLeft color="white" size={24} /></TouchableOpacity>
          <View style={{flexDirection:'row', alignItems:'center'}}>
             {avatarUrl && <Image source={{ uri: avatarUrl }} style={styles.headerAvatar} />}
             <Text style={styles.headerTitle}>{agentName}</Text>
          </View>
          <View style={{width: 24}} /> 
        </View>

        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(_, index) => index.toString()}
          renderItem={renderMessage}
          contentContainerStyle={styles.listContent}
          ListFooterComponent={isTyping ? (
              <View style={styles.messageRow}>
                 <View style={[styles.bubble, styles.aiBubble, {opacity: 0.7, marginLeft: 40}]}>
                    <Text style={styles.messageText}>{streamingBuffer.current} ...</Text>
                 </View>
              </View>
            ) : null}
        />

        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}>
          <View style={styles.inputContainer}>
            <TextInput style={styles.input} value={inputText} onChangeText={setInputText} placeholder="Type a message..." placeholderTextColor="#666"/>
            <TouchableOpacity onPress={handleSend} style={styles.sendBtn}><Send color="white" size={20} /></TouchableOpacity>
          </View>
        </KeyboardAvoidingView>

        {/* CONTEXT MODAL */}
        <Modal transparent={true} visible={regenModalVisible} animationType="slide">
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Regenerate Response</Text>
                        <TouchableOpacity onPress={() => setRegenModalVisible(false)}><X color="white" size={24}/></TouchableOpacity>
                    </View>
                    <Text style={styles.modalSub}>How should Dad change his reply?</Text>
                    <TextInput 
                        style={styles.contextInput} 
                        placeholder="e.g. Be more sarcastic, or Mention the weather..." 
                        placeholderTextColor="#555"
                        value={regenContext}
                        onChangeText={setRegenContext}
                    />
                    <TouchableOpacity style={styles.doRegenBtn} onPress={handleRegenerate}>
                        <Text style={styles.doRegenText}>Regenerate</Text>
                        <RefreshCw size={16} color="black" style={{marginLeft:8}}/>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>

      </SafeAreaView>
    </LinearGradient>
  );
}

import { SafeAreaView } from 'react-native';

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  headerTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  headerAvatar: { width: 30, height: 30, borderRadius: 15, marginRight: 10 },
  listContent: { padding: 15, paddingBottom: 20 },
  messageRow: { flexDirection: 'row', marginBottom: 15, alignItems: 'flex-end' },
  rowLeft: { justifyContent: 'flex-start' },
  rowRight: { justifyContent: 'flex-end' },
  avatarContainer: { marginRight: 8, marginBottom: 5 },
  avatar: { width: 32, height: 32, borderRadius: 16 },
  placeholderAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center' },
  bubble: { maxWidth: '80%', padding: 12, borderRadius: 20 },
  userBubble: { backgroundColor: '#007AFF', borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: '#333', borderBottomLeftRadius: 4 },
  messageText: { color: 'white', fontSize: 16, lineHeight: 22 },
  inputContainer: { flexDirection: 'row', padding: 10, backgroundColor: 'rgba(0,0,0,0.8)', alignItems: 'center' },
  input: { flex: 1, backgroundColor: '#222', color: 'white', padding: 12, borderRadius: 25, marginRight: 10, fontSize: 16 },
  sendBtn: { backgroundColor: '#007AFF', padding: 12, borderRadius: 25 },
  regenBtn: { marginLeft: 8, marginBottom: 10, padding: 5 },
  
  // Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#1a1a1a', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#333' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  modalTitle: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  modalSub: { color: '#888', marginBottom: 10 },
  contextInput: { backgroundColor: '#222', color: 'white', padding: 15, borderRadius: 10, marginBottom: 20, borderWidth: 1, borderColor: '#444' },
  doRegenBtn: { backgroundColor: '#4ECDC4', padding: 15, borderRadius: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  doRegenText: { color: 'black', fontWeight: 'bold', fontSize: 16 }
});