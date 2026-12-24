// Avatar/ad gibi parçaları kişinin profiline bağlar.
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

export function profileGit(username: string | null | undefined) {
  if (username) router.push({ pathname: "/u/[username]", params: { username } });
}

export function KisiBaglantisi({
  username,
  ad,
  style,
  children,
}: {
  username: string | null | undefined;
  ad: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  if (!username) return <View style={style}>{children}</View>;
  return (
    <Pressable onPress={() => profileGit(username)} hitSlop={6} accessibilityRole="link" accessibilityLabel={`${ad} profilini aç`} style={style}>
      {children}
    </Pressable>
  );
}
