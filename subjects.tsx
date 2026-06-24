import { Redirect } from 'expo-router';
import { useStore } from '@/utils/store';

export default function Index() {
  const setupCompleted = useStore((state) => state.setupCompleted);

  if (!setupCompleted) {
    return <Redirect href={'/onboarding' as any} />;
  }

  return <Redirect href={'/(tabs)' as any} />;
}
