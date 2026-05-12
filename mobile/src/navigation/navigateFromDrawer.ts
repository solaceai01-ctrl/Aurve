import { CommonActions, NavigationProp, ParamListBase } from '@react-navigation/native';
import type { RootStackParamList } from './types';

export function navigateFromDrawer(
  nav: NavigationProp<ParamListBase>,
  route: keyof RootStackParamList,
  params?: RootStackParamList[keyof RootStackParamList],
) {
  const parent = nav.getParent();
  if (!parent) return;
  parent.dispatch(
    CommonActions.navigate({
      name: route as string,
      params,
    }),
  );
}
