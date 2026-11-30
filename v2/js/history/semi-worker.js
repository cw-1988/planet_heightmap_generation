// The cells sliced by the drawn rivers (semi-cells.js semiCells), on a worker of their own: the history's worker starts
// it before the baronies grow, which needs no rivers, and takes the pieces at the borders onto the rivers
// (baronies.js cutSteps). In: { xy, w, h }; out: the pieces, their arrays moved, not copied.
import { semiCells } from './semi-cells.js';

self.onmessage = ({ data: { xy, w, h } }) => {
    const S = semiCells(xy, w, h);
    self.postMessage(S, Object.values(S).filter(v => ArrayBuffer.isView(v)).map(v => v.buffer));
};
