import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  ScrollView,
  RefreshControl,
  Platform,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useListReceipts,
  useGetReceipt,
  type Receipt,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/contexts/AuthContext";

function ReceiptDetailModal({
  receiptId,
  visible,
  onClose,
}: {
  receiptId: number | null;
  visible: boolean;
  onClose: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: receipt, isLoading } = useGetReceipt(receiptId ?? 0, {
    query: { enabled: receiptId !== null && visible },
  });

  const s = modalStyles(colors);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.overlay}>
        <View
          style={[
            s.sheet,
            { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 },
          ]}
        >
          <View style={s.handle} />
          <View style={s.sheetHeader}>
            <Text style={s.sheetTitle}>Receipt</Text>
            <TouchableOpacity onPress={onClose} style={s.closeBtn}>
              <Ionicons name="close" size={22} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View style={s.center}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : receipt ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={s.content}
            >
              <View style={s.receiptCard}>
                <View style={s.receiptHeader}>
                  <View style={s.logo}>
                    <Ionicons name="car-sport" size={24} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={s.companyName}>WheelGo</Text>
                    <Text style={s.receiptNo}>Receipt #{receipt.id}</Text>
                  </View>
                  <View style={s.paidBadge}>
                    <Text style={s.paidText}>PAID</Text>
                  </View>
                </View>

                <View style={s.divider} />

                <View style={s.row}>
                  <Text style={s.rowLabel}>Vehicle</Text>
                  <Text style={s.rowValue}>
                    {receipt.booking?.vehicle?.name ?? "—"}
                  </Text>
                </View>
                <View style={s.row}>
                  <Text style={s.rowLabel}>Plate</Text>
                  <Text style={s.rowValue}>
                    {receipt.booking?.vehicle?.plateNumber ?? "—"}
                  </Text>
                </View>
                <View style={s.row}>
                  <Text style={s.rowLabel}>Pickup</Text>
                  <Text style={s.rowValue}>
                    {receipt.booking?.pickupDate
                      ? new Date(receipt.booking.pickupDate).toLocaleDateString(
                          "en-US",
                          { month: "long", day: "numeric", year: "numeric" }
                        )
                      : "—"}
                  </Text>
                </View>
                <View style={s.row}>
                  <Text style={s.rowLabel}>Return</Text>
                  <Text style={s.rowValue}>
                    {receipt.booking?.returnDate
                      ? new Date(receipt.booking.returnDate).toLocaleDateString(
                          "en-US",
                          { month: "long", day: "numeric", year: "numeric" }
                        )
                      : "—"}
                  </Text>
                </View>
                <View style={s.row}>
                  <Text style={s.rowLabel}>Issued</Text>
                  <Text style={s.rowValue}>
                    {new Date(receipt.issuedAt).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </Text>
                </View>

                <View style={s.divider} />

                <View style={[s.row, s.totalRow]}>
                  <Text style={s.totalLabel}>Total Paid</Text>
                  <Text style={s.totalValue}>
                    ${Number(receipt.amount).toFixed(2)}
                  </Text>
                </View>
              </View>
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function ReceiptCard({
  receipt,
  onView,
}: {
  receipt: Receipt;
  onView: (id: number) => void;
}) {
  const colors = useColors();
  const s = cardStyles(colors);

  const issued = new Date(receipt.issuedAt);

  return (
    <TouchableOpacity
      style={s.card}
      onPress={() => onView(receipt.id)}
      activeOpacity={0.85}
    >
      <View style={s.iconCol}>
        <View style={s.iconWrap}>
          <Ionicons name="document-text" size={22} color={colors.primary} />
        </View>
      </View>
      <View style={s.info}>
        <Text style={s.receiptNo}>Receipt #{receipt.id}</Text>
        <Text style={s.vehicleName} numberOfLines={1}>
          {receipt.booking?.vehicle?.name ?? "Vehicle"}
        </Text>
        <Text style={s.date}>
          {issued.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </Text>
      </View>
      <View style={s.right}>
        <Text style={s.amount}>${Number(receipt.amount).toFixed(2)}</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
      </View>
    </TouchableOpacity>
  );
}

export default function ReceiptsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data: receipts, isLoading, isError, refetch, isRefetching } =
    useListReceipts({ params: { userId: user?.id } });

  const totalSpent = (receipts ?? []).reduce(
    (sum, r) => sum + Number(r.amount),
    0
  );

  const s = styles(colors);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[s.container, { paddingTop: topPad }]}>
      <View style={s.header}>
        <Text style={s.title}>Receipts</Text>
        {(receipts ?? []).length > 0 && (
          <Text style={s.totalSpent}>Total: ${totalSpent.toFixed(2)}</Text>
        )}
      </View>

      {isLoading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : isError ? (
        <View style={s.center}>
          <Feather name="alert-circle" size={40} color={colors.mutedForeground} />
          <Text style={s.emptyText}>Failed to load receipts</Text>
          <TouchableOpacity style={s.retryBtn} onPress={() => refetch()}>
            <Text style={s.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={receipts ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            s.list,
            {
              paddingBottom:
                (Platform.OS === "web" ? 34 : insets.bottom) + 90,
            },
          ]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!(receipts && receipts.length > 0)}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <ReceiptCard receipt={item} onView={setSelectedId} />
          )}
          ListEmptyComponent={
            <View style={s.empty}>
              <Ionicons
                name="document-text-outline"
                size={48}
                color={colors.mutedForeground}
              />
              <Text style={s.emptyText}>No receipts yet</Text>
              <Text style={s.emptySub}>
                Receipts are generated when bookings are approved
              </Text>
            </View>
          }
        />
      )}

      <ReceiptDetailModal
        receiptId={selectedId}
        visible={selectedId !== null}
        onClose={() => setSelectedId(null)}
      />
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
      justifyContent: "space-between",
      alignItems: "baseline",
    },
    title: {
      fontSize: 28,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Outfit_700Bold",
    },
    totalSpent: {
      fontSize: 14,
      color: colors.primary,
      fontFamily: "Outfit_600SemiBold",
    },
    center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
    list: { paddingHorizontal: 20, paddingTop: 4, gap: 10 },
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
      paddingHorizontal: 32,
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
      borderRadius: 14,
      padding: 14,
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
      elevation: 1,
    },
    iconCol: { marginRight: 14 },
    iconWrap: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: `${colors.primary}15`,
      alignItems: "center",
      justifyContent: "center",
    },
    info: { flex: 1 },
    receiptNo: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
    },
    vehicleName: {
      fontSize: 15,
      fontWeight: "600" as const,
      color: colors.foreground,
      fontFamily: "Outfit_600SemiBold",
      marginTop: 1,
    },
    date: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
      marginTop: 2,
    },
    right: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    amount: {
      fontSize: 16,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Outfit_700Bold",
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
      paddingHorizontal: 20,
      maxHeight: "80%",
    },
    handle: {
      width: 36,
      height: 4,
      backgroundColor: colors.border,
      borderRadius: 2,
      alignSelf: "center",
      marginTop: 12,
      marginBottom: 8,
    },
    sheetHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 12,
    },
    sheetTitle: {
      fontSize: 20,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Outfit_700Bold",
    },
    closeBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    center: { height: 200, alignItems: "center", justifyContent: "center" },
    content: { paddingBottom: 8 },
    receiptCard: {
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    receiptHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginBottom: 16,
    },
    logo: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: `${colors.primary}15`,
      alignItems: "center",
      justifyContent: "center",
    },
    companyName: {
      fontSize: 17,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Outfit_700Bold",
    },
    receiptNo: {
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
    },
    paidBadge: {
      marginLeft: "auto",
      backgroundColor: "#dcfce7",
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 8,
    },
    paidText: {
      color: "#166534",
      fontSize: 12,
      fontWeight: "700" as const,
      fontFamily: "Outfit_700Bold",
      letterSpacing: 0.5,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 12,
    },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    rowLabel: {
      fontSize: 14,
      color: colors.mutedForeground,
      fontFamily: "Outfit_400Regular",
    },
    rowValue: {
      fontSize: 14,
      color: colors.foreground,
      fontFamily: "Outfit_500Medium",
      textAlign: "right",
      flex: 1,
      marginLeft: 16,
    },
    totalRow: { marginTop: 4, marginBottom: 0 },
    totalLabel: {
      fontSize: 16,
      fontWeight: "700" as const,
      color: colors.foreground,
      fontFamily: "Outfit_700Bold",
    },
    totalValue: {
      fontSize: 22,
      fontWeight: "700" as const,
      color: colors.primary,
      fontFamily: "Outfit_700Bold",
    },
  });
