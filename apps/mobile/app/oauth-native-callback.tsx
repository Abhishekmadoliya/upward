import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

WebBrowser.maybeCompleteAuthSession();

export default function OAuthNativeCallback() {
  const router = useRouter();

  useEffect(() => {
    const t = setTimeout(() => {
      router.replace('/');
    }, 150);
    return () => clearTimeout(t);
  }, [router]);

  return (
    <View style={{ flex: 1, backgroundColor: '#0B1915', alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="large" color="#4EA854" />
    </View>
  );
}
