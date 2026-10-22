"""Build four clothed, rigged medieval humans from the author's reference images.
Blender 5.2: blender -b --factory-startup --python-exit-code 1 --python tools/art/characters/build_reference_humans.py -- [--only cloaked-traveler] [--no-render]
Reads only pinned CC0 MakeHuman asset data. Does not require/install MPFB code.
Meshes/materials/clothing/animation are generated in Blender; textures are original.
"""
import argparse, gzip, json, math, random, sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector, Quaternion

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / 'assets/third-party/makehuman-base'
OUTPUT = ROOT / 'assets/art/characters/reference-humans'
OUTPUT.mkdir(parents=True, exist_ok=True)
TEXTURES = OUTPUT / 'textures'
TEXTURES.mkdir(exist_ok=True)
PREVIEWS = OUTPUT / 'previews'
PREVIEWS.mkdir(exist_ok=True)
RNG = random.Random(20620)
CONFIGS = {
 'cloaked-traveler': dict(title='Cloaked traveler', shirt='#b9a88a', trousers='#5b5144', hair='#35251d', skin='#bd8b6b', cloak=True, vest=True, beard=False, tunic=False, cap=False, youth=False),
 'woodcutter': dict(short_sleeve=True,title='Woodcutter', shirt='#c0aa78', trousers='#3d6145', hair='#453024', skin='#b48365', cloak=False, vest=False, beard=True, tunic=False, cap=False, youth=False),
 'tunic-traveler': dict(title='Long-tunic traveler', shirt='#9d927b', trousers='#4a5965', hair='#33251b', skin='#ba8b72', cloak=False, vest=False, beard=True, tunic=True, cap=True, youth=False),
 'vest-villager': dict(title='Vest and shirt villager', shirt='#d1c9b3', trousers='#36332e', hair='#a26d35', skin='#c39375', cloak=False, vest=True, beard=False, tunic=False, cap=False, youth=True),
}

def read_base():
    vertices, uv, faces = [], [], []
    group = ''
    for line in (SOURCE/'base.obj').read_text().splitlines():
        fields = line.split()
        if not fields: continue
        if fields[0] == 'v': vertices.append([float(v) for v in fields[1:4]])
        elif fields[0] == 'vt': uv.append([float(v) for v in fields[1:3]])
        elif fields[0] == 'g': group = fields[1]
        elif fields[0] == 'f':
            face, tex = [], []
            for value in fields[1:]:
                parts = value.split('/'); face.append(int(parts[0])-1); tex.append(int(parts[1])-1 if len(parts)>1 and parts[1] else 0)
            faces.append((face, tex, group))
    vertices = np.asarray(vertices, dtype=float)
    with gzip.open(SOURCE/'caucasian-male-young.target.gz', 'rt') as f:
        for line in f:
            if not line.strip() or line.startswith('#'): continue
            i, x, y, z = line.split(); vertices[int(i)] += [float(x),float(y),float(z)]
    low = vertices[:13380,1].min(); scale = 1.6 / np.ptp(vertices[:13380,1])
    coords = np.column_stack((vertices[:,0]*scale, -vertices[:,2]*scale, (vertices[:,1]-low)*scale))
    groups = json.loads((SOURCE/'basemesh_vertex_groups.json').read_text())
    weights = json.loads((SOURCE/'weights.game_engine.json').read_text())['weights']
    return coords, uv, faces, groups, weights

COORDS, UV, FACES, GROUPS, WEIGHTS = read_base()
BASE_COORDS=COORDS.copy()
BONE_NAMES = list(WEIGHTS)
W = {name: np.zeros(len(COORDS)) for name in BONE_NAMES}
for name, pairs in WEIGHTS.items():
    for i, weight in pairs: W[name][i] = weight

def group_indices(name):
    return [i for first,last in GROUPS[name] for i in range(first,last+1)]

def group_center(name):
    return Vector(COORDS[group_indices(name)].mean(axis=0))

def rgba(hexcolor):
    s=hexcolor.lstrip('#'); rgb=[int(s[i:i+2],16)/255 for i in (0,2,4)]
    return (*[v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in rgb],1)

def mesh_object(name, vertices, polygons, material, weights=None, uv_faces=None):
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(vertices, [], polygons); mesh.update()
    obj=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(obj); mesh.materials.append(material)
    for p in mesh.polygons:p.use_smooth=True
    if uv_faces is not None:
        layer=mesh.uv_layers.new(name='UVMap')
        for poly, coords in zip(mesh.polygons, uv_faces):
            for loop, coord in zip(poly.loop_indices,coords):layer.data[loop].uv=coord
    else:
        layer=mesh.uv_layers.new(name='UVMap')
        for poly in mesh.polygons:
            for loop in poly.loop_indices:
                v=mesh.vertices[mesh.loops[loop].vertex_index].co
                layer.data[loop].uv=(v.x*3+v.y*.6,v.z*3)
    if weights:
        by_bone={}
        for i, pairs in enumerate(weights):
            total=sum(pairs.values()) or 1
            for bone, weight in pairs.items():
                if weight>1e-5:by_bone.setdefault(bone,[]).append((i,weight/total))
        for bone,pairs in by_bone.items():
            vg=obj.vertex_groups.new(name=bone)
            for i,weight in pairs:vg.add([i],weight,'REPLACE')
    return obj

