// Must be first — polyfills crypto.getRandomValues for uuid
import 'react-native-get-random-values';

import { AppRegistry } from 'react-native';
import App from './src/App';
import { name as appName } from './app.json';
import { setupFCMBackgroundHandler } from './src/api/firebase/schedulingService';

// Register FCM background handler before component mount
setupFCMBackgroundHandler();

AppRegistry.registerComponent(appName, () => App);
