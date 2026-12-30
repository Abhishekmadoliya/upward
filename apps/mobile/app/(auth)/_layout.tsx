import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="role-selection" />
      <Stack.Screen name="accept-invite" />
      <Stack.Screen name="client-intake" />
      <Stack.Screen name="trainer-setup" />
      <Stack.Screen name="admin-web-only" />
    </Stack>
  );
}