TEXTURE_CACHE={}
def image_texture(color, family):
    key=(color,family)
    if key in TEXTURE_CACHE:return TEXTURE_CACHE[key]
    n=2048; y,x=np.mgrid[0:n,0:n].astype(np.float32)
    rng=np.random.default_rng(220)
    broad=(np.sin(x*.017)+np.cos(y*.021)+np.sin((x+y)*.009))*.018
    if family=='cloth':
        weave=(np.sin(x*math.tau/8)*np.sin(y*math.tau/8))*.035
        grain=weave+broad+rng.normal(0,.012,(n,n))
    elif family=='leather':
        grain=broad+np.sin(x*.21+np.sin(y*.15)*4)*.012+rng.normal(0,.018,(n,n))
    elif family=='hair':
        grain=np.sin(x*.26+np.sin(y*.013)*4)*.06+broad+rng.normal(0,.008,(n,n))
    else:grain=broad*.15+rng.normal(0,.004,(n,n))
    base=np.asarray(rgba(color)[:3],dtype=np.float32)
    pixels=np.ones((n,n,4),dtype=np.float32)
    pixels[:,:,:3]=np.clip(base[None,None,:]*(1+grain[:,:,None]),0,1)
    image=bpy.data.images.new(f'{family}-{color[1:]}-2k',n,n,alpha=False)
    image.colorspace_settings.name='Linear Rec.709';image.pixels.foreach_set(pixels.ravel())
    image.filepath_raw=str(TEXTURES/f'{family}-{color[1:]}.png');image.file_format='PNG';image.save();image.pack()
    TEXTURE_CACHE[key]=image
    return image

NORMAL_CACHE={}
def normal_texture(family):
    if family in NORMAL_CACHE:return NORMAL_CACHE[family]
    n=1024;y,x=np.mgrid[0:n,0:n].astype(np.float32);rng=np.random.default_rng(180)
    if family=='cloth':h=np.sin(x*math.tau/8)*np.sin(y*math.tau/8)*.065+rng.normal(0,.006,(n,n))
    elif family=='leather':h=np.sin(x*.3+np.sin(y*.2)*2)*.15+rng.normal(0,.13,(n,n))
    elif family=='hair':h=np.sin(x*.28+np.sin(y*.021)*3)*.5
    else:h=rng.normal(0,.035,(n,n))
    gy,gx=np.gradient(h);norm=np.stack((-gx,-gy,np.ones_like(h)),axis=2);norm/=np.linalg.norm(norm,axis=2,keepdims=True)
    pixels=np.ones((n,n,4),dtype=np.float32);pixels[:,:,:3]=norm*.5+.5
    image=bpy.data.images.new(f'{family}-micro-normal',n,n,alpha=False);image.colorspace_settings.name='Non-Color'
    image.pixels.foreach_set(pixels.ravel());image.filepath_raw=str(TEXTURES/f'{family}-normal.png');image.file_format='PNG';image.save();image.pack()
    NORMAL_CACHE[family]=image;return image

def material(name,color,roughness=.85,family='cloth',metallic=0):
    mat=bpy.data.materials.new(name);mat.use_nodes=True;mat.diffuse_color=rgba(color)
    tree=mat.node_tree;bsdf=tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=rgba(color)
    bsdf.inputs['Roughness'].default_value=roughness;bsdf.inputs['Metallic'].default_value=metallic
    if family:
        tex=tree.nodes.new('ShaderNodeTexImage');tex.image=image_texture(color,family);tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
        normal=tree.nodes.new('ShaderNodeTexImage');normal.image=normal_texture(family)
        mapping=tree.nodes.new('ShaderNodeNormalMap');mapping.inputs['Strength'].default_value=.35 if family=='skin' else .75
        tree.links.new(normal.outputs['Color'],mapping.inputs['Color']);tree.links.new(mapping.outputs['Normal'],bsdf.inputs['Normal'])
    if family=='skin':bsdf.inputs['Subsurface Weight'].default_value=.055
    return mat

ARMATURE=None
MODEL_OBJECTS=[]
def bind(obj):
    obj.parent=ARMATURE
    mod=obj.modifiers.new('Human skinning','ARMATURE');mod.object=ARMATURE
    MODEL_OBJECTS.append(obj);return obj

