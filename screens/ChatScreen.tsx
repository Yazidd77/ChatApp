import React, { useEffect, useState, useLayoutEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator, 
  Platform, 
} from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage'; 
import * as ImagePicker from 'react-native-image-picker'; 
import { ImageLibraryOptions } from 'react-native-image-picker'; 

import {
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  messagesCollection,
  auth,
  signOut,
} from "../firebase";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../App";

const CHAT_STORAGE_KEY = "chat_history";

type MessageType = {
  id: string;
  text: string;
  user: string;
  createdAt: { seconds: number; nanoseconds: number } | null;
  imageUrl?: string; // Ganti imageBase64 ke imageUrl jika menggunakan Firebase Storage
};

type Props = NativeStackScreenProps<RootStackParamList, "Chat">;

export default function ChatScreen({ navigation, route }: Props) {
  const { name } = route.params;
  const [message, setMessage] = useState<string>("");
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  // --- LOGIKA OFFLINE MODE (ASYNCSTORAGE) ---
  const saveMessagesToLocal = async (msgs: MessageType[]) => {
    try {
      const jsonValue = JSON.stringify(msgs);
      await AsyncStorage.setItem(CHAT_STORAGE_KEY, jsonValue);
    } catch (e) {
      console.error("Error saving messages locally:", e);
    }
  };

  const loadMessagesFromLocal = async () => {
    try {
      const localData = await AsyncStorage.getItem(CHAT_STORAGE_KEY);
      if (localData) setMessages(JSON.parse(localData));
    } catch (e) {
      console.error("Gagal memuat chat lokal:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMessagesFromLocal();

    const q = query(messagesCollection, orderBy("createdAt", "asc"));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list: MessageType[] = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...(doc.data() as Omit<MessageType, "id">) } as MessageType);
        });
        setMessages(list);
        saveMessagesToLocal(list);
      },
      (error) => {
        console.error("Firestore listener failed:", error);
      }
    );

    return () => unsub();
  }, []);

  // --- LOGOUT & HEADER ---
  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: `Chat Room (${name})`,
      headerRight: () => (
        <Button onPress={handleLogout} title="Logout" color="#FF6347" />
      ),
    });
  }, [navigation, name]);

  const handleLogout = () => {
    signOut(auth)
      .then(() => Alert.alert("Logout", "Anda berhasil keluar."))
      .catch((error) => Alert.alert("Error", error.message));
  };

  // --- FUNGSI UPLOAD GAMBAR (Placeholder Base64/Storage) ---
  const uploadImageAndSend = async (base64String: string, mimeType: string) => {
    setIsUploading(true);
    
    // PENTING: Jika Anda menggunakan Firebase Storage, GANTI logika ini dengan Blob/URI Upload.
    // Jika Anda menggunakan Base64 ke Firestore, GANTI logika ini dengan yang sesuai.
    
    try {
      const dummyURL = `data:${mimeType};base64,${base64String}`; // Simpan Base64 di Firestore

      await addDoc(messagesCollection, {
        text: "",
        user: name,
        createdAt: serverTimestamp(),
        imageUrl: dummyURL, // Menggunakan imageUrl untuk menampilkan data Base64
      });
      Alert.alert("Sukses", "Gambar berhasil dikirim!");

    } catch (error) {
      console.error("Upload error:", error);
      Alert.alert("Gagal", "Gagal mengupload gambar.");
    } finally {
      setIsUploading(false);
    }
  };

  // --- FUNGSI PILIH GAMBAR (FIXED FINAL) ---
  const handlePickImage = () => {
    if (isUploading) return;
    
    const options: ImageLibraryOptions = { 
      mediaType: "photo", // FIX: Menggunakan namespace ImagePicker
      quality: 0.5, 
      maxWidth: 500, 
      maxHeight: 500,
      includeBase64: true, // PENTING: Untuk menyimpan Base64 di Firestore
    };

    ImagePicker.launchImageLibrary(options, async (response) => {
      if (response.didCancel) return;
      if (response.errorCode || response.errorMessage) {
        Alert.alert("Error", response.errorMessage || "Gagal mengambil gambar");
        return;
      }

      const asset = response.assets?.[0];
      if (asset?.base64 && asset.type) {
        uploadImageAndSend(asset.base64, asset.type);
      } else {
        Alert.alert("Error", "Gagal mendapatkan data gambar (Base64).");
      }
    });
  };

  // --- FUNGSI KIRIM PESAN TEXT ---
  const sendMessage = async () => {
    if (!message.trim() || isUploading) return;
    try {
      await addDoc(messagesCollection, {
        text: message,
        user: name,
        createdAt: serverTimestamp(),
      });
      setMessage("");
    } catch (error) {
      Alert.alert("Error", "Gagal mengirim pesan.");
    }
  };

  const renderItem = ({ item }: { item: MessageType }) => (
    <View style={[styles.msgBox, item.user === name ? styles.myMsg : styles.otherMsg]}>
      <Text style={styles.sender}>{item.user}</Text>
      
      {item.imageUrl ? (
        // Menampilkan gambar (baik Base64 atau URL Storage)
        <Image 
          source={{ uri: item.imageUrl }} 
          style={styles.chatImage} 
        />
      ) : (
        <Text>{item.text}</Text>
      )}
    </View>
  );

  if (isLoading) {
    return (
        <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#0000ff" />
            <Text>Memuat riwayat pesan...</Text>
        </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 10 }}
      />
      
      <View style={styles.inputRow}>
        <TouchableOpacity onPress={handlePickImage} style={styles.imgBtn} disabled={isUploading}>
            <Text style={{fontSize: 20}}>📷</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          placeholder="Ketik pesan..."
          value={message}
          onChangeText={setMessage}
          editable={!isUploading}
        />
        <Button title="Kirim" onPress={sendMessage} disabled={isUploading} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatImage: { 
    width: 200, 
    height: 200, 
    borderRadius: 10, 
    marginTop: 5 
  },
  msgBox: { padding: 10, marginVertical: 6, borderRadius: 6, maxWidth: "80%" },
  myMsg: { backgroundColor: "#d1f0ff", alignSelf: "flex-end" },
  otherMsg: { backgroundColor: "#eee", alignSelf: "flex-start" },
  sender: { fontWeight: "bold", marginBottom: 2, fontSize: 12 },
  inputRow: { flexDirection: "row", padding: 10, borderTopWidth: 1, borderColor: "#ccc", alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, marginRight: 10, padding: 8, borderRadius: 6 },
  imgBtn: { marginRight: 10, padding: 5 },
});