import { StyleSheet, View } from 'react-native';
import AppNavigator from '../navigation/AppNavigator';

export default function Index() {
  return (
    <View style={styles.container}>
      <AppNavigator />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});