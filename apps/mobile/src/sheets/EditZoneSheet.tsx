import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { Crosshair, GlobeHemisphereEast, MapTrifold } from "phosphor-react-native";
import { useRef, useState, type RefObject } from "react";
import { Linking, useWindowDimensions, View } from "react-native";
import type MapView from "react-native-maps";
import type { Region } from "react-native-maps";

import { Button } from "@/components/Button";
import { IconButton } from "@/components/IconButton";
import { AccuracyRing, regionAround, toCoord, WarmMap, ZoneRing } from "@/components/map";
import { MapDot, type MapSize } from "@/components/MapDot";
import { Sheet } from "@/components/Sheet";
import { Text } from "@/components/Text";
import { useHousehold, useSetHome } from "@/hooks/useHousehold";
import { useSheet } from "@/hooks/useSheet";
import { errorMessage } from "@/lib/api";
import { DEFAULT_MAP_CENTER } from "@/lib/domain/constants";
import { formatDistance } from "@/lib/domain/format";
import { distanceM } from "@/lib/domain/members";
import type { LatLng } from "@/lib/domain/types";
import { currentPosition, type PositionFix } from "@/lib/permissions";
import { toast } from "@/lib/toast";
import { makeStyles, useTheme } from "@/theme";

import { ConfirmSheet, type ConfirmRequest } from "./ConfirmSheet";

/** Beyond this, the fix could be a neighbour's house: ask for a manual nudge. */
const ROUGH_FIX_M = 25;
/**
 * The map's share of the screen height. Inside BottomSheetModal the content
 * doesn't stretch to the snap point, so `flex: 1` alone collapses the map to 0.
 */
const MAP_SCREEN_SHARE = 0.34;
/** Zoom after locating: close enough to tell your gate from the neighbour's. */
const PREVIEW_MIN_RADIUS_M = 40;
/** Smallest blue halo drawn, so a very precise fix is still visible. */
const MIN_ACCURACY_RING_M = 8;

type Props = {
  ref: RefObject<BottomSheetModal | null>;
  onSaved?: () => void;
};

/**
 * Place the home: a blue dot you can drop on your current location and then
 * press-and-hold to drag onto the gate. Both rings follow the dot so the
 * "home area" is concrete. Moving it further than the outer ring from where
 * you are asks first, since that's usually a slip of the finger.
 */
