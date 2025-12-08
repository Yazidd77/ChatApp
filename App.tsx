import React, { useState, useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

// TAMBAHKAN VIEW DAN ACTIVITYINDICATOR DI SINI
import { View, ActivityIndicator } from "react-native"; 

import LoginScreen from "./screens/LoginScreen";
import ChatScreen from "./screens/ChatScreen";
import { auth } from "./firebase";
import { User } from "firebase/auth";

// Mendefinisikan tipe parameter untuk setiap layar
export type RootStackParamList = {
  Login: undefined;
  Chat: { name: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // onAuthStateChanged akan memonitor status login secara real-time
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe(); // Membersihkan listener saat komponen di-unmount
  }, []);

  if (loading) {
    // Tampilkan loading screen jika status auth belum diketahui
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName={user ? "Chat" : "Login"}>
        {user ? (
          // Jika user sudah login, arahkan langsung ke ChatScreen
          <Stack.Screen 
            name="Chat" 
            component={ChatScreen} 
            initialParams={{ name: user.email! }} // Menggunakan email user sebagai nama chat
          />
        ) : (
          // Jika user belum login, tampilkan LoginScreen
          <Stack.Screen 
            name="Login" 
            component={LoginScreen} 
            options={{ headerShown: false }} 
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}