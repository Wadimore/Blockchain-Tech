import { registerRootComponent } from "expo";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "react-native-url-polyfill/auto";
import { useNotifications } from "./hooks/useNotifications";
import AppNavigator from "./navigation/AppNavigator";

function App() {
  useNotifications();

  return (
    <SafeAreaProvider>
      <AppNavigator />
    </SafeAreaProvider>
  );
}

registerRootComponent(App);