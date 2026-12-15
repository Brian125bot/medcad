import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { cadenceTokens } from "@/constants/theme";
import type { CalendarMonth, DayStatus } from "@/lib/insights/insights-view-model";
import { parseDateKey } from "@/lib/schedule";

const DOT: Record<DayStatus, string> = {
  complete: "bg-emerald-600",
  partial: "bg-amber-500",
  missed: "bg-rose-500",
  pending: "border border-slate-400",
  none: "",
};

const STATUS_TEXT: Record<DayStatus, string> = {
  complete: "all doses taken",
  partial: "some doses taken",
  missed: "no doses taken",
  pending: "nothing logged yet",
  none: "nothing scheduled",
};

const LEGEND: [DayStatus, string][] = [
  ["complete", "All taken"],
  ["partial", "Some"],
  ["missed", "None"],
  ["pending", "Not yet"],
];

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

function MonthArrow({ label, target, icon: Icon, onPress }: {
  label: string;
  target: string | null;
  icon: typeof ChevronLeft;
  onPress: (monthKey: string) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: target === null }}
      disabled={target === null}
      hitSlop={8}
      onPress={() => target && onPress(target)}
      className="p-1"
    >
      <Icon color={target === null ? "#cbd5e1" : cadenceTokens.accent} size={22} />
    </Pressable>
  );
}

/** Monthly calendar with a colour-coded completion dot per day. */
export function MonthHeatmap({ month, onChangeMonth, onSelectDay }: {
  month: CalendarMonth;
  onChangeMonth: (monthKey: string) => void;
  onSelectDay: (dateKey: string) => void;
}) {
  const title = parseDateKey(`${month.monthKey}-01`).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  return (
    <View className="mx-5 mt-3 rounded-2xl bg-white p-3">
      <View className="flex-row items-center justify-between">
        <MonthArrow label="Previous month" target={month.previousMonthKey} icon={ChevronLeft} onPress={onChangeMonth} />
        <Text accessibilityRole="header" className="text-base font-semibold text-slate-900">
          {title}
        </Text>
        <MonthArrow label="Next month" target={month.nextMonthKey} icon={ChevronRight} onPress={onChangeMonth} />
      </View>

      <View className="mt-2 flex-row">
        {WEEKDAYS.map((day, index) => (
          <Text key={index} className="flex-1 text-center text-xs text-slate-500">
            {day}
          </Text>
        ))}
      </View>

      {month.weeks.map((week, weekIndex) => (
        <View key={weekIndex} className="flex-row">
          {week.map((day, index) =>
            day === null ? (
              <View key={index} className="flex-1" />
            ) : (
              <Pressable
                key={day.dateKey}
                testID={`insights-day-${day.dateKey}`}
                accessibilityRole="button"
                accessibilityLabel={`${parseDateKey(day.dateKey).toLocaleDateString(undefined, { month: "long", day: "numeric" })}, ${
                  day.isFuture ? "upcoming" : STATUS_TEXT[day.status]
                }`}
                accessibilityState={{ disabled: day.isFuture }}
                disabled={day.isFuture}
                onPress={() => onSelectDay(day.dateKey)}
                className="h-11 flex-1 items-center justify-center"
              >
                <View className={`h-7 w-7 items-center justify-center rounded-full ${day.isToday ? "border border-teal-600" : ""}`}>
                  <Text className={`text-sm ${day.isFuture ? "text-slate-300" : "text-slate-900"}`}>{day.dayOfMonth}</Text>
                </View>
                <View className={`h-1.5 w-1.5 rounded-full ${DOT[day.status]}`} />
              </Pressable>
            ),
          )}
        </View>
      ))}

      <View className="mt-2 flex-row justify-center gap-4">
        {LEGEND.map(([status, label]) => (
          <View key={status} className="flex-row items-center">
            <View className={`mr-1 h-2 w-2 rounded-full ${DOT[status]}`} />
            <Text className="text-xs text-slate-500">{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
