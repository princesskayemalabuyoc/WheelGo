import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useListRentals, type Rental } from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";

const STATUS_CONFIG: Record<string, { bg: string; text: string; icon: string }> = {
  active: { bg: "#dcfce7", text: "#166534", icon: "checkmark-circle" },
  overdue: { bg: "#fee2e2", text: "#991b1b", icon: "alert-circle" },
  completed: { bg: "#dbeafe", text: "#1e40af", icon: "checkmark-done-circle" },
};

function RentalCard({ rental }: { rental: Rental }) {
  const colors = useColors();
  const status = STATUS_CONFIG[rental.status] ?? STATUS_CONFIG.active;
  const due = new Date(rental.dueDate);
  const start = new Date(rental.startDate);
  const isOverdue = rental.status === "active" && due < new Date();
  const effectiveStatus = isOverdue ? "overdue" : rental.status;
  const effectiveConf = STATUS_CONFIG[effectiveStatus] ?? STATUS_CONFIG.active;

  const daysLeft = Math.ceil((due.getTime() - Date.now()) / 86400000);

  const s = cardStyles(colors);

  return (
    <View style={s.card}>
      <View style={s.cardTop}>
        <View style={s.vehicleInfo}>
          <Text style={s.vehicleName} numberOfLines={1}>
            {rental.vehicle.name}
          </Text>
          <Text style={s.vehicleSub}>
            {rental.vehicle.brand} {rental.vehicle.model}
          </Text>
        </View>
        <View style={[s.badge, { backgroundColor: effectiveConf.bg }]}>
          <Ionicons
            name={effectiveConf.icon as "checkmark-circle"}
            size={12}
            color={effectiveConf.text}
          />
          <Text style={[s.badgeText, { color: effectiveConf.text }]}>
            {effectiveStatus.charAt(0).toUpperCase() + effectiveStatus.slice(1)}
          </Text>
        </View>
      </View>

      <View style={s.timeline}>
        <View style={s.timelineItem}>
          <Text style={s.timelineLabel}>Start</Text>
          <Text style={s.timelineDate}>
            {start.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </Text>
        </View>
        <View style={s.timelineDivider} />
        <View style={s.timelineItem}>
          <Text style={s.timelineLabel}>Due</Text>
          <Text
            style={[
              s.timelineDate,
              effectiveStatus === "overdue" && { color: "#ef4444" },
            ]}
          >
            {due.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </Text>
        </View>
      </View>

      {rental.status === "active" && (
        <View
          style={[
            s.duePill,
            {
              backgroundColor: isOverdue ? "#fee2e218" : `${colors.primary}18`,
              borderColor: isOverdue ? "#ef444440" : `${colors.primary}40`,
            },
          ]}
        >
          <Ionicons
            name="time-outline"
            size={13}
            color={isOverdue ? "#ef4444" : colors.primary}
          />
          <Text
            style={[
              s.dueText,
              { color: isOverdue ? "#ef4444" : colors.primary },
            ]}
          >
            {isOverdue
              ? `${Math.abs(daysLeft)} day${Math.abs(daysLeft) !== 1 ? "s" : ""} overdue`
              : daysLeft === 0
              ? "Due today"
              : `${daysLeft} day${daysLeft !== 1 ? "s" : ""} remaining`}
          </Text>
        </View>
      )}

      <View style={s.footer}>
        <Text style={s.amount}>${Number(rental.totalAmount).toFixed(2)}</Text>
        <Text style={s.plate}>{rental.vehicle.plateNumber}</Text>
      </View>
    </View>
  );
}

export default function RentalsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const { data: rentals, isLoading, isError, refetch, isRefetching } =
    useListRentals({ params: { userId: user?.id } });

  const active = (rentals ?? []).filter((r) => r.status === "active");
  const past = (rentals ?? []).filter((r) => r.status !== "active");
  const sorted = [...active, ...past];

  const s = styles(colors);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[s.container, { paddingTop: topPad }]}>
      <View style={s.header}>
        <Text style={s.title}>My Rentals</Text>
        {active.length > 0 && (
          <View style={s.activePill}>
            <View style={s.dot} />
            <Text style={s.activePillText}>
              {active.length} active
            </Text>
          </View>
        )}
      </View>

      {isLoading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError ? (
        <View style={s.center}>
          <Feather name="alert-circle" size={40} color={colors.mutedForeground} />
          <Text style={s.emptyText}>Failed to load rentals</Text>
          <TouchableOpacity style={s.retryBtn} onPress={() => refetch()}>
            <Text style={s.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            s.list,
            {
              paddingBottom:
                (Platform.OS === "web" ? 34 : insets.bottom) + 90,
            },
          ]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!(sorted.length > 0)}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => <RentalCard rental={item} />}
          ListEmptyComponent={
            <View style={s.empty}>
              <Ionicons
                name="key-outline"
                size={48}
                color={colors.mutedForeground}
              />
              <Text style={s.emptyText}>No rentals yet</Text>
              <Text style={s.emptySub}>
                Approved bookings become active rentals
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = (colors: ReturnType<typeof import("@/hooks/useColors").useColors>) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingHorizontal: 20,
      paddingBottom: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    title: {
      fontSize: 28,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Outfit_700Bold",
    },
    activePill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: "#dcfce7",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 20,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: "#16a34a",
    },
    activePillText: {
      fontSize: 12,
      color: "#166534",
      fontFamily: "Outfit_600SemiBold",
    },
    center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
    list: { paddingHorizontal: 20, paddingTop: 4, gap: 12 },
    empty: { alignItems: "center", paddingTop: 80, gap: 8 },
    emptyText: {
      fontSize: 16,
      color: colors.mutedForeground,
      fontFamily: "Outfit_500Medium",
    },
    emptySub: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
      textAlign: "center",
    },
    retryBtn: {
      backgroundColor: colors.primary,
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 10,
    },
    retryText: { color: "#fff", fontFamily: "Outfit_600SemiBold", fontSize: 14 },
  });

const cardStyles = (colors: ReturnType<typeof import("@/hooks/useColors").useColors>) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    cardTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
    },
    vehicleInfo: { flex: 1, marginRight: 12 },
    vehicleName: {
      fontSize: 16,
      fontWeight: "600" as const,
      color: colors.foreground,
      fontFamily: "Outfit_600SemiBold",
    },
    vehicleSub: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
      marginTop: 2,
    },
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
    },
    badgeText: {
      fontSize: 12,
      fontWeight: "600" as const,
      fontFamily: "Outfit_600SemiBold",
    },
    timeline: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    timelineItem: { flex: 1 },
    timelineDivider: {
      height: 1,
      width: 20,
      backgroundColor: colors.border,
    },
    timelineLabel: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
      marginBottom: 3,
    },
    timelineDate: {
      fontSize: 13,
      color: colors.foreground,
      fontFamily: "Outfit_600SemiBold",
    },
    duePill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      borderWidth: 1,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 7,
    },
    dueText: {
      fontSize: 13,
      fontFamily: "Outfit_500Medium",
    },
    footer: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 12,
    },
    amount: {
      fontSize: 18,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Outfit_700Bold",
    },
    plate: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
      backgroundColor: colors.muted,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: colors.border,
    },
  });
