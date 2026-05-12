import { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Landing: undefined;
  SignUp: undefined;
  Login: undefined;
};

export type RootStackParamList = {
  MainDrawer: NavigatorScreenParams<DrawerParamList> | undefined;
  ConversationDetail: { recordingId: string };
  PersonProfile: { personId: string };
  LinkUnknownVoice: { voiceId: string };
  UserProfile: undefined;
  WikiOverview: undefined;
  DataPrivacy: undefined;
  MergePeople: undefined;
};

export type DrawerParamList = {
  Home: undefined;
  MeetingMode: undefined;
  Search: undefined;
  History: undefined;
  People: undefined;
  Tasks: undefined;
  Reminders: undefined;
  Dashboard: undefined;
  Projects: undefined;
  Settings: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
