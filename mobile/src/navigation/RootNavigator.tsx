import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainDrawer } from './MainDrawer';
import type { RootStackParamList } from './types';
import { ConversationDetailScreen } from '../screens/ConversationDetailScreen';
import { PersonProfileScreen } from '../screens/PersonProfileScreen';
import { LinkUnknownVoiceScreen } from '../screens/LinkUnknownVoiceScreen';
import { UserProfileScreen } from '../screens/UserProfileScreen';
import { WikiOverviewScreen } from '../screens/WikiOverviewScreen';
import { DataPrivacyScreen } from '../screens/DataPrivacyScreen';
import { MergePeopleScreen } from '../screens/MergePeopleScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainDrawer" component={MainDrawer} />
      <Stack.Screen
        name="ConversationDetail"
        component={ConversationDetailScreen}
        options={{ presentation: 'card', headerShown: false }}
      />
      <Stack.Screen name="PersonProfile" component={PersonProfileScreen} />
      <Stack.Screen name="LinkUnknownVoice" component={LinkUnknownVoiceScreen} />
      <Stack.Screen name="UserProfile" component={UserProfileScreen} />
      <Stack.Screen name="WikiOverview" component={WikiOverviewScreen} />
      <Stack.Screen name="DataPrivacy" component={DataPrivacyScreen} />
      <Stack.Screen name="MergePeople" component={MergePeopleScreen} />
    </Stack.Navigator>
  );
}
