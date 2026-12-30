"""
Dark Morning — 2-Minute (3600 frames @ 30fps) 2D Cel-Shaded Anime Scene for Blender
How to run:
  1. Open Blender (3.6+ or 4.x)
  2. Switch to the 'Scripting' workspace
  3. Open this file and click 'Run Script' (Alt+P)
  4. Press Spacebar to preview the 2-minute camera sequence, or Render -> Render Animation (Ctrl+F12)
"""

import bpy
import math
from mathutils import Vector

# ------------------------------------------------------------------
# 1. CLEAN SCENE & RENDER SETUP (1920x1080, 30fps, 120s = 3600 frames)
# ------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = 3600
scene.render.fps = 30
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100

# Pick EEVEE safely across Blender 3.x / 4.x
for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
    try:
        scene.render.engine = eng
        break
    except TypeError:
        pass

scene.render.image_settings.file_format = "FFMPEG"
scene.render.ffmpeg.format = "MPEG4"
scene.render.ffmpeg.codec = "H264"
scene.render.filepath = "//dark_morning_anime_blender.mp4"

# Enable Freestyle for crisp 2D anime ink outlines
scene.render.use_freestyle = True
scene.render.line_thickness = 2.0

# ------------------------------------------------------------------
# 2. DARK MORNING WORLD & LIGHTING
# ------------------------------------------------------------------
world = bpy.data.worlds.new("DarkMorningWorld")
scene.world = world
world.use_nodes = True
wnodes = world.node_tree.nodes
wlinks = world.node_tree.links
wnodes.clear()

w_out = wnodes.new("ShaderNodeOutputWorld")
w_bg = wnodes.new("ShaderNodeBackground")
w_bg.inputs["Color"].default_value = (0.04, 0.065, 0.12, 1.0)
w_bg.inputs["Strength"].default_value = 0.85
wlinks.new(w_bg.outputs["Background"], w_out.inputs["Surface"])

# Cold dawn directional key light
sun_data = bpy.data.lights.new("ColdDawnSun", type="SUN")
sun_data.energy = 2.2
sun_data.color = (0.68, 0.80, 1.0)
sun_obj = bpy.data.objects.new("ColdDawnSun", sun_data)
bpy.context.collection.objects.link(sun_obj)
sun_obj.rotation_euler = (math.radians(58), 0, math.radians(-32))

# Subtle crimson rim light near the villain
rim_data = bpy.data.lights.new("CrimsonRim", type="POINT")
rim_data.energy = 450
rim_data.color = (0.95, 0.14, 0.22)
rim_obj = bpy.data.objects.new("CrimsonRim", rim_data)
bpy.context.collection.objects.link(rim_obj)
rim_obj.location = (0, -2.5, 2.8)

