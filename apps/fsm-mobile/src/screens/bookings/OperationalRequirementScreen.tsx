import React, {useMemo} from 'react';
import {
  ActivityIndicator,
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
import {ArrowRight, ChevronLeft} from 'lucide-react-native';
import {useBookingDetail, useOperationalRequirements, useUpdateBooking} from '@fs-management/booking';
import {colors, fontSize, radius, spacing} from '../../theme/tokens';
import Button from '../../components/ui/Button';
import type {MainStackParamList} from '../../navigation/MainNavigator';

const formatMinutes = (mins: number | null) => {
  if (!mins) return '—';
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${mins} min`;
};

const OperationalRequirementScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<MainStackParamList, 'OperationalRequirement'>>();
  const {bookingId} = route.params;
  const insets = useSafeAreaInsets();

  const {detail, refresh: refreshDetail} = useBookingDetail(bookingId);
  const {items: requirements, isLoading: reqLoading} = useOperationalRequirements();
  const {updateBooking, isLoading: isAssigning} = useUpdateBooking(bookingId);

  const assigned = useMemo(
    () => requirements.find(r => r.id === detail?.operational_requirement_id) ?? null,
    [requirements, detail?.operational_requirement_id],
  );

  const assignRequirement = async (reqId: string) => {
    const res = await updateBooking({operational_requirement_id: reqId});
    if (res) await refreshDetail();
  };

  const maxPersonnel = useMemo(() => {
    if (!assigned) return null;
    return Math.max(0, ...assigned.activities.map(a => a.minimum_personnel ?? 0));
  }, [assigned]);

  return (
    <View style={styles.container}>
      <View style={[styles.header, {paddingTop: insets.top}]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ChevronLeft size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Operational Requirement</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.baselineBanner}>
          <Text style={styles.baselineTitle}>Baseline — bukan jadwal aktual</Text>
          <Text style={styles.baselineSub}>
            Requirement menjawab "apa minimum yang perlu diperhatikan", bukan kapan tepatnya.
          </Text>
        </View>

        {reqLoading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{marginTop: spacing.xl}} />
        ) : !assigned ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pilih Operational Requirement</Text>
            <Text style={styles.cardSub}>Booking ini belum punya requirement — pilih baseline yang sesuai.</Text>
            {requirements.length === 0 ? (
              <Text style={styles.emptyText}>Belum ada operational requirement. Buat dulu via API.</Text>
            ) : (
              requirements.filter(r => r.is_active).map(r => (
                <TouchableOpacity
                  key={r.id}
                  style={styles.reqOption}
                  disabled={isAssigning}
                  onPress={() => void assignRequirement(r.id)}>
                  <View style={{flex: 1}}>
                    <Text style={styles.reqOptionName}>{r.name}</Text>
                    <Text style={styles.reqOptionMeta}>{r.activities.length} activity requirements</Text>
                  </View>
                  <ArrowRight size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ))
            )}
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <View style={styles.reqHeader}>
                <View style={{flex: 1}}>
                  <Text style={styles.reqName}>{assigned.name}</Text>
                  {assigned.note ? <Text style={styles.reqNote}>{assigned.note}</Text> : null}
                </View>
                <TouchableOpacity onPress={() => void refreshDetail()}>
                  <Text style={styles.changeLink}>Ganti</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.sectionLabel}>ACTIVITY REQUIREMENTS</Text>
              {assigned.activities.length === 0 ? (
                <Text style={styles.emptyText}>Requirement ini belum punya activity requirements.</Text>
              ) : (
                assigned.activities.map(a => (
                  <View key={a.id} style={styles.actCard}>
                    <View style={styles.actHeader}>
                      <Text style={styles.actName}>{a.activity_name}</Text>
                      {a.completion_deadline_offset_days != null && (
                        <View style={styles.deadlineBadge}>
                          <Text style={styles.deadlineBadgeText}>H-{a.completion_deadline_offset_days} deadline</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.actStats}>
                      <View style={styles.actStat}>
                        <Text style={styles.actStatLabel}>MIN DURATION</Text>
                        <Text style={styles.actStatValue}>{formatMinutes(a.minimum_duration_minutes)}</Text>
                      </View>
                      <View style={styles.actStat}>
                        <Text style={styles.actStatLabel}>LATEST</Text>
                        <Text style={styles.actStatValue}>
                          {a.completion_deadline_offset_days != null ? `H-${a.completion_deadline_offset_days}` : '—'}
                        </Text>
                      </View>
                      <View style={styles.actStat}>
                        <Text style={styles.actStatLabel}>MIN STAFF</Text>
                        <Text style={styles.actStatValue}>{a.minimum_personnel ?? '—'}</Text>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionLabel}>REQUIREMENT SUMMARY</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total min. staff peak</Text>
                <Text style={styles.summaryValue}>{maxPersonnel ? `${maxPersonnel} people` : '—'}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Activity requirements</Text>
                <Text style={styles.summaryValue}>{assigned.activities.length}</Text>
              </View>
            </View>

            <Button
              title="Plan Activities →"
              onPress={() => navigation.navigate('OperationalPlan', {bookingId})}
            />
            <View style={{height: 20}} />
          </>
        )}
      </ScrollView>
    </View>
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
  baselineBanner: {
    backgroundColor: colors.infoBg,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: 2,
  },
  baselineTitle: {fontSize: fontSize.small, fontWeight: '600', color: '#1e40af'},
  baselineSub: {fontSize: fontSize.caption, color: colors.primary},
  card: {backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.lg, gap: spacing.md},
  cardTitle: {fontSize: fontSize.body, fontWeight: '600', color: colors.textPrimary},
  cardSub: {fontSize: fontSize.small, color: colors.textSecondary},
  emptyText: {fontSize: fontSize.small, color: colors.textMuted, fontStyle: 'italic'},
  reqOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 10,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reqOptionName: {fontSize: fontSize.body, fontWeight: '600', color: colors.textPrimary},
  reqOptionMeta: {fontSize: fontSize.caption, color: colors.textSecondary},
  reqHeader: {flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm},
  reqName: {fontSize: fontSize.body, fontWeight: '700', color: colors.textPrimary},
  reqNote: {fontSize: fontSize.small, color: colors.textSecondary, marginTop: 2},
  changeLink: {fontSize: fontSize.small, fontWeight: '600', color: colors.primary},
  sectionLabel: {fontSize: fontSize.caption, fontWeight: '600', color: colors.textSecondary, letterSpacing: 0.5},
  actCard: {
    padding: spacing.md,
    borderRadius: 10,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  actHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  actName: {fontSize: fontSize.body, fontWeight: '600', color: colors.textPrimary},
  deadlineBadge: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: '#ede9fe'},
  deadlineBadgeText: {fontSize: fontSize.caption, fontWeight: '600', color: '#7c3aed'},
  actStats: {flexDirection: 'row', gap: spacing.md},
  actStat: {flex: 1, gap: 1},
  actStatLabel: {fontSize: 10, color: colors.textMuted},
  actStatValue: {fontSize: fontSize.small, fontWeight: '600', color: colors.textPrimary},
  summaryRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  summaryLabel: {fontSize: fontSize.small, color: colors.textSecondary},
  summaryValue: {fontSize: fontSize.small, fontWeight: '600', color: colors.textPrimary},
});

export default OperationalRequirementScreen;
