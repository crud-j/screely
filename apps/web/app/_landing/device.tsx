import Image from "next/image";
import styles from "./device.module.css";

// App Store publicity images include the hardware and margins. Frame the
// hardware without resizing the UI independently along either axis.
const apple = { width: 897, height: 1950, frame: 706, top: 363 };
const trails = { width: 900, height: 1950, frame: 692, top: 367 };
const crops = {
  weather: { width: 1320, height: 2868, frame: 1196, top: 178 },
  music: apple,
  books: apple,
  fitness: apple,
  lake: trails,
  trail: trails,
  map: trails,
};
export type Screen = keyof typeof crops;

export function Device({
  screen,
  alt = "",
  preload = false,
}: {
  screen: Screen;
  alt?: string;
  preload?: boolean;
}) {
  const { width, height, frame, top } = crops[screen];
  return (
    <div className={styles.device} data-screen={screen}>
      <Image
        src={`/assets/story/${screen}.webp`}
        width={width}
        height={height}
        style={{
          width: `${(100 * width) / frame}%`,
          top: `-${(100 * top) / ((frame * 163) / 77.6)}%`,
        }}
        alt={alt}
        unoptimized
        draggable={false}
        preload={preload}
      />
    </div>
  );
}
