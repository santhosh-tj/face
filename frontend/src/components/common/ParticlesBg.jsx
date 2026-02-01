import { useCallback } from "react";
import Particles from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";

const options = {
  fullScreen: { enable: true, zIndex: 0 },
  particles: {
    number: { value: 60 },
    color: { value: ["#6366f1", "#818cf8", "#a5b4fc"] },
    opacity: { value: 0.4 },
    size: { value: { min: 1, max: 3 } },
    move: {
      enable: true,
      speed: 1.5,
      direction: "none",
      random: true,
      outModes: "out",
    },
    links: {
      enable: true,
      color: "#818cf8",
      opacity: 0.2,
      distance: 120,
    },
  },
  interactivity: {
    events: { onHover: { enable: true, mode: "grab" } },
    modes: { grab: { distance: 140, links: { opacity: 0.4 } } },
  },
};

export function ParticlesBg() {
  const init = useCallback(async (engine) => {
    await loadSlim(engine);
  }, []);

  return (
    <Particles
      id="tsparticles"
      init={init}
      options={options}
      className="absolute inset-0 -z-10"
    />
  );
}