def uniform_weights(n,bone):return [{bone:1} for _ in range(n)]

def extract(name, predicate, mat, inflate=0, shape=None):
    chosen=[f for f in FACES if f[2]=='body' and predicate(f[0],COORDS[f[0]].mean(axis=0))]
    ids=sorted({i for f,_,_ in chosen for i in f});remap={old:new for new,old in enumerate(ids)}
    polygons=[[remap[i] for i in f] for f,_,_ in chosen]
    uv_faces=[[UV[i] for i in tex] for _,tex,_ in chosen]
    coords=COORDS[ids].copy()
    obj=mesh_object(name,coords,polygons,mat,[{bone:float(W[bone][i]) for bone in BONE_NAMES if W[bone][i]>.0001} for i in ids],uv_faces)
    for vertex,old in zip(obj.data.vertices,ids):
        vertex.co += vertex.normal*inflate
        if shape:vertex.co=Vector(shape(vertex.co,old))
    obj.data.update();return bind(obj)

def loft(name,rings,mat,bone='spine_01',segments=64,fold=0):
    positions=[];faces=[];uv=[]
    for j,(z,rx,ry,cy) in enumerate(rings):
        for i in range(segments):
            a=i*math.tau/segments; ripple=1+fold*math.sin(a*12+j*.6)
            positions.append((rx*math.sin(a)*ripple,cy+ry*math.cos(a)*ripple,z))
        if j:
            for i in range(segments):
                k=(i+1)%segments;faces.append(((j-1)*segments+i,(j-1)*segments+k,j*segments+k,j*segments+i));uv.append(((i/segments,(j-1)/len(rings)),(k/segments,(j-1)/len(rings)),(k/segments,j/len(rings)),(i/segments,j/len(rings))))
    return bind(mesh_object(name,positions,faces,mat,uniform_weights(len(positions),bone),uv))

def curve_tube(name,points,radius,mat,bone='head',resolution=3):
    curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.resolution_u=resolution
    curve.bevel_depth=radius;curve.bevel_resolution=2
    spline=curve.splines.new('BEZIER');spline.bezier_points.add(len(points)-1)
    for p,co in zip(spline.bezier_points,points):p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    obj=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(obj);curve.materials.append(mat)
    bpy.context.view_layer.objects.active=obj;obj.select_set(True);bpy.ops.object.convert(target='MESH');obj=bpy.context.object;obj.select_set(False)
    vg=obj.vertex_groups.new(name=bone);vg.add(list(range(len(obj.data.vertices))),1,'REPLACE')
    return bind(obj)

def sphere(name,center,scale,mat,bone='head',segments=24,rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=center)
    obj=bpy.context.object;obj.name=name;obj.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.data.materials.append(mat)
    for p in obj.data.polygons:p.use_smooth=True
    vg=obj.vertex_groups.new(name=bone);vg.add(list(range(len(obj.data.vertices))),1,'REPLACE')
    obj.select_set(False);return bind(obj)

def make_rig():
    global ARMATURE
    definition=json.loads((SOURCE/'rig.game_engine.json').read_text())
    arm=bpy.data.armatures.new('human-deform-skeleton');obj=bpy.data.objects.new('human-rig',arm);bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj;obj.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
    def resolve(position):
        if position.get('strategy')=='CUBE':return group_center(position['cube_name'])
        return Vector(COORDS[position['vertex_indices']].mean(axis=0))
    for name,definition_bone in definition.items():
        b=arm.edit_bones.new(name);b.head=resolve(definition_bone['head']);b.tail=resolve(definition_bone['tail']);b.roll=definition_bone.get('roll',0)
        if (b.tail-b.head).length<.001:b.tail=b.head+Vector((0,0,.015))
    for name,d in definition.items():
        if d['parent']:arm.edit_bones[name].parent=arm.edit_bones[d['parent']]
    bpy.ops.object.mode_set(mode='OBJECT');obj.select_set(False);ARMATURE=obj;return obj

