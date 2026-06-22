declare module "*.svg" {
  import React from "react";

  const ReactComponent: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  export default ReactComponent;
}

interface Window {
  /** Set by e2e init script or manually for deterministic games. */
  __GAME2048_SEED__?: number;
}
