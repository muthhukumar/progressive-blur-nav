/**
 * ProgressiveBlurNav.js
 *
 * Floating bottom nav bar with a progressive blur behind it: no blur at the top
 * of the zone, full blur at the screen's bottom edge.
 *
 * Deps:
 *   - @react-native-community/blur
 *   - @react-native-masked-view/masked-view
 *   - React Native 0.76+ with the New Architecture (for experimental_backgroundImage gradients)
 *
 * How it works:
 *   We stack N BlurViews. Layer i is stronger than layer i-1 and is masked so it
 *   fades in a little lower down the screen. Stacked together they read as one
 *   smooth ramp from sharp to blurred.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  StatusBar,
} from 'react-native';
import { BlurView } from '@react-native-community/blur';
import MaskedView from '@react-native-masked-view/masked-view';

/* ------------------------------------------------------------------ */
/* ProgressiveBlur                                                     */
/* ------------------------------------------------------------------ */

// Android's blur caps at a much lower value than iOS.
const MAX_BLUR = Platform.select({ ios: 30, android: 25, default: 25 });

/**
 * @param {object}  props
 * @param {number}  props.height        Height of the blur zone, measured from the bottom.
 * @param {number}  props.steps         Number of stacked layers. More = smoother but more expensive (4–8 works well).
 * @param {number}  props.maxBlur       Strongest blur, reached at the bottom edge.
 * @param {string}  props.blurType      'light' | 'dark' | 'xlight' | 'regular' | ...
 * @param {boolean} props.useMask       true = smooth gradient masks. false = hard-edged bands (fallback
 *                                      if blur inside MaskedView shows up blank on some Android device).
 * @param {string}  props.tint          Optional colour fade on top, for legibility, e.g. 'rgba(0,0,0,0.35)'.
 */
export function ProgressiveBlur({
  height = 160,
  steps = 6,
  maxBlur = MAX_BLUR,
  blurType = 'light',
  useMask = true,
  tint = null,
  style,
}) {
  // Android: stacking multiple MaskedView + BlurView layers makes the later
  // layers render dark in RN 0.78 + blur 4.4.1. One masked BlurView whose
  // opacity ramps in over the sharp content gives the same smooth
  // sharp-to-blurred transition without nested hardware layers.
  if (Platform.OS === 'android' && useMask) {
    return (
      <View
        pointerEvents="none"
        style={[styles.blurZone, { height }, style]}
      >
        <MaskedView
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          maskElement={
            <View style={[StyleSheet.absoluteFill, styles.maskGradient]} />
          }
        >
          <BlurView
            style={StyleSheet.absoluteFill}
            blurType={blurType}
            blurAmount={maxBlur}
            overlayColor="transparent"
            reducedTransparencyFallbackColor="rgba(255,255,255,0.8)"
          />
        </MaskedView>
        {tint ? (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                experimental_backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0) 0%, ${tint} 100%)`,
              },
            ]}
          />
        ) : null}
      </View>
    );
  }

  const layers = [];

  for (let i = 0; i < steps; i++) {
    const amount = Math.max(1, Math.round((maxBlur * (i + 1)) / steps));

    // Where this layer starts fading in / becomes fully opaque, as a fraction of height.
    const start = i / steps;
    const end = Math.min(1, (i + 1) / steps);

    const blur = (
      <BlurView
        style={StyleSheet.absoluteFill}
        blurType={blurType}
        blurAmount={amount}
        // Android: a non-transparent overlayColor adds a grey wash on every layer.
        overlayColor="transparent"
        reducedTransparencyFallbackColor="rgba(255,255,255,0.8)"
      />
    );

    if (useMask) {
      layers.push(
        <MaskedView
          key={i}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          maskElement={
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  // Only alpha matters in a mask: transparent = hidden, opaque = visible.
                  experimental_backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0) ${
                    start * 100
                  }%, rgba(0,0,0,1) ${end * 100}%, rgba(0,0,0,1) 100%)`,
                },
              ]}
            />
          }
        >
          {blur}
        </MaskedView>,
      );
    } else {
      // Fallback: each layer just covers from its start down to the bottom.
      layers.push(
        <View
          key={i}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { top: start * height }]}
        >
          {blur}
        </View>,
      );
    }
  }

  return (
    <View
      pointerEvents="none"
      style={[styles.blurZone, { height }, style]}
    >
      {layers}
      {tint ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              experimental_backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0) 0%, ${tint} 100%)`,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Floating bottom nav                                                 */
/* ------------------------------------------------------------------ */

const TABS = [
  { key: 'home', label: 'Home', icon: '⌂' },
  { key: 'search', label: 'Search', icon: '⌕' },
  { key: 'library', label: 'Library', icon: '▤' },
  { key: 'profile', label: 'Profile', icon: '◉' },
];

export function FloatingNav({ active, onChange, bottomOffset = 24 }) {
  return (
    <View pointerEvents="box-none" style={[styles.navWrap, { bottom: bottomOffset }]}>
      <View style={styles.nav}>
        {TABS.map(tab => {
          const isActive = tab.key === active;
          return (
            <Pressable
              key={tab.key}
              onPress={() => onChange(tab.key)}
              style={[styles.tab, isActive && styles.tabActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
            >
              <Text style={[styles.tabIcon, isActive && styles.tabTextActive]}>
                {tab.icon}
              </Text>
              <Text style={[styles.tabLabel, isActive && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Demo screen (default export)                                        */
/* ------------------------------------------------------------------ */

const COLORS = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#9B5DE5', '#F15BB5'];

export default function ProgressiveBlurNavScreen() {
  const [active, setActive] = useState('home');
  const BLUR_HEIGHT = 170;

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: BLUR_HEIGHT }]}
      >
        <Text style={styles.title}>Progressive blur</Text>
        {Array.from({ length: 24 }).map((_, i) => (
          <View
            key={i}
            style={[styles.card, { backgroundColor: COLORS[i % COLORS.length] }]}
          >
            <Text style={styles.cardText}>Card {i + 1}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Order matters: blur sits above the content, nav sits above the blur. */}
      <ProgressiveBlur height={BLUR_HEIGHT} steps={6} blurType="light" />
      <FloatingNav active={active} onChange={setActive} />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 16, paddingTop: 64 },
  title: { fontSize: 32, fontWeight: '800', marginBottom: 16, color: '#111' },
  card: {
    height: 110,
    borderRadius: 20,
    marginBottom: 12,
    justifyContent: 'flex-end',
    padding: 16,
  },
  cardText: { color: '#fff', fontSize: 18, fontWeight: '700' },

  maskGradient: {
    experimental_backgroundImage:
      'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 100%)',
  },

  blurZone: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },

  navWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  nav: {
    flexDirection: 'row',
    backgroundColor: 'rgba(20,20,22,0.92)',
    borderRadius: 32,
    padding: 6,
    gap: 4,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  tab: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 26,
    alignItems: 'center',
    minWidth: 68,
  },
  tabActive: { backgroundColor: 'rgba(255,255,255,0.14)' },
  tabIcon: { fontSize: 18, color: 'rgba(255,255,255,0.55)' },
  tabLabel: { fontSize: 11, marginTop: 2, color: 'rgba(255,255,255,0.55)', fontWeight: '600' },
  tabTextActive: { color: '#fff' },
});