export function EditZoneSheet({ ref, onSaved }: Props) {
  const t = useTheme();
  const s = useStyles();
  const { height: screenHeight } = useWindowDimensions();
  const household = useHousehold().data?.snapshot.household;
  const setHome = useSetHome();
  const mapRef = useRef<MapView>(null);
  const { modal: confirmRef, data: confirmData, open: openConfirm } = useSheet<ConfirmRequest>();
  // A draft only exists while editing; otherwise the dot is the saved home.
  const [draft, setPin] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  // The last GPS fix: its halo stays put when the dot is dragged away from it.
  const [fix, setFix] = useState<{ spot: LatLng; accuracyM: number | null } | null>(null);
  // Satellite lets you check the dot against your actual gate and roof.
  const [satellite, setSatellite] = useState(false);
  // The map's visible region and size, so the dot (a view over the map) can follow it.
  const [region, setRegion] = useState<Region | null>(null);
  const [mapSize, setMapSize] = useState<MapSize | null>(null);
  // Nothing placed yet: the map opens on a default city, but there's no dot to save.
  const placed = draft ?? household?.home ?? null;
  // Still exactly where the fix put it (not moved since).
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
        toast.error("Location is blocked for Aagaman. Allow it in Settings, or place the dot yourself.");
        void Linking.openSettings();
      } else if (result.reason === "denied") {
        toast.error("Allow location to use this, or press and hold the map on your gate.");
      } else if (result.reason === "services-off") {
        toast.error("Your phone's location is off. Turn it on, or press and hold the map on your gate.");
      } else {
        toast.error("Couldn't get a fix here. Step near a window, or press and hold the map on your gate.");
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

  /** A drag or press-and-hold put the dot at `next`. Far from you → ask first. */
  const moveTo = (next: LatLng) => {
    const previous = placed;
    // Set it straight away: the native marker is already there, and the rings
    // should show where home would be while the question is open.
    setPin(next);

    const anchor = fix?.spot ?? household.home;
    if (!anchor) return;
    const away = distanceM(anchor, next);
    if (away <= outerRadiusM) return;

    openConfirm({
      title: "Is this really your home?",
      body: `That's ${formatDistance(Math.round(away))} from ${fix ? "where your phone says you are" : "the home you saved"}. Arrivals are measured from this spot, so it needs to be your gate.`,
      confirmLabel: "Yes, home is here",
      cancelLabel: "Put it back",
      onConfirm: () => {},
      onCancel: () => {
        setPin(previous);
        // Fly back too, or you're left looking at an empty map far away.
        if (previous) mapRef.current?.animateCamera({ center: toCoord(previous) }, { duration: 400 });
      },
    });
  };

  const save = () => {
    if (setHome.isPending || !placed) return;
    setHome.mutate(
      { home: { lat: placed.lat, lng: placed.lng } },
      {
        onSuccess: () => {
          toast.success("Home saved");
          ref.current?.dismiss();
          onSaved?.();
        },
        // Keep the sheet open with the dot where they put it, so they can retry.
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  };

  return (
    <>
      <Sheet
        ref={ref}
        title="Home area"
        subtitle={`Arrivals ring inside the inner circle (${formatDistance(innerRadiusM)}). The outer one (${formatDistance(outerRadiusM)}) means “on the way”.`}
        snapPoints={["92%"]}
        lockContentPan
        onDismiss={() => {
          setPin(null);
          setFix(null);
          setRegion(null);
        }}
      >
        <View
          style={[s.mapWrap, { minHeight: Math.round(screenHeight * MAP_SCREEN_SHARE) }]}
          onLayout={(e) => setMapSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        >
          <WarmMap
            ref={mapRef}
            style={s.map}
            initialRegion={regionAround(placed ?? DEFAULT_MAP_CENTER, outerRadiusM)}
            mapType={satellite ? "hybrid" : "standard"}
            // Every camera move, so the dot stays glued to its spot on the map.
            onRegionChange={(r) => setRegion(r)}
            onRegionChangeComplete={(r) => setRegion(r)}
            onLongPress={(e) =>
              moveTo({ lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude })
            }
          >
            {placed ? <ZoneRing center={placed} radiusM={outerRadiusM} outer /> : null}
            {placed ? <ZoneRing center={placed} radiusM={innerRadiusM} /> : null}
            {fix ? (
              <AccuracyRing center={fix.spot} radiusM={Math.max(fix.accuracyM ?? 0, MIN_ACCURACY_RING_M)} />
            ) : null}
          </WarmMap>
          {placed && region && mapSize ? (
            <View style={s.overlay} pointerEvents="box-none">
              <MapDot at={placed} region={region} size={mapSize} onDrop={moveTo} />
            </View>
          ) : null}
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
            : !placed
              ? "Tap Use my current location, or press and hold the map on your gate."
              : household.homeLocked && !draft
                ? "This phone can't open the saved home. Place it again and save to set it up for the family."
                : "Drag the blue dot onto your gate."}
        </Text>
        <Button label="Use my current location" variant="soft" icon={Crosshair} onPress={locateMe} loading={locating} />
        <Button label="Save home" onPress={save} loading={setHome.isPending} disabled={!placed} />
      </Sheet>
      <ConfirmSheet ref={confirmRef} request={confirmData} />
    </>
  );
}

const isRough = (accuracyM: number | null) => accuracyM == null || accuracyM > ROUGH_FIX_M;

/** What to check before saving a dot that came from GPS. */
function fixCaption(accuracyM: number | null, satellite: boolean): string {
  const within = accuracyM != null ? ` (within about ${formatDistance(Math.round(accuracyM))})` : "";
  const check = satellite ? "Is it on your gate?" : "Switch to satellite to check it's your gate.";
  return isRough(accuracyM)
    ? `Rough fix${within}: the blue dot is your best guess. Drag it onto your gate.`
    : `The blue dot is you${within}. ${check} Drag it if not.`;
}

const useStyles = makeStyles((t) => ({
  mapControls: { position: "absolute", top: t.space.sm, right: t.space.sm },
  overlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  mapWrap: { flex: 1, borderRadius: t.radius.md, overflow: "hidden", borderWidth: t.size.hairline, borderColor: t.colors.border },
  map: { flex: 1 },
}));