# ------------------------------------------------------------------
# 3. CEL-SHADED ANIME MATERIAL HELPER
# ------------------------------------------------------------------
def make_toon_mat(name, base_rgba, shadow_rgba=None, emission=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    if emission > 0:
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = base_rgba
        em.inputs["Strength"].default_value = emission
        nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
        return mat

    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    diff.inputs["Color"].default_value = base_rgba
    s2r = nt.nodes.new("ShaderNodeShaderToRGB")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = shadow_rgba or (
        base_rgba[0] * 0.42, base_rgba[1] * 0.46, base_rgba[2] * 0.56, 1.0
    )
    ramp.color_ramp.elements[1].position = 0.35
    ramp.color_ramp.elements[1].color = base_rgba

    nt.links.new(diff.outputs["BSDF"], s2r.inputs["Shader"])
    nt.links.new(s2r.outputs["Color"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], out.inputs["Surface"])
    return mat

mat_cloud = make_toon_mat("CloudToon", (0.14, 0.20, 0.30, 1.0), (0.04, 0.06, 0.11, 1.0))
mat_ground = make_toon_mat("StreetToon", (0.11, 0.14, 0.20, 1.0), (0.04, 0.05, 0.08, 1.0))
mat_house = make_toon_mat("HouseToon", (0.16, 0.20, 0.28, 1.0), (0.06, 0.08, 0.13, 1.0))
mat_roof = make_toon_mat("RoofToon", (0.08, 0.11, 0.18, 1.0), (0.03, 0.04, 0.07, 1.0))
mat_blood = make_toon_mat("BloodToon", (0.62, 0.04, 0.07, 1.0), (0.30, 0.01, 0.02, 1.0))
mat_steel = make_toon_mat("KatanaSteel", (0.86, 0.91, 0.98, 1.0), (0.38, 0.45, 0.58, 1.0))
mat_villain = make_toon_mat("VillainCloak", (0.05, 0.06, 0.09, 1.0), (0.02, 0.02, 0.03, 1.0))
mat_skin = make_toon_mat("SkinToon", (0.82, 0.68, 0.62, 1.0), (0.50, 0.38, 0.35, 1.0))
mat_eye_glow = make_toon_mat("EyeCrimson", (1.0, 0.12, 0.18, 1.0), emission=6.0)
mat_white_court = make_toon_mat("WhiteCourtMarble", (0.90, 0.93, 0.98, 1.0), (0.62, 0.69, 0.80, 1.0))
mat_servant = make_toon_mat("ServantRobe", (0.19, 0.30, 0.48, 1.0), (0.08, 0.13, 0.22, 1.0))
mat_chief = make_toon_mat("ChiefGold", (0.82, 0.68, 0.32, 1.0), (0.45, 0.34, 0.14, 1.0))

def add_box(name, loc, scale, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    return obj

# ------------------------------------------------------------------
# 4. BUILD ENVIRONMENT: CLOUDS, EMPTY TOWN, BLOOD, ROYAL WHITE COURT
# ------------------------------------------------------------------
# Street ground
add_box("StreetGround", (0, 20, -0.2), (48, 95, 0.4), mat_ground)

# Dark storm cloud layer high above the town (Act I)
for i in range(18):
    cx = (i % 6 - 2.5) * 9.0
    cy = (i // 6) * 10.0 - 4.0
    cz = 22.0 + (i % 3) * 2.2
    bpy.ops.mesh.primitive_uv_sphere_add(radius=4.8, location=(cx, cy, cz))
    cl = bpy.context.active_object
    cl.name = f"DarkCloud_{i}"
    cl.scale = (1.6, 1.2, 0.55)
    cl.data.materials.append(mat_cloud)

# Empty town houses lining the street (left & right)
for side in (-1, 1):
    for row in range(6):
        hy = -10 + row * 7.5
        hx = side * 9.5
        add_box(f"House_{side}_{row}", (hx, hy, 2.8), (6.2, 6.0, 5.6), mat_house)
        add_box(f"Roof_{side}_{row}", (hx, hy, 6.0), (7.0, 6.8, 1.2), mat_roof)
        # Blood splatters appearing upon building walls
        if row in (1, 2, 4):
            add_box(
                f"BloodWall_{side}_{row}",
                (hx - side * 3.16, hy, 2.4 + (row % 2) * 0.7),
                (0.12, 1.6, 1.8),
                mat_blood,
            )

# Royal White Court (Town Capital at Y = +36)
add_box("CourtPlaza", (0, 42, 0.05), (36, 26, 0.3), mat_white_court)
for s in range(5):
    add_box(f"CourtStep_{s}", (0, 32 + s * 1.1, 0.25 + s * 0.28), (18 - s * 1.0, 1.2, 0.3), mat_white_court)

add_box("PalaceFacade", (0, 46, 6.5), (26, 4.0, 11.0), mat_white_court)
for px in (-10, -6.5, -3.5, 3.5, 6.5, 10):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.55, depth=9.5, location=(px, 43.2, 5.5))
    col = bpy.context.active_object
    col.name = f"CourtPillar_{px}"
    col.data.materials.append(mat_white_court)

# ------------------------------------------------------------------
# 5. CHARACTERS & KATANA PROP
# ------------------------------------------------------------------
# Villain parent empty (walks from street into white court)
villain = bpy.data.objects.new("VillainRig", None)
bpy.context.collection.objects.link(villain)
villain.location = (0, -4.0, 0.0)

v_body = add_box("VillainCloak", (0, 0, 1.05), (0.75, 0.45, 1.65), mat_villain)
v_body.parent = villain
v_head = bpy.ops.mesh.primitive_uv_sphere_add(radius=0.26, location=(0, 0, 2.15))
v_head_obj = bpy.context.active_object
v_head_obj.name = "VillainHead"
v_head_obj.data.materials.append(mat_skin)
v_head_obj.parent = villain

# Glowing crimson anime eyes
for ex in (-0.09, 0.09):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, location=(ex, -0.23, 2.18))
    eye = bpy.context.active_object
    eye.name = f"VillainEye_{ex}"
    eye.data.materials.append(mat_eye_glow)
    eye.parent = villain

# Katana + Blood coating attached to blade
katana = add_box("KatanaBlade", (0.58, 0.35, 0.72), (0.04, 1.45, 0.09), mat_steel)
katana.rotation_euler = (math.radians(-28), 0, math.radians(-10))
katana.parent = villain
katana_blood = add_box("KatanaBlood", (0.58, 0.65, 0.60), (0.048, 0.85, 0.07), mat_blood)
katana_blood.rotation_euler = (math.radians(-28), 0, math.radians(-10))
katana_blood.parent = villain

# Servant (spots villain at court & sprints to Chief)
servant = bpy.data.objects.new("ServantRig", None)
bpy.context.collection.objects.link(servant)
servant.location = (-3.5, 36.0, 1.3)
s_body = add_box("ServantBody", (0, 0, 0.9), (0.6, 0.4, 1.5), mat_servant)
s_body.parent = servant
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.23, location=(0, 0, 1.85))
s_head = bpy.context.active_object
s_head.data.materials.append(mat_skin)
s_head.parent = servant

