import React, {useMemo, useState} from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {useNavigation, useRoute} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RouteProp} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {CheckCircle, ChevronLeft, Info, Pencil, XCircle} from 'lucide-react-native';
import {useBookingDetail, useUpdateBooking} from '@fs-management/booking';
import type {UpdateBookingPayload} from '@fs-management/booking';
import {colors, fontSize, radius, spacing} from '../../theme/tokens';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import type {MainStackParamList} from '../../navigation/MainNavigator';

const formatDate = (d: string | null) => {
  if (!d) return '—';
  return new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
};

const formatDuration = (mins: number | null) => {
  if (!mins) return '—';
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${mins}m`;
};

const BookingValidationScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<MainStackParamList, 'BookingValidation'>>();
  const {bookingId} = route.params;
  const insets = useSafeAreaInsets();

  const {detail, isLoading, refresh} = useBookingDetail(bookingId);
  const {updateBooking, isLoading: isSaving} = useUpdateBooking(bookingId);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({
    service_name: '',
    booking_date: '',
    booking_time: '',
    service_duration_minutes: '',
    quantity: '',
    customer_requirement: '',
    special_requirement: '',
  });

  const checks = useMemo(() => {
    if (!detail) return [];
    return [
      {label: 'Service / Package', ok: !!detail.service_name, value: detail.service_name ?? 'Missing'},
      {label: 'Booking Date', ok: !!detail.booking_date, value: detail.booking_date ? formatDate(detail.booking_date) : 'Missing'},
      {label: 'Booking Time', ok: !!detail.booking_time, value: detail.booking_time ?? 'Missing'},
      {label: 'Service Duration', ok: !!detail.service_duration_minutes, value: detail.service_duration_minutes ? formatDuration(detail.service_duration_minutes) : 'Missing'},
      {label: 'Quantity (pax)', ok: !!detail.quantity, value: detail.quantity ? `${detail.quantity} pax` : 'Missing'},
      {label: 'Customer Requirement', ok: !!detail.customer_requirement, value: detail.customer_requirement ?? 'Missing'},
      {label: 'Special Requirement', ok: !!detail.special_requirement, value: detail.special_requirement ?? 'Missing'},
    ];
  }, [detail]);

  const missingCount = checks.filter(c => !c.ok).length;

  const openEdit = () => {
    if (!detail) return;
    setForm({
      service_name: detail.service_name ?? '',
      booking_date: detail.booking_date ?? '',
      booking_time: detail.booking_time ?? '',
      service_duration_minutes: detail.service_duration_minutes?.toString() ?? '',
      quantity: detail.quantity?.toString() ?? '',
      customer_requirement: detail.customer_requirement ?? '',
      special_requirement: detail.special_requirement ?? '',
    });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    const payload: UpdateBookingPayload = {};
    if (form.service_name.trim()) payload.service_name = form.service_name.trim();
    if (form.booking_date.trim()) payload.booking_date = form.booking_date.trim();
    if (form.booking_time.trim()) payload.booking_time = form.booking_time.trim();
    if (form.service_duration_minutes.trim()) payload.service_duration_minutes = parseInt(form.service_duration_minutes, 10);
    if (form.quantity.trim()) payload.quantity = parseInt(form.quantity, 10);
    if (form.customer_requirement.trim()) payload.customer_requirement = form.customer_requirement.trim();
    if (form.special_requirement.trim()) payload.special_requirement = form.special_requirement.trim();

    const res = await updateBooking(payload);
    if (res) {
      setEditOpen(false);
      await refresh();
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, {paddingTop: insets.top}]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ChevronLeft size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Booking Validation</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {isLoading && !detail ? (
          <Text style={styles.loadingText}>Loading…</Text>
        ) : detail ? (
          <>
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={{flex: 1, gap: 2}}>
                  <Text style={styles.bookingTitle}>{detail.service_name ?? 'Booking'}</Text>
                  <Text style={styles.bookingMeta}>
                    {detail.booking_number} · {detail.pre_book_id ? 'converted from Pre-Book' : 'manual booking'}
                  </Text>
                </View>
                {missingCount > 0 ? (
                  <View style={styles.missingBadge}>
                    <Text style={styles.missingBadgeText}>{missingCount} MISSING</Text>
                  </View>
                ) : (
                  <View style={styles.completeBadge}>
                    <Text style={styles.completeBadgeText}>COMPLETE</Text>
                  </View>
                )}
              </View>

              <Text style={styles.sectionLabel}>CHECK REQUIRED INFORMATION</Text>
              {checks.map(c => (
                <View
                  key={c.label}
                  style={[styles.checkRow, c.ok ? styles.checkRowOk : styles.checkRowMissing]}>
                  <View style={styles.checkLeft}>
                    {c.ok ? (
                      <CheckCircle size={18} color={colors.success} />
                    ) : (
                      <XCircle size={18} color={colors.danger} />
                    )}
                    <Text style={[styles.checkLabel, !c.ok && {color: colors.textPrimary, fontWeight: '500'}]}>
                      {c.label}
                    </Text>
                  </View>
                  <Text style={[styles.checkValue, c.ok ? {color: colors.success} : {color: colors.danger}]}>
                    {c.value}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.infoBanner}>
              <Info size={18} color="#b45309" />
              <Text style={styles.infoText}>
                Booking tidak harus sempurna — tapi info yang kurang perlu dilengkapi sebelum Smart Booking dijalankan.
              </Text>
            </View>

            {missingCount > 0 && (
              <TouchableOpacity style={styles.secondaryBtn} onPress={openEdit}>
                <Pencil size={18} color={colors.textSecondary} />
                <Text style={styles.secondaryBtnText}>Complete Missing Info</Text>
              </TouchableOpacity>
            )}

            <Button
              title="Continue Anyway → Smart Booking"
              onPress={() => navigation.navigate('SmartBooking', {bookingId})}
            />
            <View style={{height: 40}} />
          </>
        ) : (
          <Text style={styles.loadingText}>Booking not found</Text>
        )}
      </ScrollView>

      <Modal visible={editOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Complete Booking Info</Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Input label="Service / Package" value={form.service_name} onChangeText={v => setForm(f => ({...f, service_name: v}))} />
              <Input label="Booking Date (YYYY-MM-DD)" value={form.booking_date} onChangeText={v => setForm(f => ({...f, booking_date: v}))} placeholder="2026-11-16" />
              <Input label="Booking Time (HH:MM)" value={form.booking_time} onChangeText={v => setForm(f => ({...f, booking_time: v}))} placeholder="08:00" />
              <Input label="Service Duration (minutes)" value={form.service_duration_minutes} onChangeText={v => setForm(f => ({...f, service_duration_minutes: v}))} keyboardType="number-pad" placeholder="180" />
              <Input label="Quantity (pax)" value={form.quantity} onChangeText={v => setForm(f => ({...f, quantity: v}))} keyboardType="number-pad" />
              <Input label="Customer Requirement" value={form.customer_requirement} onChangeText={v => setForm(f => ({...f, customer_requirement: v}))} />
              <Input label="Special Requirement" value={form.special_requirement} onChangeText={v => setForm(f => ({...f, special_requirement: v}))} />
            </ScrollView>
            <View style={styles.modalActions}>
              <Button title="Cancel" variant="secondary" size="md" onPress={() => setEditOpen(false)} />
              <Button title="Save" size="md" loading={isSaving} onPress={() => void saveEdit()} />
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.bg},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backBtn: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center'},
  headerTitle: {fontSize: fontSize.body, fontWeight: '600', color: colors.textPrimary},
  content: {padding: spacing.lg, gap: spacing.md},
  loadingText: {fontSize: fontSize.body, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl},
  card: {backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.lg, gap: spacing.md},
  cardHeader: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  bookingTitle: {fontSize: fontSize.body, fontWeight: '700', color: colors.textPrimary},
  bookingMeta: {fontSize: fontSize.caption, color: colors.textSecondary},
  missingBadge: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.dangerBg},
  missingBadgeText: {fontSize: fontSize.caption, fontWeight: '600', color: colors.danger},
  completeBadge: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.successBg},
  completeBadgeText: {fontSize: fontSize.caption, fontWeight: '600', color: colors.success},
  sectionLabel: {fontSize: fontSize.caption, fontWeight: '600', color: colors.textSecondary, letterSpacing: 0.5},
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: 10,
  },
  checkRowOk: {backgroundColor: '#f0fdf4'},
  checkRowMissing: {backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca'},
  checkLeft: {flexDirection: 'row', alignItems: 'center', gap: 10},
  checkLabel: {fontSize: fontSize.body, color: colors.textSecondary},
  checkValue: {fontSize: fontSize.body, fontWeight: '500'},
  infoBanner: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#fffbeb',
    borderRadius: radius.card,
    padding: spacing.md,
    alignItems: 'flex-start',
  },
  infoText: {flex: 1, fontSize: fontSize.small, color: '#92400e', lineHeight: 18},
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.neutralBg,
  },
  secondaryBtnText: {fontSize: fontSize.body, fontWeight: '600', color: colors.textSecondary},
  modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end'},
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.lg,
    maxHeight: '85%',
    gap: spacing.md,
  },
  modalTitle: {fontSize: fontSize.title, fontWeight: '700', color: colors.textPrimary},
  modalActions: {flexDirection: 'row', gap: spacing.md},
});

export default BookingValidationScreen;
