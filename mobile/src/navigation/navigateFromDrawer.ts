import { CommonActions, NavigationProp, ParamListBase } from '@react-navigation/native';
import type { RootStackParamList } from './types';

export function navigateFromDrawer<K extends keyof RootStackParamList>(
  nav: NavigationProp<ParamListBase>,
  route: K,
  params?: RootStackParamList[K],
) {
  const parent = nav.getParent() ?? nav;
  if (!parent) {
    if (__DEV__) {
      console.warn(
        `[navigateFromDrawer] No parent navigator found for "${route as string}". ` +
          'The screen may not be nested inside the root stack — navigation will not occur.',
      );
    }
    return;
  }
  parent.dispatch(
    CommonActions.navigate({
      name: route as string,
      params,
    }),
  );
}
