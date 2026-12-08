import React, {useCallback, useEffect, useState} from 'react';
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
import {CheckCircle, ChevronLeft, RefreshCw, TriangleAlert} from 'lucide-react-native';
import {useBookingDetail, useSmartBooking} from '@fs-management/booking';
import type {SmartBookingResult} from '@fs-management/booking';
import {colors, fontSize, radius, spacing} from '../../theme/tokens';
import Button from '../../components/ui/Button';
import type {MainStackParamList} from '../../navigation/MainNavigator';

const ISSUE_LABELS: Record<string, string> = {
  REQUIREMENT_NOT_AVAILABLE: 'Requirement not available',
  QUANTITY_MISMATCH: 'Quantity mismatch',
  SPECIAL_REQUIREMENT: 'Special requirement',
  OPERATIONAL_SCHEDULE_CONFLICT: 'Schedule conflict',
};

const SmartBookingScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<MainStackParamList, 'SmartBooking'>>();
  const {bookingId} = route.params;
  const insets = useSafeAreaInsets();

  const {detail, refresh: refreshDetail} = useBookingDetail(bookingId);
  const {runSmartBooking, isLoading} = useSmartBooking(bookingId);
  const [result, setResult] = useState<SmartBookingResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Auto-run analysis sekali jika belum ada hasil
  const autoRun = useCallback(async () => {
    if (detail?.smart_booking || result) return;
    setAnalyzing(true);
    const res = await runSmartBooking();
    setAnalyzing(false);
    if (res) {
      await refreshDetail();
    }
  }, [detail?.smart_booking, result, runSmartBooking, refreshDetail]);

  useEffect(() => {
    if (detail && !detail.smart_booking && !result) {
      void autoRun();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail?.id]);

  const issues = result?.issues ?? detail?.smart_booking?.issues ?? [];
  const warningCount = issues.filter(i => i.severity === 'warning' || i.severity === 'error').length;
  const infoCount = issues.filter(i => i.severity === 'info').length;

  const checks = [
    {label: 'Booking information received', ok: !!detail},
    {label: 'Operational requirement identified', ok: !!detail?.operational_requirement_id || issues.some(i => i.issue_type === 'REQUIREMENT_NOT_AVAILABLE') === false},
    {label: 'Activity needs identified', ok: issues.length === 0 || warningCount === 0},
    {label: 'Baseline requirement ready', ok: true},
  ];

  return (
    <View style={styles.container}>
      <View style={[styles.header, {paddingTop: insets.top}]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ChevronLeft size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Smart Booking</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => void autoRun()} disabled={analyzing || isLoading}>
          {analyzing || isLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <RefreshCw size={18} color={colors.textSecondary} />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Interpreted Requirements</Text>
            {issues.length > 0 && (
              <View style={styles.issueBadge}>
                <Text style={styles.issueBadgeText}>{issues.length} FOUND</Text>
              </View>
            )}
          </View>

          {analyzing ? (
            <View style={styles.analyzing}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.analyzingText}>Analyzing booking…</Text>
            </View>
          ) : issues.length === 0 ? (
            <View style={styles.noIssues}>
              <CheckCircle size={32} color={colors.success} />
              <Text style={styles.noIssuesTitle}>No issues detected</Text>
              <Text style={styles.noIssuesSub}>Booking looks ready for operational planning.</Text>
            </View>
          ) : (
            <View style={styles.issuesList}>
              {issues.map(issue => (
                <View key={issue.id} style={[styles.issueRow, issue.severity === 'warning' || issue.severity === 'error' ? styles.issueRowWarn : styles.issueRowInfo]}>
                  <TriangleAlert
                    size={16}
                    color={issue.severity === 'info' ? colors.info : '#b45309'}
                  />
                  <View style={{flex: 1}}>
                    <Text style={styles.issueType}>{ISSUE_LABELS[issue.issue_type] ?? issue.issue_type}</Text>
                    {issue.note ? <Text style={styles.issueNote}>{issue.note}</Text> : null}
                  </View>
                  <Text style={[styles.issueSeverity, issue.severity === 'info' && {color: colors.info}]}>
                    {issue.severity.toUpperCase()}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {(warningCount > 0 || infoCount > 0) && !analyzing && (
            <View style={styles.summaryRow}>
              {warningCount > 0 && <Text style={styles.summaryWarn}>{warningCount} warning{warningCount > 1 ? 's' : ''}</Text>}
              {infoCount > 0 && <Text style={styles.summaryInfo}>{infoCount} info</Text>}
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>READINESS CHECK</Text>
          {checks.map(c => (
            <View key={c.label} style={styles.checkRow}>
              <Text style={styles.checkLabel}>{c.label}</Text>
              <CheckCircle size={18} color={c.ok ? colors.success : colors.textMuted} />
            </View>
          ))}
        </View>

        <View style={styles.infoBanner}>
          <Text style={styles.infoText}>
            Issues dari Smart Booking bersifat informasional dan tidak memblokir proses — plan tetap bisa dibuat.
          </Text>
        </View>

        <Button
          title="Build Operational Plan"
          onPress={() => navigation.navigate('OperationalRequirement', {bookingId})}
        />
        <View style={{height: 40}} />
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
  card: {backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.lg, gap: spacing.md},
  cardHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  cardTitle: {fontSize: fontSize.body, fontWeight: '600', color: colors.textPrimary},
  issueBadge: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.infoBg},
  issueBadgeText: {fontSize: fontSize.caption, fontWeight: '600', color: colors.info},
  analyzing: {alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm},
  analyzingText: {fontSize: fontSize.small, color: colors.textSecondary},
  noIssues: {alignItems: 'center', paddingVertical: spacing.lg, gap: 4},
  noIssuesTitle: {fontSize: fontSize.body, fontWeight: '600', color: colors.textPrimary},
  noIssuesSub: {fontSize: fontSize.small, color: colors.textSecondary},
  issuesList: {gap: spacing.sm},
  issueRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: spacing.md,
    borderRadius: 10,
  },
  issueRowWarn: {backgroundColor: '#fffbeb'},
  issueRowInfo: {backgroundColor: colors.infoBg},
  issueType: {fontSize: fontSize.small, fontWeight: '600', color: colors.textPrimary},
  issueNote: {fontSize: fontSize.caption, color: colors.textSecondary, marginTop: 2},
  issueSeverity: {fontSize: fontSize.caption, fontWeight: '700', color: '#b45309'},
  summaryRow: {flexDirection: 'row', gap: spacing.md, paddingTop: spacing.xs},
  summaryWarn: {fontSize: fontSize.caption, fontWeight: '600', color: '#b45309'},
  summaryInfo: {fontSize: fontSize.caption, fontWeight: '600', color: colors.info},
  sectionLabel: {fontSize: fontSize.caption, fontWeight: '600', color: colors.textSecondary, letterSpacing: 0.5},
  checkRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6},
  checkLabel: {fontSize: fontSize.small, color: '#4b5563'},
  infoBanner: {
    backgroundColor: '#fffbeb',
    borderRadius: radius.card,
    padding: spacing.md,
  },
  infoText: {fontSize: fontSize.small, color: '#92400e', lineHeight: 18},
});

export default SmartBookingScreen;
