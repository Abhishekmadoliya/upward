import { Stack } from 'expo-router';

export default function ClientStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="workout-active" />
      <Stack.Screen name="timer" />
      <Stack.Screen name="classes" />
      <Stack.Screen name="exercises" />
      <Stack.Screen name="diet-log-food" />
      <Stack.Screen name="diet-barcode" />
      <Stack.Screen name="recipes" />
      <Stack.Screen name="check-in" />
      <Stack.Screen name="activity" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="my-plans" />
      <Stack.Screen name="workout-plan-editor" />
      <Stack.Screen name="diet-plan-editor" />
    </Stack>
  );
}
