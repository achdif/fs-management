import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useNavigation, useRoute} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RouteProp} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ChevronLeft, Plus, Trash2} from 'lucide-react-native';
import {useBookingDetail, usePlan} from '@fs-management/booking';
import type {PlannedActivityPayload} from '@fs-management/booking';
import {colors, fontSize, radius, spacing} from '../../theme/tokens';
import Button from '../../components/ui/Button';
import type {MainStackParamList} from '../../navigation/MainNavigator';

interface DraftActivity {
  key: string;
  activity_name: string;
  activity_date: string;
  start_time: string;
  end_time: string;
  distance_km: string;
  estimated_travel_duration_minutes: string;
  note: string;
}

const emptyDraft = (): DraftActivity => ({
  key: Math.random().toString(36).slice(2),
  activity_name: '',
  activity_date: '',
  start_time: '',
  end_time: '',
  distance_km: '',
  estimated_travel_duration_minutes: '',
  note: '',
});

const OperationalPlanScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<MainStackParamList, 'OperationalPlan'>>();
  const {bookingId} = route.params;
  const insets = useSafeAreaInsets();

  console.log('[OperationalPlanScreen] bookingId:', bookingId);

  const {detail} = useBookingDetail(bookingId);
  const {plan, isLoading, upsertPlan} = usePlan(bookingId);
  const [drafts, setDrafts] = useState<DraftActivity[]>([]);
  const [planNote, setPlanNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  console.log('[OperationalPlanScreen] plan:', plan, 'isLoading:', isLoading, 'loaded:', loaded);

  useEffect(() => {
    console.log('[OperationalPlanScreen] useEffect - plan:', plan, 'loaded:', loaded);
    if (plan && !loaded) {
      console.log('[OperationalPlanScreen] Setting drafts from plan, activities count:', plan.activities.length);
      setPlanNote(plan.note ?? '');
      setDrafts(
        plan.activities.map(a => ({
          key: a.id,
          activity_name: a.activity_name,
          activity_date: a.activity_date,
          start_time: a.start_time,
          end_time: a.end_time ?? '',
          distance_km: a.distance_km?.toString() ?? '',
          estimated_travel_duration_minutes: a.estimated_travel_duration_minutes?.toString() ?? '',
          note: a.note ?? '',
        })),
      );
      setLoaded(true);
    } else if (!plan && !loaded) {
      console.log('[OperationalPlanScreen] No plan, setting loaded=true');
      setLoaded(true);
    }
  }, [plan, loaded]);

  const updateDraft = (key: string, field: keyof DraftActivity, value: string) => {
    setDrafts(ds => ds.map(d => (d.key === key ? {...d, [field]: value} : d)));
  };

  const removeDraft = (key: string) => {
    setDrafts(ds => ds.filter(d => d.key !== key));
  };

  const save = async () => {
    const activities: PlannedActivityPayload[] = drafts
      .filter(d => d.activity_name.trim() && d.activity_date.trim() && d.start_time.trim())
      .map(d => ({
        activity_name: d.activity_name.trim(),
        activity_date: d.activity_date.trim(),
        start_time: d.start_time.trim(),
        end_time: d.end_time.trim() || undefined,
        distance_km: d.distance_km.trim() ? parseFloat(d.distance_km) : undefined,
        estimated_travel_duration_minutes: d.estimated_travel_duration_minutes.trim()
          ? parseInt(d.estimated_travel_duration_minutes, 10)
          : undefined,
        note: d.note.trim() || undefined,
      }));

    setSaving(true);
    const res = await upsertPlan({note: planNote.trim() || undefined, activities});
    setSaving(false);
    if (res) {
      navigation.navigate('PlanReview', {bookingId});
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, {paddingTop: insets.top}]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ChevronLeft size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Operational Plan</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.bookingInfo}>
          <Text style={styles.bookingTitle}>{detail?.service_name ?? 'Booking'}</Text>
          <Text style={styles.bookingMeta}>
            {detail?.booking_date ?? '—'}
            {detail?.booking_time ? ` · ${detail.booking_time}` : ''}
          </Text>
        </View>

        {plan?.status === 'READY' && (
          <View style={styles.readyNotice}>
            <Text style={styles.readyNoticeText}>
              Plan saat ini READY — perubahan akan menyimpannya sebagai draft review ulang.
            </Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>PLAN NOTE (internal reference)</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="Catatan internal / hasil diskusi…"
            placeholderTextColor={colors.textMuted}
            value={planNote}
            onChangeText={setPlanNote}
            multiline
          />
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>PLANNED ACTIVITIES</Text>
            <TouchableOpacity style={styles.addBtn} onPress={() => setDrafts(ds => [...ds, emptyDraft()])}>
              <Plus size={14} color={colors.primary} />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          </View>

          {drafts.length === 0 && (
            <Text style={styles.emptyText}>Belum ada aktivitas. Tap "Add" untuk menyusun rencana.</Text>
          )}

          {drafts.map((d, idx) => (
            <View key={d.key} style={styles.actCard}>
              <View style={styles.actCardHeader}>
                <Text style={styles.actIndex}>#{idx + 1}</Text>
                <TouchableOpacity onPress={() => removeDraft(d.key)}>
                  <Trash2 size={16} color={colors.danger} />
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.input}
                placeholder="Activity name (e.g. Preparation, Travel, Service)"
                placeholderTextColor={colors.textMuted}
                value={d.activity_name}
                onChangeText={v => updateDraft(d.key, 'activity_name', v)}
              />
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, {flex: 1}]}
                  placeholder="Date (YYYY-MM-DD)"
                  placeholderTextColor={colors.textMuted}
                  value={d.activity_date}
                  onChangeText={v => updateDraft(d.key, 'activity_date', v)}
                />
              </View>
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, {flex: 1}]}
                  placeholder="Start (HH:MM)"
                  placeholderTextColor={colors.textMuted}
                  value={d.start_time}
                  onChangeText={v => updateDraft(d.key, 'start_time', v)}
                />
                <TextInput
                  style={[styles.input, {flex: 1}]}
                  placeholder="End (opsional)"
                  placeholderTextColor={colors.textMuted}
                  value={d.end_time}
                  onChangeText={v => updateDraft(d.key, 'end_time', v)}
                />
              </View>
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, {flex: 1}]}
                  placeholder="Distance (km)"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  value={d.distance_km}
                  onChangeText={v => updateDraft(d.key, 'distance_km', v)}
                />
                <TextInput
                  style={[styles.input, {flex: 1}]}
                  placeholder="Travel (min)"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  value={d.estimated_travel_duration_minutes}
                  onChangeText={v => updateDraft(d.key, 'estimated_travel_duration_minutes', v)}
                />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Note (opsional)"
                placeholderTextColor={colors.textMuted}
                value={d.note}
                onChangeText={v => updateDraft(d.key, 'note', v)}
              />
            </View>
          ))}
        </View>

        <Button title="Save Plan → Review" onPress={() => void save()} loading={saving || isLoading} />
        <View style={{height: 40}} />
      </ScrollView>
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
  bookingInfo: {gap: 2},
  bookingTitle: {fontSize: fontSize.body, fontWeight: '700', color: colors.textPrimary},
  bookingMeta: {fontSize: fontSize.small, color: colors.textSecondary},
  readyNotice: {
    backgroundColor: '#fffbeb',
    borderRadius: radius.card,
    padding: spacing.md,
  },
  readyNoticeText: {fontSize: fontSize.small, color: '#92400e', lineHeight: 18},
  card: {backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.lg, gap: spacing.md},
  sectionHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  sectionLabel: {fontSize: fontSize.caption, fontWeight: '600', color: colors.textSecondary, letterSpacing: 0.5},
  noteInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    padding: spacing.md,
    fontSize: fontSize.small,
    color: colors.textPrimary,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  emptyText: {fontSize: fontSize.small, color: colors.textMuted, fontStyle: 'italic'},
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.infoBg,
  },
  addBtnText: {fontSize: fontSize.caption, fontWeight: '600', color: colors.primary},
  actCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: '#f9fafb',
  },
  actCardHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  actIndex: {fontSize: fontSize.caption, fontWeight: '700', color: colors.textMuted},
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: fontSize.small,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  row: {flexDirection: 'row', gap: spacing.sm},
});

export default OperationalPlanScreen;