def face_and_hair(config,mats):
    for side in ['l','r']:
        c=group_center('joint-'+side+'-eye')
        sphere('eye-white-'+side,c,(.0113,.0112,.0105),mats['eye'])
        iris=c+Vector((0,-.0104,0));sphere('iris-'+side,iris,(.0051,.0016,.0051),mats['iris'],segments=24,rings=12)
        sphere('pupil-'+side,iris+Vector((0,-.00145,0)),(.0022,.0006,.0022),mats['pupil'],segments=16,rings=8)
        sphere('eye-catchlight-'+side,iris+Vector((-.0018,-.00205,.002)),(.0011,.0005,.0011),mats['eye'],segments=12,rings=8)
        x=c.x;z=c.z+.018
        curve_tube('eyebrow-'+side,[(x-.014,-.129,z-.002),(x,-.133,z+.002),(x+.014,-.127,z)],.0022,mats['hair'])
    # Hair is a shaped scalp cap plus tapered swept locks, not particle hair.
    center=Vector((0,-.042,1.511));rx,ry,rz=.079,.090,.105
    positions=[];faces=[];segments=64;rows=20
    for j in range(rows):
        for i in range(segments):
            angle=i*math.tau/segments
            end=(1.30 if config['cloak'] else 1.12)+(1.02 if config['cloak'] else .88)*(1-math.cos(angle))*.5
            phi=.01+(end-.01)*j/(rows-1)
            positions.append(center+Vector((rx*math.sin(phi)*math.sin(angle),-ry*math.sin(phi)*math.cos(angle),rz*math.cos(phi))))
            if j:
                k=(i+1)%segments;faces.append(((j-1)*segments+i,(j-1)*segments+k,j*segments+k,j*segments+i))
    bind(mesh_object('sculpted-hair-cap',positions,faces,mats['hair'],uniform_weights(len(positions),'head')))
    count=34 if config['cap'] else 58
    for lock in range(count):
        a=lock*2.39996;start=.16+(lock%5)*.09
        end=((1.42 if math.cos(a)>.4 else 2.28) if config['cloak'] else (1.23 if math.cos(a)>.4 else 1.98))+RNG.uniform(-.15,.12)
        verts=[];polys=[]
        for row in range(8):
            t=row/7;phi=start+(end-start)*t;theta=a+.35*math.sin(t*math.pi)+(.28 if config['youth'] else -.26)*t
            c=center+Vector(((rx+.004)*math.sin(phi)*math.sin(theta),-(ry+.004)*math.sin(phi)*math.cos(theta),(rz+.005)*math.cos(phi)))
            width=(.008+RNG.random()*.002)*(math.sin(math.pi*t)**.4+.15)*(1-.85*t**6)
            tangent=Vector((math.cos(theta),math.sin(theta),0));out=(c-center).normalized()
            for side in range(5):
                q=side*math.tau/5;verts.append(c+tangent*math.cos(q)*width+out*math.sin(q)*width*.38)
            if row:
                for k in range(5):polys.append(((row-1)*5+k,(row-1)*5+(k+1)%5,row*5+(k+1)%5,row*5+k))
        bind(mesh_object('hair-lock-%02d'%lock,verts,polys,mats['hair'],uniform_weights(len(verts),'head')))
    if config['beard']:
        extract('short-jaw-beard',lambda ids,c:1.410<c[2]<1.455 and c[1]<-.085 and abs(c[0])<.064 and not(abs(c[0])<.021 and c[2]>1.428),mats['hair'],.0015)
        for sign in [-1,1]:
            curve_tube('short-moustache',[(sign*.002,-.154,1.447),(sign*.011,-.153,1.444),(sign*.020,-.145,1.441)],.0017,mats['hair'])
    if config['cap']:
        loft('green-wool-cap',[(1.546,.078,.084,-.042),(1.585,.079,.085,-.042),(1.629,.067,.074,-.032),(1.654,.001,.001,-.020)],mats['green'],'head',fold=.025)
        loft('cap-stitched-band',[(1.548,.082,.088,-.042),(1.563,.082,.088,-.042)],mats['leather'],'head')

