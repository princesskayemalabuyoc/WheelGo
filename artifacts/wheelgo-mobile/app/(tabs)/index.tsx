import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Platform,
} from "react-native";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import {
  useListVehicles,
  useCreateBooking,
  getListBookingsQueryKey,
  type Vehicle,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";

const CATEGORIES = ["All", "Sedan", "SUV", "Motorcycle", "Truck", "Van", "Electric"];

const CATEGORY_COLORS: Record<string, [string, string]> = {
  sedan: ["#0ea5e9", "#0284c7"],
  suv: ["#1e40af", "#1e3a8a"],
  motorcycle: ["#f97316", "#ea580c"],
  truck: ["#059669", "#047857"],
  van: ["#7c3aed", "#6d28d9"],
  electric: ["#0d9488", "#0f766e"],
  default: ["#0ea5e9", "#0369a1"],
};

const CATEGORY_ICONS: Record<string, string> = {
  sedan: "car-sport",
  suv: "car",
  motorcycle: "bicycle",
  truck: "bus",
  van: "car-outline",
  electric: "flash",
  default: "car",
};

function getGradient(category: string): [string, string] {
  return CATEGORY_COLORS[category.toLowerCase()] ?? CATEGORY_COLORS.default;
}

function getCategoryIcon(category: string): string {
  return CATEGORY_ICONS[category.toLowerCase()] ?? CATEGORY_ICONS.default;
}

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function parseDateInput(s: string): Date | null {
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

interface BookingModalProps {
  vehicle: Vehicle | null;
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function BookingModal({ vehicle, visible, onClose, onSuccess }: BookingModalProps) {
  const colors = useColors();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const createBookingMutation = useCreateBooking();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfter = new Date();
  dayAfter.setDate(dayAfter.getDate() + 3);

  const [pickupDate, setPickupDate] = useState(formatDate(tomorrow));
  const [returnDate, setReturnDate] = useState(formatDate(dayAfter));
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickup = parseDateInput(pickupDate);
  const ret = parseDateInput(returnDate);
  const days =
    pickup && ret && ret > pickup
      ? Math.ceil((ret.getTime() - pickup.getTime()) / 86400000)
      : 0;
  const total = vehicle ? days * vehicle.rentalPrice : 0;

  const handleBook = async () => {
    if (!vehicle || !user) return;
    if (!pickup || !ret) {
      setError("Invalid dates");
      return;
    }
    if (ret <= pickup) {
      setError("Return date must be after pickup date");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await createBookingMutation.mutateAsync({
        data: {
          vehicleId: vehicle.id,
          pickupDate: pickup.toISOString(),
          returnDate: ret.toISOString(),
          notes: notes.trim() || undefined,
        },
      });
      await queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onSuccess();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Booking failed";
      setError(msg.includes("409") ? "Vehicle is no longer available" : msg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const s = modalStyles(colors);

  if (!vehicle) return null;

  const [c1, c2] = getGradient(vehicle.category);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <View style={s.sheet}>
          <LinearGradient
            colors={[c1, c2]}
            style={s.vehicleHeader}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <TouchableOpacity style={s.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color="#fff" />
            </TouchableOpacity>
            <Ionicons
              name={getCategoryIcon(vehicle.category) as "car"}
              size={48}
              color="rgba(255,255,255,0.9)"
            />
            <Text style={s.vehicleName}>{vehicle.name}</Text>
            <Text style={s.vehicleSubtitle}>
              {vehicle.brand} {vehicle.model} · {vehicle.type}
            </Text>
            <Text style={s.vehiclePrice}>
              ${vehicle.rentalPrice.toFixed(0)}{" "}
              <Text style={s.perDay}>/ day</Text>
            </Text>
          </LinearGradient>

          <ScrollView
            style={s.body}
            contentContainerStyle={s.bodyContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {error ? (
              <View style={s.errorBox}>
                <Ionicons name="alert-circle" size={15} color={colors.destructive} />
                <Text style={s.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={s.dateRow}>
              <View style={[s.dateField, { marginRight: 8 }]}>
                <Text style={s.dateLabel}>
                  <Ionicons name="calendar-outline" size={13} /> Pickup
                </Text>
                <TextInput
                  style={s.dateInput}
                  value={pickupDate}
                  onChangeText={setPickupDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
              <View style={s.dateField}>
                <Text style={s.dateLabel}>
                  <Ionicons name="calendar-outline" size={13} /> Return
                </Text>
                <TextInput
                  style={s.dateInput}
                  value={returnDate}
                  onChangeText={setReturnDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
            </View>

            <TextInput
              style={s.notesInput}
              placeholder="Additional notes (optional)"
              placeholderTextColor={colors.mutedForeground}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={2}
            />

            {days > 0 && (
              <View style={s.summary}>
                <View style={s.summaryRow}>
                  <Text style={s.summaryLabel}>{days} day{days !== 1 ? "s" : ""} × ${vehicle.rentalPrice}/day</Text>
                  <Text style={s.summaryValue}>${total.toFixed(2)}</Text>
                </View>
                <View style={[s.summaryRow, s.totalRow]}>
                  <Text style={s.totalLabel}>Total</Text>
                  <Text style={s.totalValue}>${total.toFixed(2)}</Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              style={[s.bookBtn, isSubmitting && { opacity: 0.7 }]}
              onPress={handleBook}
              disabled={isSubmitting || days === 0}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  <Text style={s.bookBtnText}>
                    {days > 0 ? `Book for $${total.toFixed(2)}` : "Select Dates"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function VehicleCard({
  vehicle,
  onBook,
}: {
  vehicle: Vehicle;
  onBook: (v: Vehicle) => void;
}) {
  const colors = useColors();
  const [c1, c2] = getGradient(vehicle.category);
  const s = cardStyles(colors);

  return (
    <TouchableOpacity
      style={s.card}
      onPress={() => {
        if (vehicle.available) {
          Haptics.selectionAsync();
          onBook(vehicle);
        }
      }}
      activeOpacity={0.9}
    >
      <LinearGradient
        colors={[c1, c2]}
        style={s.cardTop}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Ionicons
          name={getCategoryIcon(vehicle.category) as "car"}
          size={40}
          color="rgba(255,255,255,0.9)"
        />
        {!vehicle.available && (
          <View style={s.unavailableBadge}>
            <Text style={s.unavailableBadgeText}>Unavailable</Text>
          </View>
        )}
      </LinearGradient>
      <View style={s.cardBody}>
        <Text style={s.vehicleName} numberOfLines={1}>
          {vehicle.name}
        </Text>
        <Text style={s.vehicleSub} numberOfLines={1}>
          {vehicle.brand} · {vehicle.model}
        </Text>
        <View style={s.cardFooter}>
          <Text style={s.price}>${vehicle.rentalPrice.toFixed(0)}<Text style={s.perDay}>/day</Text></Text>
          <View style={[s.catBadge, { backgroundColor: `${c1}22` }]}>
            <Text style={[s.catText, { color: c1 }]}>{vehicle.category}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function BrowseScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [bookingVehicle, setBookingVehicle] = useState<Vehicle | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  const { data: vehicles, isLoading, isError, refetch, isRefetching } = useListVehicles({
    params: {
      search: search.trim() || undefined,
      category: selectedCategory !== "All" ? selectedCategory.toLowerCase() : undefined,
    },
  });

  const handleBookingSuccess = useCallback(() => {
    setBookingVehicle(null);
    setBookingSuccess(true);
    setTimeout(() => setBookingSuccess(false), 3000);
  }, []);

  const s = browseStyles(colors);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[s.container, { paddingTop: topPad }]}>
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>Hello, {user?.name?.split(" ")[0]} 👋</Text>
          <Text style={s.headerTitle}>Find your ride</Text>
        </View>
        <TouchableOpacity style={s.logoutBtn} onPress={logout}>
          <Ionicons name="log-out-outline" size={22} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      <View style={s.searchRow}>
        <Ionicons name="search" size={18} color={colors.mutedForeground} style={s.searchIcon} />
        <TextInput
          style={s.searchInput}
          placeholder="Search vehicles..."
          placeholderTextColor={colors.mutedForeground}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.categoryRow}
      >
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[
              s.catPill,
              selectedCategory === cat && s.catPillActive,
            ]}
            onPress={() => {
              setSelectedCategory(cat);
              Haptics.selectionAsync();
            }}
          >
            <Text
              style={[
                s.catPillText,
                selectedCategory === cat && s.catPillTextActive,
              ]}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {bookingSuccess && (
        <View style={s.successBanner}>
          <Ionicons name="checkmark-circle" size={18} color={colors.success} />
          <Text style={s.successText}>Booking submitted! Awaiting approval.</Text>
        </View>
      )}

      {isLoading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError ? (
        <View style={s.center}>
          <Feather name="alert-circle" size={40} color={colors.mutedForeground} />
          <Text style={s.emptyText}>Failed to load vehicles</Text>
          <TouchableOpacity style={s.retryBtn} onPress={() => refetch()}>
            <Text style={s.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={vehicles ?? []}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={s.row}
          contentContainerStyle={[
            s.list,
            {
              paddingBottom:
                (Platform.OS === "web" ? 34 : insets.bottom) + 90,
            },
          ]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!(vehicles && vehicles.length > 0)}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <VehicleCard vehicle={item} onBook={setBookingVehicle} />
          )}
          ListEmptyComponent={
            <View style={s.empty}>
              <MaterialCommunityIcons
                name="car-off"
                size={48}
                color={colors.mutedForeground}
              />
              <Text style={s.emptyText}>No vehicles found</Text>
              <Text style={s.emptySubtext}>
                Try a different search or category
              </Text>
            </View>
          }
        />
      )}

      <BookingModal
        vehicle={bookingVehicle}
        visible={!!bookingVehicle}
        onClose={() => setBookingVehicle(null)}
        onSuccess={handleBookingSuccess}
      />
    </View>
  );
}

const browseStyles = (colors: ReturnType<typeof import("@/hooks/useColors").useColors>) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingBottom: 16,
    },
    greeting: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
    },
    headerTitle: {
      fontSize: 26,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Outfit_700Bold",
      marginTop: 2,
    },
    logoutBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    searchRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      marginHorizontal: 20,
      paddingHorizontal: 14,
      marginBottom: 14,
      height: 46,
    },
    searchIcon: { marginRight: 10 },
    searchInput: {
      flex: 1,
      color: colors.foreground,
      fontSize: 15,
      fontFamily: "Outfit_400Regular",
    },
    categoryRow: {
      paddingHorizontal: 20,
      paddingBottom: 14,
      gap: 8,
    },
    catPill: {
      paddingHorizontal: 16,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: colors.muted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    catPillActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    catPillText: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Outfit_500Medium",
    },
    catPillTextActive: {
      color: "#fff",
      fontFamily: "Outfit_600SemiBold",
    },
    successBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: `${colors.success}18`,
      marginHorizontal: 20,
      borderRadius: 12,
      padding: 12,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: `${colors.success}40`,
    },
    successText: {
      color: colors.success,
      fontSize: 13,
      fontFamily: "Outfit_500Medium",
    },
    list: { paddingHorizontal: 12, paddingTop: 4 },
    row: { marginBottom: 12 },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
    },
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
    emptySubtext: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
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
      flex: 1,
      marginHorizontal: 6,
      backgroundColor: colors.card,
      borderRadius: 18,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 3,
    },
    cardTop: {
      height: 100,
      alignItems: "center",
      justifyContent: "center",
    },
    unavailableBadge: {
      position: "absolute",
      top: 8,
      right: 8,
      backgroundColor: "rgba(0,0,0,0.4)",
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    unavailableBadgeText: {
      color: "#fff",
      fontSize: 10,
      fontFamily: "Outfit_500Medium",
    },
    cardBody: { padding: 12 },
    vehicleName: {
      fontSize: 14,
      fontWeight: "600" as const,
      color: colors.foreground,
      fontFamily: "Outfit_600SemiBold",
      marginBottom: 2,
    },
    vehicleSub: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
      marginBottom: 8,
    },
    cardFooter: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    price: {
      fontSize: 16,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Outfit_700Bold",
    },
    perDay: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
    },
    catBadge: {
      borderRadius: 6,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    catText: {
      fontSize: 10,
      fontFamily: "Outfit_600SemiBold",
      textTransform: "capitalize",
    },
  });

const modalStyles = (colors: ReturnType<typeof import("@/hooks/useColors").useColors>) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "flex-end",
    },
    sheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      overflow: "hidden",
      maxHeight: "85%",
    },
    vehicleHeader: {
      padding: 28,
      alignItems: "center",
      gap: 6,
    },
    closeBtn: {
      position: "absolute",
      top: 16,
      right: 16,
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: "rgba(255,255,255,0.2)",
      alignItems: "center",
      justifyContent: "center",
    },
    vehicleName: {
      fontSize: 22,
      fontWeight: "700" as const,
      color: "#fff",
      fontFamily: "Outfit_700Bold",
    },
    vehicleSubtitle: {
      fontSize: 13,
      color: "rgba(255,255,255,0.8)",
      fontFamily: "Outfit_400Regular",
    },
    vehiclePrice: {
      fontSize: 28,
      fontWeight: "800" as const,
      color: "#fff",
      fontFamily: "Outfit_700Bold",
      marginTop: 4,
    },
    perDay: {
      fontSize: 14,
      color: "rgba(255,255,255,0.7)",
    },
    body: { flex: 1 },
    bodyContent: { padding: 20, gap: 14 },
    errorBox: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: `${colors.destructive}18`,
      borderRadius: 10,
      padding: 12,
      gap: 8,
    },
    errorText: {
      color: colors.destructive,
      fontSize: 13,
      fontFamily: "Outfit_400Regular",
      flex: 1,
    },
    dateRow: { flexDirection: "row" },
    dateField: { flex: 1 },
    dateLabel: {
      fontSize: 12,
      fontFamily: "Outfit_600SemiBold",
      color: colors.mutedForeground,
      marginBottom: 6,
    },
    dateInput: {
      backgroundColor: colors.muted,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      height: 44,
      color: colors.foreground,
      fontSize: 14,
      fontFamily: "Outfit_400Regular",
    },
    notesInput: {
      backgroundColor: colors.muted,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 10,
      color: colors.foreground,
      fontSize: 14,
      fontFamily: "Outfit_400Regular",
      minHeight: 60,
      textAlignVertical: "top",
    },
    summary: {
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 8,
    },
    summaryRow: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    summaryLabel: {
      color: colors.mutedForeground,
      fontSize: 14,
      fontFamily: "Outfit_400Regular",
    },
    summaryValue: {
      color: colors.foreground,
      fontSize: 14,
      fontFamily: "Outfit_500Medium",
    },
    totalRow: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 8,
      marginTop: 4,
    },
    totalLabel: {
      fontSize: 16,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Outfit_700Bold",
    },
    totalValue: {
      fontSize: 18,
      fontWeight: "700" as const,
      color: colors.primary,
      fontFamily: "Outfit_700Bold",
    },
    bookBtn: {
      backgroundColor: colors.accent,
      borderRadius: 14,
      height: 52,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      shadowColor: colors.accent,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius: 10,
      elevation: 6,
    },
    bookBtnText: {
      color: "#fff",
      fontSize: 16,
      fontWeight: "700" as const,
      fontFamily: "Outfit_700Bold",
    },
  });
