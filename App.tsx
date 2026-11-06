import React from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SyncBoxShell } from '@/ui/navigation/SyncBoxShell';
import { SyncBoxThemeProvider } from '@/ui/theme/ThemeContext';

export default function App(): React.ReactElement {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <SyncBoxThemeProvider>
          <SyncBoxShell />
        </SyncBoxThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