def clothes(config,mats):
    arm_bones=['upperarm_l','upperarm_r','lowerarm_l','lowerarm_r','clavicle_l','clavicle_r']
    torso=['spine_01','spine_02','spine_03']+arm_bones
    arm_weight=sum(W[n] for n in arm_bones)
    shirt_weight=sum(W[n] for n in torso)
    hand_weight=sum(W[n] for n in BONE_NAMES if any(k in n for k in ['hand','index','middle','ring','pinky','thumb']))
    def shirt(ids,c):return c[2]>.86 and shirt_weight[ids].mean()>.32 and hand_weight[ids].mean()<.32
    def puff(p,index):
        # A little ease and fine uneven folds, never a skin-tight bodysuit.
        if arm_weight[index]>.4:p.x += math.copysign(.007,p.x)
        else:
            p.x*=1.08;p.y*=1.12
            p.y+=.004*math.sin(p.z*58+p.x*40)
        return p
    for side in ['l','r']:
        a=group_center('joint-'+side+'-shoulder');b=group_center('joint-'+side+'-elbow');c=group_center('joint-'+side+'-hand')
        verts=[];polys=[];weights=[];rows=19;segments=32
        for row in range(rows):
            t=row/(rows-1) * (.56 if config.get('short_sleeve') else 1.0)
            if t<.52:
                u=t/.52;center=a.lerp(b,u);axis=(b-a).normalized();radius=.064*(1-u)+.044*u
            else:
                u=(t-.52)/.48;center=b.lerp(c,u);axis=(c-b).normalized();radius=.044*(1-u)+.030*u
            center.x-= (1 if side=='l' else -1)*.038*max(0,1-t/.24)
            v=axis.cross(Vector((0,1,0))).normalized();w=axis.cross(v).normalized()
            elbow_blend=max(0,min(1,(t-.42)/.2))
            for i in range(segments):
                theta=i*math.tau/segments;fold=1+.045*math.sin(theta*7+t*10)
                verts.append(center+(v*math.cos(theta)+w*math.sin(theta))*radius*fold)
                shoulder=max(0,1-t/.24)
                weights.append({'spine_03':shoulder,'upperarm_'+side:(1-elbow_blend)*(1-shoulder),'lowerarm_'+side:elbow_blend*(1-shoulder)})
                if row:
                    k=(i+1)%segments;polys.append(((row-1)*segments+i,(row-1)*segments+k,row*segments+k,row*segments+i))
        polys.append(tuple(reversed(range(segments))))
        sleeve=bind(mesh_object('tailored-linen-sleeve-'+side,verts,polys,mats['shirt'],weights))
        solid=sleeve.modifiers.new('Cuff thickness','SOLIDIFY');solid.thickness=.002
    loft('linen-shirt-body',[(.978,.148,.111,.004),(.99,.146,.108,0),(1.10,.158,.117,-.002),(1.22,.174,.121,-.004),(1.29,.178,.106,-.004),(1.37,.065,.061,-.012)],mats['shirt'],'spine_02',fold=.018)
    head_hand=sum(W[n] for n in BONE_NAMES if n in ['head','neck_01'] or any(k in n for k in ['hand','index','middle','ring','pinky','thumb']))
    forearm=W['lowerarm_l']+W['lowerarm_r']
    extract('skin-face-neck-and-hands',lambda ids,c:(head_hand[ids].mean()>.28 and not shirt(ids,c)) or (config.get('short_sleeve') and forearm[ids].mean()>.45),mats['skin'])
    leg_weight=sum(W[n] for n in ['pelvis','thigh_l','thigh_r','calf_l','calf_r','foot_l','foot_r'])
    extract('loose-work-trousers',lambda ids,c:.31<c[2]<.93 and leg_weight[ids].mean()>.65,mats['trousers'],.012,
      lambda p,i:(p.x*1.035,p.y*1.1+.004*math.sin(p.z*47+p.x*55),p.z))
    hem=.69 if config['tunic'] else .84
    skirtmat=mats['shirt']
    loft('tunic-flared-hem',[(hem,.211,.183,.008),(hem+.018,.211,.183,.008),(max(.82,hem+.04),.192,.172,.002),(.92,.176,.159,-.002),(.975,.167,.151,0)],skirtmat,'pelvis',fold=.045)
    loft('hem-binding',[(hem,.213,.185,.008),(hem+.014,.213,.185,.008)],mats['trim'],'pelvis',fold=.045)
    if config['vest']:
        rings=[(.925,.163,.126,.002),(1.02,.158,.122,0),(1.14,.179,.133,-.002),(1.24,.184,.126,-.004),(1.30,.182,.112,-.004),(1.366,.071,.068,-.012)]
        verts=[];faces=[];segments=64
        for j,(z,rx,ry,cy) in enumerate(rings):
            for i in range(segments):
                a=i*math.tau/segments;verts.append(((rx+.009)*math.sin(a),cy+(ry+.009)*math.cos(a),z))
                if j:
                    front_distance=abs(a-math.pi)
                    if front_distance<.29+(j/len(rings))*.07:continue
                    k=(i+1)%segments;faces.append(((j-1)*segments+i,(j-1)*segments+k,j*segments+k,j*segments+i))
        vest=bind(mesh_object('open-brown-leather-jerkin',verts,faces,mats['vest'],uniform_weights(len(verts),'spine_02')))
        solid=vest.modifiers.new('Leather thickness','SOLIDIFY');solid.thickness=.003
        for sign in [-1,1]:
            curve_tube('jerkin-front-binding',[(sign*.054,-.105,.94),(sign*.053,-.126,1.15),(sign*.066,-.091,1.30),(sign*.052,-.052,1.37)],.004,mats['trim'],'spine_02')
    if config['youth']:
        for sign in [-1,1]:
            verts=[];polys=[]
            for j in range(12):
                t=j/11;z=.65+t*.31;rx=.220-t*.036;ry=.19-t*.023
                for i in range(28):
                    a=sign*(.18+(math.pi-.45)*i/27)
                    verts.append((rx*math.sin(a),ry*math.cos(a)+.01,z))
                    if j and i:polys.append(((j-1)*28+i-1,(j-1)*28+i,j*28+i,j*28+i-1))
            bind(mesh_object('long-vest-coattail',verts,polys,mats['vest'],uniform_weights(len(verts),'pelvis')))
    if config['tunic']:
        loft('blue-cloth-sash',[(.956,.178,.163,0),(.982,.178,.163,0)],mats['blue'],'pelvis',fold=.025)
        for side in [-1,1]:curve_tube('sash-tail',[(.12,-.083,.975),(.13+side*.006,-.13,.88),(.14+side*.013,-.13,.75)],.010,mats['blue'],'pelvis')
    else:
        loft('leather-belt',[(.963,.178,.163,0),(.994,.178,.163,0)],mats['leather'],'pelvis')
        # Rectangular buckle with an open center and prong.
        for x in [-.023,.023]:curve_tube('brass-buckle-side',[(x,-.168,.963),(x,-.168,.995)],.003,mats['brass'],'pelvis',1)
        for z in [.963,.995]:curve_tube('brass-buckle-cross',[(-.023,-.168,z),(.023,-.168,z)],.003,mats['brass'],'pelvis',1)
        curve_tube('buckle-prong',[(0,-.172,.980),(.020,-.172,.980)],.002,mats['brass'],'pelvis',1)
        pouch=sphere('belt-pouch',(.14,-.085,.926),(.043,.025,.052),mats['leather'],'pelvis')
        sphere('pouch-flap',(.14,-.105,.95),(.041,.008,.025),mats['vest'],'pelvis')
    # Crossed lacing down the collar, visible at a normal portrait distance.
    for i in range(5):
        z=1.34+i*.012
        curve_tube('collar-lace-%d'%i,[(-.019,-.114,z),(.019,-.114,z+.012)],.0017,mats['trim'],'spine_03',1)
    for sign,side in [(1,'l'),(-1,'r')]:
        ankle=group_center('joint-'+side+'-ankle') if 'joint-'+side+'-ankle' in GROUPS else group_center('joint-'+side+'-foot-2')
        x=ankle.x
        sphere('boot-foot-'+side,(x,-.067,.062),(.052,.114,.048),mats['leather'],'foot_'+side,32,20)
        sphere('boot-sole-'+side,(x,-.068,.016),(.055,.118,.013),mats['sole'],'foot_'+side,32,12)
        boot=loft('boot-shaft-'+side,[(.065,.048,.047,-.008),(.13,.047,.047,.0),(.25,.050,.046,.001),(.34,.053,.049,.003)],mats['leather'],'calf_'+side,40,fold=.025)
        for v in boot.data.vertices:v.co.x+=x
        for i in range(5):
            z=.13+i*.035
            curve_tube('boot-wrap-'+side+str(i),[(x-.048,-.017,z),(x,-.052,z+.012),(x+.048,-.015,z+.020)],.003,mats['trim'],'calf_'+side)
    if config['cloak']:
        verts=[];faces=[];cols=64;rows=30
        for row in range(rows):
            t=row/(rows-1);z=1.345-t*.985
            rx=.19+.19*t;ry=.11+.17*t;cy=.012+.095*t
            for col in range(cols):
                a=(-2.22+4.44*col/(cols-1));fold=.013*math.sin(a*9+t*.7)*math.sin(t*math.pi/2)
                verts.append((math.sin(a)*(rx+fold),cy+math.cos(a)*(ry+fold),z+.025*math.sin(a*6)*t**4))
                if row and col:faces.append(((row-1)*cols+col-1,(row-1)*cols+col,row*cols+col,row*cols+col-1))
        weights=[]
        for row in range(rows):
            t=row/(rows-1)
            for col in range(cols):weights.append({'spine_03':1-t,'pelvis':t})
        cloak=bind(mesh_object('draped-wool-cloak',verts,faces,mats['cloak'],weights))
        solid=cloak.modifiers.new('Wool edge thickness','SOLIDIFY');solid.thickness=.004
        # Rolled, folded hood resting on the shoulders.
        loft('folded-hood-and-cowl',[(1.34,.125,.091,.015),(1.355,.137,.103,.022),(1.38,.097,.081,.010),(1.40,.067,.061,-.010)],mats['cloak'],'spine_03',64,fold=.025)
        sphere('cloak-clasp',(.075,-.081,1.36),(.014,.006,.014),mats['brass'],'spine_03')


    # Long outer garments must sit outside both thigh envelopes, not just the torso ellipse.
    for obj in list(MODEL_OBJECTS):
        if config['tunic'] and obj.name in ['tunic-flared-hem','hem-binding']:
            for vertex in obj.data.vertices:vertex.co.x*=1.18;vertex.co.y*=1.35
        if config['youth'] and obj.name in ['tunic-flared-hem','hem-binding']:
            MODEL_OBJECTS.remove(obj);bpy.data.objects.remove(obj,do_unlink=True)
        elif config['youth'] and obj.name.startswith('long-vest-coattail'):
            for vertex in obj.data.vertices:vertex.co.x*=1.16;vertex.co.y*=1.28


