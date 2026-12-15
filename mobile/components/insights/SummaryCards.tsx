import { Flame } from "lucide-react-native";
import { Text, View } from "react-native";

import { cadenceTokens } from "@/constants/theme";
import type { InsightsSummary, Rate } from "@/lib/insights/insights-view-model";

import { AnimatedBar } from "./AnimatedBar";

const describe = (rate: Rate) => (rate.pct === null ? "no doses yet" : `${rate.pct} percent, ${rate.taken} of ${rate.total} doses`);

function RateCard({ title, rate }: { title: string; rate: Rate }) {
  return (
    <View accessible accessibilityLabel={`${title} adherence: ${describe(rate)}`} className="flex-1 rounded-2xl bg-white p-4">
      <Text className="text-xs text-slate-500">{title}</Text>
      <Text className="mb-2 mt-1 text-2xl font-bold text-slate-900">{rate.pct === null ? "—" : `${rate.pct}%`}</Text>
      <AnimatedBar pct={rate.pct} />
      <Text className="mt-1.5 text-xs text-slate-500">
        {rate.total > 0 ? `${rate.taken} of ${rate.total} taken` : "No doses yet"}
      </Text>
    </View>
  );
}

/** Streak flame, 7/30-day adherence and the time-of-day breakdown. */
export function SummaryCards({ summary }: { summary: InsightsSummary }) {
  const { currentStreakDays: current, bestStreakDays: best } = summary;
  return (
    <View className="px-5 pt-4">
      <View
        accessible
        accessibilityLabel={`Current streak ${current} ${current === 1 ? "day" : "days"}, best ${best}`}
        testID="insights-streak"
        className="flex-row items-center rounded-2xl bg-white p-4"
      >
        <Flame color={current > 0 ? "#ea580c" : cadenceTokens.muted} size={36} />
        <View className="ml-3">
          <Text className="text-2xl font-bold text-slate-900">
            {current} {current === 1 ? "day" : "days"}
          </Text>
          <Text className="text-sm text-slate-500">Current streak · Best {best}</Text>
        </View>
      </View>

      <View className="mt-3 flex-row gap-3">
        <RateCard title="Last 7 days" rate={summary.sevenDay} />
        <RateCard title="Last 30 days" rate={summary.thirtyDay} />
      </View>

      <View className="mt-3 rounded-2xl bg-white p-4">
        <Text accessibilityRole="header" className="text-base font-semibold text-slate-900">
          By time of day
        </Text>
        <Text className="text-xs text-slate-500">Last 30 days</Text>
        {summary.byTimeOfDay.map((row) => (
          <View key={row.block} accessible accessibilityLabel={`${row.block}: ${describe(row)}`} className="mt-3">
            <View className="mb-1 flex-row justify-between">
              <Text className="text-sm text-slate-700">{row.block}</Text>
              <Text className="text-sm font-semibold text-slate-900">{row.pct === null ? "—" : `${row.pct}%`}</Text>
            </View>
            <AnimatedBar pct={row.pct} />
          </View>
        ))}
      </View>
    </View>
  );
}
