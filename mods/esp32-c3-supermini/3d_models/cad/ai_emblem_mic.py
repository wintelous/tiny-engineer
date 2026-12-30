"""AiEmblem with a hidden INMP441 microphone behind a pin-hole port.

Run headless from the repo root:

    /Applications/FreeCAD.app/Contents/Resources/bin/freecadcmd \
        mods/esp32-c3-supermini/3d_models/cad/ai_emblem_mic.py

Reads the stock SG90 AiEmblem and writes AiEmblemMic next to the other mod
exports. Personal derivative of the AI emblem: the emblem geometry is a
reserved mark (TRADEMARK.md), so keep this part out of anything published as
Tiny Engineer branding.

What changes against the stock part:
- a 1 mm spacer under the whole back, so the 2.3 mm board fits behind a 1 mm
  front skin. From the front the emblem looks the same, 1 mm further out;
- the see-through gaps around the letters are closed by a disc 0.4 mm below
  the ring, so nothing behind the emblem shows;
- a 14.8 mm pocket opens at the back, with two keys for the board's edge
  notches so it cannot turn and two snap ramps that hold it in. The board goes in port side first and the desk
  front wall holds it there; its wires leave through a slot in the wall
  (desk_supermini.py, MIC_SLOT);
- one 1.2 mm port through the disc in the gap between the A and the I.

Part frame (stock export): z = 0 was the back, letters reach z = 4.5. The
part is drawn turned 17.6 degrees: U runs along the wings, V across them.
"""

import math
import os

import FreeCAD
import Part

V = FreeCAD.Vector
HERE = os.path.dirname(os.path.abspath(__file__))

_lib = {"__name__": "desk_supermini_lib", "__file__": os.path.join(HERE, "desk_supermini.py")}
exec(compile(open(_lib["__file__"]).read(), _lib["__file__"], "exec"), _lib)
L = _lib
STOCK = os.path.join(L["REPO"], "3d_models", "parts", "sg90", "step", "AiEmblem.step")

# --- Stock emblem, measured from the STEP --------------------------------------------
RING_C = V(-0.04, -0.14, 0)     # ring centre
RING_IN_R = 10.0                # open inside, around the letters
RING_TOP = 3.0
HOLE_A = V(-7.14, -32.50, 0)    # M2 screw holes, 66 mm apart
HOLE_B = V(12.78, 30.42, 0)
U = (HOLE_B - HOLE_A).normalize()   # along the wings
VV = V(-U.y, U.x, 0)                # across the wings, towards the screw line is -V

# --- Changes ------------------------------------------------------------------------
SPACER = 1.0                    # added under the whole back
DISC_TOP = RING_TOP - 0.4       # background behind the letters

# INMP441 module: 14 mm round board, port through the PCB at the centre, two
# half-round edge notches at the ends of the middle pin column. The pad rows
# (SCK WS L/R and SD VDD GND, 2.54 mm pitch, 7.6 mm apart) run along U, so all
# six pads face the Desk slot.
MIC_D = 14.0
MIC_D_RANGE = (13.9, 14.4)      # break-off remnants: smallest and widest measured
MIC_T = 2.3                     # PCB 1.3 + components, no header
PCB_T = 1.3
COMP_R = 6.0                    # components and pad solder joints stay inside this radius
NOTCH_W = 2.4                   # from the product photo; measure yours
POCKET_R = MIC_D_RANGE[1] / 2 + 0.2  # 0.2 over the widest; FDM holes print a little small
POCKET_CHAMFER = 0.4            # lead-in at the back
POCKET_EXTRA = 0.3              # depth beyond MIC_T, so the board never sits proud
KEY_R = NOTCH_W / 2 - 0.2       # 0.2 clearance in each notch
KEY_C = MIC_D / 2 + 0.1         # key centre from the board centre, on the notch axis
# Snap ramps between the keys (on +U and -U): the board slides over the slope
# and the flat top catches the PCB's back face. Their tip reaches inside the
# smallest board, so the wider ones squeeze past by shaving the plastic a little.
LATCH_R = MIC_D_RANGE[0] / 2 - 0.1   # tip radius
LATCH_GAP = 0.1                 # PCB back face to the latch top: room for PCB thickness tolerance
LATCH_W = 2.0                   # arc length at the wall
PORT_D = 1.2
# Gap between the A and the I, halfway between them at mid height. The ring
# centre itself touches the A, so the port and the board move along U.
PORT_UV = (-2.2, 0.25)

POCKET_TOP = -SPACER + MIC_T + POCKET_EXTRA   # underside of the front skin


def uv(u, v):
    return RING_C + U * u + VV * v


def read():
    s = Part.Shape()
    s.read(STOCK)
    return s.Solids[0] if len(s.Solids) == 1 else s


def spacer(shape):
    """The back faces pushed 1 mm further back, screw holes and outline kept."""
    backs = [f for f in shape.Faces
             if f.Surface.__class__.__name__ == "Plane"
             and abs(f.BoundBox.ZMax) < 1e-6 and f.normalAt(0, 0).z < -0.99]
    # From 0.01 inside the part, so the fuse joins, to exactly z = -SPACER.
    return [f.translated(V(0, 0, 0.01)).extrude(V(0, 0, -SPACER - 0.01)) for f in backs]


