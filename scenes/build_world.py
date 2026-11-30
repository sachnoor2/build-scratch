#!/usr/bin/env python3
"""Build scenes/world.blend - ONE world file for the whole film.

    blender -b -P scenes/make_world.py -- --out scenes/world.blend --frames 3040

Four sets, four copies of one light rig, five cameras. Every shot renders from this file through one
of the cameras; nothing is per-shot.

  A  helix hall  (0,0,0)      the double helix, the Cas9 body, the two blades, the Nobel ring
  B  blood field (16,0,0)     the vessel, the sickle cells
  C  bench       (-16,0,0)    the vial, the lipid nanoparticles, the liver block
  D  bacteria    (0,16,0)     the cell wall, the CRISPR array, the phage

Each set carries an identical copy of the key/rim/fill rig, so every place in the world is lit from the
same direction at the same temperature: one light, several rooms.
"""
import argparse
import math
import random
import sys

import bpy
from mathutils import Quaternion, Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--out", default="scenes/world.blend")
ap.add_argument("--frames", type=int, default=3440)
ap.add_argument("--shotlist", default="shotlist.json")
a = ap.parse_args(argv)

random.seed(7)

TEAL = (0.10, 0.75, 0.68, 1.0)
AMBER = (1.00, 0.62, 0.18, 1.0)
CRIMSON = (0.95, 0.20, 0.30, 1.0)
BLUE = (0.28, 0.55, 1.00, 1.0)
BONE = (0.90, 0.92, 0.95, 1.0)

A_ORIGIN = Vector((0.0, 0.0, 0.0))
B_ORIGIN = Vector((16.0, 0.0, 0.0))
C_ORIGIN = Vector((-16.0, 0.0, 0.0))
D_ORIGIN = Vector((0.0, -60.0, 0.0))


# ------------------------------------------------------------------ helpers
def mat(name, color, rough=0.42, metal=0.0, emit=None, emit_strength=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit is not None:
        bsdf.inputs["Emission Color"].default_value = emit
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        try:
            m.blend_method = "BLEND"
        except Exception:
            pass
    return m


def obj(name, data):
    o = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(o)
    return o


def sphere(name, loc, radius, material, segments=32, rings=16, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=loc, segments=segments, ring_count=rings)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return o


def tube(name, points, radius, material, res=4):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = res
    cu.resolution_u = 8
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for i, p in enumerate(points):
        sp.points[i].co = (p[0], p[1], p[2], 1)
    o = obj(name, cu)
    o.data.materials.append(material)
    return o


def helix(name, radius, height, turns, phase, material, z0=0.0, samples=160, bevel=0.05, origin=(0, 0, 0)):
    pts = []
    for i in range(samples):
        t = i / (samples - 1)
        ang = phase + t * turns * 2 * math.pi
        pts.append((origin[0] + radius * math.cos(ang),
                    origin[1] + radius * math.sin(ang),
                    origin[2] + z0 + t * height))
    return tube(name, pts, bevel, material)


def empty(name, loc):
    o = obj(name, None)
    o.empty_display_size = 0.5
    o.location = loc
    return o


def parent(child, parent_obj):
    child.parent = parent_obj
    child.matrix_parent_inverse = parent_obj.matrix_world.inverted()


def look_at(cam_obj, target, frame):
    d = Vector(target) - cam_obj.location
    cam_obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam_obj.keyframe_insert("rotation_euler", frame=frame)


def key_cam(cam, keys):
    for frame, loc, target in keys:
        cam.location = loc
        cam.keyframe_insert("location", frame=frame)
        look_at(cam, target, frame)


def light_rig(prefix, origin):
    """One key, one rim, one fill - the same three lights in every room."""
    rig = []
    for name, offset, rot, energy, size, color in (
        ("key", (4.5, -5.5, 7.0), (58, 0, 38), 1600, 6.0, (1.0, 0.96, 0.90)),
        ("rim", (-5.0, 4.5, 4.5), (112, 0, -140), 1100, 5.0, (0.55, 0.80, 1.0)),
        ("fill", (-3.0, -6.5, 1.2), (86, 0, -26), 300, 8.0, (0.75, 0.85, 1.0)),
    ):
        bpy.ops.object.light_add(type="AREA",
                                 location=(origin[0] + offset[0], origin[1] + offset[1], origin[2] + offset[2]),
                                 rotation=(math.radians(rot[0]), math.radians(rot[1]), math.radians(rot[2])))
        l = bpy.context.object
        l.name = f"{prefix}_{name}"
        l.data.energy = energy
        l.data.size = size
        l.data.color = color
        rig.append(l)
    return rig


# ------------------------------------------------------------------ scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
scene.render.resolution_x = 720
scene.render.resolution_y = 1280
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.frame_start = 0
scene.frame_end = a.frames

scene.view_settings.view_transform = "Filmic"
for look in ("Medium High Contrast", "None"):
    try:
        scene.view_settings.look = look
        break
    except Exception:
        continue

world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.012, 0.016, 0.026, 1)
bg.inputs["Strength"].default_value = 1.0

