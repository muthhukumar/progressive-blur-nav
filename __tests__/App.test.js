/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Platform, Text } from 'react-native';

jest.mock('@react-native-masked-view/masked-view', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return function MockMaskedView({ children, ...props }) {
    return ReactLib.createElement(
      View,
      { ...props, testID: 'masked-view' },
      children,
    );
  };
});

jest.mock('@react-native-community/blur', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    BlurView: props =>
      ReactLib.createElement(View, { ...props, testID: 'blur-view' }),
  };
});

import App from '../App';

async function renderApp() {
  let renderer;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });
  return renderer;
}

test('renders the demo and switches tabs', async () => {
  const renderer = await renderApp();

  const texts = renderer.root
    .findAllByType(Text)
    .map(node => node.props.children);

  expect(texts).toContain('Progressive blur');
  expect(texts).toContainEqual(['Card ', 1]);
  expect(texts).toContain('Home');
  expect(texts).toContain('Search');

  const findTab = label =>
    renderer.root
      .findAll(
        node =>
          node.props.accessibilityRole === 'button' &&
          typeof node.props.onPress === 'function',
      )
      .find(node =>
        node.findAllByType(Text).some(text => text.props.children === label),
      );

  expect(findTab('Search').props.accessibilityState.selected).toBe(false);

  await ReactTestRenderer.act(() => {
    findTab('Search').props.onPress();
  });

  expect(findTab('Search').props.accessibilityState.selected).toBe(true);
  expect(findTab('Home').props.accessibilityState.selected).toBe(false);
});

test('iOS keeps the layered gradient masks', async () => {
  const renderer = await renderApp();

  const hostNodes = testID =>
    renderer.root.findAll(
      node => node.type === 'View' && node.props.testID === testID,
    );

  expect(hostNodes('masked-view')).toHaveLength(6);
  expect(hostNodes('blur-view')).toHaveLength(6);
});

test('Android uses a single masked blur to avoid dark stacked layers', async () => {
  const originalOS = Platform.OS;
  Platform.OS = 'android';

  try {
    const renderer = await renderApp();

    const hostNodes = testID =>
      renderer.root.findAll(
        node => node.type === 'View' && node.props.testID === testID,
      );

    expect(hostNodes('masked-view')).toHaveLength(1);
    expect(hostNodes('blur-view')).toHaveLength(1);
  } finally {
    Platform.OS = originalOS;
  }
});
