import React from 'react';
import { View, StyleSheet, ViewStyle, StatusBar, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../lib/tokens';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
  scroll?: boolean;
  background?: string;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  onRefresh?: () => void | Promise<void>;
  refreshing?: boolean;
};

export default function Screen({
  children,
  style,
  scroll = true,
  background = colors.bgSubtle,
  edges = ['top'],
  onRefresh,
  refreshing = false,
}: Props) {
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: background }]} edges={edges}>
      <StatusBar barStyle="dark-content" backgroundColor={background} />
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[{ paddingBottom: 32 }, style]}
          showsVerticalScrollIndicator={false}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, style]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
