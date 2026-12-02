import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fotofibber.app', // change to your own reverse-domain ID before publishing
  appName: 'Foto Fibber',
  webDir: 'dist',
  backgroundColor: '#1f0047',
  ios: { contentInset: 'never' },
  android: { backgroundColor: '#1f0047' },
};

export default config;
