---
name: swm-animations-gestures
description: "Software Mansion's practices for Reanimated 4 animations and Gesture Handler 3 gestures. Use when writing, reviewing or debugging an animation, a transition, a worklet, a shared value, a canvas animation, a swipe, a drag or a press gesture in the GMO app."
license: MIT
---

<!-- GMO: local note, not part of the original skill. See ORIGIN.md. -->
> **GMO rules win.** Read `docs/rules/ui.md` and `.claude/skills/gmo-motion-language/SKILL.md` first; where this skill
> differs, follow GMO:
>
> - Durations, easings and springs come from `src/theme/motion.ts`, never from the numbers in these examples.
> - Reduce Motion is mandatory (`useMotion()` or `ReduceMotion.System`). CSS transitions do not obey it by themselves.
> - Never put `entering`, `exiting` or `layout` on FlashList items.
> - `runOnJS` is deprecated in the installed Reanimated, not removed. New code uses `scheduleOnRN`; existing uses and
>   `Gesture.*()` builders keep working and are migrated only when that is the assignment.
> - WebGPU and TypeGPU are not installed and do not run in Expo Go: `gpu-animations.md` does not apply.
> - Feature flags, `Info.plist` keys and new packages need the user's yes.

# React Native Best Practices

Software Mansion's production patterns for React Native apps on the New Architecture.

Read the relevant sub-skill for the topic at hand. All sub-skills are in `references/`.

## Sub-skills

| Sub-skill | When to use |
|-----------|------------|
| `references/animations/SKILL.md` | CSS transitions, CSS animations, CSS pseudo-selectors and callbacks, shared value animations, GPU shader animations (WebGPU, TypeGPU), layout animations (entering/exiting, transitions, keyframes), scroll-driven animations, animation functions (withSpring, withTiming, withDecay), core hooks (useSharedValue, useAnimatedStyle), interpolation, particle systems, procedural noise, SDF rendering, animation performance, 120fps, accessibility, Reanimated 4 |
| `references/gestures/SKILL.md` | Tap, pan, pinch, rotation, swipe, long press, fling, hover, drag, Pressable, RectButton, Swipeable, DrawerLayout, VirtualGestureDetector, gesture composition, gesture testing -- any touch interaction with Gesture Handler |