m_teal = mat("teal", TEAL, rough=0.32, emit=TEAL, emit_strength=0.7)
m_amber = mat("amber", AMBER, rough=0.30, emit=AMBER, emit_strength=0.7)
m_crimson = mat("crimson", CRIMSON, rough=0.35, emit=CRIMSON, emit_strength=0.5)
m_blue = mat("blue", BLUE, rough=0.30, emit=BLUE, emit_strength=0.6)
m_gold = mat("gold", (1.0, 0.78, 0.28, 1), rough=0.18, metal=1.0, emit=(1.0, 0.7, 0.2, 1), emit_strength=0.4)
m_glass = mat("glass", (0.80, 0.90, 1.0, 1), rough=0.06, alpha=0.18)
m_membrane = mat("membrane", (0.25, 0.45, 0.80, 1), rough=0.40, alpha=0.14)

# ================================================================ SET A: helix hall
SET_A = empty("SET_A_helix", A_ORIGIN)
light_rig("A", A_ORIGIN)

# a floor, far below, so the helix has something to stand in
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -5.2))
floor = bpy.context.object
floor.name = "floor_A"
floor.data.materials.append(mat("floor", (0.02, 0.03, 0.045, 1), rough=0.6))
parent(floor, SET_A)

strand_a = helix("strand_A", 1.05, 9.0, 2.2, 0.0, m_teal, z0=-4.6)
strand_b = helix("strand_B", 1.05, 9.0, 2.2, math.pi, m_amber, z0=-4.6)
for o in (strand_a, strand_b):
    parent(o, SET_A)

# rungs: one cylinder per rung, laid exactly between the two strands
m_rung = mat("rung", (0.72, 0.80, 0.95, 1), rough=0.45, emit=(0.6, 0.7, 0.9, 1), emit_strength=0.12)
rungs = []
for i in range(24):
    t = (i + 0.5) / 24
    z = -4.4 + t * 8.6
    ang = t * 2.2 * 2 * math.pi
    p1 = Vector((1.05 * math.cos(ang), 1.05 * math.sin(ang), z))
    p2 = Vector((1.05 * math.cos(ang + math.pi), 1.05 * math.sin(ang + math.pi), z))
    d = p2 - p1
    bpy.ops.mesh.primitive_cylinder_add(radius=0.026, depth=d.length, location=(p1 + p2) / 2)
    o = bpy.context.object
    o.name = f"rung_{i:02d}"
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    o.data.materials.append(m_rung)
    parent(o, SET_A)
    rungs.append(o)

# Cas9: two lobes clamped round the helix, with a gap the DNA runs through
m_cas9 = mat("cas9", (0.52, 0.60, 0.76, 1), rough=0.32, metal=0.25)
cas9 = empty("Cas9", (0, 0, 1.2))
parent(cas9, SET_A)
lobe_up = sphere("cas9_lobe_up", (0, 0, 1.95), 0.85, m_cas9, scale=(1.45, 1.10, 0.62))
lobe_dn = sphere("cas9_lobe_dn", (0, 0, -0.05), 0.85, m_cas9, scale=(1.40, 1.05, 0.58))
parent(lobe_up, cas9)
parent(lobe_dn, cas9)

# the blades: flat wedges, HNH from above, RuvC from below
m_blade_h = mat("blade_hnh", AMBER, rough=0.20, metal=0.7, emit=AMBER, emit_strength=2.2)
m_blade_r = mat("blade_ruvc", CRIMSON, rough=0.20, metal=0.7, emit=CRIMSON, emit_strength=2.2)
bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.30, radius2=0.01, depth=1.20, location=(0, 0, 2.00))
hnh = bpy.context.object
hnh.name = "blade_HNH"
hnh.scale = (1.0, 0.30, 1.0)
hnh.rotation_euler = (math.radians(180), 0, math.radians(45))
hnh.data.materials.append(m_blade_h)
parent(hnh, cas9)

bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.30, radius2=0.01, depth=1.20, location=(0, 0, -0.20))
ruvc = bpy.context.object
ruvc.name = "blade_RuvC"
ruvc.scale = (1.0, 0.30, 1.0)
ruvc.rotation_euler = (0, 0, math.radians(45))
ruvc.data.materials.append(m_blade_r)
parent(ruvc, cas9)

# the Nobel ring, high above the helix
nobel = empty("NobelRing", (0, 0, 7.0))
parent(nobel, SET_A)
bpy.ops.mesh.primitive_torus_add(major_radius=1.5, minor_radius=0.07, location=(0, 0, 7.0),
                                 major_segments=64, minor_segments=16)
ring = bpy.context.object
ring.name = "nobel_ring"
ring.rotation_euler = (math.radians(70), 0, 0)
ring.data.materials.append(m_gold)
parent(ring, nobel)
disc = sphere("nobel_disc", (0, 0, 7.0), 1.42, m_gold, segments=48, rings=24, scale=(1, 1, 0.04))
parent(disc, nobel)

# guide RNA: a bright short strand laid alongside one strand
guide = tube("guide_RNA", [(1.32 * math.cos(t * 0.42), 1.32 * math.sin(t * 0.42), -1.4 + t * 0.10)
                           for t in range(0, 46)], 0.030, m_blue)
parent(guide, SET_A)

# ================================================================ SET B: blood field
SET_B = empty("SET_B_blood", B_ORIGIN)
light_rig("B", B_ORIGIN)

bpy.ops.mesh.primitive_torus_add(major_radius=3.0, minor_radius=1.45, location=(16, 0, 0),
                                 major_segments=64, minor_segments=20)
vessel = bpy.context.object
vessel.name = "vessel"
vessel.rotation_euler = (math.radians(90), 0, 0)
vessel.data.materials.append(m_membrane)
parent(vessel, SET_B)

m_sickle = mat("sickle", CRIMSON, rough=0.34, emit=CRIMSON, emit_strength=0.35)
m_healthy = mat("healthy", (0.92, 0.32, 0.40, 1), rough=0.42)
cells = []
for i in range(9):
    ang = i / 9 * 2 * math.pi
    loc = (16 + 1.9 * math.cos(ang), 1.9 * math.sin(ang), 0.25 * math.sin(ang * 2))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.44, location=loc, segments=28, ring_count=16)
    c = bpy.context.object
    c.name = f"cell_{i:02d}"
    c.scale = (1.0, 0.5, 0.5)
    c.data.materials.append(m_sickle if i % 3 else m_healthy)
    bpy.ops.object.shade_smooth()
    bend = c.modifiers.new("bend", "SIMPLE_DEFORM")
    bend.deform_method = "BEND"
    bend.angle = math.radians(150)
    bend.deform_axis = "X"
    parent(c, SET_B)
    cells.append(c)

# ================================================================ SET C: bench
SET_C = empty("SET_C_bench", C_ORIGIN)
light_rig("C", C_ORIGIN)

bpy.ops.mesh.primitive_plane_add(size=34, location=(-16, 0, -1.1))
bench = bpy.context.object
bench.name = "bench_top"
bench.data.materials.append(mat("bench", (0.06, 0.07, 0.09, 1), rough=0.35, metal=0.3))
parent(bench, SET_C)

bpy.ops.mesh.primitive_cylinder_add(radius=0.55, depth=2.2, location=(-16, 0, 0.0))
vial = bpy.context.object
vial.name = "vial"
vial.data.materials.append(m_glass)
parent(vial, SET_C)

bpy.ops.mesh.primitive_cylinder_add(radius=0.40, depth=1.2, location=(-16, 0, -0.35))
liquid = bpy.context.object
liquid.name = "vial_liquid"
liquid.data.materials.append(mat("liquid", (0.10, 0.55, 0.60, 1), rough=0.12, emit=TEAL, emit_strength=0.9))
parent(liquid, SET_C)

m_lnp = mat("lnp", (0.35, 0.95, 0.60, 1), rough=0.22, emit=(0.30, 0.95, 0.55, 1), emit_strength=2.0)
lnps = []
for i in range(30):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=0.075, location=(-16, 0, 1.2), subdivisions=2)
    o = bpy.context.object
    o.name = f"lnp_{i:02d}"
    o.data.materials.append(m_lnp)
    parent(o, SET_C)
    lnps.append(o)

bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-12.8, 0, -0.35))
liver = bpy.context.object
liver.name = "liver"
liver.scale = (1.0, 0.85, 0.65)
liver.rotation_euler = (0, 0, math.radians(12))
liver.data.materials.append(mat("liver", (0.85, 0.42, 0.20, 1), rough=0.5, emit=(0.6, 0.28, 0.10, 1), emit_strength=0.4))
parent(liver, SET_C)

# ================================================================ SET D: bacteria
SET_D = empty("SET_D_bacteria", D_ORIGIN)
light_rig("D", D_ORIGIN)

bpy.ops.mesh.primitive_uv_sphere_add(radius=2.1, location=(0, -60, 0), segments=48, ring_count=24)
wall = bpy.context.object
wall.name = "bacteria_wall"
wall.scale = (1.5, 0.85, 0.85)
wall.data.materials.append(m_membrane)
bpy.ops.object.shade_smooth()
parent(wall, SET_D)

m_rep = mat("repeat", (0.80, 0.85, 0.92, 1), rough=0.5, emit=(0.8, 0.85, 0.92, 1), emit_strength=0.5)
for i in range(5):
    x = -2.0 + i * 1.0
    bpy.ops.mesh.primitive_cube_add(size=0.20, location=(x, -60, 0))
    d = bpy.context.object
    d.name = f"repeat_{i}"
    d.rotation_euler = (0, math.radians(45), 0)
    d.data.materials.append(m_rep)
    parent(d, SET_D)
    if i < 4:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x + 0.5, -60, 0))
        s = bpy.context.object
        s.name = f"spacer_{i}"
        s.scale = (0.30, 0.16, 0.16)
        s.data.materials.append([m_blue, m_amber, m_teal, m_crimson][i])
        parent(s, SET_D)

phage = empty("phage", (0, -61.6, 3.4))
parent(phage, SET_D)
bpy.ops.mesh.primitive_ico_sphere_add(radius=0.40, location=(0, -61.6, 3.4), subdivisions=1)
head = bpy.context.object
head.name = "phage_head"
head.data.materials.append(m_crimson)
parent(head, phage)
bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=1.2, location=(0, -61.6, 2.7))
tail = bpy.context.object
tail.name = "phage_tail"
tail.data.materials.append(m_crimson)
parent(tail, phage)

# ================================================================ cameras
def camera(name, lens, fstop=2.8):
    bpy.ops.object.camera_add(location=(0, -10, 1.5))
    c = bpy.context.object
    c.name = name
    c.data.lens = lens
    c.data.dof.use_dof = True
    c.data.dof.aperture_fstop = fstop
    c.data.sensor_fit = "HORIZONTAL"
    c.data.sensor_width = 36
    return c


cam_helix = camera("cam-helix", 32)
cam_phage = camera("cam-phage", 40)
cam_macro = camera("cam-macro", 55, fstop=2.0)
cam_blood = camera("cam-blood", 45)
cam_bench = camera("cam-bench", 38)

import json as _json
_sl = _json.load(open(a.shotlist))

# ---------------------------------------------------------------- camera grammar
# One move per shot, keyed across that shot only.
#
# The first cut keyed each camera THREE times across every shot it owned (cam-bench: keys at 2052,
# 2659, 3266 - 1214 frames for 1.4 units of travel). A shot therefore inherited a sliver of one slow
# drift and read as a locked-off still. Here each shot owns its whole move: an azimuth sweep, a radius
# (dolly), a height (crane), a lens, and a speed ramp, all keyed densely across that shot's own frames.
#
#   out    fast off the cut, settling into the line   - whip-in
#   snap   most of the travel in the first third      - hard whip
#   in     slow, then accelerating into the next cut  - build / push
#   crash  accelerating hard into the end             - crane up, pull-back reveal
#   inout  eased both ends                            - travel
#   lin    constant speed                             - orbit
ANCHOR = {
    "cam-helix": Vector((0.0, 0.0, 1.2)),
    "cam-phage": Vector((0.0, -60.0, 0.6)),
    "cam-macro": Vector((0.0, 0.0, 1.1)),
    "cam-blood": Vector((16.0, 0.0, 0.5)),
    "cam-bench": Vector((-14.8, 0.0, 0.6)),
}
CAMS = {"cam-helix": cam_helix, "cam-phage": cam_phage, "cam-macro": cam_macro,
        "cam-blood": cam_blood, "cam-bench": cam_bench}

