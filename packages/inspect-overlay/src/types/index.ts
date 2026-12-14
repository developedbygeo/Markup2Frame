export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export type Box = Point & Size;

export interface InspectedNode extends Box {
  id: string;
  kind: string;
  name: string;
  details: string[];
  warnings: string[];
}

export interface InspectMessage {
  type: "m2f:inspect";
  nodes: InspectedNode[];
  scale: number;
}

export interface FocusMessage {
  type: "m2f:focus";
  nodeId: string;
}

export interface StopMessage {
  type: "m2f:stop";
}

export type OverlayMessage = InspectMessage | FocusMessage | StopMessage;

export interface Overlay {
  inspect: (nodes: InspectedNode[], scale: number) => void;
  focus: (nodeId: string) => void;
  stop: () => void;
}
