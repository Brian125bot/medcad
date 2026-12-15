import { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { cadenceTokens } from "@/constants/theme";

/** Horizontal percentage bar that grows on the UI thread. */
export function AnimatedBar({ pct }: { pct: number | null }) {
  const width = useSharedValue(0);

  useEffect(() => {
    width.value = withTiming(pct ?? 0, { duration: 500 });
  }, [pct, width]);

  const style = useAnimatedStyle(() => ({ width: `${width.value}%` }));

  return (
    <View className="h-2 overflow-hidden rounded-full bg-slate-200">
      <Animated.View style={[{ height: "100%", borderRadius: 999, backgroundColor: cadenceTokens.adherence }, style]} />
    </View>
  );
}
