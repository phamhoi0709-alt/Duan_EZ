/* global jest */

import 'react-native-gesture-handler/jestSetup';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: jest.fn(async () => 'default'),
    displayNotification: jest.fn(async () => undefined),
    getInitialNotification: jest.fn(async () => null),
    onBackgroundEvent: jest.fn(),
    onForegroundEvent: jest.fn(() => jest.fn()),
    requestPermission: jest.fn(async () => ({})),
  },
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  AndroidStyle: { BIGPICTURE: 1, BIGTEXT: 2 },
  EventType: { PRESS: 1, DISMISSED: 2 },
}));

jest.mock('@react-native-firebase/app', () => ({
  getApp: jest.fn(() => ({})),
}));

jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(() => ({})),
  getToken: jest.fn(async () => ''),
  getInitialNotification: jest.fn(async () => null),
  onMessage: jest.fn(() => jest.fn()),
  onNotificationOpenedApp: jest.fn(() => jest.fn()),
  onTokenRefresh: jest.fn(() => jest.fn()),
  registerDeviceForRemoteMessages: jest.fn(async () => undefined),
  requestPermission: jest.fn(async () => 1),
  AuthorizationStatus: { AUTHORIZED: 1, PROVISIONAL: 2 },
}));

jest.mock('uuid', () => ({
  v4: jest.fn(() => '00000000-0000-4000-8000-000000000000'),
}));

jest.mock('@react-native-documents/picker', () => ({
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: jest.fn(() => false),
  keepLocalCopy: jest.fn(async () => []),
  pick: jest.fn(async () => []),
}));

jest.mock('@react-native-clipboard/clipboard', () => ({
  getString: jest.fn(async () => ''),
  setString: jest.fn(),
}));

jest.mock('react-native-video', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ children }) => <View>{children}</View>;
});

jest.mock('react-native-gifted-charts', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    LineChart: () => <View />,
  };
});

jest.mock('react-native-geolocation-service', () => ({
  getCurrentPosition: jest.fn(),
  requestAuthorization: jest.fn(async () => 'granted'),
  stopObserving: jest.fn(),
  watchPosition: jest.fn(() => 1),
  clearWatch: jest.fn(),
}));

jest.mock('react-native-permissions', () => ({
  PERMISSIONS: {
    ANDROID: { POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS' },
    IOS: { NOTIFICATIONS: 'ios.permission.NOTIFICATION' },
  },
  RESULTS: {
    GRANTED: 'granted',
    DENIED: 'denied',
    BLOCKED: 'blocked',
  },
  request: jest.fn(async () => 'granted'),
}));

jest.mock('react-native-nitro-sound', () => ({
  __esModule: true,
  default: {
    addPlayBackListener: jest.fn(),
    addRecordBackListener: jest.fn(),
    mmssss: jest.fn(() => '00:00'),
    removePlayBackListener: jest.fn(),
    removeRecordBackListener: jest.fn(),
    startPlayer: jest.fn(async () => undefined),
    startRecorder: jest.fn(async () => 'mock-audio.m4a'),
    stopPlayer: jest.fn(async () => undefined),
    stopRecorder: jest.fn(async () => 'mock-audio.m4a'),
  },
}));

jest.mock('@gorhom/bottom-sheet', () => {
  const React = require('react');
  const { View } = require('react-native');
  const BottomSheet = React.forwardRef(({ children }, ref) => (
    <View ref={ref}>{children}</View>
  ));
  return {
    __esModule: true,
    default: BottomSheet,
    BottomSheetBackdrop: () => null,
    BottomSheetView: ({ children }) => <View>{children}</View>,
  };
});

jest.mock('react-native-reanimated', () => {
  const ReactNative = require('react-native');
  const Animated = ReactNative.Animated;
  return {
    __esModule: true,
    default: Animated,
    Easing: {
      linear: jest.fn(),
      ease: jest.fn(),
      inOut: jest.fn((fn) => fn),
      out: jest.fn((fn) => fn),
    },
    Extrapolation: { CLAMP: 'clamp' },
    createAnimatedComponent: Animated.createAnimatedComponent,
    interpolate: jest.fn(() => 0),
    runOnJS: (fn) => fn,
    useAnimatedStyle: jest.fn((fn) => fn()),
    useSharedValue: jest.fn((value) => ({ value })),
    withRepeat: jest.fn((value) => value),
    withSequence: jest.fn((...values) => values[values.length - 1]),
    withSpring: jest.fn((value) => value),
    withTiming: jest.fn((value) => value),
  };
});

jest.mock('react-native-keyboard-controller', () => ({
  KeyboardProvider: ({ children }) => children,
}));