# shot -> camera, az0, az1 (deg), r0, r1, h0, h1, tz0, tz1, roll0, roll1 (deg), lens0, lens1, ease
MOVES = {
    "01-hook":   ("cam-helix", -16,  30, 13.5,  8.5, -0.8, 5.0, 0.8, 1.8,  0,  5, 26, 42, "out"),
    "02-setup":  ("cam-phage",  -8,  16, 22.0, 12.0,  1.4, 3.0, 1.4, 1.6,  0, -3, 44, 55, "inout"),
    "03-guide":  ("cam-macro", -34,   8,  9.2,  6.4,  0.6, 2.4, 0.8, 1.0,  2, -2, 50, 62, "out"),
    "04-cut":    ("cam-macro", -20,  40, 12.0,  7.5,  2.0, 0.8, 1.2, 0.9,  0,  8, 45, 60, "snap"),
    "05-repair": ("cam-macro",  34,  -6,  6.5, 10.5,  0.9, 2.8, 0.9, 1.3,  6,  0, 62, 46, "in"),
    "06-nobel":  ("cam-helix", -10,  22,  9.5,  7.0, -0.5, 8.0, 1.0, 2.6,  0,  6, 30, 38, "crash"),
    "07-twist":  ("cam-macro", -40,  52,  8.6,  7.6,  1.6, 2.2, 0.8, 0.8, -4,  4, 50, 56, "lin"),
    "08-hbf":    ("cam-blood", -22,  14, 10.5,  8.0,  0.5, 2.6, 0.4, 0.6,  0,  3, 42, 50, "out"),
    "09-proof":  ("cam-blood",  10, -16, 14.0,  6.2,  2.6, 0.9, 0.6, 0.4,  3, -2, 40, 56, "snap"),
    "10-cost":   ("cam-bench", -30,   6,  4.2,  3.2,  0.9, 2.2, 0.12, 0.10, 0,  4, 36, 42, "out"),
    "11-base":   ("cam-macro",  18,  -8, 10.0,  7.5, -0.4, 6.0, 1.0, 2.0,  0,  7, 40, 46, "crash"),
    "12-beam":   ("cam-blood", -46,  26,  8.6,  7.0,  0.8, 2.2, 0.5, 0.5,  2, -4, 44, 48, "lin"),
    "13-prime":  ("cam-bench", -14,  10,  3.6,  3.0,  1.4, 1.0, 0.12, 0.10, 0, -3, 40, 46, "out"),
    "14-baby":   ("cam-bench",   6, -22,  3.8,  3.4,  0.4, 3.2, 0.12, 0.15, 3,  0, 38, 44, "crash"),
    "15-trials": ("cam-bench", -24,  18,  3.0,  7.0,  1.2, 2.0, 0.12, 0.12, 0,  5, 44, 34, "in"),
    "16-close":  ("cam-helix",  24, -58,  6.6, 12.5,  0.6, 7.6, 1.4, 2.6,  4, -6, 46, 30, "inout"),
}


def ramp(kind, u):
    u = min(1.0, max(0.0, u))
    if kind == "out":
        return 1.0 - (1.0 - u) ** 2.6
    if kind == "snap":
        return 1.0 - (1.0 - u) ** 4.5
    if kind == "in":
        return u ** 2.6
    if kind == "crash":
        return u ** 3.4
    if kind == "lin":
        return u
    return u * u * (3.0 - 2.0 * u)          # inout


def place(cam, frame, anchor, az, r, h, tz, roll, lens):
    a_ = math.radians(az)
    loc = Vector((anchor.x + r * math.sin(a_), anchor.y - r * math.cos(a_), anchor.z + h))
    cam.location = loc
    cam.keyframe_insert("location", frame=frame)
    tgt = Vector((anchor.x, anchor.y, anchor.z + tz))
    d = tgt - loc
    q = d.to_track_quat("-Z", "Y")
    if roll:
        q = q @ Quaternion((0.0, 0.0, 1.0), math.radians(roll))
    cam.rotation_euler = q.to_euler()
    cam.keyframe_insert("rotation_euler", frame=frame)
    cam.data.lens = lens
    cam.data.keyframe_insert("lens", frame=frame)
    cam.data.dof.focus_distance = d.length
    cam.data.dof.keyframe_insert("focus_distance", frame=frame)


def lerp(p, q, t):
    return p + (q - p) * t


