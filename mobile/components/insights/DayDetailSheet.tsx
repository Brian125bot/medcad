import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { DayDetailDose } from "@/lib/insights/insights-view-model";
import { formatDayHeading, formatSlotTime } from "@/lib/today/today-view-model";

const STATUS: Record<DayDetailDose["status"], { label: string; color: string }> = {
  taken: { label: "Taken", color: "text-emerald-700" },
  skipped: { label: "Skipped", color: "text-amber-700" },
  missed: { label: "Missed", color: "text-rose-700" },
  pending: { label: "Not logged", color: "text-slate-500" },
};

/** Bottom sheet listing the doses for one calendar day. */
export function DayDetailSheet({ dateKey, todayKey, doses, onClose }: {
  dateKey: string | null;
  todayKey: string;
  doses: DayDetailDose[];
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={dateKey !== null} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" className="flex-1 bg-black/30" onPress={onClose} />
      <View
        testID="insights-day-sheet"
        style={{ paddingBottom: insets.bottom + 12, maxHeight: "70%" }}
        className="rounded-t-3xl bg-white px-5 pt-5"
      >
        <Text accessibilityRole="header" className="mb-2 text-base font-semibold text-slate-900">
          {dateKey ? formatDayHeading(dateKey, todayKey) : ""}
        </Text>
        <ScrollView>
          {doses.length === 0 ? <Text className="py-3 text-sm text-slate-500">No doses on this day.</Text> : null}
          {doses.map((dose) => {
            const status = STATUS[dose.status];
            return (
              <View key={dose.key} accessible className="border-b border-slate-100 py-3">
                <View className="flex-row justify-between">
                  <Text className="flex-1 pr-3 text-base text-slate-800">
                    {[dose.name, dose.strength].filter(Boolean).join(" ")}
                  </Text>
                  <Text className={`text-sm font-semibold ${status.color}`}>{status.label}</Text>
                </View>
                <Text className="mt-0.5 text-xs text-slate-500">
                  {dose.label} · due {formatSlotTime(dose.time)}
                  {dose.status === "taken" && dose.loggedAt ? ` · taken ${formatSlotTime(dose.loggedAt)}` : ""}
                  {dose.counted ? "" : " · not counted in adherence"}
                </Text>
                {dose.note ? <Text className="mt-0.5 text-xs text-slate-500">{dose.note}</Text> : null}
              </View>
            );
          })}
        </ScrollView>
        <Pressable accessibilityRole="button" onPress={onClose} className="mt-2 items-center py-3.5">
          <Text className="text-base font-semibold text-cadence-accent">Close</Text>
        </Pressable>
      </View>
    </Modal>
  );
}
