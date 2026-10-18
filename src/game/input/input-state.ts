/** One device-neutral sample per frame. x = screen-right, y = screen-up; magnitude may be 0..1. */
export interface InputState {
  readonly x: number;
  readonly y: number;
  /** Press edge, consumed by this sample rather than repeated while held. */
  readonly interact: boolean;
}

/** Future touch/gamepad sources implement this contract without changing movement or interaction. */
export interface InputSource {
  read(): InputState;
  setSuspended(suspended: boolean): void;
  dispose(): void;
}
