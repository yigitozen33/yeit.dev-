/*
  The logo as solid glass, without a mesh. Its outline is measured once into a
  small map of distances; from then on every pixel sends a ray into the solid,
  bends it, bounces it around inside and asks what the light was on its way
  out: the page behind, the sky around it, or one of two lamps. Edges and
  bevels are exact at any size, and the whole scene is one full-screen quad.
*/
import {
  CanvasTexture,
  DataTexture,
  FloatType,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,
  Matrix3,
  NoBlending,
  type Node,
  NodeMaterial,
  QuadMesh,
  Renderer,
  RenderTarget,
  RGBAFormat,
  SRGBColorSpace,
  type Texture,
  Vector2,
  Vector3,
  WebGLBackend,
  WebGPUBackend,
} from "three/webgpu"
import {
  abs,
  bool,
  Break,
  clamp,
  cross,
  Discard,
  dot,
  exp,
  float,
  Fn,
  fract,
  If,
  int,
  ivec2,
  length,
  Loop,
  max,
  min,
  mix,
  normalize,
  pow,
  reflect,
  refract,
  saturate,
  screenCoordinate,
  select,
  sign,
  smoothstep,
  sqrt,
  sRGBTransferOETF,
  step,
  texture,
  textureLoad,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from "three/tsl"

import { type bolt, STRIDE } from "./outline"

type Vec2 = Node<"vec2">
type Vec3 = Node<"vec3">

/** Lengths are in heights of the logo. */
const DEPTH = 0.13 // Half the thickness.
const BEVEL = 0.055
const CAMERA = 8 // Far off, so the letters keep their shape.

/** Red, green and blue bend by different amounts: that is the rainbow. */
const BEND = [1.45, 1.5, 1.55]

/** The page's --sky and roughly its paper, in linear light. */
const SKY = vec3(0.275, 0.604, 0.939)
const PAPER = vec3(0.95, 0.97, 0.99)

const LAMP = new Vector3(-0.6, 0.34, 0.725)
const RIM = new Vector3(0.85, 0.35, -0.4).normalize()

/** Around the outline the map needs room for a ray to come closer. */
const MARGIN = 0.12
/** About one for every pixel of the bolt, or its corners would show steps. */
const TEXELS = 1024

/** Draws the map: direction out of the letter in yz, distance to it in x. */
async function measure(
  renderer: Renderer,
  { pieces, half }: ReturnType<typeof bolt>
) {
  const count = pieces.length / STRIDE
  const data = new DataTexture(pieces, count * 2, 1, RGBAFormat, FloatType)
  data.needsUpdate = true
  const reach = new Vector2(half[0] + MARGIN, half[1] + MARGIN)
  const map = new RenderTarget(
    Math.ceil(reach.x * 2 * TEXELS),
    Math.ceil(reach.y * 2 * TEXELS),
    { type: HalfFloatType, depthBuffer: false }
  )
  const material = new NodeMaterial()
  material.fragmentNode = Fn(() => {
    const p = uv().sub(0.5).mul(vec2(reach.x, reach.y)).mul(vec2(2, -2)).toVar()
    const best = float(1e9).toVar()
    const out = vec2(0).toVar()
    const inside = bool(false).toVar()
    Loop(count, ({ i }) => {
      const ends = textureLoad(data, ivec2(i.mul(2), 0)).toVar()
      const normals = textureLoad(data, ivec2(i.mul(2).add(1), 0)).toVar()
      const along = ends.zw.sub(ends.xy).toVar()
      const w = p.sub(ends.xy).toVar()
      const t = saturate(dot(w, along).div(dot(along, along))).toVar()
      const away = w.sub(along.mul(t)).toVar()
      const d = dot(away, away).toVar()
      If(d.lessThan(best), () => {
        best.assign(d)
        out.assign(mix(normals.xy, normals.zw, t))
      })
      // Every edge crossed on the way to the right flips inside and outside.
      const side = along.x.mul(w.y).sub(along.y.mul(w.x))
      If(
        ends.y
          .greaterThan(p.y)
          .xor(ends.w.greaterThan(p.y))
          .and(side.mul(along.y).lessThan(0)),
        () => {
          inside.assign(inside.not())
        }
      )
    })
    const d = sqrt(best)
    return vec4(select(inside, d.negate(), d), normalize(out), 1)
  })()
  const quad = new QuadMesh(material)
  renderer.setRenderTarget(map)
  await renderer.compileAsync(quad, quad.camera)
  renderer.render(quad, quad.camera)
  renderer.setRenderTarget(null)
  material.dispose()
  data.dispose()
  return { map, reach }
}

export async function createGlass(
  api: "webgpu" | "webgl",
  logo: ReturnType<typeof bolt>,
  /** How much of the canvas's width the logo takes. */
  share: number
) {
  const renderer = new Renderer(
    api === "webgpu" ? new WebGPUBackend() : new WebGLBackend(),
    { alpha: true, depth: false }
  )
  // The shader encodes its own colors, so frames go straight to the canvas.
  renderer.outputColorSpace = LinearSRGBColorSpace
  renderer.setClearColor(0, 0)
  await renderer.init()
  // Every render starts a loop of three's own that only `dispose` would end.
  // Nothing public stops it, and it would keep the page awake out of sight.
  const { _animation: loop } = renderer as unknown as {
    _animation: { stop(): void }
  }

  const { map, reach } = await measure(renderer, logo)
  const turn = uniform(new Matrix3())
  const size = uniform(new Vector2(1, 1))
  const lamp = uniform(LAMP.clone())
  const samples = uniform(2, "int")
  /** From 0 to 1: how far the sky has cleared into the page's paper. */
  const cleared = uniform(0)
  const focal = size.x.mul((share / 2 / logo.half[0]) * CAMERA)

  const page = document.createElement("canvas").getContext("2d")!
  page.canvas.width = 512
  page.canvas.height = 512
  const behind: Texture = new CanvasTexture(page.canvas)
  behind.colorSpace = SRGBColorSpace
  behind.generateMipmaps = false
  behind.minFilter = LinearFilter

  /** The solid at a point: the way out of it, and how far. */
  const solid = Fn(
    ([p]: [Vec3]) => {
      const edge = texture(
        map.texture,
        p.xy.div(vec2(reach.x * 2, reach.y * -2)).add(0.5)
      )
        .level(int(0))
        .toVar()
      const q = vec2(edge.x, abs(p.z).sub(DEPTH)).add(BEVEL).toVar()
      const corner = max(q, 0).toVar()
      const away = length(corner).toVar()
      const lean = select(
        away.greaterThan(0),
        corner.div(max(away, 1e-5)),
        select(q.x.greaterThan(q.y), vec2(1, 0), vec2(0, 1))
      ).toVar()
      return vec4(
        normalize(vec3(edge.yz.mul(lean.x), sign(p.z).mul(lean.y))),
        min(max(q.x, q.y), 0).add(away).sub(BEVEL)
      )
    },
    { p: "vec3", return: "vec4" }
  )

  /** A soft, oblong lamp far away in the direction `to`. */
  const softbox = (d: Vec3, to: Vec3, width: number, height: number) => {
    const x = normalize(cross(vec3(0, 1, 0), to))
    const facing = dot(d, to).toVar()
    const at = abs(vec2(dot(d, x), dot(d, cross(to, x))))
      .div(max(facing, 0.05))
      .div(vec2(width, height))
      .toVar()
    return smoothstep(1.5, 0.6, at.x)
      .mul(smoothstep(1.5, 0.6, at.y))
      .mul(step(0.05, facing))
  }

  /** The light that comes from a direction. */
  const world = Fn(
    ([d]: [Vec3]) => {
      const zenith = vec3(0.02, 0.13, 0.5)
      const above = smoothstep(0.05, 0.85, abs(d.x).mul(0.55).add(d.y))
      const around = mix(
        mix(SKY, zenith, above),
        PAPER,
        max(smoothstep(-0.1, -0.7, d.y), cleared.mul(0.85))
      )
      // Where the page is still in sight, it is the page that shows.
      const at = d.xy
        .mul(vec2(1, -1))
        .div(max(d.z.negate(), 0.02))
        .mul(focal)
        .div(size)
        .toVar()
      const beyond = length(max(abs(at).sub(0.35), 0))
      const seen = texture(behind, clamp(at.add(0.5), 0.01, 0.99)).level(int(0))
      return mix(
        seen.rgb,
        around,
        max(smoothstep(0, 0.6, beyond), step(-0.02, d.z))
      )
        .add(softbox(d, lamp, 0.85, 0.6).mul(4.5))
        .add(softbox(d, vec3(RIM), 0.3, 1).mul(4))
    },
    { d: "vec3", return: "vec3" }
  )

  /** From a point inside, along a ray: the wall it meets, and how far off. */
  const wall = Fn(
    ([p, ray]: [Vec3, Vec3]) => {
      const far = float(0.03).toVar()
      const out = vec3(0).toVar()
      Loop(8, () => {
        const here = solid(p.add(ray.mul(far))).toVar()
        out.assign(here.xyz)
        If(abs(here.w).lessThan(0.0006), () => {
          Break()
        })
        const toward = dot(ray, here.xyz).toVar()
        far.addAssign(
          select(
            toward.greaterThan(0),
            here.w.negate().div(max(toward, 0.5)),
            max(here.w.negate(), 0.002)
          )
        )
      })
      return vec4(out, far)
    },
    { p: "vec3", ray: "vec3", return: "vec4" }
  )

  /** The glass through one point of the canvas, and how much of it there is. */
  const see = Fn(
    ([spot]: [Vec2]) => {
      const result = vec4(0).toVar()
      const eye = vec3(0, 0, CAMERA).mul(turn).toVar()
      const ray = normalize(
        vec3(spot.sub(size.mul(0.5)).mul(vec2(1, -1)), focal.negate())
      )
        .mul(turn)
        .toVar()

      // Only rays that cross the logo's box have any work to do.
      const box = vec3(logo.half[0], logo.half[1], DEPTH).add(0.02)
      const a = box.negate().sub(eye).div(ray).toVar()
      const b = box.sub(eye).div(ray).toVar()
      const near = min(a, b).toVar()
      const far = max(a, b).toVar()
      const t = max(near.x, max(near.y, near.z)).toVar()
      const end = min(far.x, min(far.y, far.z)).toVar()

      // `gap` is how close the ray has come to the surface, in pixels.
      const gap = float(1e3).toVar()
      const hit = t.toVar()
      const n = vec3(0).toVar()
      Loop(40, () => {
        If(t.greaterThan(end), () => {
          Break()
        })
        const here = solid(eye.add(ray.mul(t))).toVar()
        const miss = here.w.mul(focal).div(t).toVar()
        If(miss.lessThan(gap), () => {
          gap.assign(miss)
          hit.assign(t)
          n.assign(here.xyz)
        })
        If(miss.lessThan(0.2), () => {
          Break()
        })
        // The walls are nearly flat, so a longer stride toward one is safe.
        t.addAssign(here.w.mul(select(dot(ray, here.xyz).lessThan(0), 1.2, 1)))
      })
      const cover = saturate(gap.sub(0.2).div(0.6)).oneMinus().toVar()

      If(cover.greaterThan(0), () => {
        const surface = eye.add(ray.mul(hit)).toVar()

        // The three colors bend apart but share one path, the middle one's.
        const rays = BEND.map((ior) => refract(ray, n, 1 / ior).toVar())
        const left = vec3(1).toVar()
        const through = vec3(0).toVar()
        const path = float(0).toVar()
        const p = surface.toVar()
        const dimmed = () => exp(vec3(0.5, 0.2, 0.03).mul(path).negate())
        Loop(4, () => {
          const met = wall(p, rays[1]).toVar()
          p.addAssign(rays[1].mul(met.w))
          path.addAssign(met.w)
          const dim = dimmed().toVar()
          BEND.forEach((ior, color) => {
            const channel = (["x", "y", "z"] as const)[color]
            // Fresnel from the inside: at a shallow angle nothing gets out.
            const straight = saturate(dot(rays[color], met.xyz)).toVar()
            const k = float(1)
              .sub(
                straight
                  .mul(straight)
                  .oneMinus()
                  .mul(ior * ior)
              )
              .toVar()
            const bent = sqrt(max(k, 0)).toVar()
            const s = straight
              .mul(ior)
              .sub(bent)
              .div(straight.mul(ior).add(bent))
            const r = bent
              .mul(ior)
              .sub(straight)
              .div(bent.mul(ior).add(straight))
            const stays = select(
              k.lessThan(0),
              1,
              s.mul(s).add(r.mul(r)).mul(0.5)
            ).toVar()
            If(stays.lessThan(0.99), () => {
              const out = refract(rays[color], met.xyz.negate(), ior)
              const seen = world(turn.mul(out))
              through[channel].addAssign(
                seen[channel]
                  .mul(dim[channel])
                  .mul(left[channel])
                  .mul(stays.oneMinus())
              )
            })
            left[channel].mulAssign(stays)
            rays[color].assign(reflect(rays[color], met.xyz))
          })
          If(max(left.x, max(left.y, left.z)).lessThan(0.06), () => {
            Break()
          })
          p.subAssign(met.xyz.mul(0.002))
        })
        // What is still inside by then comes out as plain sky.
        through.addAssign(mix(SKY, PAPER, cleared).mul(dimmed()).mul(left))

        // A little milk in the glass: white at the top, clear further down.
        const facing = turn.mul(n).toVar()
        const height = saturate(turn.mul(surface).y.add(0.5))
        const cloudy = exp(path.mul(mix(0.06, 0.22, height)).mul(-6)).oneMinus()
        const lit = facing.y.mul(0.1).add(dot(facing, lamp).mul(0.12)).add(0.88)
        const color = mix(through, vec3(1, 1.05, 1.1).mul(lit), cloudy).toVar()

        // Thinner than a pixel the bright rim would crawl; it stops at one.
        const thin = sqrt(hit.div(focal).div(BEVEL)).mul(0.95)
        const slant = max(saturate(dot(ray, n).negate()), thin)
        const mirror = pow(slant.oneMinus(), 5).mul(0.94).add(0.06)
        color.assign(mix(color, world(turn.mul(reflect(ray, n))), mirror))
        // Past full blue, light turns white instead of cyan.
        color.addAssign(max(color.z.sub(1), 0).mul(0.4))
        // At the edge of a lamp only red still sees it: a blush, not a pink wall.
        color.assign(max(color, color.x.mul(0.86)))
        result.assign(vec4(saturate(color).mul(cover), cover))
      })
      return result
    },
    { spot: "vec2", return: "vec4" }
  )

  const material = new NodeMaterial()
  material.blending = NoBlending
  material.fragmentNode = Fn(() => {
    // Rays spread over the pixel on a tilted grid, so slanted edges stay calm.
    const sum = vec4(0).toVar()
    Loop(samples, ({ i }) => {
      const k = float(i).add(0.5).div(float(samples)).toVar()
      const spot = vec2(k, fract(k.mul(2).add(0.25))).sub(0.5)
      sum.addAssign(see(screenCoordinate.xy.add(spot)))
    })
    sum.divAssign(float(samples))
    Discard(sum.w.lessThan(0.002))
    const color = sRGBTransferOETF(sum.xyz.div(sum.w)) as Vec3
    return vec4(color.mul(sum.w), sum.w)
  })()
  // Compiled ahead so that no frame waits for it. `quad.render()` would swap in
  // a vertex shader of its own and compile everything again, on the spot.
  const quad = new QuadMesh(material)
  await renderer.compileAsync(quad, quad.camera)
  if (api === "webgl") {
    // WebGL has more to compile at the first draw. Sent off now and left alone
    // for a moment, it is done before anything has to wait for a frame.
    renderer.render(quad, quad.camera)
    ;(renderer.getContext() as WebGL2RenderingContext).flush()
    await new Promise((done) => setTimeout(done, 150))
  }

  return {
    canvas: renderer.domElement,
    /** The page behind the glass, to be painted on; `seen` hands it over. */
    page,
    seen() {
      behind.needsUpdate = true
    },
    /**
     * Spends `rays`, the most one frame may send, on sharpness first and then
     * on up to four for every pixel. Returns how many it does send.
     */
    resize(width: number, height: number, rays: number) {
      const sharpest = Math.min(devicePixelRatio, 2)
      const affordable = Math.sqrt(rays / (width * height))
      renderer.setPixelRatio(Math.min(sharpest, affordable))
      renderer.setSize(width, height, false)
      const { x, y } = renderer.getDrawingBufferSize(size.value)
      samples.value = Math.min(Math.max(Math.floor(rays / x / y), 1), 4)
      return samples.value * x * y
    },
    /** `x` and `y` move the lamp, from -1 to 1. */
    draw(yaw: number, pitch: number, x: number, y: number, clear: number) {
      cleared.value = clear
      const [cy, sy, cp, sp] = [
        Math.cos(yaw),
        Math.sin(yaw),
        Math.cos(pitch),
        Math.sin(pitch),
      ]
      // prettier-ignore
      turn.value.set(
        cy, 0, sy,
        sp * sy, cp, -sp * cy,
        -cp * sy, sp, cp * cy
      )
      lamp.value.set(LAMP.x + x * 0.45, LAMP.y + y * 0.35, LAMP.z).normalize()
      renderer.render(quad, quad.camera)
      loop.stop()
    },
    dispose() {
      map.dispose()
      behind.dispose()
      material.dispose()
      return renderer.dispose()
    },
    onLost(callback: () => void) {
      renderer.onDeviceLost = callback
    },
  }
}
