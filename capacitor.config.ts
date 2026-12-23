// Capacitor configuration for future Android (.apk / .aab) packaging.
// Run: npm install @capacitor/core @capacitor/cli @capacitor/android && npx cap add android
const config = {
  appId: "com.physiquelog.app",
  appName: "PhysiqueLog",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
