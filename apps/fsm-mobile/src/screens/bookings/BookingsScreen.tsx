import React, {useMemo, useState} from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useBookingList} from '@fs-management/booking';
import type {Booking, BookingListStatus} from '@fs-management/booking';
import {colors, fontSize, radius, spacing} from '../../theme/tokens';
import type {MainStackParamList} from '../../navigation/MainNavigator';

const FILTERS: {key: BookingListStatus; label: string}[] = [
  {key: 'all', label: 'All'},
  {key: 'draft', label: 'Draft'},
  {key: 'ready', label: 'Ready'},
];

const formatBookingDate = (date: string | null, time: string | null) => {
  if (!date) return 'Date TBD';
  const d = new Date(`${date}T00:00:00`);
  const dateStr = d.toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
  return time ? `${dateStr} · ${time}` : dateStr;
};

const formatDuration = (mins: number | null) => {
  if (!mins) return null;
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${mins}m`;
};

const BookingsScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const insets = useSafeAreaInsets();
  const {items, isLoading, statusFilter, refresh, setStatusFilter} = useBookingList();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(
      b =>
        b.booking_number.toLowerCase().includes(q) ||
        (b.service_name ?? '').toLowerCase().includes(q) ||
        b.customer_id.toLowerCase().includes(q),
    );
  }, [items, search]);

  const renderItem = ({item}: {item: Booking}) => {
    const isReady = item.plan_status === 'READY';
    const duration = formatDuration(item.service_duration_minutes);
    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('BookingValidation', {bookingId: item.id})}>
        <View style={styles.cardTop}>
          <View style={[styles.badge, isReady ? styles.badgeReady : styles.badgeDraft]}>
            <Text style={[styles.badgeText, isReady ? styles.badgeTextReady : styles.badgeTextDraft]}>
              {item.booking_number}
            </Text>
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.service_name ?? 'Booking'}
            </Text>
            <Text style={styles.cardMeta} numberOfLines={1}>
              {formatBookingDate(item.booking_date, item.booking_time)}
              {duration ? ` · ${duration}` : ''}
              {item.quantity ? ` · ${item.quantity} pax` : ''}
            </Text>
          </View>
          <View style={[styles.statusPill, isReady ? styles.statusPillReady : styles.statusPillDraft]}>
            <Text style={[styles.statusPillText, isReady ? styles.statusPillTextReady : styles.statusPillTextDraft]}>
              {isReady ? 'READY' : 'DRAFT'}
            </Text>
          </View>
        </View>
        <View style={styles.cardBottom}>
          <Text style={styles.cardFooter}>
            {isReady ? 'Validation done · ready for Flow 3' : 'Operational planning in progress'}
          </Text>
          <Text style={styles.cardAction}>{isReady ? 'View plan' : 'Continue →'}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, {paddingTop: insets.top + spacing.md}]}>
        <Text style={styles.headerTitle}>Bookings</Text>
        <Text style={styles.headerSubtitle}>Operational planning · {items.length} active</Text>
      </View>

      <View style={styles.searchWrap}>
        <TextInput
          style={styles.search}
          placeholder="Search booking or customer…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.filters}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterChip, statusFilter === f.key && styles.filterChipActive]}
            onPress={() => setStatusFilter(f.key)}>
            <Text style={[styles.filterText, statusFilter === f.key && styles.filterTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={() => void refresh()} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              {isLoading ? 'Loading…' : 'No bookings yet.\nConvert a pre-book to create one.'}
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.bg},
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  headerTitle: {fontSize: fontSize.title, fontWeight: '700', color: colors.surface},
  headerSubtitle: {fontSize: fontSize.small, color: '#dbeafe', marginTop: 2},
  searchWrap: {paddingHorizontal: spacing.lg, paddingTop: spacing.md},
  search: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  filters: {flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md},
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {backgroundColor: colors.primary, borderColor: colors.primary},
  filterText: {fontSize: fontSize.small, color: colors.textSecondary},
  filterTextActive: {color: colors.surface, fontWeight: '600'},
  list: {padding: spacing.lg, gap: spacing.md},
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTop: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  badge: {paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8},
  badgeReady: {backgroundColor: '#ede9fe'},
  badgeDraft: {backgroundColor: colors.neutralBg},
  badgeText: {fontSize: fontSize.small, fontWeight: '700'},
  badgeTextReady: {color: '#7c3aed'},
  badgeTextDraft: {color: '#374151'},
  cardInfo: {flex: 1, gap: 2},
  cardTitle: {fontSize: fontSize.body, fontWeight: '600', color: colors.textPrimary},
  cardMeta: {fontSize: fontSize.caption, color: colors.textSecondary},
  statusPill: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill},
  statusPillReady: {backgroundColor: colors.successBg},
  statusPillDraft: {backgroundColor: '#fef3c7'},
  statusPillText: {fontSize: fontSize.caption, fontWeight: '600'},
  statusPillTextReady: {color: colors.success},
  statusPillTextDraft: {color: '#b45309'},
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.sm,
  },
  cardFooter: {fontSize: fontSize.caption, color: colors.textSecondary},
  cardAction: {fontSize: fontSize.caption, fontWeight: '500', color: colors.primary},
  empty: {paddingVertical: spacing.xl * 2, alignItems: 'center'},
  emptyText: {fontSize: fontSize.body, color: colors.textSecondary, textAlign: 'center', lineHeight: 22},
});

export default BookingsScreen;
