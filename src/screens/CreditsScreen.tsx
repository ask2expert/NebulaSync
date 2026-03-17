import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  Alert,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import auth from '@react-native-firebase/auth';
import { MainStackParamList } from '@/types';
import { Colors, Typography, Spacing, Radii, Shadows } from '@/constants/theme';
import { CREDIT_PACKAGES, FREE_CREDITS_SECONDS, LOW_BALANCE_THRESHOLD_SECONDS } from '@/constants/creditPackages';
import { useCreditsStore } from '@/stores/creditsStore';
import { purchaseCredits } from '@/api/stripe/stripeService';
import LoadingOverlay from '@/components/common/LoadingOverlay';
import { formatDistanceToNow } from 'date-fns';

type Props = NativeStackScreenProps<MainStackParamList, 'Credits'>;

const CreditsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const user = auth().currentUser;
  const { credits, paymentHistory, isLoading, isLoadingHistory, subscribeToCredits, unsubscribeCredits, loadPaymentHistory } = useCreditsStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const [expandedPaymentId, setExpandedPaymentId] = useState<string | null>(null);
  const gaugeAnim = new Animated.Value(0);

  useEffect(() => {
    if (!user) return;
    subscribeToCredits(user.uid);
    loadPaymentHistory(user.uid);
    return () => unsubscribeCredits();
  }, [user, subscribeToCredits, unsubscribeCredits, loadPaymentHistory]);

  // Animate gauge on mount
  useEffect(() => {
    Animated.spring(gaugeAnim, {
      toValue: 1,
      useNativeDriver: false,
    }).start();
  }, []);

  const minutesRemaining = Math.floor(credits.balanceSeconds / 60);
  const totalMinutesPurchased = Math.floor(credits.totalPurchasedSeconds / 60);
  const totalMinutesUsed = Math.floor(credits.totalUsedSeconds / 60);
  const percentUsed = totalMinutesPurchased > 0 ? (credits.totalUsedSeconds / credits.totalPurchasedSeconds) * 100 : 0;
  const isLowBalance = credits.balanceSeconds < LOW_BALANCE_THRESHOLD_SECONDS;

  const handlePurchase = (pkg: typeof CREDIT_PACKAGES[0]) => {
    Alert.alert(
      'Confirm Purchase',
      `Purchase ${pkg.minutes} minutes for $${pkg.priceUsd.toFixed(2)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Purchase',
          onPress: async () => {
            setIsProcessing(true);
            try {
              if (!user) throw new Error('Not authenticated');
              await purchaseCredits(pkg, user.uid);
            } catch (err: unknown) {
              Alert.alert('Error', (err as { message?: string }).message || 'Purchase failed. Please try again.');
            } finally {
              setIsProcessing(false);
            }
          },
        },
      ],
    );
  };

  if (!user) {
    return (
      <SafeAreaView style={[styles.container, { paddingTop: insets.top }]}>
        <Text style={styles.errorText}>Not authenticated</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { paddingTop: insets.top }]}>
      <LoadingOverlay visible={isProcessing} message="Processing purchase..." />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Credits & Minutes</Text>
          <View style={styles.placeholderIcon} />
        </View>

        {/* Low Balance Warning */}
        {isLowBalance && (
          <LinearGradient
            colors={[Colors.warning, 'rgba(255, 152, 0, 0.3)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.warningBanner}
          >
            <Icon name="alert-circle" size={20} color={Colors.warning} />
            <Text style={styles.warningText}>
              You have less than 5 minutes remaining. Top up your credits to continue.
            </Text>
          </LinearGradient>
        )}

        {/* Balance Gauge */}
        {isLoading ? (
          <View style={styles.gaugeLoadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <View style={styles.gaugeContainer}>
            <View style={styles.gaugeCircle}>
              <LinearGradient
                colors={[Colors.primaryLight, Colors.primary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gaugeGradient}
              >
                <View style={styles.gaugeInner}>
                  <Text style={styles.gaugeMinutes}>{minutesRemaining}</Text>
                  <Text style={styles.gaugeLabel}>minutes</Text>
                </View>
              </LinearGradient>
              {/* Percentage arc indicator (visual only) */}
              <View style={[styles.gaugeArc, { width: `${Math.min(percentUsed, 100)}%` }]} />
            </View>
            <View style={styles.gaugeStats}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{totalMinutesPurchased}</Text>
                <Text style={styles.statLabel}>Total Purchased</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{totalMinutesUsed}</Text>
                <Text style={styles.statLabel}>Minutes Used</Text>
              </View>
            </View>
          </View>
        )}

        {/* Credit Packages */}
        <View style={styles.packagesSection}>
          <Text style={styles.sectionTitle}>Choose a Package</Text>
          <View style={styles.packagesGrid}>
            {CREDIT_PACKAGES.map((pkg) => (
              <TouchableOpacity
                key={pkg.id}
                style={[styles.packageCard, { borderColor: pkg.color }]}
                onPress={() => handlePurchase(pkg)}
              >
                <LinearGradient
                  colors={[pkg.color, `${pkg.color}99`]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.packageGradient}
                >
                  {pkg.badge && <Text style={styles.packageBadge}>{pkg.badge}</Text>}
                  <Text style={styles.packageLabel}>{pkg.label}</Text>
                  <Text style={styles.packageMinutes}>{pkg.minutes}m</Text>
                  <Text style={styles.packagePrice}>${pkg.priceUsd.toFixed(2)}</Text>
                  <View style={styles.packageButtonPlaceholder} />
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Payment History */}
        <View style={styles.historySection}>
          <Text style={styles.sectionTitle}>Payment History</Text>
          {isLoadingHistory ? (
            <ActivityIndicator size="small" color={Colors.primary} style={styles.historyLoader} />
          ) : paymentHistory.length === 0 ? (
            <Text style={styles.emptyHistoryText}>No payments yet</Text>
          ) : (
            <View style={styles.historyList}>
              {paymentHistory.map((payment) => (
                <TouchableOpacity
                  key={payment.id}
                  style={[styles.historyItem, expandedPaymentId === payment.id && styles.historyItemExpanded]}
                  onPress={() => setExpandedPaymentId(expandedPaymentId === payment.id ? null : payment.id)}
                >
                  <View style={styles.historyItemHeader}>
                    <View style={styles.historyItemLeft}>
                      <View style={[styles.historyStatusBadge, { backgroundColor: payment.status === 'completed' ? Colors.success : Colors.warning }]}>
                        <Icon
                          name={payment.status === 'completed' ? 'check' : 'clock'}
                          size={14}
                          color={Colors.textPrimary}
                        />
                      </View>
                      <View style={styles.historyItemInfo}>
                        <Text style={styles.historyItemLabel}>{payment.packageLabel}</Text>
                        <Text style={styles.historyItemDate}>
                          {formatDistanceToNow(new Date(payment.createdAt), { addSuffix: true })}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.historyItemAmount}>+{Math.floor(payment.creditsAdded / 60)}m</Text>
                  </View>
                  {expandedPaymentId === payment.id && (
                    <View style={styles.historyItemDetails}>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Amount:</Text>
                        <Text style={styles.detailValue}>${payment.amountUsd.toFixed(2)}</Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Status:</Text>
                        <Text style={[styles.detailValue, { color: payment.status === 'completed' ? Colors.success : Colors.warning }]}>
                          {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                        </Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Session ID:</Text>
                        <Text style={[styles.detailValue, styles.sessionIdText]}>{payment.stripeSessionId.slice(0, 12)}...</Text>
                      </View>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Footer note */}
        <View style={styles.footerNote}>
          <Icon name="info" size={16} color={Colors.textSecondary} />
          <Text style={styles.footerNoteText}>
            Note for iOS users: Purchases are processed through our secure web checkout.
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgDark,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.base,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: Spacing.lg,
  },
  backButton: {
    padding: Spacing.sm,
    marginLeft: -Spacing.sm,
  },
  headerTitle: {
    fontSize: Typography['2xl'],
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
  },
  placeholderIcon: {
    width: 32,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.base,
    borderRadius: Radii.lg,
    marginVertical: Spacing.base,
  },
  warningText: {
    flex: 1,
    marginLeft: Spacing.md,
    fontSize: Typography.sm,
    color: Colors.textPrimary,
    fontWeight: Typography.semibold,
  },
  gaugeContainer: {
    alignItems: 'center',
    marginVertical: Spacing.xl,
  },
  gaugeLoadingContainer: {
    height: 280,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gaugeCircle: {
    width: 240,
    height: 240,
    borderRadius: 120,
    marginBottom: Spacing.xl,
    ...Shadows.lg,
  },
  gaugeGradient: {
    flex: 1,
    borderRadius: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gaugeInner: {
    alignItems: 'center',
  },
  gaugeMinutes: {
    fontSize: Typography['4xl'],
    fontWeight: Typography.extrabold,
    color: Colors.textPrimary,
  },
  gaugeLabel: {
    fontSize: Typography.base,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  gaugeArc: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 4,
    backgroundColor: Colors.callGreen,
    borderBottomLeftRadius: Radii.full,
    borderBottomRightRadius: Radii.full,
  },
  gaugeStats: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-around',
    paddingHorizontal: Spacing.lg,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: Typography.xl,
    fontWeight: Typography.bold,
    color: Colors.primary,
  },
  statLabel: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.lg,
  },
  packagesSection: {
    marginVertical: Spacing.xl,
  },
  sectionTitle: {
    fontSize: Typography.lg,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.base,
  },
  packagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  packageCard: {
    width: '48%',
    marginBottom: Spacing.base,
    borderRadius: Radii.lg,
    borderWidth: 2,
    overflow: 'hidden',
    ...Shadows.md,
  },
  packageGradient: {
    padding: Spacing.md,
    alignItems: 'center',
  },
  packageBadge: {
    fontSize: Typography.xs,
    fontWeight: Typography.semibold,
    color: Colors.textPrimary,
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radii.full,
    marginBottom: Spacing.sm,
  },
  packageLabel: {
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
    color: Colors.textPrimary,
  },
  packageMinutes: {
    fontSize: Typography.xl,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
    marginVertical: Spacing.sm,
  },
  packagePrice: {
    fontSize: Typography.lg,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  packageButtonPlaceholder: {
    width: '100%',
    height: 32,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: Radii.md,
  },
  historySection: {
    marginVertical: Spacing.xl,
  },
  historyLoader: {
    marginVertical: Spacing.lg,
  },
  emptyHistoryText: {
    fontSize: Typography.base,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingVertical: Spacing.xl,
  },
  historyList: {
    gap: Spacing.sm,
  },
  historyItem: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.lg,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  historyItemExpanded: {
    borderColor: Colors.primary,
    backgroundColor: Colors.bgSurface,
  },
  historyItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyStatusBadge: {
    width: 32,
    height: 32,
    borderRadius: Radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  historyItemInfo: {
    flex: 1,
  },
  historyItemLabel: {
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
    color: Colors.textPrimary,
  },
  historyItemDate: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  historyItemAmount: {
    fontSize: Typography.base,
    fontWeight: Typography.semibold,
    color: Colors.success,
  },
  historyItemDetails: {
    marginTop: Spacing.base,
    paddingTop: Spacing.base,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: Spacing.sm,
  },
  detailLabel: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
  },
  detailValue: {
    fontSize: Typography.sm,
    color: Colors.textPrimary,
    fontWeight: Typography.semibold,
  },
  sessionIdText: {
    fontFamily: 'monospace',
    fontSize: Typography.xs,
  },
  footerNote: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderRadius: Radii.lg,
    padding: Spacing.base,
    marginVertical: Spacing.xl,
    alignItems: 'flex-start',
  },
  footerNoteText: {
    flex: 1,
    marginLeft: Spacing.md,
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  errorText: {
    fontSize: Typography.base,
    color: Colors.error,
    textAlign: 'center',
    marginTop: Spacing.xl,
  },
});

export default CreditsScreen;