for sh in _sl["shots"]:
    spec = MOVES.get(sh["id"])
    if not spec:
        continue
    (cname, az0, az1, r0, r1, h0, h1, tz0, tz1, ro0, ro1, ln0, ln1, ease) = spec
    cam = CAMS[cname]
    anchor = ANCHOR[cname]
    lo, hi = sh["start"], sh["end"]
    step = 2 if ease in ("snap", "crash") else 3
    frames = list(range(lo, hi, step)) + [hi]
    for f in frames:
        u = ramp(ease, (f - lo) / max(1, hi - lo))
        place(cam, f, anchor,
              lerp(az0, az1, u), lerp(r0, r1, u), lerp(h0, h1, u),
              lerp(tz0, tz1, u), lerp(ro0, ro1, u), lerp(ln0, ln1, u))

for cam in CAMS.values():
    if not cam.animation_data or not cam.animation_data.action:
        continue
    for fc in cam.animation_data.action.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"

scene.camera = cam_helix

# ================================================================ animation
for frame, rot in ((1, 0.0), (238, math.radians(120)), (690, math.radians(180)),
                   (a.frames, math.radians(300))):
    SET_A.rotation_euler = (0, 0, rot)
    SET_A.keyframe_insert("rotation_euler", frame=frame)

cas9.location = (0, 0, 1.9)
cas9.keyframe_insert("location", frame=1)
cas9.location = (0, 0, 1.2)
cas9.keyframe_insert("location", frame=560)
cas9.location = (0, 0, 1.05)
cas9.keyframe_insert("location", frame=900)

for blade, base, closed in ((hnh, 2.00, 1.65), (ruvc, -0.20, 0.15)):
    blade.location = (0, 0, base)
    blade.keyframe_insert("location", frame=1)
    blade.location = (0, 0, base)
    blade.keyframe_insert("location", frame=600)
    blade.location = (0, 0, closed)
    blade.keyframe_insert("location", frame=690)
    blade.location = (0, 0, closed)
    blade.keyframe_insert("location", frame=900)

guide.location = (0, 0, -0.9)
guide.keyframe_insert("location", frame=1)
guide.location = (0, 0, 0.9)
guide.keyframe_insert("location", frame=560)

nobel.rotation_euler = (0, 0, 0)
nobel.keyframe_insert("rotation_euler", frame=1)
nobel.rotation_euler = (0, 0, math.radians(150))
nobel.keyframe_insert("rotation_euler", frame=1300)

for i, c in enumerate(cells):
    c.rotation_euler = (0, 0, math.radians(i * 40))
    c.keyframe_insert("rotation_euler", frame=1)
    c.rotation_euler = (0, 0, math.radians(i * 40 + 240))
    c.keyframe_insert("rotation_euler", frame=a.frames)
    bend = c.modifiers["bend"]
    bend.angle = math.radians(150)
    bend.keyframe_insert("angle", frame=1)
    bend.angle = math.radians(150)
    bend.keyframe_insert("angle", frame=1380)
    bend.angle = math.radians(0)
    bend.keyframe_insert("angle", frame=1700)

for i, o in enumerate(lnps):
    t0 = 1750 + i * 9
    o.location = (-16.0, 0.05 * (i % 5), 1.25)
    o.keyframe_insert("location", frame=t0)
    o.location = (-13.4, 0.04 * (i % 7), 0.20)
    o.keyframe_insert("location", frame=t0 + 110)
    o.location = (-12.9, 0.02 * (i % 3), -0.10)
    o.keyframe_insert("location", frame=t0 + 150)

phage.location = (0, -61.6, 4.4)
phage.keyframe_insert("location", frame=1)
phage.location = (0, -61.6, 2.6)
phage.keyframe_insert("location", frame=340)

# ================================================================ rigid body: the rungs fly on the cut
bpy.ops.rigidbody.world_add()
rbw = scene.rigidbody_world
rbw.enabled = True
rbw.substeps_per_frame = 3
rbw.solver_iterations = 8

for r in rungs:
    bpy.context.view_layer.objects.active = r
    bpy.ops.rigidbody.object_add(type="ACTIVE")
    r.rigid_body.mass = 0.3
    r.rigid_body.collision_shape = "CYLINDER"
    r.rigid_body.kinematic = True
    r.rigid_body.keyframe_insert("kinematic", frame=1)
    r.rigid_body.keyframe_insert("kinematic", frame=680)
    r.rigid_body.kinematic = False
    r.rigid_body.keyframe_insert("kinematic", frame=690)

bpy.ops.wm.save_as_mainfile(filepath=a.out)
print(f"wrote {a.out}: {a.frames} frames, sets A-D, 5 cameras, {len(rungs)} rungs, {len(cells)} cells, {len(lnps)} LNPs")
