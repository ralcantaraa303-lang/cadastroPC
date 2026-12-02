import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

function ShimmerBlock({ className }: { className: string }) {
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.85, { duration: 750, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.35, { duration: 750, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return <Animated.View style={animatedStyle} className={`bg-surface-container-high ${className}`} />;
}

export function CatalogCardSkeleton() {
  return (
    <View className="rounded-md bg-surface-container border border-outline-variant p-3 mb-3 gap-3">
      <View className="flex-row items-center gap-3">
        <ShimmerBlock className="w-24 h-20 rounded border border-outline-variant" />
        <View className="flex-1 gap-2">
          <View className="flex-row items-center justify-between">
            <ShimmerBlock className="w-16 h-4 rounded-sm" />
            <ShimmerBlock className="w-12 h-4 rounded-sm" />
          </View>
          <ShimmerBlock className="w-4/5 h-5 rounded-sm" />
          <ShimmerBlock className="w-2/3 h-4 rounded-sm" />
        </View>
      </View>
      <View className="pt-2 border-t border-outline-variant flex-row items-center justify-between">
        <ShimmerBlock className="w-20 h-6 rounded-sm" />
        <ShimmerBlock className="w-24 h-9 rounded" />
      </View>
    </View>
  );
}

export function CatalogSkeletonList({ count = 4 }: { count?: number }) {
  return (
    <View className="px-4 pt-2">
      {Array.from({ length: count }).map((_, index) => (
        <CatalogCardSkeleton key={`skeleton-${index}`} />
      ))}
    </View>
  );
}

