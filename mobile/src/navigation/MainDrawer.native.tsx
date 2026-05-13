import {
  DrawerContentComponentProps,
  DrawerContentScrollView,
  createDrawerNavigator,
} from '@react-navigation/drawer';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useAppStore } from '../stores/useAppStore';
import type { DrawerParamList } from './types';
import { HomeScreen } from '../screens/HomeScreen';
import { MeetingScreen } from '../screens/MeetingScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { PeopleScreen } from '../screens/PeopleScreen';
import { TasksScreen } from '../screens/TasksScreen';
import { RemindersScreen } from '../screens/RemindersScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ProjectsScreen } from '../screens/ProjectsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

const Drawer = createDrawerNavigator<DrawerParamList>();

const items: { key: keyof DrawerParamList; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'Home', label: 'Home', icon: 'mic-outline' },
  { key: 'MeetingMode', label: 'Meeting Mode', icon: 'videocam-outline' },
  { key: 'Search', label: 'Search', icon: 'search-outline' },
  { key: 'History', label: 'History', icon: 'time-outline' },
  { key: 'People', label: 'People', icon: 'people-outline' },
  { key: 'Tasks', label: 'Tasks', icon: 'checkmark-done-outline' },
  { key: 'Reminders', label: 'Reminders', icon: 'notifications-outline' },
  { key: 'Dashboard', label: 'Dashboard', icon: 'stats-chart-outline' },
  { key: 'Projects', label: 'Projects', icon: 'folder-outline' },
];

function CustomDrawer(props: DrawerContentComponentProps) {
  const { navigation, state } = props;
  const active = state.routes[state.index]?.name as keyof DrawerParamList;
  const authUser = useAppStore((s) => s.authUser);
  const profile = useAppStore((s) => s.profile);

  const displayName = (authUser?.name?.trim() || profile.name?.trim() || 'Aurva user');
  const displayRole = (profile.role?.trim() || authUser?.email || 'Signed in');
  const avatarChar =
    authUser?.avatarInitial?.trim() ||
    (displayName ? displayName[0]!.toUpperCase() : '?');

  return (
    <View style={styles.drawerRoot}>
      <DrawerContentScrollView {...props} contentContainerStyle={styles.scroll}>
        <View style={styles.brand}>
          <Text style={styles.brandTitle}>Aurva</Text>
          <Text style={styles.brandSub}>Personal AI memory assistant</Text>
        </View>
        {items.map((item) => {
          const selected = active === item.key;
          return (
            <Pressable
              key={item.key}
              testID={`drawer-${item.key}`}
              accessibilityLabel={item.label}
              onPress={() => navigation.navigate(item.key)}
              style={[styles.item, selected && styles.itemSelected]}
            >
              <Ionicons
                name={item.icon}
                size={20}
                color={selected ? colors.text : colors.textSecondary}
              />
              <Text style={[styles.itemLabel, selected && styles.itemLabelSelected]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </DrawerContentScrollView>
      <View style={styles.footer}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{avatarChar}</Text>
        </View>
        <View style={styles.footerText}>
          <Text style={styles.footerName} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={styles.footerRole} numberOfLines={1}>
            {displayRole}
          </Text>
        </View>
        <Pressable
          testID="drawer-Settings"
          accessibilityLabel="Settings"
          onPress={() => navigation.navigate('Settings')}
          hitSlop={8}
        >
          <Ionicons name="settings-outline" size={22} color={colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

export function MainDrawer() {
  return (
    <Drawer.Navigator
      drawerContent={(p) => <CustomDrawer {...p} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        drawerStyle: { width: 280 },
      }}
    >
      <Drawer.Screen name="Home" component={HomeScreen} />
      <Drawer.Screen name="MeetingMode" component={MeetingScreen} />
      <Drawer.Screen name="Search" component={SearchScreen} />
      <Drawer.Screen name="History" component={HistoryScreen} />
      <Drawer.Screen name="People" component={PeopleScreen} />
      <Drawer.Screen name="Tasks" component={TasksScreen} />
      <Drawer.Screen name="Reminders" component={RemindersScreen} />
      <Drawer.Screen name="Dashboard" component={DashboardScreen} />
      <Drawer.Screen name="Projects" component={ProjectsScreen} />
      <Drawer.Screen name="Settings" component={SettingsScreen} />
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  drawerRoot: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingTop: 8 },
  brand: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  brandTitle: { fontSize: 22, fontWeight: '700', color: colors.text },
  brandSub: { marginTop: 4, fontSize: 11, color: colors.textMuted },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  itemSelected: {
    backgroundColor: colors.surface,
    borderLeftColor: colors.text,
  },
  itemLabel: { fontSize: 14, color: colors.textSecondary },
  itemLabelSelected: { fontWeight: '600', color: colors.text },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.background, fontWeight: '700', fontSize: 15 },
  footerText: { flex: 1 },
  footerName: { fontSize: 14, fontWeight: '600', color: colors.text },
  footerRole: { marginTop: 2, fontSize: 11, color: colors.textMuted },
});
