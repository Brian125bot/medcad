import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

import { EmptyTabState } from "@/components/EmptyTabState";
import { DayDetailSheet } from "@/components/insights/DayDetailSheet";
import { MonthHeatmap } from "@/components/insights/MonthHeatmap";
import { SummaryCards } from "@/components/insights/SummaryCards";
import { cadenceTokens } from "@/constants/theme";
import { useTodaySchedule } from "@/hooks/useTodaySchedule";
import { buildCalendarMonth, buildDayDetail, buildInsightsSummary, monthKeyOf } from "@/lib/insights/insights-view-model";

/** Insights tab: adherence, streak and history calendar (COR-80). */
export default function InsightsScreen() {
  // Shares the Today store, so a dose logged there shows here immediately.
  const { store, state } = useTodaySchedule();
  const { medications, logs, todayKey, status } = state;
  const [monthKey, setMonthKey] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const input = useMemo(() => ({ medications, logs, todayKey }), [medications, logs, todayKey]);
  const summary = useMemo(() => buildInsightsSummary(input), [input]);
  const month = useMemo(() => buildCalendarMonth(input, monthKey ?? monthKeyOf(input.todayKey)), [input, monthKey]);
  const detail = useMemo(() => (selected ? buildDayDetail(input, selected) : []), [input, selected]);

  if (status === "idle" || status === "loading") {
    return (
      <View className="flex-1 items-center justify-center bg-cadence-background">
        <ActivityIndicator color={cadenceTokens.accent} accessibilityLabel="Loading insights" />
      </View>
    );
  }

  if (status === "error") {
    return (
      <View className="flex-1 items-center justify-center bg-cadence-background px-8">
        <Text className="text-center text-base text-slate-700">Couldn&apos;t load your history.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void store.load()}
          className="mt-4 rounded-full bg-cadence-accent px-5 py-2.5"
        >
          <Text className="font-semibold text-white">Try again</Text>
        </Pressable>
      </View>
    );
  }

  // Deleted medications leave logs behind (COR-93), so history can outlive the list.
  if (medications.length === 0 && Object.keys(logs).length === 0) {
    return <EmptyTabState title="No insights yet" message="Adherence and streaks will appear here." />;
  }

  return (
    <View className="flex-1 bg-cadence-background">
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <SummaryCards summary={summary} />
        <MonthHeatmap month={month} onChangeMonth={setMonthKey} onSelectDay={setSelected} />
      </ScrollView>
      <DayDetailSheet dateKey={selected} todayKey={todayKey} doses={detail} onClose={() => setSelected(null)} />
    </View>
  );
}
