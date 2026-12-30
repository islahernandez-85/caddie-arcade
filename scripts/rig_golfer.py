import bpy, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="assets/realistic-golfer.glb")
meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
assert meshes, "No meshes"
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    m=o.matrix_world.copy()
    o.parent=None
    o.matrix_world=m
    bpy.context.view_layer.objects.active=o
    o.select_set(True)
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    o.select_set(False)
pts=[v.co for o in meshes for v in o.data.vertices]
lo=Vector(tuple(min(v[i] for v in pts) for i in range(3)))
hi=Vector(tuple(max(v[i] for v in pts) for i in range(3)))
h=hi.z-lo.z
assert h>0
center=(lo+hi)/2
for o in meshes:
    for v in o.data.vertices:
        v.co=(v.co-Vector((center.x,center.y,lo.z)))/h*1.82
arm=bpy.data.armatures.new("GolferSkeleton")
rig=bpy.data.objects.new("GolferRig",arm)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
segments={}
def bone(n,a,b,p=None):
    e=arm.edit_bones.new(n);e.head=a;e.tail=b
    if p:e.parent=arm.edit_bones[p]
    segments[n]=(Vector(a),Vector(b))
bone("root",(0,0,0),(0,0,.15))
bone("hips",(0,0,.86),(0,0,1.04),"root")
bone("spine",(0,0,1.04),(0,0,1.28),"hips")
bone("chest",(0,0,1.28),(0,0,1.48),"spine")
bone("neck",(0,0,1.48),(0,0,1.57),"chest")
bone("head",(0,0,1.57),(0,0,1.8),"neck")
for s,x in [("L",1),("R",-1)]:
    bone("clavicle"+s,(0,0,1.43),(x*.19,0,1.43),"chest")
    bone("upperarm"+s,(x*.19,0,1.43),(x*.29,0,1.15),"clavicle"+s)
    bone("forearm"+s,(x*.29,0,1.15),(x*.32,-.03,.91),"upperarm"+s)
    bone("hand"+s,(x*.32,-.03,.91),(x*.32,-.03,.82),"forearm"+s)
    bone("thigh"+s,(x*.11,0,.91),(x*.12,0,.48),"hips")
    bone("shin"+s,(x*.12,0,.48),(x*.12,0,.10),"thigh"+s)
    bone("foot"+s,(x*.12,0,.10),(x*.12,-.17,.04),"shin"+s)
    bone("toe"+s,(x*.12,-.17,.04),(x*.12,-.25,.04),"foot"+s)
bpy.ops.object.mode_set(mode="OBJECT")
arm.bones["root"].use_deform=False
segments.pop("root")
for o in meshes:
    for mod in list(o.modifiers):
        if mod.type=="ARMATURE":o.modifiers.remove(mod)
    o.vertex_groups.clear()
    groups={n:o.vertex_groups.new(name=n) for n in segments}
    for v in o.data.vertices:
        distances=[]
        for n,(a,b) in segments.items():
            d=b-a
            t=max(0,min(1,(v.co-a).dot(d)/d.length_squared))
            distances.append(((v.co-a-t*d).length,n))
        weights=[(1/(d+.025)**4,n) for d,n in sorted(distances)[:3]]
        total=sum(w for w,n in weights)
        for w,n in weights:groups[n].add([v.index],w/total,"REPLACE")
    o.parent=rig
    mod=o.modifiers.new("Golfer skin","ARMATURE");mod.object=rig;mod.use_deform_preserve_volume=True
# Separate rigid club from deformable skin; parent to the lead hand.
bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=.009,depth=.94)
shaft=bpy.context.object
shaft.name="ClubShaft"
shaft.parent=rig
shaft.parent_type="BONE"
shaft.parent_bone="handL"
shaft.location=(0,.48,0)
shaft.rotation_euler=(math.pi/2,0,0)
bpy.ops.mesh.primitive_cube_add(size=1)
head=bpy.context.object
head.name="ClubHead"
head.parent=shaft
head.location=(0,0,.47)
head.scale=(.12,.055,.045)
bpy.context.scene.render.fps=30
for name,frames in {
"Idle":[(1,0),(31,.025),(61,0)],
"Walk":[(1,0),(8,1),(16,0),(23,-1),(31,0)],
"Swing":[(1,0),(20,-1),(26,.35),(34,1),(49,0)],
"Putt":[(1,0),(20,-.22),(26,.08),(34,.25),(49,0)]
}.items():
    action=bpy.data.actions.new(name)
    rig.animation_data_create()
    rig.animation_data.action=action
    for f,k in frames:
        for b in rig.pose.bones:
            b.rotation_mode="XYZ";b.rotation_euler=(0,0,0)
        def rot(n,x=0,y=0,z=0):rig.pose.bones[n].rotation_euler=(x,y,z)
        if name=="Walk":
            for s,d in [("L",1),("R",-1)]:
                rot("thigh"+s,.35*k*d);rot("shin"+s,max(0,-k*d)*.48);rot("foot"+s,-.15*k*d);rot("toe"+s,max(0,k*d)*.12);rot("upperarm"+s,-.22*k*d);rot("forearm"+s,-.12)
            rot("hips",0,.06*k,0);rot("chest",0,-.08*k,0)
        elif name in ("Swing","Putt"):
            rot("hips",0,.18*k,0);rot("spine",.04,.12*k,0);rot("chest",.04,.22*k,0)
            for s,d in [("L",1),("R",-1)]:
                rot("upperarm"+s,-.18+.22*k,0,d*.12+.18*k)
                rot("forearm"+s,-.22,0,.08*k)
        else:rot("chest",k)
        for b in rig.pose.bones:b.keyframe_insert(data_path="rotation_euler",frame=f,group=b.name)
    track=rig.animation_data.nla_tracks.new();track.name=name;track.strips.new(name,1,action);track.mute=True
    rig.animation_data.action=None
for track in rig.animation_data.nla_tracks:track.mute=False
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
for o in meshes+[shaft,head]:o.select_set(True)
bpy.ops.export_scene.gltf(filepath="assets/animated-golfer.glb",export_format="GLB",use_selection=True,export_animations=True,export_nla_strips=True)
