import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import HomeScreen from "../screens/HomeScreen";
import LoginScreen from "../screens/LoginScreen";
import MedicalRecordDetailScreen from "../screens/MedicalRecordDetailScreen";
import MedicalRecordScreen from "../screens/MedicalRecordScreen";
import NotificationScreen from "../screens/NotificationScreen";
import ProfileScreen from "../screens/ProfileScreen";
import RegisterScreen from "../screens/RegisterScreen";
import ReservasiScreen from "../screens/ReservasiScreen";
import SickLetterDetailScreen from "../screens/SickLetterDetailScreen";
import SickLetterScreen from "../screens/SickLetterScreen";
import ForgotPasswordScreen from "../screens/ForgotPasswordScreen"; // ← sudah ada

import { Colors } from "../constants/theme";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function BadgeDot({ count }) {
  if (!count || count === 0) return null;
  return (
    <View style={{
      position: 'absolute', top: -4, right: -8,
      backgroundColor: Colors.error, borderRadius: 10,
      minWidth: 18, height: 18,
      justifyContent: 'center', alignItems: 'center',
      paddingHorizontal: 3,
    }}>
      <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>
        {count > 9 ? '9+' : count}
      </Text>
    </View>
  );
}

function MainTabs({ route }) {
  const unread = route?.params?.unread ?? 2;
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route: r }) => ({
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 56 + insets.bottom,
          paddingBottom: insets.bottom + 4,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused, color }) => {
          let iconName;
          if (r.name === 'Home') iconName = focused ? 'home' : 'home-outline';
          else if (r.name === 'Reservasi') iconName = focused ? 'calendar' : 'calendar-outline';
          else if (r.name === 'RekamMedis') iconName = focused ? 'document-text' : 'document-text-outline';
          else if (r.name === 'SuratSakit') iconName = focused ? 'shield-checkmark' : 'shield-checkmark-outline';
          else if (r.name === 'Profil') iconName = focused ? 'person' : 'person-outline';
          return (
            <View>
              <Ionicons name={iconName} size={22} color={color} />
              {r.name === 'Notifikasi' && <BadgeDot count={unread} />}
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: 'Beranda' }} />
      <Tab.Screen name="Reservasi" component={ReservasiScreen} options={{ tabBarLabel: 'Reservasi' }} />
      <Tab.Screen name="RekamMedis" component={MedicalRecordScreen} options={{ tabBarLabel: 'Rekam Medis' }} />
      <Tab.Screen name="SuratSakit" component={SickLetterScreen} options={{ tabBarLabel: 'Surat Sakit' }} />
      <Tab.Screen name="Profil" component={ProfileScreen} options={{ tabBarLabel: 'Profil' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: Colors.primary },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontWeight: '700', fontSize: 16 },
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Daftar Akun' }} />

        {/* ← Tambahkan ini */}
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ headerShown: false }} />

        <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen name="NotificationScreen" component={NotificationScreen} options={{ title: 'Notifikasi' }} />
        <Stack.Screen name="MedicalRecordDetail" component={MedicalRecordDetailScreen} options={{ title: 'Detail Rekam Medis' }} />
        <Stack.Screen name="SickLetterDetail" component={SickLetterDetailScreen} options={{ title: 'Detail Surat Sakit' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}