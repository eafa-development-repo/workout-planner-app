import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import WorkoutPlannerApp from './src/App';
import { colors } from './src/theme/colors';
import { ApiErrorModal } from './src/api/ApiErrorModal';

export default function App() {
  return (
    <SafeAreaProvider style={styles.root}>
      <StatusBar style="light" />
      <WorkoutPlannerApp />
      <ApiErrorModal />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