# Chief on elevated royal throne inside court
chief_throne = add_box("ChiefThrone", (0, 56.0, 2.4), (2.2, 1.4, 3.2), mat_white_court)
chief = add_box("ChiefBody", (0, 55.2, 2.1), (0.85, 0.55, 1.65), mat_chief)

# Villain walks forward across Acts II–IV
villain.location = (0, -4.0, 0)
villain.keyframe_insert(data_path="location", frame=1)
villain.location = (0, 4.0, 0)
villain.keyframe_insert(data_path="location", frame=1980)
villain.location = (0, 31.0, 0.6)
villain.keyframe_insert(data_path="location", frame=2520)

# Servant runs inside toward the Chief (Act V -> VI)
servant.location = (-3.5, 36.0, 1.3)
servant.keyframe_insert(data_path="location", frame=2520)
servant.location = (-1.5, 52.0, 1.3)
servant.keyframe_insert(data_path="location", frame=3000)

# ------------------------------------------------------------------
# 6. CAMERA CHOREOGRAPHY (6 Acts across 3600 frames)
# ------------------------------------------------------------------
cam_data = bpy.data.cameras.new("AnimeCam")
cam_data.lens = 35
cam_obj = bpy.data.objects.new("AnimeCam", cam_data)
bpy.context.collection.objects.link(cam_obj)
scene.camera = cam_obj

def key_cam(frame, loc, target):
    cam_obj.location = Vector(loc)
    direction = Vector(target) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam_obj.keyframe_insert(data_path="location", frame=frame)
    cam_obj.keyframe_insert(data_path="rotation_euler", frame=frame)

# Act I (0-22s): From ABOVE dark storm clouds down to below the town
key_cam(1,    (0, -28, 30), (0, 10, 18))
key_cam(660,  (0, -22, 5.2), (0, 12, 2.2))

# Act II (22-42s): Empty blood-stained street tracking shot
key_cam(661,  (3.2, -16, 2.5), (-3.0, 6, 2.4))
key_cam(1260, (-2.8, -6, 2.2), (2.5, 16, 2.2))

# Act III (42-66s): Katana focus -> Eyes reveal -> Face reveal
key_cam(1261, (2.2, 2.0, 0.8), (0.58, 4.4, 0.65))   # Katana close-up
key_cam(1620, (0.0, 2.8, 2.18), (0.0, 4.0, 2.18))   # Eyes reveal
key_cam(1980, (0.0, 1.8, 2.05), (0.0, 4.0, 1.95))   # Full face reveal

# Act IV (66-84s): Entering the Royal White Court
key_cam(1981, (0, 18, 4.0), (0, 40, 4.5))
key_cam(2520, (0, 24, 3.2), (0, 42, 4.0))

# Act V (84-100s): Servant spots villain and runs
key_cam(2521, (-5.5, 34, 2.8), (-3.5, 36, 2.8))
key_cam(3000, (-3.5, 48, 3.2), (-1.5, 52, 2.4))

# Act VI (100-120s): Warning the Chief & final villain silhouette
key_cam(3001, (3.2, 49.5, 3.0), (0, 54.5, 2.6))
key_cam(3420, (0, 28.0, 1.8), (0, 31.0, 2.2))
key_cam(3600, (0, 26.5, 1.8), (0, 31.0, 2.4))

print("Dark Morning 2-minute anime scene built successfully! (3600 frames @ 30fps)")