def build():
    e = read()
    e = e.fuse(spacer(e) + [Part.makeCylinder(RING_IN_R + 0.01, DISC_TOP + SPACER, RING_C + V(0, 0, -SPACER))])
    port = uv(*PORT_UV)
    depth = POCKET_TOP + SPACER
    pocket = Part.makeCylinder(POCKET_R, depth + 1, port + V(0, 0, -SPACER - 1))
    pocket = pocket.fuse(Part.makeCone(POCKET_R + POCKET_CHAMFER + 1, POCKET_R, POCKET_CHAMFER + 1,
                                       port + V(0, 0, -SPACER - 1)))
    keys = [Part.makeCylinder(KEY_R, depth + 2, port + VV * (side * KEY_C) + V(0, 0, -SPACER - 1))
            for side in (-1, 1)]
    e = e.cut(pocket.cut(keys))
    e = e.fuse(latches())
    e = e.cut(Part.makeCylinder(PORT_D / 2, DISC_TOP - POCKET_TOP + 2, port + V(0, 0, POCKET_TOP - 1)))
    return e.removeSplitter()


def latch_top():
    """Height of the latch tops: just under the PCB back face."""
    return POCKET_TOP - PCB_T - LATCH_GAP


def latches():
    """Two snap ramps on the pocket wall, facing each other across U."""
    port = uv(*PORT_UV)
    z_top = latch_top()
    z_low = -SPACER + POCKET_CHAMFER       # ramp starts above the lead-in chamfer
    half = math.degrees(LATCH_W / POCKET_R) / 2
    out = []
    for side in (-1, 1):
        d = U * side
        pt = lambda r, z: port + d * r + V(0, 0, z)
        face = Part.Face(Part.makePolygon([pt(POCKET_R + 0.05, z_low), pt(LATCH_R, z_top - 0.15),
                                           pt(LATCH_R, z_top), pt(POCKET_R + 0.05, z_top),
                                           pt(POCKET_R + 0.05, z_low)]))
        face.rotate(port, V(0, 0, 1), -half)
        out.append(face.revolve(port, V(0, 0, 1), 2 * half))
    return out


def mic_board(d=MIC_D):
    """Board envelope in the part frame: port face on the skin, notches on V.
    Full diameter for the PCB, COMP_R for the components behind it."""
    port = uv(*PORT_UV)
    z_pcb = port + V(0, 0, POCKET_TOP - PCB_T)
    board = Part.makeCylinder(d / 2, PCB_T, z_pcb)
    board = board.fuse(Part.makeCylinder(COMP_R, MIC_T - PCB_T, port + V(0, 0, POCKET_TOP - MIC_T)))
    notches = [Part.makeCylinder(NOTCH_W / 2, MIC_T + 2, z_pcb + VV * (side * MIC_D / 2) + V(0, 0, -2))
               for side in (-1, 1)]
    return board.cut(notches)


# --- Desk frame ---------------------------------------------------------------------
# The back sits on the outer face of the front wall (x = 34.9). The screw holes
# land on the Desk pilots at y = -33 / +33, z = 20.1; the ring centre is 3 mm
# further into the cavity (+z, towards the bottom cover). U -> +y, V -> +z.
DESK_FACE_X = 34.9
DESK_SCREW_Z = 20.1


def to_desk(shape):
    s = shape.copy()
    # Into the U/V/normal axes, then onto Desk y/z/x.
    m = FreeCAD.Matrix(U.x, U.y, 0, 0,
                       VV.x, VV.y, 0, 0,
                       0, 0, 1, 0,
                       0, 0, 0, 1)
    s.translate(-RING_C)
    s.transformShape(m)                  # now x = u, y = v, z = normal
    v0 = (HOLE_A - RING_C).dot(VV)      # screw line in V (about -3.0)
    perm = FreeCAD.Matrix(0, 0, 1, DESK_FACE_X + SPACER,
                          1, 0, 0, 0,
                          0, 1, 0, DESK_SCREW_Z - v0,
                          0, 0, 0, 1)
    s.transformShape(perm)
    return s


def port_in_desk():
    """(y, z) of the port and board centre on the Desk front wall."""
    u, v = PORT_UV
    v0 = (HOLE_A - RING_C).dot(VV)
    return u, DESK_SCREW_Z - v0 + v


def letter_clearance(shape):
    """Smallest distance from the port edge to the letters above the disc."""
    port = uv(*PORT_UV)
    probe = Part.makeCylinder(PORT_D / 2, 0.01, port + V(0, 0, (DISC_TOP + 4.5) / 2))
    letters = shape.common(Part.makeCylinder(RING_IN_R, 4.5 - DISC_TOP - 0.05, RING_C + V(0, 0, DISC_TOP + 0.05)))
    return probe.distToShape(letters)[0]


if __name__ in ("__main__", "ai_emblem_mic"):
    part = build()
    if not part.isValid() or len(part.Solids) != 1:
        raise SystemExit(f"AiEmblemMic: valid={part.isValid()} solids={len(part.Solids)}")
    clash = max(part.common(mic_board(d)).Volume for d in MIC_D_RANGE)
    snap = [d / 2 - LATCH_R for d in MIC_D_RANGE]
    print(f"Latches: tip r {LATCH_R:.2f} mm, catch {snap[0]:.2f} mm (smallest board) to "
          f"{snap[1]:.2f} mm (widest), top {POCKET_TOP - PCB_T - latch_top():.2f} mm under the PCB")
    L["export"](part, "AiEmblemMic")
    b = part.BoundBox
    y, z = port_in_desk()
    print(f"AiEmblemMic: volume {part.Volume:.1f} mm3, thickness {b.ZLength:.2f} mm, "
          f"skin {DISC_TOP - POCKET_TOP:.2f} mm, board overlap {clash:.3f} mm3, "
          f"port {letter_clearance(part):.2f} mm from the letters, port on the Desk at y {y:.2f} z {z:.2f}")
