import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fotofibber.app', // change to your own reverse-domain ID before publishing
  appName: 'Foto Fibber',
  webDir: 'dist-app', // `npm run build:app`: the game without the moderation page
  backgroundColor: '#1f0047',
  ios: { contentInset: 'never' },
  android: { backgroundColor: '#1f0047' },
  plugins: {
    SystemBars: {
      // Edge-to-edge: the page draws under the bars and pads itself with env(safe-area-inset-*).
      insetsHandling: 'native',
      initialViewportFitValueHint: 'cover',
      style: 'DARK', // light icons on our dark purple
    },
  },
};

export default config;