def animate(rig):
    scene=bpy.context.scene;scene.render.fps=30
    rotations={name:rig.data.bones[name].matrix_local.to_quaternion() for name in rig.pose.bones.keys()}
    def q(name,axis,angle):return Quaternion(rotations[name].inverted()@Vector(axis),angle)
    clips=[('idle',90),('walk',30),('interact-right',60),('sit',60)]
    for title,end in clips:
        action=bpy.data.actions.new(title);action.use_fake_user=True
        rig.animation_data_create();rig.animation_data.action=action
        for frame in range(1,end+1,3):
            phase=(frame-1)/(end-1)*math.tau
            for b in rig.pose.bones:
                b.rotation_mode='QUATERNION';b.rotation_quaternion=Quaternion();b.location=(0,0,0)
            for sign,side in [(1,'l'),(-1,'r')]:
                upper='upperarm_'+side;lower='lowerarm_'+side
                rig.pose.bones[upper].rotation_quaternion=q(upper,(0,1,0),sign*.56)
                rig.pose.bones[lower].rotation_quaternion=q(lower,(1,0,0),-.10)
                if title=='walk':
                    swing=math.sin(phase+(0 if sign==1 else math.pi))
                    rig.pose.bones['thigh_'+side].rotation_quaternion=q('thigh_'+side,(1,0,0),swing*.40)
                    rig.pose.bones['calf_'+side].rotation_quaternion=q('calf_'+side,(1,0,0),max(0,-swing)*.50)
                    rig.pose.bones[upper].rotation_quaternion=q(upper,(1,0,0),-swing*.23)@rig.pose.bones[upper].rotation_quaternion
                    rig.pose.bones['foot_'+side].rotation_quaternion=q('foot_'+side,(1,0,0),-swing*.12)
                elif title=='sit':
                    rig.pose.bones['thigh_'+side].rotation_quaternion=q('thigh_'+side,(1,0,0),-1.25)
                    rig.pose.bones['calf_'+side].rotation_quaternion=q('calf_'+side,(1,0,0),1.25)
            if title=='interact-right':
                name='lowerarm_r';rig.pose.bones[name].rotation_quaternion=q(name,(1,0,0),-.6-.2*math.sin(phase))
            name='spine_02';rig.pose.bones[name].rotation_quaternion=q(name,(1,0,0),math.sin(phase)*.012)
            if title=='walk':rig.pose.bones['pelvis'].location.z=abs(math.sin(phase))*.012
            for b in rig.pose.bones:
                b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=b.name)
                if b.name=='pelvis':b.keyframe_insert(data_path='location',frame=frame,group=b.name)
        # Add a closing key so every loop has an exact endpoint.
        scene.frame_set(1)
        for b in rig.pose.bones:
            b.keyframe_insert(data_path='rotation_quaternion',frame=end,group=b.name)
            if b.name=='pelvis':b.keyframe_insert(data_path='location',frame=end,group=b.name)
        track=rig.animation_data.nla_tracks.new();track.name=title
        strip=track.strips.new(title,1,action);strip.name=title;track.mute=True
    idle=bpy.data.actions['idle'];rig.animation_data.action=idle;scene.frame_start=1;scene.frame_end=90;scene.frame_set(1)


