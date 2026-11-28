import { MascotSays } from '../components/ui/Mascot';

/** Shown when the device or browser can't draw 3D graphics. */
export function NoWebGL() {
  return (
    <div className="mx-auto max-w-xl">
      <MascotSays>Oh no! This device can’t show 3D pictures. Try another activity, or ask a grown-up to turn on hardware acceleration in the browser.</MascotSays>
    </div>
  );
}
