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
  Alert,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import {
  useListBookings,
  useCancelBooking,
  getListBookingsQueryKey,
  type Booking,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  pending: { bg: "#fef9c3", text: "#854d0e", label: "Pending" },
  approved: { bg: "#dcfce7", text: "#166534", label: "Approved" },
  rejected: { bg: "#fee2e2", text: "#991b1b", label: "Rejected" },
  cancelled: { bg: "#f3f4f6", text: "#6b7280", label: "Cancelled" },
  completed: { bg: "#dbeafe", text: "#1e40af", label: "Completed" },
};

function BookingCard({
  booking,
  onCancel,
}: {
  booking: Booking;
  onCancel: (id: number) => void;
}) {
  const colors = useColors();
  const status = STATUS_STYLES[booking.status] ?? STATUS_STYLES.pending;
  const pickup = new Date(booking.pickupDate);
  const ret = new Date(booking.returnDate);
  const days = Math.ceil((ret.getTime() - pickup.getTime()) / 86400000);

  const s = cardStyles(colors);

  return (
    <View style={s.card}>
      <View style={s.cardHeader}>
        <View style={s.vehicleInfo}>
          <Text style={s.vehicleName} numberOfLines={1}>
            {booking.vehicle.name}
          </Text>
          <Text style={s.vehicleSub}>
            {booking.vehicle.brand} · {booking.vehicle.type}
          </Text>
        </View>
        <View style={[s.badge, { backgroundColor: status.bg }]}>
          <Text style={[s.badgeText, { color: status.text }]}>
            {status.label}
          </Text>
        </View>
      </View>

      <View style={s.dates}>
        <View style={s.dateItem}>
          <Ionicons name="calendar-outline" size={14} color={colors.mutedForeground} />
          <Text style={s.dateText}>
            {pickup.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
          </Text>
        </View>
        <Ionicons name="arrow-forward" size={14} color={colors.mutedForeground} />
        <View style={s.dateItem}>
          <Ionicons name="calendar-outline" size={14} color={colors.mutedForeground} />
          <Text style={s.dateText}>
            {ret.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
          </Text>
        </View>
        <Text style={s.days}>{days}d</Text>
      </View>

      <View style={s.cardFooter}>
        <Text style={s.amount}>${Number(booking.totalAmount).toFixed(2)}</Text>
        {booking.status === "pending" && (
          <TouchableOpacity
            style={s.cancelBtn}
            onPress={() => onCancel(booking.id)}
            activeOpacity={0.8}
          >
            <Ionicons name="close-circle-outline" size={15} color="#ef4444" />
            <Text style={s.cancelText}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export default function BookingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const cancelMutation = useCancelBooking();

  const { data: bookings, isLoading, isError, refetch, isRefetching } =
    useListBookings({
      params: { userId: user?.id },
    });

  const handleCancel = (id: number) => {
    Alert.alert("Cancel Booking", "Are you sure you want to cancel this booking?", [
      { text: "No", style: "cancel" },
      {
        text: "Cancel Booking",
        style: "destructive",
        onPress: async () => {
          try {
            await cancelMutation.mutateAsync({ id });
            await queryClient.invalidateQueries({
              queryKey: getListBookingsQueryKey(),
            });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } catch {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          }
        },
      },
    ]);
  };

  const s = styles(colors);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[s.container, { paddingTop: topPad }]}>
      <View style={s.header}>
        <Text style={s.title}>My Bookings</Text>
        <Text style={s.subtitle}>
          {bookings?.length ?? 0} booking{bookings?.length !== 1 ? "s" : ""}
        </Text>
      </View>

      {isLoading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError ? (
        <View style={s.center}>
          <Feather name="alert-circle" size={40} color={colors.mutedForeground} />
          <Text style={s.emptyText}>Failed to load bookings</Text>
          <TouchableOpacity style={s.retryBtn} onPress={() => refetch()}>
            <Text style={s.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={bookings ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            s.list,
            {
              paddingBottom:
                (Platform.OS === "web" ? 34 : insets.bottom) + 90,
            },
          ]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!(bookings && bookings.length > 0)}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <BookingCard booking={item} onCancel={handleCancel} />
          )}
          ListEmptyComponent={
            <View style={s.empty}>
              <Ionicons
                name="calendar-outline"
                size={48}
                color={colors.mutedForeground}
              />
              <Text style={s.emptyText}>No bookings yet</Text>
              <Text style={s.emptySub}>Browse vehicles to make your first booking</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = (colors: ReturnType<typeof import("@/hooks/useColors").useColors>) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: 20,
      paddingBottom: 16,
    },
    title: {
      fontSize: 28,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Outfit_700Bold",
    },
    subtitle: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
      marginTop: 2,
    },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
    },
    list: { paddingHorizontal: 20, paddingTop: 4, gap: 12 },
    empty: {
      alignItems: "center",
      paddingTop: 80,
      gap: 8,
    },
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
    retryText: {
      color: "#fff",
      fontFamily: "Outfit_600SemiBold",
      fontSize: 14,
    },
  });

const cardStyles = (colors: ReturnType<typeof import("@/hooks/useColors").useColors>) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    cardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 12,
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
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
    },
    badgeText: {
      fontSize: 12,
      fontWeight: "600" as const,
      fontFamily: "Outfit_600SemiBold",
    },
    dates: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 12,
    },
    dateItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    dateText: {
      fontSize: 13,
      color: colors.foreground,
      fontFamily: "Outfit_500Medium",
    },
    days: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
      marginLeft: "auto",
    },
    cardFooter: {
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
    cancelBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: "#fee2e2",
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    },
    cancelText: {
      color: "#ef4444",
      fontSize: 13,
      fontFamily: "Outfit_600SemiBold",
    },
  });
