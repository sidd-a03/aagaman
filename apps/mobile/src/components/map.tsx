/**
 * Map building blocks shared by the Map tab and the zone editor.
 * Google provider only (Android); styled with the warm map theme.
 */

import { House } from "phosphor-react-native";
import { useEffect, useMemo, useState, type ReactNode, type Ref } from "react";
import { Easing, View } from "react-native";
import MapView, {
  AnimatedRegion,
  Circle,
  Marker,
  MarkerAnimated,
  PROVIDER_GOOGLE,
  type MapViewProps,
} from "react-native-maps";

import type { DisplayStatus, LatLng } from "@/lib/domain/types";
import { makeMapStyle } from "@/theme/mapStyle";
import { makeStyles, useTheme, type AvatarColor } from "@/theme";

import { Avatar } from "./Avatar";

// react-native-maps types MarkerAnimated against the old Animated API, which
// RN 0.88's types reject. At runtime it's a Marker that accepts AnimatedRegion.
const AnimatedMarker = MarkerAnimated as unknown as typeof Marker;

export const toCoord = (p: LatLng) => ({ latitude: p.lat, longitude: p.lng });

/** A region that comfortably fits a circle of `radiusM` around `center`. */
export function regionAround(center: LatLng, radiusM: number) {
  const latDelta = (radiusM * 2.6) / 111_000;
  const lngDelta = latDelta / Math.cos((center.lat * Math.PI) / 180);
  return { ...toCoord(center), latitudeDelta: latDelta, longitudeDelta: lngDelta };
}

type WarmMapProps = MapViewProps & { children?: ReactNode; ref?: Ref<MapView> };

export function WarmMap({ children, ref, ...props }: WarmMapProps) {
  const t = useTheme();
  const style = useMemo(() => makeMapStyle(t.colors), [t.colors]);
  return (
    <MapView
      ref={ref}
      provider={PROVIDER_GOOGLE}
      customMapStyle={style}
      toolbarEnabled={false}
      showsCompass={false}
      showsMyLocationButton={false}
      showsIndoors={false}
      showsBuildings={false}
      showsTraffic={false}
      loadingEnabled
      loadingBackgroundColor={t.colors.mapLand}
      loadingIndicatorColor={t.colors.accent}
      {...props}
    >
      {children}
    </MapView>
  );
}

/** Inner ring: 1 px accent outline, 6% fill. Outer ring only in the editor. */
export function ZoneRing({ center, radiusM, outer }: { center: LatLng; radiusM: number; outer?: boolean }) {
  const t = useTheme();
  return (
    <Circle
      center={toCoord(center)}
      radius={radiusM}
      strokeWidth={t.size.hairline}
      strokeColor={outer ? t.colors.inkFaint : t.colors.accent}
      fillColor={outer ? "transparent" : t.colors.zoneFill}
    />
  );
}

/**
 * Where the phone's GPS put you: the fix's uncertainty as a blue disc. Drawn as
 * a Circle (under markers) rather than the native blue dot, which Android
 * draws above every marker and so hides the house pin.
 */
export function AccuracyRing({ center, radiusM }: { center: LatLng; radiusM: number }) {
  const t = useTheme();
  return (
    <Circle
      center={toCoord(center)}
      radius={radiusM}
      strokeWidth={t.size.hairline}
      strokeColor={FIX_STROKE}
      fillColor={FIX_FILL}
    />
  );
}

// The platform's "you are here" blue, so it reads as your location, not a zone.
const FIX_STROKE = "rgba(66, 133, 244, 0.9)";
const FIX_FILL = "rgba(66, 133, 244, 0.18)";

/** Snapshot the marker view once its children have drawn, so Android stops re-rendering it. */
function useSettledTracking() {
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setTracks(false), 500);
    return () => clearTimeout(id);
  }, []);
  return tracks;
}

/** The house badge. A plain view, so the zone editor can pin it over the map's centre. */
export function HomePin() {
  const t = useTheme();
  const s = useStyles();
  return (
    <View style={s.home}>
      <House size={t.size.iconSmall} color={t.colors.onAccent} weight="fill" />
    </View>
  );
}

export function HomeMarker({
  at,
  draggable,
  onDragEnd,
}: {
  at: LatLng;
  draggable?: boolean;
  onDragEnd?: (p: LatLng) => void;
}) {
  const tracks = useSettledTracking();
  return (
    <Marker
      coordinate={toCoord(at)}
      anchor={{ x: 0.5, y: 0.5 }}
      draggable={draggable}
      tracksViewChanges={tracks}
      onDragEnd={(e) => onDragEnd?.({ lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude })}
      accessibilityLabel="Home"
    >
      <HomePin />
    </Marker>
  );
}

/** Avatar marker that glides to each new position (600 ms ease-out). */
export function MemberMarker({
  at,
  name,
  color,
  status,
  onPress,
}: {
  at: LatLng;
  name: string;
  color: AvatarColor;
  status: DisplayStatus;
  onPress?: () => void;
}) {
  const t = useTheme();
  const tracks = useSettledTracking();
  const [region] = useState(
    () => new AnimatedRegion({ latitude: at.lat, longitude: at.lng, latitudeDelta: 0, longitudeDelta: 0 }),
  );

  useEffect(() => {
    region
      .timing({
        latitude: at.lat,
        longitude: at.lng,
        latitudeDelta: 0,
        longitudeDelta: 0,
        duration: t.motion.markerTween,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
        toValue: 0 as never,
      })
      .start();
  }, [at.lat, at.lng, region, t.motion.markerTween]);

  return (
    <AnimatedMarker
      // AnimatedRegion is an Animated node the marker reads natively; its types don't line up.
      coordinate={region as never}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracks}
      onPress={onPress}
      accessibilityLabel={name}
    >
      <Avatar name={name} color={color} size={t.size.mapMarker} status={status} outlined />
    </AnimatedMarker>
  );
}

const useStyles = makeStyles((t) => ({
  home: {
    width: t.size.homeMarker,
    height: t.size.homeMarker,
    borderRadius: t.radius.full,
    backgroundColor: t.colors.accent,
    borderWidth: t.size.statusGap,
    borderColor: t.colors.markerOutline,
    alignItems: "center",
    justifyContent: "center",
  },
}));