def studio(config):
    scene=bpy.context.scene
    scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=True
    scene.render.resolution_x=1100;scene.render.resolution_y=1500;scene.render.resolution_percentage=100
    scene.world.color=(.18,.18,.18)
    scene.view_settings.view_transform='AgX'
    floor=material('studio-floor','#343c42',1,None)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.008));bpy.context.object.name='preview-floor';bpy.context.object.data.materials.append(floor)
    for name,position,power,size in [('key',(-3,-4,5),500,3),('fill',(3,-2,3),280,3),('rim',(0,3,4),650,2)]:
        light=bpy.data.lights.new(name,'AREA');light.energy=power;light.shape='DISK';light.size=size
        obj=bpy.data.objects.new(name,light);scene.collection.objects.link(obj);obj.location=position
        obj.rotation_euler=(Vector((0,0,.9))-obj.location).to_track_quat('-Z','Y').to_euler()
    camera_data=bpy.data.cameras.new('portrait-camera');camera=bpy.data.objects.new('portrait-camera',camera_data);scene.collection.objects.link(camera);scene.camera=camera
    camera.location=(2.2,-4.8,2.25);camera.rotation_euler=(Vector((0,0,.86))-camera.location).to_track_quat('-Z','Y').to_euler();camera_data.type='ORTHO';camera_data.ortho_scale=1.95
    return camera


