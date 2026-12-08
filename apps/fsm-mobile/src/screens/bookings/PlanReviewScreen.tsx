import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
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
import {ChevronLeft, Info, RefreshCw} from 'lucide-react-native';
import {useBookingDetail, usePlan, useValidations} from '@fs-management/booking';
import {colors, fontSize, radius, spacing} from '../../theme/tokens';
import Button from '../../components/ui/Button';
import type {MainStackParamList} from '../../navigation/MainNavigator';

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}) + ' ' +
    d.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'});
};

const PlanReviewScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<MainStackParamList, 'PlanReview'>>();
  const {bookingId} = route.params;
  const insets = useSafeAreaInsets();

  const {detail, refresh: refreshDetail} = useBookingDetail(bookingId);
  const {plan, isLoading, validatePlan, markReady, refresh: refreshPlan} = usePlan(bookingId);
  const {items: validations, refresh: refreshValidations} = useValidations(bookingId);
  const [validating, setValidating] = useState(false);
  const [markingReady, setMarkingReady] = useState(false);

  const latest = plan?.latest_validation ?? null;
  const isReady = plan?.status === 'READY';

  const runValidation = async () => {
    setValidating(true);
    const res = await validatePlan({});
    setValidating(false);
    if (res) {
      await Promise.all([refreshPlan(), refreshValidations(), refreshDetail()]);
    }
  };

  const confirmReady = () => {
    Alert.alert(
      'Mark Plan as READY?',
      'READY adalah keputusan operasional — tidak otomatis dari validation. Plan tetap bisa diubah setelah READY.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Mark READY',
          onPress: () => {
            void (async () => {
              setMarkingReady(true);
              const res = await markReady();
              setMarkingReady(false);
              if (res) {
                await Promise.all([refreshPlan(), refreshDetail()]);
                navigation.navigate('PlanReady', {bookingId});
              }
            })();
          },
        },
      ],
    );
  };

  const statusColor = latest?.validation_status === 'PASS' ? colors.success : latest?.validation_status === 'WARNING' ? colors.warning : colors.textMuted;
  const statusBg = latest?.validation_status === 'PASS' ? colors.successBg : latest?.validation_status === 'WARNING' ? colors.warningBg : colors.neutralBg;

  return (
    <View style={styles.container}>
      <View style={[styles.header, {paddingTop: insets.top}]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ChevronLeft size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Plan Review</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {isLoading && !plan ? (
          <ActivityIndicator size="large" color={colors.primary} style={{marginTop: spacing.xl}} />
        ) : !plan ? (
          <View style={styles.card}>
            <Text style={styles.emptyText}>Belum ada operational plan. Buat plan dulu.</Text>
            <Button
              title="Create Plan"
              onPress={() => navigation.navigate('OperationalPlan', {bookingId})}
            />
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Current Validation</Text>
                {latest ? (
                  <View style={[styles.statusPill, {backgroundColor: statusBg}]}>
                    <Text style={[styles.statusPillText, {color: statusColor}]}>{latest.validation_status}</Text>
                  </View>
                ) : (
                  <View style={[styles.statusPill, {backgroundColor: colors.neutralBg}]}>
                    <Text style={[styles.statusPillText, {color: colors.textMuted}]}>NOT RUN</Text>
                  </View>
                )}
              </View>
              {latest ? (
                <>
                  <Text style={styles.validationNote}>{latest.note ?? 'No findings.'}</Text>
                  <Text style={styles.validationMeta}>
                    {formatDateTime(latest.validated_at)}
                    {plan.validation_outdated ? ' · outdated (plan changed)' : ''}
                  </Text>
                </>
              ) : (
                <Text style={styles.validationNote}>Validation belum dijalankan — opsional, plan tetap bisa disimpan & READY.</Text>
              )}
              <TouchableOpacity style={styles.validateBtn} onPress={() => void runValidation()} disabled={validating}>
                {validating ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <>
                    <RefreshCw size={16} color={colors.primary} />
                    <Text style={styles.validateBtnText}>{latest ? 'Re-validate' : 'Run Validation'}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Plan Summary</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Planned activities</Text>
                <Text style={styles.summaryValue}>{plan.activities.length}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Plan status</Text>
                <Text style={[styles.summaryValue, isReady && {color: colors.success}]}>{plan.status}</Text>
              </View>
              {plan.activities.slice(0, 5).map(a => (
                <View key={a.id} style={styles.actRow}>
                  <Text style={styles.actName} numberOfLines={1}>{a.activity_name}</Text>
                  <Text style={styles.actMeta}>{a.activity_date} {a.start_time}{a.end_time ? `–${a.end_time}` : ''}</Text>
                </View>
              ))}
              {plan.activities.length > 5 && (
                <Text style={styles.moreText}>+{plan.activities.length - 5} more</Text>
              )}
            </View>

            {validations.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Validation History</Text>
                {validations.map(v => (
                  <View key={v.id} style={styles.historyRow}>
                    <Text style={styles.historyDate}>{formatDateTime(v.validated_at)}</Text>
                    <View style={[styles.statusPill, {backgroundColor: v.validation_status === 'PASS' ? colors.successBg : colors.warningBg}]}>
                      <Text style={[styles.statusPillText, {color: v.validation_status === 'PASS' ? colors.success : colors.warning}]}>
                        {v.validation_status}
                      </Text>
                    </View>
                  </View>
                ))}
                <Text style={styles.historyNote}>History tidak dihapus — hasil lama tetap tersimpan.</Text>
              </View>
            )}

            <View style={styles.infoBanner}>
              <Info size={18} color="#b45309" />
              <Text style={styles.infoText}>
                WARNING tidak memblokir penyimpimpanan. Plan tetap bisa disimpan & dianggap READY berdasarkan keputusan operasional.
              </Text>
            </View>

            <View style={styles.actions}>
              <Button
                title="Adjust Plan"
                variant="secondary"
                onPress={() => navigation.navigate('OperationalPlan', {bookingId})}
              />
              {!isReady && (
                <Button
                  title="Mark as READY"
                  onPress={confirmReady}
                  loading={markingReady}
                />
              )}
              {isReady && (
                <Button
                  title="View READY Plan"
                  onPress={() => navigation.navigate('PlanReady', {bookingId})}
                />
              )}
            </View>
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
  card: {backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.lg, gap: spacing.sm},
  cardHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  cardTitle: {fontSize: fontSize.body, fontWeight: '600', color: colors.textPrimary},
  statusPill: {paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill},
  statusPillText: {fontSize: fontSize.caption, fontWeight: '600'},
  validationNote: {fontSize: fontSize.small, color: colors.textSecondary, lineHeight: 20},
  validationMeta: {fontSize: fontSize.caption, color: colors.textMuted},
  validateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  validateBtnText: {fontSize: fontSize.small, fontWeight: '600', color: colors.primary},
  summaryRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  summaryLabel: {fontSize: fontSize.small, color: colors.textSecondary},
  summaryValue: {fontSize: fontSize.small, fontWeight: '600', color: colors.textPrimary},
  actRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  actName: {fontSize: fontSize.small, fontWeight: '500', color: colors.textPrimary, flex: 1},
  actMeta: {fontSize: fontSize.caption, color: colors.textSecondary},
  moreText: {fontSize: fontSize.caption, color: colors.textMuted, fontStyle: 'italic'},
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  historyDate: {fontSize: fontSize.small, color: '#4b5563'},
  historyNote: {fontSize: fontSize.caption, color: colors.textMuted, marginTop: spacing.xs},
  infoBanner: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#fffbeb',
    borderRadius: radius.card,
    padding: spacing.md,
    alignItems: 'flex-start',
  },
  infoText: {flex: 1, fontSize: fontSize.small, color: '#92400e', lineHeight: 18},
  actions: {gap: spacing.sm},
  emptyText: {fontSize: fontSize.small, color: colors.textSecondary, textAlign: 'center'},
});

export default PlanReviewScreen;
