import React from 'react';
import {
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
import {CheckCircle, ChevronLeft, Info} from 'lucide-react-native';
import {useBookingDetail, usePlan} from '@fs-management/booking';
import {colors, fontSize, radius, spacing} from '../../theme/tokens';
import Button from '../../components/ui/Button';
import type {MainStackParamList} from '../../navigation/MainNavigator';

const formatDate = (iso: string | null) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
};

const PlanReadyScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<MainStackParamList, 'PlanReady'>>();
  const {bookingId} = route.params;
  const insets = useSafeAreaInsets();

  const {detail} = useBookingDetail(bookingId);
  const {plan, reopen, isLoading} = usePlan(bookingId);

  const peakStaff = plan
    ? Math.max(0, ...plan.activities.map(a => a.organization_user_ids.length))
    : 0;
  const latestValidation = plan?.latest_validation ?? null;

  const handleFlow3 = () => {
    Alert.alert('Flow 3 — Equipment', 'Equipment allocation (Flow 3) akan tersedia segera.');
  };

  const handleReopen = () => {
    Alert.alert(
      'Edit Plan?',
      'Plan akan kembali ke DRAFT dan perlu review ulang sebelum READY lagi.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Edit Plan',
          onPress: () => {
            void (async () => {
              await reopen();
              navigation.navigate('OperationalPlan', {bookingId});
            })();
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, {paddingTop: insets.top}]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ChevronLeft size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Operational Plan</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <CheckCircle size={36} color={colors.success} />
          </View>
          <Text style={styles.heroTitle}>Plan READY</Text>
          <Text style={styles.heroSub}>
            Operational Plan ditandai siap. READY adalah keputusan operasional — bukan otomatis dari Validation.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {detail?.service_name ?? 'Booking'}
            </Text>
            <View style={styles.readyPill}>
              <Text style={styles.readyPillText}>READY</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Event date</Text>
            <Text style={styles.summaryValue}>{formatDate(detail?.booking_date ?? null)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Planned activities</Text>
            <Text style={styles.summaryValue}>{plan?.activities.length ?? 0} activities</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Peak staff</Text>
            <Text style={styles.summaryValue}>{peakStaff} people</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Last validation</Text>
            <Text style={[styles.summaryValue, latestValidation?.validation_status === 'WARNING' && {color: colors.warning}]}>
              {latestValidation ? `${latestValidation.validation_status}` : 'Not run'}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Marked ready</Text>
            <Text style={styles.summaryValue}>
              {plan?.ready_at ? formatDate(plan.ready_at) : '—'}
            </Text>
          </View>
        </View>

        <View style={styles.infoBanner}>
          <Info size={18} color="#b45309" />
          <Text style={styles.infoText}>
            Plan tetap bisa diubah kapan saja jika booking/requirement berubah — akan kembali ke Review sebelum READY lagi.
          </Text>
        </View>

        <View style={styles.actions}>
          <Button
            title="Continue to Equipment — Flow 3"
            onPress={handleFlow3}
          />
          <Button
            title="Edit Plan"
            variant="secondary"
            onPress={handleReopen}
            loading={isLoading}
          />
        </View>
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
  content: {padding: spacing.lg, gap: spacing.lg, alignItems: 'center'},
  hero: {alignItems: 'center', gap: spacing.sm, paddingTop: spacing.md},
  heroIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {fontSize: fontSize.title, fontWeight: '700', color: colors.textPrimary},
  heroSub: {fontSize: fontSize.small, color: colors.textSecondary, textAlign: 'center', maxWidth: 280, lineHeight: 20},
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  cardTitle: {fontSize: fontSize.body, fontWeight: '600', color: colors.textPrimary, flex: 1},
  readyPill: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.successBg},
  readyPillText: {fontSize: fontSize.caption, fontWeight: '600', color: colors.success},
  divider: {height: 1, backgroundColor: colors.borderLight},
  summaryRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  summaryLabel: {fontSize: fontSize.small, color: colors.textSecondary},
  summaryValue: {fontSize: fontSize.small, fontWeight: '600', color: colors.textPrimary},
  infoBanner: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#fffbeb',
    borderRadius: radius.card,
    padding: spacing.md,
    alignItems: 'flex-start',
    width: '100%',
  },
  infoText: {flex: 1, fontSize: fontSize.small, color: '#92400e', lineHeight: 18},
  actions: {width: '100%', gap: spacing.sm},
});

export default PlanReadyScreen;
