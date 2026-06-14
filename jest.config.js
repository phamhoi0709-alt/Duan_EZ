module.exports = {
  preset: 'react-native',
  setupFiles: ['./jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|react-redux|@reduxjs/toolkit|redux|immer|redux-persist|@react-navigation|react-native-.*|@react-native-.*)/)',
  ],
};
