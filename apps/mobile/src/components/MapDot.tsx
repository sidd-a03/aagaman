/**
 * A draggable dot laid over a map, used to place the home.
 *
 * Why not a react-native-maps Marker: on Android with the new architecture,
 * markers here didn't draw at all (view markers, image markers, early or late
 * mounted), while plain views over the map always do. So the dot is a view,
 * positioned by projecting its coordinate into the map's current region, and
 * dragged with a gesture-handler pan (a normal touch, no long-press).
 */

import { useState } from "react";
import { View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import type { Region } from "react-native-maps";

import type { LatLng } from "@/lib/domain/types";
import { makeStyles } from "@/theme";

export type MapSize = { width: number; height: number };

// Web Mercator, which Google Maps draws in: longitude is linear on screen, latitude isn't.
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const fromMercY = (y: number) => (Math.atan(Math.exp(y)) * 360) / Math.PI - 90;

/** Where `p` is on screen, in the map view's own coordinates. */
export function pointFor(region: Region, size: MapSize, p: LatLng) {
  const west = region.longitude - region.longitudeDelta / 2;
  const top = mercY(region.latitude + region.latitudeDelta / 2);
  const bottom = mercY(region.latitude - region.latitudeDelta / 2);
  return {
    x: ((p.lng - west) / region.longitudeDelta) * size.width,
    y: ((top - mercY(p.lat)) / (top - bottom)) * size.height,
  };
}

/** The coordinate under a point of the map view. */
export function coordFor(region: Region, size: MapSize, x: number, y: number): LatLng {
  const west = region.longitude - region.longitudeDelta / 2;
  const top = mercY(region.latitude + region.latitudeDelta / 2);
  const bottom = mercY(region.latitude - region.latitudeDelta / 2);
  return {
    lat: fromMercY(top - (y / size.height) * (top - bottom)),
    lng: west + (x / size.width) * region.longitudeDelta,
  };
}

type Props = {
  at: LatLng;
  region: Region;
  size: MapSize;
  /** Called once, when the finger lifts. */
  onDrop: (p: LatLng) => void;
};

export function MapDot({ at, region, size, onDrop }: Props) {
  const s = useStyles();
  // How far the finger has moved the dot, while it's down; null otherwise.
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const home = pointFor(region, size, at);

  const pan = usePanGesture({
    // Plain JS callbacks (setState), not worklets.
    runOnJS: true,
    onActivate: () => setDrag({ dx: 0, dy: 0 }),
    onUpdate: (e) => setDrag({ dx: e.translationX, dy: e.translationY }),
    onDeactivate: (e) => {
      setDrag(null);
      if (e.canceled) return;
      // Keep the drop inside the map, so it lands on something you could see.
      const x = Math.min(Math.max(home.x + e.translationX, 0), size.width);
      const y = Math.min(Math.max(home.y + e.translationY, 0), size.height);
      onDrop(coordFor(region, size, x, y));
    },
  });

  const x = home.x + (drag?.dx ?? 0);
  const y = home.y + (drag?.dy ?? 0);
  return (
    <GestureDetector gesture={pan}>
      <View
        style={[s.hitArea, { left: x - HIT / 2, top: y - HIT / 2 }, drag && s.lifted]}
        accessibilityRole="adjustable"
        accessibilityLabel="Home point. Drag it onto your gate."
      >
        <View style={s.dot} />
      </View>
    </GestureDetector>
  );
}

/** Touch box around the dot, so it's easy to grab. */
const HIT = 48;

const useStyles = makeStyles((t) => ({
  hitArea: {
    position: "absolute",
    width: HIT,
    height: HIT,
    alignItems: "center",
    justifyContent: "center",
  },
  // A little bigger under the finger, so you can tell you've got it.
  lifted: { transform: [{ scale: 1.25 }] },
  dot: {
    width: t.space.lg,
    height: t.space.lg,
    borderRadius: t.radius.full,
    // The platform's "you are here" blue.
    backgroundColor: "rgb(66, 133, 244)",
    borderWidth: 3,
    borderColor: "#FFFFFF",
    shadowColor: "#000000",
    shadowOpacity: 0.3,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
}));
