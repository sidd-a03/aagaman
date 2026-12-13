import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { Crosshair, GlobeHemisphereEast, MapTrifold } from "phosphor-react-native";
import { useRef, useState, type RefObject } from "react";
import { Linking, useWindowDimensions, View } from "react-native";
import type MapView from "react-native-maps";

import { Button } from "@/components/Button";
import { IconButton } from "@/components/IconButton";
import { AccuracyRing, HomeMarker, regionAround, WarmMap, ZoneRing } from "@/components/map";
import { Sheet } from "@/components/Sheet";
import { Text } from "@/components/Text";
import { useHousehold, useSetHome } from "@/hooks/useHousehold";
import { errorMessage } from "@/lib/api";
import { DEFAULT_MAP_CENTER } from "@/lib/domain/constants";
import { formatDistance } from "@/lib/domain/format";
import type { LatLng } from "@/lib/domain/types";
import { currentPosition, type PositionFix } from "@/lib/permissions";
import { toast } from "@/lib/toast";
import { makeStyles, useTheme } from "@/theme";

/** Beyond this, the fix could be a neighbour's house: ask for a manual nudge. */
const ROUGH_FIX_M = 25;
/**
 * The map's share of the screen height. Inside BottomSheetModal the content
 * doesn't stretch to the snap point, so `flex: 1` alone collapses the map to 0.
 */
const MAP_SCREEN_SHARE = 0.34;
/** Zoom after locating: close enough to tell your gate from the neighbour's. */
const PREVIEW_MIN_RADIUS_M = 40;
/** Smallest blue disc drawn, so a very precise fix is still visible. */
const MIN_ACCURACY_RING_M = 8;

type Props = {
  ref: RefObject<BottomSheetModal | null>;
  onSaved?: () => void;
};

/** Drag the pin onto the gate. Shows both rings so the "home area" is concrete. */
export function EditZoneSheet({ ref, onSaved }: Props) {
  const t = useTheme();
  const s = useStyles();
  const { height: screenHeight } = useWindowDimensions();
  const household = useHousehold().data?.snapshot.household;
  const setHome = useSetHome();
  const mapRef = useRef<MapView>(null);
  // A draft only exists while editing; otherwise the pin is the saved home.
  const [draft, setPin] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  // The last GPS fix, kept so we can show where the phone thinks you are.
  const [fix, setFix] = useState<{ spot: LatLng; accuracyM: number | null } | null>(null);
  // Satellite lets you check the pin against your actual gate and roof.
  const [satellite, setSatellite] = useState(false);
  const pin = draft ?? household?.home ?? DEFAULT_MAP_CENTER;
  // Still exactly where the fix put it (not dragged since).
  const pinAtFix = fix != null && draft === fix.spot;

  if (!household) return null;
  const { innerRadiusM, outerRadiusM } = household;

  const locateMe = async () => {
    if (locating) return;
    setLocating(true);
    const result = await currentPosition();
    setLocating(false);
    if (!result.ok) {
      if (result.reason === "denied" && !result.canAskAgain) {
        toast.error("Location is blocked for Aagaman. Allow it in Settings, or drag the pin.");
        void Linking.openSettings();
      } else if (result.reason === "denied") {
        toast.error("Allow location to use this, or drag the pin instead.");
      } else if (result.reason === "services-off") {
        toast.error("Your phone's location is off. Turn it on, or drag the pin instead.");
      } else {
        toast.error("Couldn't get a fix here. Step near a window, or drag the pin instead.");
      }
      return;
    }
    preview(result.fix);
  };

  const preview = (here: PositionFix) => {
    const spot = { lat: here.lat, lng: here.lng };
    setFix({ spot, accuracyM: here.accuracyM });
    setPin(spot);
    // Zoom in to the fix's own uncertainty, not the 500 m ring, so the gate is visible.
    const radius = Math.min(Math.max((here.accuracyM ?? 0) * 1.5, PREVIEW_MIN_RADIUS_M), outerRadiusM);
    mapRef.current?.animateToRegion(regionAround(spot, radius), 400);
  };

  const save = () => {
    if (setHome.isPending) return;
    setHome.mutate(
      { home: { lat: pin.lat, lng: pin.lng } },
      {
        onSuccess: () => {
          toast.success("Home saved");
          ref.current?.dismiss();
          onSaved?.();
        },
        // Keep the sheet open with the pin where they put it, so they can retry.
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  };

  return (
    <Sheet
      ref={ref}
      title="Home area"
      subtitle={`Arrivals ring inside the inner circle (${formatDistance(innerRadiusM)}). The outer one (${formatDistance(outerRadiusM)}) means “on the way”.`}
      snapPoints={["92%"]}
      lockContentPan
      onDismiss={() => {
        setPin(null);
        setFix(null);
      }}
    >
      <View style={[s.mapWrap, { minHeight: Math.round(screenHeight * MAP_SCREEN_SHARE) }]}>
        <WarmMap
          ref={mapRef}
          style={s.map}
          initialRegion={regionAround(pin, outerRadiusM)}
          mapType={satellite ? "hybrid" : "standard"}
          onLongPress={(e) => setPin({ lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude })}
        >
          <ZoneRing center={pin} radiusM={outerRadiusM} outer />
          <ZoneRing center={pin} radiusM={innerRadiusM} />
          {fix ? (
            <AccuracyRing center={fix.spot} radiusM={Math.max(fix.accuracyM ?? 0, MIN_ACCURACY_RING_M)} />
          ) : null}
          <HomeMarker key={`${pin.lat},${pin.lng}`} at={pin} draggable onDragEnd={setPin} />
        </WarmMap>
        <View style={s.mapControls} pointerEvents="box-none">
          <IconButton
            onPress={() => setSatellite((on) => !on)}
            accessibilityLabel={satellite ? "Show street map" : "Show satellite view"}
          >
            {satellite ? (
              <MapTrifold size={t.size.icon} color={t.colors.ink} />
            ) : (
              <GlobeHemisphereEast size={t.size.icon} color={t.colors.ink} />
            )}
          </IconButton>
        </View>
      </View>
      <Text variant="caption" color={pinAtFix && isRough(fix.accuracyM) ? "danger" : "inkSoft"} align="center">
        {pinAtFix
          ? fixCaption(fix.accuracyM, satellite)
          : household.homeLocked
            ? "This phone can't open the saved home. Pin it again and save to set it up for the family."
            : "Hold and drag the house onto your gate, or press and hold the map."}
      </Text>
      <Button label="Use my current location" variant="soft" icon={Crosshair} onPress={locateMe} loading={locating} />
      <Button label="Save home" onPress={save} loading={setHome.isPending} />
    </Sheet>
  );
}

const isRough = (accuracyM: number | null) => accuracyM == null || accuracyM > ROUGH_FIX_M;

/** What to check before saving a pin that came from GPS. */
function fixCaption(accuracyM: number | null, satellite: boolean): string {
  const within = accuracyM != null ? ` (within about ${formatDistance(Math.round(accuracyM))})` : "";
  const check = satellite ? "Is the house on your gate?" : "Switch to satellite to check it's your gate.";
  return isRough(accuracyM)
    ? `Rough fix${within}: you're somewhere in the blue circle. Drag the house onto your gate before saving.`
    : `You're in the blue circle${within}. ${check} Drag the house if not.`;
}

const useStyles = makeStyles((t) => ({
  mapControls: { position: "absolute", top: t.space.sm, right: t.space.sm },
  mapWrap: { flex: 1, borderRadius: t.radius.md, overflow: "hidden", borderWidth: t.size.hairline, borderColor: t.colors.border },
  map: { flex: 1 },
}));
