import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import type { DrawerNavigationProp } from '@react-navigation/drawer';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import { AppScreen } from '../components/AppScreen';
import { AurvaToggle } from '../components/AurvaToggle';
import { ListRow } from '../components/ListRow';
import { SectionHeader } from '../components/SectionHeader';
import { TopBar } from '../components/TopBar';
import { navigateFromDrawer } from '../navigation/navigateFromDrawer';
import type { DrawerParamList } from '../navigation/types';
import { clearAllLocalAppState } from '../services/clearLocalAppState';
import { runAurvaFullSync } from '../services/aurvaClientSync';
import { getExpoPublicApiBase } from '../config/publicEnv';
import { useAppStore } from '../stores/useAppStore';
import { colors } from '../theme/colors';

function mockRow(title: string, subtitle?: string) {
  Alert.alert(title, subtitle ?? 'This section is a Phase 1 placeholder.');
}

export function SettingsScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const navBase = useNavigation<NavigationProp<ParamListBase>>();
  const [syncBusy, setSyncBusy] = useState(false);
  const settings = useAppStore((s) => s.settings);
  const patchSettings = useAppStore((s) => s.patchSettings);
  const authUser = useAppStore((s) => s.authUser);
  const aurvaJwt = useAppStore((s) => s.aurvaJwt);
  const logOut = useAppStore((s) => s.logOut);
  const canCloudSync = !!getExpoPublicApiBase() && !!aurvaJwt;

  const confirmLogOut = () => {
    Alert.alert('Log out', 'You will need to sign in again to use Aurva.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => logOut() },
    ]);
  };

  const confirmClearLocal = () => {
    Alert.alert(
      'Clear local app data',
      'This removes saved sign-in and all local Aurva data on this device (chat, people, recordings in local storage). Nothing is sent to the server. You will return to the public landing / sign-in flow.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await clearAllLocalAppState();
              } catch (e) {
                Alert.alert('Clear failed', e instanceof Error ? e.message : 'Unknown error');
              }
            })();
          },
        },
      ],
    );
  };

  const onGoogleWorkspacePlanned = () => {
    Alert.alert(
      'Google Workspace',
      'Drive, Calendar, Tasks, and Docs integration is planned but not enabled in this prototype build. See docs/GOOGLE-INTEGRATION-PLAN.md in the repository.',
    );
  };

  return (
    <AppScreen>
      <TopBar title="Settings" onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())} />
      <ScrollView contentContainerStyle={styles.body}>
        <SectionHeader title="Account" />
        <ListRow title="Email & security" subtitle="Mock" onPress={() => mockRow('Account')} />
        <ListRow
          title="User profile"
          subtitle={authUser?.email ?? 'Name, age, DOB, role'}
          onPress={() => navigateFromDrawer(navBase, 'UserProfile')}
        />

        <SectionHeader title="Cloud sync" />
        <ListRow
          title="Sync now"
          subtitle={
            canCloudSync
              ? 'Pull from server, merge into this device, then push (recordings, people, settings, local tasks)'
              : 'Requires remote auth, API URL, and an Aurva session (sign in with EXPO_PUBLIC_REMOTE_AUTH=true).'
          }
          onPress={() => {
            if (!canCloudSync || !aurvaJwt) {
              Alert.alert('Cloud sync', 'Enable EXPO_PUBLIC_REMOTE_AUTH, set EXPO_PUBLIC_API_BASE_URL, and sign in with email/password or Google.');
              return;
            }
            setSyncBusy(true);
            void runAurvaFullSync(aurvaJwt)
              .then(() => Alert.alert('Cloud sync', 'Sync finished.'))
              .catch((e) => Alert.alert('Cloud sync', e instanceof Error ? e.message : 'Sync failed.'))
              .finally(() => setSyncBusy(false));
          }}
          showChevron={false}
        />
        {syncBusy ? <Text style={styles.syncHint}>Syncing…</Text> : null}

        <SectionHeader title="Google account" />
        <ListRow
          title="Connected Google"
          subtitle={authUser?.authProvider === 'google' ? authUser.email : 'Not connected'}
          onPress={() => mockRow('Google account')}
        />
        <ListRow
          title="Google Workspace (planned)"
          subtitle="OAuth + Drive/Calendar/Tasks/Docs — not enabled yet"
          onPress={onGoogleWorkspacePlanned}
        />

        <SectionHeader title="Billing & subscription" />
        <ListRow title="Plan & invoices" onPress={() => mockRow('Billing')} />

        <SectionHeader title="Assistant" />
        <ListRow title="Model & tone" onPress={() => mockRow('Assistant')} />
        <ListRow title="Confirmation defaults" onPress={() => mockRow('Assistant')} />

        <SectionHeader title="Optional voice agent" description="Custom wake voice is off by default." />
        <View style={styles.rowBetween}>
          <Text style={styles.rowLabel}>Enable custom wake voice</Text>
          <AurvaToggle
            value={settings.wakeVoiceEnabled}
            onValueChange={(v) => patchSettings({ wakeVoiceEnabled: v })}
          />
        </View>
        <Text style={styles.fieldLabel}>Assistant name</Text>
        <TextInput
          style={styles.input}
          value={settings.assistantName}
          onChangeText={(t) => patchSettings({ assistantName: t })}
          placeholder="e.g. Aurva"
          placeholderTextColor={colors.textMuted}
        />
        <View style={styles.rowBetween}>
          <Text style={styles.rowLabel}>Speak when phone is locked</Text>
          <AurvaToggle
            value={settings.speakWhenLocked}
            onValueChange={(v) => patchSettings({ speakWhenLocked: v })}
          />
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.rowLabel}>Stay silent when app is open</Text>
          <AurvaToggle
            value={settings.silentWhenAppOpen}
            onValueChange={(v) => patchSettings({ silentWhenAppOpen: v })}
          />
        </View>
        <ListRow title="Record wake sample (mock)" onPress={() => mockRow('Wake sample')} showChevron={false} />
        <ListRow title="Test wake voice (mock)" onPress={() => mockRow('Test wake')} showChevron={false} />

        <SectionHeader title="Preferences" />
        <View style={styles.rowBetween}>
          <Text style={styles.rowLabel}>Require confirmation for actions</Text>
          <AurvaToggle
            value={settings.requireConfirmationForActions}
            onValueChange={(v) => patchSettings({ requireConfirmationForActions: v })}
          />
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.rowLabel}>Private mode</Text>
          <AurvaToggle value={settings.privateMode} onValueChange={(v) => patchSettings({ privateMode: v })} />
        </View>
        <ListRow title="Speech language" subtitle={settings.speechLanguage} onPress={() => mockRow('Language')} />
        <ListRow title="LLM mode" subtitle={settings.llmMode} onPress={() => mockRow('LLM mode')} />

        <SectionHeader title="Feedback & accessibility" />
        <ListRow title="Send feedback" onPress={() => mockRow('Feedback')} />
        <ListRow title="Accessibility" onPress={() => mockRow('Accessibility')} />

        <SectionHeader title="Privacy & security" />
        <ListRow title="Data & privacy" subtitle="Export, controls, Phase 7" onPress={() => navigateFromDrawer(navBase, 'DataPrivacy')} />
        <View style={styles.rowBetween}>
          <Text style={styles.rowLabel}>Hide private items in History</Text>
          <AurvaToggle
            value={settings.hidePrivateFromHistory}
            onValueChange={(v) => patchSettings({ hidePrivateFromHistory: v })}
          />
        </View>
        <ListRow title="Retention" subtitle={`${settings.retentionDays ?? 365} days (mock)`} onPress={() => mockRow('Retention')} />

        <SectionHeader title="People" />
        <ListRow title="Merge duplicate people" onPress={() => navigateFromDrawer(navBase, 'MergePeople')} />

        <SectionHeader title="Memory" />
        <ListRow
          title="LLM Wiki overview"
          subtitle="Local Aurva Wiki tree (Phase 5)"
          onPress={() => navigateFromDrawer(navBase, 'WikiOverview')}
        />

        <SectionHeader title="About" />
        <ListRow title="Version" subtitle="Phase 7 — privacy & polish" onPress={() => mockRow('About')} />

        <SectionHeader title="Testing" description="Clears AsyncStorage and in-memory stores only." />
        <ListRow
          title="Clear local app data"
          subtitle="Sign out and reset local mock data"
          onPress={confirmClearLocal}
        />

        <Pressable style={styles.logout} onPress={confirmLogOut}>
          <Text style={styles.logoutLabel}>Log out</Text>
        </Pressable>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { paddingBottom: 40 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: 12,
  },
  rowLabel: { flex: 1, fontSize: 14, color: colors.text, fontWeight: '500' },
  fieldLabel: {
    paddingHorizontal: 16,
    paddingTop: 12,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  input: {
    marginHorizontal: 16,
    marginBottom: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  logout: {
    marginHorizontal: 16,
    marginTop: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.danger,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  syncHint: { paddingHorizontal: 16, paddingBottom: 8, fontSize: 13, color: colors.textMuted },
  logoutLabel: { color: colors.danger, fontWeight: '700', fontSize: 15 },
});
