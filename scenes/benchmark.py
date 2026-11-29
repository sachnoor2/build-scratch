#!/usr/bin/env python3
"""Measure seconds per frame on THIS machine, at the film's settings, before planning shards.

    blender -b scenes/world.blend -P scenes/benchmark.py -- --camera cam-macro --frames 4 --samples 32
"""
import argparse, sys, time
import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--camera", default="cam-macro")
ap.add_argument("--frames", type=int, default=4)
ap.add_argument("--samples", type=int, default=32)
ap.add_argument("--start", type=int, default=900)
a = ap.parse_args(argv)

sc = bpy.context.scene
sc.camera = bpy.data.objects[a.camera]
sc.cycles.samples = a.samples
sc.render.image_settings.file_format = "PNG"
sc.render.filepath = "/tmp/bench/frame_######"
sc.frame_start = a.start
sc.frame_end = a.start + a.frames - 1

t = time.time()
bpy.ops.render.render(animation=True)
secs = (time.time() - t) / a.frames
print(f"SECONDS_PER_FRAME {secs:.2f}")