def build(key,config,no_render=False):
    global MODEL_OBJECTS
    RNG.seed(20620+list(CONFIGS).index(key))
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for action in list(bpy.data.actions):bpy.data.actions.remove(action)
    TEXTURE_CACHE.clear();NORMAL_CACHE.clear()
    bpy.data.orphans_purge(do_recursive=True)
    COORDS[:]=BASE_COORDS
    # Different jaw/brow shapes on the shared topology, blended smoothly into the neck.
    face_blend=np.clip((COORDS[:,2]-1.38)/.12,0,1)
    jaw_scale=1.09 if key=='woodcutter' else .94 if config['youth'] else 1.02 if config['cap'] else 1
    COORDS[:,0]*=1+(jaw_scale-1)*face_blend
    MODEL_OBJECTS=[];make_rig()
    mats={
      'skin':material('skin',config['skin'],.62,'skin'),
      'shirt':material('woven-linen',config['shirt'],.95),
      'trousers':material('trouser-wool',config['trousers'],.98),
      'leather':material('worn-brown-leather','#4b3425',.82,'leather'),
      'vest':material('jerkin-leather','#6f4c31',.9,'leather'),
      'trim':material('linen-binding','#aa9168',.98),
      'cloak':material('cloak-wool','#514b3b',.98),
      'hair':material('chestnut-hair',config['hair'],.83,'hair'),
      'blue':material('indigo-sash','#465e6b',.96),
      'green':material('green-cap','#3c563f',.97),
      'sole':material('boot-sole','#29231d',.98,'leather'),
      'brass':material('aged-brass','#9c8148',.42,None,.7),
      'eye':material('eye-sclera','#c7c2b3',.33,None),
      'iris':material('hazel-iris','#514a30',.38,None),
      'pupil':material('pupil','#13100e',.22,None),
    }
    clothes(config,mats);face_and_hair(config,mats);animate(ARMATURE)
    groups={}
    for obj in MODEL_OBJECTS:groups.setdefault(obj.data.materials[0].name,[]).append(obj)
    merged=[]
    for name,objects in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objects:obj.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        if len(objects)>1:bpy.ops.object.join()
        obj=bpy.context.view_layer.objects.active;obj.name=name+'-mesh';merged.append(obj)
    MODEL_OBJECTS=merged
    camera=studio(config)
    # Pack only textures this character actually uses; keep modeling components editable.
    for obj in MODEL_OBJECTS:
        obj['reference_character']=key
    ARMATURE['source']='MakeHuman/MPFB CC0 anatomy and game-engine rig; Kithmoor clothing, hair and animation'
    scene=bpy.context.scene;scene['reference_image']={
      'cloaked-traveler':'medieval-cloaked-young-man-realistic-profile.jpeg',
      'woodcutter':'medieval-woodcutter-tan-shirt-green-trousers.jpeg',
      'tunic-traveler':'medieval-traveler-long-tunic-blue-sash.jpeg',
      'vest-villager':'medieval-youth-brown-vest-white-shirt-black-trousers.avif',
    }[key]
    scene['reference_only']='Reference pixels are not embedded in the character or used as textures.'
    bpy.ops.object.select_all(action='DESELECT');ARMATURE.select_set(True)
    for obj in MODEL_OBJECTS:obj.select_set(True)
    bpy.context.view_layer.objects.active=ARMATURE
    # Export rig and all generated meshes; omit studio, cameras and lights.
    bpy.ops.export_scene.gltf(filepath=str(OUTPUT/(key+'.raw.glb')),export_format='GLB',use_selection=True,
      export_animations=True,export_animation_mode='ACTIONS',export_nla_strips=True,export_force_sampling=True,
      export_skins=True,export_yup=True,export_apply=False,export_cameras=False,export_lights=False)
    # A useful opening viewport and selected rig in the editable source.
    for area in bpy.context.screen.areas if bpy.context.screen else []:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=2.7;area.spaces.active.region_3d.view_location=Vector((0,0,.86))
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT/(key+'.blend')))
    if not no_render:
        scene.render.filepath=str(PREVIEWS/(key+'-front.png'));bpy.ops.render.render(write_still=True)
        camera.location=(-3.3,-3.5,2.0);camera.rotation_euler=(Vector((0,0,.9))-camera.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(PREVIEWS/(key+'-three-quarter.png'));bpy.ops.render.render(write_still=True)
    report={'character':key,'meshes':len(MODEL_OBJECTS),'triangles':sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in MODEL_OBJECTS),
      'bones':len(ARMATURE.data.bones),'animations':[a.name for a in bpy.data.actions], 'reference':scene['reference_image']}
    (OUTPUT/(key+'.json')).write_text(json.dumps(report,indent=2)+'\n');print('CHARACTER_REPORT',json.dumps(report))

args=argparse.ArgumentParser();args.add_argument('--only',choices=list(CONFIGS));args.add_argument('--no-render',action='store_true')
options=args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
for key,config in CONFIGS.items():
    if not options.only or key==options.only:build(key,config,options.no_render)
