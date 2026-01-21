import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import AppNavigator from './src/navigation/AppNavigator'; // Import Navigator yang sudah dibuat


export default function App() {
  return (
    // NavigationContainer harus membungkus Stack Navigator Anda
    <NavigationContainer>
      <AppNavigator />
    </NavigationContainer>
  );
}