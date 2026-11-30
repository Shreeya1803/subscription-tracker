import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthField, ErrorNote } from '@/components/AuthUI';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { PrimaryButton } from '@/components/SubscriptionUI';
import { useAuth } from '@/context/AuthContext';
import { useColors } from '@/hooks/useColors';
import { findCurrency } from '@/lib/currencies';

/** Profile: edit the display name, see the account email and currency, change the password. */
export default function ProfileScreen() {
  const colors = useColors();
  const { user, updateProfile, changePassword } = useAuth();

  // ----- name -----
  const [name, setName] = useState(user?.displayName ?? '');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState('');
  const [nameSaved, setNameSaved] = useState(false);
  const trimmed = name.trim();
  const nameChanged = trimmed !== (user?.displayName ?? '');

  const saveName = async () => {
    if (!trimmed) return setNameError('Please enter your name.');
    if (trimmed.length > 100) return setNameError('Your name can be at most 100 characters.');
    Keyboard.dismiss();
    setSavingName(true);
    setNameError('');
    try {
      await updateProfile({ displayName: trimmed });
      setNameSaved(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setNameError(e?.message ?? 'Could not save your name. Please try again.');
    } finally {
      setSavingName(false);
    }
  };

  // ----- password -----
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaved, setPasswordSaved] = useState(false);

  const savePassword = async () => {
    if (!current) return setPasswordError('Enter your current password.');
    if (next.length < 8) return setPasswordError('Your new password must be at least 8 characters.');
    if (next !== confirm) return setPasswordError('The new passwords do not match.');
    Keyboard.dismiss();
    setSavingPassword(true);
    setPasswordError('');
    try {
      await changePassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      setPasswordSaved(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setPasswordError(e?.message ?? 'Could not change your password. Please try again.');
    } finally {
      setSavingPassword(false);
    }
  };

  const currency = user?.defaultCurrency ?? 'USD';
  const currencyName = findCurrency(currency)?.name;

  return (
    <KeyboardAwareScrollViewCompat
      bottomOffset={24}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: colors.foreground }]}>Profile</Text>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close" hitSlop={8} style={styles.closeButton}>
          <Feather name="x" size={21} color={colors.foreground} />
        </Pressable>
      </View>

      {/* Account details */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <AuthField
          label="Name"
          value={name}
          onChangeText={(t) => {
            setName(t);
            setNameSaved(false);
            setNameError('');
          }}
          autoCapitalize="words"
          autoComplete="name"
          maxLength={100}
          returnKeyType="done"
          onSubmitEditing={() => nameChanged && void saveName()}
        />
        <ErrorNote message={nameError} />
        {nameSaved && !nameChanged ? <Saved text="Name saved." /> : null}
        <PrimaryButton label={savingName ? 'Saving…' : 'Save name'} onPress={() => void saveName()} disabled={!nameChanged || savingName} />

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <ReadOnly label="Email" value={user?.email ?? ''} icon="mail" />
        <ReadOnly
          label="Default currency"
          value={currencyName ? `${currency} · ${currencyName}` : currency}
          icon="dollar-sign"
          note="Used for new subscriptions and your totals. Each subscription keeps its own currency."
        />
      </View>

      {/* Change password */}
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Change password</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <AuthField
          label="Current password"
          value={current}
          onChangeText={(t) => {
            setCurrent(t);
            setPasswordSaved(false);
          }}
          secureTextEntry
          autoComplete="current-password"
        />
        <AuthField label="New password (8+ characters)" value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" />
        <AuthField
          label="Confirm new password"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
          autoComplete="new-password"
          returnKeyType="done"
          onSubmitEditing={() => void savePassword()}
        />
        <ErrorNote message={passwordError} />
        {passwordSaved ? <Saved text="Password changed." /> : null}
        <PrimaryButton
          label={savingPassword ? 'Changing…' : 'Change password'}
          icon="lock"
          onPress={() => void savePassword()}
          disabled={savingPassword || !current || !next || !confirm}
        />
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

function ReadOnly({ label, value, icon, note }: { label: string; value: string; icon: keyof typeof Feather.glyphMap; note?: string }) {
  const colors = useColors();
  return (
    <View style={styles.readOnly} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={[styles.readOnlyIcon, { backgroundColor: colors.secondary }]}>
        <Feather name={icon} size={16} color={colors.secondaryForeground} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.readOnlyLabel, { color: colors.mutedForeground }]}>{label}</Text>
        <Text style={[styles.readOnlyValue, { color: colors.foreground }]} numberOfLines={1}>
          {value}
        </Text>
        {note ? <Text style={[styles.note, { color: colors.mutedForeground }]}>{note}</Text> : null}
      </View>
    </View>
  );
}

function Saved({ text }: { text: string }) {
  const colors = useColors();
  return (
    <View style={[styles.saved, { backgroundColor: colors.successSoft }]}>
      <Feather name="check-circle" size={16} color={colors.success} />
      <Text style={[styles.savedText, { color: colors.secondaryForeground }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 48, gap: 14 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 24, letterSpacing: -0.5 },
  closeButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16, marginTop: 8 },
  card: { borderRadius: 20, borderWidth: 1, padding: 15, gap: 14 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 2 },
  readOnly: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  readOnlyIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  readOnlyLabel: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  readOnlyValue: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  note: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16, marginTop: 2 },
  saved: { borderRadius: 14, padding: 11, flexDirection: 'row', alignItems: 'center', gap: 8 },
  savedText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
});
